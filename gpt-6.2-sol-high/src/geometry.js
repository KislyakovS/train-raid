import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
export const mat = (color, options={}) => new T.MeshStandardMaterial({color, roughness:.88, flatShading:true, ...options});
export const box = new T.BoxGeometry();
export const ball = new T.IcosahedronGeometry(1,0);
export const pebble = new T.DodecahedronGeometry(1,0);
export const cylinder = new T.CylinderGeometry(1,1,1,12);
export const hex = new T.CylinderGeometry(1,1,1,7);
export const X = V(1,0,0);
export const Y = V(0,1,0);
export const Z = V(0,0,1);
export const TAU = Math.PI*2;
export const clamp = T.MathUtils.clamp;
export const lerp = T.MathUtils.lerp;
export const ease = (a,b,t) => {const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k);};
export function random(seed=12){ return () => {seed|=0;seed=seed+0x6D2B79F5|0;let n=Math.imul(seed^seed>>>15,1|seed);n=n+Math.imul(n^n>>>7,61|n)^n;return ((n^n>>>14)>>>0)/4294967296;}; }
const dummy = new T.Object3D();
export function matrix(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();return dummy.matrix.clone();}
export function linkMatrix(a,b,r,depth=r){const delta=b.clone().sub(a);dummy.position.copy(a).lerp(b,.5);dummy.scale.set(r,delta.length(),depth);dummy.quaternion.setFromUnitVectors(Y,delta.normalize());dummy.updateMatrix();return dummy.matrix.clone();}
export function instances(parent, geo, material, transforms, colors=null, shadows=true, receive=true){
  const mesh=new T.InstancedMesh(geo,material,transforms.length);
  transforms.forEach((m,i)=>{mesh.setMatrixAt(i,m);if(colors)mesh.setColorAt(i,colors[i]);});
  mesh.castShadow=shadows;mesh.receiveShadow=receive;mesh.computeBoundingSphere();parent.add(mesh);return mesh;
}
export function model(){
  const parts=new Map(), group=new T.Group();
  function add(geo,m,matrix){if(!parts.has(m))parts.set(m,[]);const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(matrix);parts.get(m).push(g);}
  return {group,add,part:(geo,m,x,y,z,sx,sy,sz,rx,ry,rz)=>add(geo,m,matrix(x,y,z,sx,sy,sz,rx,ry,rz)),link:(geo,m,a,b,r,depth)=>add(geo,m,linkMatrix(a,b,r,depth)),done(shadows=true){
    for(const [m,gs] of parts){const merged=mergeGeometries(gs,false),mesh=new T.Mesh(merged,m);mesh.castShadow=shadows;mesh.receiveShadow=true;group.add(mesh);gs.forEach(g=>g.dispose());}return group;
  }};
}