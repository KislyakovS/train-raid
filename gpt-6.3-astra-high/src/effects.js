import * as T from 'three'
import {PI,TAU,group,beam,bake,glow,shadow,random,smooth,mod,stone,gem,instances,put} from './shapes.js'
import {shots} from './cast.js'

function tumbleweed(scene) {
  const root=group(scene),ball=group(root), rng=random(12)
  for(let i=0;i<64;i++){
    const c=[0x572a10,0xa96a29,0x6a3718,0xda8930][i%4]
    const end=new T.Vector3().setFromSphericalCoords(.37+rng()*.16,rng()*PI,rng()*TAU)
    const start=end.clone().multiplyScalar(.49)
    start.x+=(rng()-.5)*.24
    beam(ball,c,[0,0,0],start.toArray(),.018,.88,4)
    beam(ball,c,start.toArray(),end.toArray(),.016,.31,4)
    for(let j=0;j<3;j++){
      const b=end.clone().lerp(start,rng()*.68).add(new T.Vector3(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(.39))
      beam(ball,c,start.toArray(),b.toArray(),.011,.2,3)
    }
  }
  bake(ball)
  const base=shadow(root,0,.033,0,1.51,1.18,.88)
  return (t,d)=>{
    const last=t>43, u=last?t-50:t
    root.visible=u>=-.65&&u<5.2
    const z=(last?-1:1)*(-4.3+2.55*u+.26*Math.sin(u*4.8))
    const b=.089*Math.abs(Math.sin(u*8.01))+.24*Math.abs(Math.sin(3.47*u+.21))**3
      +.42*Math.exp(-32*(u-1.28)**2)+.32*Math.exp(-35*(u-2.28)**2)
    root.position.set(d+(last?-476:6.5)+.67*Math.sin(u*2.35)-u*.54,0,z)
    ball.position.y=.48+b
    ball.rotation.set(z*2.21,u*.53,.29*Math.cos(u*6))
    base.material.opacity=.86-b
  }
}

function smoke(scene,mobile){
  const count=mobile?52:112, rng=random(13)
  const mat=new T.MeshLambertMaterial({transparent:true,opacity:.8,flatShading:true})
  const trainSmoke=instances(scene,stone,count,false,mat)
  trainSmoke.frustumCulled=false
  trainSmoke.receiveShadow=false
  for(let i=0;i<3;i++){
    const ring=glow(scene,1.18,5.86+i*.26,0,0x392b2c,1.21+i*.25,.82,false)
    ring.renderOrder=1
  }
  const soot=new T.Color(0x282428),ash=new T.Color(0xb78975),tint=new T.Color()
  const puffs=Array.from({length:count},()=>[rng()-.5,rng()-.5,rng()-.5,rng()*TAU,rng()])
  return t=>{
    for(let i=0;i<count;i++){
      const [a,b,c,rot,f]=puffs[i]
      const u=mod(i/count+t*.33,1),v=Math.sqrt(u)
      const scale=(.29+v*1.51)*(.5+f*.69)*(1-smooth(.66,1,u))
      const x=1.16+u*26.7+v*a*2.56
      const y=5.74+v*3.84+u*2.13+b*(.32+v*2.18)+.29*Math.sin(16*u-t*4.77)
      const color=tint.copy(soot).lerp(ash,u*.78+f*.149)
      put(trainSmoke,i,x,y,c*(.45+v*2.71),scale*1.07,scale,scale,rot+t*.18,rot,rot*.74+t*.26,color)
    }
    trainSmoke.instanceMatrix.needsUpdate=trainSmoke.instanceColor.needsUpdate=true
  }
}

export function effects(scene,mobile,cast){
  const smokeUpdate=smoke(scene,mobile),weed=tumbleweed(scene)
  const rng=random(4)
  const gravel=instances(scene,gem,mobile?24:60,false,new T.MeshLambertMaterial({color:0x9c5e40}))
  gravel.frustumCulled=false
  const dust=[]
  const sources=[...cast.riders.map(r=>r.base.position),new T.Vector3(.6,0,1.22),new T.Vector3(.7,0,-1.22),new T.Vector3(7,0,1.41)]
  for(const [j,pos] of sources.entries()) {
    for(let i=0;i<(mobile?8:18);i++){
      const sprite=glow(scene,0,0,0,j<3?0xffbe6b:0xffe6be,1,1,false)
      dust.push({sprite,pos,j,a:rng(),b:rng(),c:rng()})
    }
  }
  const flecks=instances(scene,gem,mobile?58:177,false,new T.MeshBasicMaterial({color:0xffcd78,transparent:true,opacity:.61,depthWrite:false}))
  flecks.frustumCulled=false
  const steam=Array.from({length:mobile?14:38},()=>({
    sprite:glow(scene,0,0,0,0xfff3cf,1,1,false),a:rng(),b:rng()-.5,c:rng()-.5
  }))
  const flash=glow(scene,0,0,0,0xffc248,2.4)
  const hot=glow(scene,0,0,0,0xfffdcc,1)
  const sparkMat=new T.MeshBasicMaterial({color:0xffdd66})
  const sparks=instances(scene,gem,16,false,sparkMat)
  sparks.frustumCulled=false
  const flare=new T.PointLight(0xff9d36,0,5)
  scene.add(flare)
  const powder=Array.from({length:10},()=>glow(scene,0,0,0,0xffdfb8,1,1,false))
  return (t,d,poster)=>{
    smokeUpdate(t)
    weed(poster?10:t,d)
    gravel.visible=t<6.9&&!poster
    if(gravel.visible){
      for(let i=0;i<gravel.count;i++){
        const s=.044+.027*Math.sin(i*518)
        put(gravel,i,4+d+Math.sin(614*i)*2,.05+smooth(0,5,t)*Math.abs(Math.sin(t*23+i))*.097,
          Math.sin(i*455)*2.5,s*1.21,s,s,0,i+t,i)
      }
      gravel.instanceMatrix.needsUpdate=true
    }
    for(const {sprite,pos,j,a,b,c} of dust){
      const hoof=j<3,u=mod(t*(hoof?1.27:1.04)+a,1)
      sprite.visible=!hoof||cast.riders[j].base.visible
      const k=(hoof?1:1.32)*(.35+u*2.76)
      sprite.scale.set(k*1.64,k,1)
      sprite.position.set(pos.x+u*(hoof?8:11)+c,pos.y+.13+u*(.29+c*.97),pos.z+(b-.5)*(.85+u*1.56))
      sprite.material.opacity=(hoof?.51:.32)*Math.sin(PI*u)**.64
    }
    for(let i=0;i<flecks.count;i++){
      const origin=sources[i%5]
      const u=mod(t*.99+i*.431,1)
      const r=(.008+.015*mod(i*.172,1))*Math.sin(u*PI)
      const size=i%5<3&&!cast.riders[i%5].base.visible?0:r
      const x=origin.x+u*7.9+Math.sin(i),y=.11+u*(1.17+.84*Math.cos(i*13))
      put(flecks,i,x,y,origin.z+Math.sin(i*53)*1.25,size*1.9,size,size,i,i,0)
    }
    flecks.instanceMatrix.needsUpdate=true
    for(const {sprite,a,b,c} of steam){
      const v=mod(a+t*.71,1)
      sprite.visible=t>42&&t<50
      sprite.position.set(1.11+v*11,2.3+v*4.54+b*3.6,c*(4+v*10))
      sprite.scale.setScalar(1+v*6)
      sprite.material.opacity=.55*Math.sin(v*PI)*smooth(42,44,t)*(1-smooth(47,50,t))
    }
    const idx=shots.findLastIndex(time=>time<=t)
    const age=t-shots[idx], live=idx>=0&&age<1
    flash.visible=hot.visible=live&&age<.154
    sparks.visible=live&&age>.08&&age<.56
    flare.intensity=flash.visible?42*(1-age/.154):0
    powder.forEach(s=>s.visible=live)
    if(!live) return
    const origin=cast.muzzles[idx%2],sgn=idx%2?-1:1
    for(const item of [flash,hot,flare]) item.position.copy(origin)
    powder.forEach((s,i)=>{
      s.position.set(origin.x+sgn*(.17+i*.049)+age,origin.y+age*(1.14+Math.sin(i)*.45),origin.z+Math.cos(i)*age*.66)
      s.scale.setScalar(.42+age*1.54)
      s.material.opacity=.49*(1-age)
    })
    for(let i=0;i<16;i++){
      const v=age-.08,dx=Math.sin(578*i)*v*3,dy=(3+2*Math.cos(i))*v-9*v*v
      put(sparks,i,sgn>0?24.48+dx:18.83+dx,4.41+dy,1.03+v*Math.sin(i)*2,.026,.13,.024,0,0,-dx)
    }
    sparks.instanceMatrix.needsUpdate=true
  }
}
