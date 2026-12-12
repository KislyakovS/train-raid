import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const PI = Math.PI, TAU = 2*PI
export const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a,x))
export const mix = (a,b,u) => a+(b-a)*u
export function smooth(a,b,t) {
  const x = clamp((t-a)/(b-a))
  return x*x*(3-2*x)
}
export const mod = (x,n) => ((x%n)+n)%n
export function random(seed) {
  return () => (seed = Math.imul(1664525, seed)+1013904223 >>> 0) / 4294967296
}

export function group(parent, x=0,y=0,z=0) {
  const obj = new T.Group()
  obj.position.set(x,y,z)
  parent?.add(obj)
  return obj
}

const geometries = new Map(), materials = new Map()
export function geometry(key,make) {
  if (!geometries.has(key)) {
    const g = make()
    const flat = g.index ? g.toNonIndexed() : g
    flat.deleteAttribute('uv')
    flat.computeVertexNormals()
    geometries.set(key,flat)
  }
  return geometries.get(key)
}
export const cube = geometry('box',()=>new T.BoxGeometry())
export const stone = geometry('rock',()=>new T.DodecahedronGeometry(1))
export const gem = geometry('gem',()=>new T.IcosahedronGeometry(1))
export const vertexMat = new T.MeshLambertMaterial({vertexColors:true})
export function mesh(parent,g,color,x=0,y=0,z=0,sx=1,sy=1,sz=1) {
  if (!color?.isMaterial && !materials.has(color))
    materials.set(color,new T.MeshLambertMaterial({color}))
  const obj = new T.Mesh(g,color?.isMaterial ? color : materials.get(color))
  obj.position.set(x,y,z)
  obj.scale.set(sx,sy,sz)
  obj.castShadow = obj.receiveShadow = true
  parent?.add(obj)
  return obj
}
export const box = (p,c,...args)=>mesh(p,cube,c,...args)
export const rock = (p,c,...args)=>mesh(p,stone,c,...args)
export function cyl(p,c,x,y,z,r,h,n=12,top=1,axis='y') {
  const g = geometry('c'+n+':'+top,()=>new T.CylinderGeometry(top,1,1,n))
  const obj = mesh(p,g,c,x,y,z,r,h,r)
  if (axis==='x') obj.rotation.z = -PI/2
  if (axis==='z') obj.rotation.x = PI/2
  return obj
}
const up = new T.Vector3(0,1,0)
export function beam(p,c,a,b,r,end=1,n=6) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a))
  const obj = cyl(p,c,...a,r,v.length(),n,end)
  obj.position.addScaledVector(v,.5)
  obj.quaternion.setFromUnitVectors(up,v.normalize())
  return obj
}

// Bake rigid assemblies into one vertex-coloured draw call. Animated pivots stay separate.
export function bake(root,shadow=true) {
  const pieces = []
  root.updateWorldMatrix(true,true)
  const inv = root.matrixWorld.clone().invert()
  root.traverse(o=>{
    if (!o.isMesh) return
    const g = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    if (!g.hasAttribute('color')) {
      const col = new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
      const c = o.material.color
      for (let i=0;i<col.count;i++) col.setXYZ(i,c.r,c.g,c.b)
      g.setAttribute('color',col)
    }
    pieces.push(g)
  })
  root.clear()
  const combined = mesh(root,mergeGeometries(pieces),vertexMat)
  combined.castShadow=shadow
  return combined
}

export function instances(parent,geometry,count,shadows=true,material=vertexMat) {
  const obj=new T.InstancedMesh(geometry,material,count)
  obj.receiveShadow=true
  obj.castShadow=shadows
  parent.add(obj)
  return obj
}
const dummy=new T.Object3D(), tint=new T.Color()
export function put(obj,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,c=null) {
  dummy.position.set(x,y,z)
  dummy.scale.set(sx,sy,sz)
  dummy.rotation.set(rx,ry,rz)
  dummy.updateMatrix()
  obj.setMatrixAt(i,dummy.matrix)
  if (c!==null) obj.setColorAt(i,tint.set(c))
}

export function canvasMap(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export const softMap=canvasMap(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [t,a] of [[0,1],[.22,.72],[.58,.22],[1,0]]) g.addColorStop(t,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
})
export function glow(parent,x,y,z,color,size,opacity=1,additive=true) {
  const s=new T.Sprite(new T.SpriteMaterial({map:softMap,color,transparent:true,opacity,depthWrite:false,
    blending:additive?T.AdditiveBlending:T.NormalBlending}))
  s.position.set(x,y,z)
  s.scale.setScalar(size)
  parent.add(s)
  return s
}
export function shadow(parent,x,y,z,w,h,opacity=.75) {
  const plane = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map:softMap,color:0x30130d,transparent:true,opacity,depthWrite:false
  }))
  plane.rotation.x=-PI/2
  plane.position.set(x,y,z)
  parent.add(plane)
  return plane
}
