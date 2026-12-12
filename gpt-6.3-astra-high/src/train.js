import * as T from 'three'
import {PI,TAU,group,box,rock,cyl,beam,bake,canvasMap,glow,shadow,random} from './shapes.js'

const iron=0x242126, rim=0x585150, black=0x15151a, gold=0xcf8634, brass=0xfab54b
const red=0x932e19, plank=0x994324
const disk=(p,c,x,y,z,r,h)=>cyl(p,c,x,y,z,r,h,24,1,'x')
const label=canvasMap(256,128,c=>{
  c.fillStyle='#ffcb6e'
  c.font='900 110px Georgia, serif'
  c.textAlign='center'
  c.fillText('73',128,104)
})
function number(p,x,y,z,ry,w) {
  const panel=new T.Mesh(new T.PlaneGeometry(w,w/2),new T.MeshBasicMaterial({map:label,transparent:true}))
  panel.position.set(x,y,z)
  panel.rotation.y=ry
  p.add(panel)
}

function engine(train) {
  const p=group(train)
  // Smokebox, boiler, bands, handrails
  box(p,black,4.35,1.31,0,9.1,.6,1.85)
  box(p,iron,4.18,1.85,0,9.15,.18,2.85)
  disk(p,iron,3.54,2.72,0,1.21,6.95)
  for(const x of [.16,.42,1.92,3.7,5.15,6.72]) {
    disk(p,black,x,2.72,0,1.26,.15)
    disk(p,x===.16||x===1.92?gold:rim,x-.05,2.72,0,1.27,.045)
  }
  for(const [x,r,c] of [[.01,1.21,black],[-.07,1.13,rim],[-.12,1.08,black],[-.18,.92,iron],[-.24,.39,gold],[-.29,.34,red]]) disk(p,c,x,2.72,0,r,.12)
  for(let i=0;i<20;i++) {
    const a=TAU*i/20
    disk(p,rim,-.2,2.72+Math.sin(a),Math.cos(a),.045,.085)
  }
  for (const s of [-1,1]) {
    for(const y of [2.26,3.04]) {
      cyl(p,y>3?gold:rim,3.8,y,1.29*s,.045,6.65,8,1,'x')
      for(let x=.6;x<7;x+=1.55) box(p,iron,x,y,1.19*s,.07,.07,.26)
    }
    box(p,gold,4.2,1.87,s*1.43,9.16,.045,.04)
    cyl(p,iron,1.2,1.12,s*1.19,.41,1.38,12,1,'x')
    for(const x of [.55,1.82]) cyl(p,rim,x,1.12,s*1.19,.43,.09,12,1,'x')
    beam(p,black,[.46,2.22,1.18*s],[.77,1.25,1.19*s],.14)
    // Cab with inset window openings and panelled sides
    box(p,red,8.05,2.48,1.28*s,2.44,1.38,.19)
    box(p,iron,8.05,2.48,1.38*s,2.19,1.1,.03)
    for(const x of [6.91,8.13,9.2]) box(p,plank,x,3.82,1.31*s,.15,1.52,.17)
    for(const y of [3.18,4.41]) box(p,gold,8.05,y,1.32*s,2.5,.1,.19)
    box(p,black,8.04,4.65,.78*s,2.95,.19,1.67).rotation.x=.15*s
    box(p,red,8.04,4.49,1.59*s,2.97,.1,.1)
    for (let k=0;k<3;k++) box(p,iron,9.13,.77+k*.34,s*1.29,.65,.1,.48)
  }
  box(p,black,8.03,2,0,2.45,.32,2.55)
  box(p,iron,6.92,3.37,0,.24,2.42,1.67)
  box(p,iron,9.19,3.38,0,.12,2.47,1.74)
  // Driver
  rock(p,0x552c1b,8.3,3.33,.88,.36,.63,.36)
  rock(p,0xa3532a,8.24,3.98,.88,.2,.26,.21)
  cyl(p,black,8.2,4.13,.88,.35,.08)
  cyl(p,black,8.24,4.23,.88,.22,.21)
  for (const x of [4.1,5.85]) {
    cyl(p,black,x,4.11,0,.52,.71)
    cyl(p,gold,x,4.37,0,.54,.08)
    rock(p,iron,x,4.47,0,.56,.26,.56)
  }
  // Flared diamond stack and bell
  for(const [y,r,h,t,c] of [[4,.52,.3,.76,black],[4.42,.37,.73,1,iron],[4.72,.44,.12,1,gold],
    [5.06,.43,.63,1.94,black],[5.41,.84,.13,1,rim],[5.59,.8,.25,.72,iron],[5.76,.62,.12,1,black]])
    cyl(p,c,1.18,y,0,r,h,16,t)
  for (const s of [-1,1]) beam(p,black,[2.8,3.82,.38*s],[2.8,4.63,.19*s],.055)
  cyl(p,brass,2.8,4.25,0,.3,.51,12,.46)
  cyl(p,gold,2.8,4.04,0,.33,.06)
  box(p,iron,2.8,4.56,0,.1,.12,.62)
  // Lantern and pilot
  box(p,black,-.17,3.93,0,.62,.72,.81)
  disk(p,gold,-.51,3.94,0,.397,.16)
  disk(p,black,-.61,3.94,0,.343,.08)
  cyl(p,gold,-.16,4.34,0,.18,.13,8,.6)
  box(p,red,-.56,1.47,0,.4,.4,3.31)
  box(p,iron,-.56,1.69,0,.45,.08,3.4)
  box(p,black,-.93,1.23,0,.77,.24,.31)
  for (const s of [-1,1]) {
    for(let i=0;i<9;i++){
      const u=i/8
      beam(p,i%2?red:0xb54320,[-.57,1.35,1.46*s*u],[-2.15+.93*u,.37,1.62*s*u],.078,1,4)
    }
    beam(p,iron,[-2.17,.37,0],[-1.2,.37,1.68*s],.118,1,5)
    beam(p,black,[-.5,1.53,s*1.48],[.28,2.4,s*1.03],.06)
    for(let i=0;i<4;i++) disk(p,brass,-.78,1.48,(.6+i*.29)*s,.045,.05)
  }
  bake(p)
  number(train,-.359,2.72,0,-PI/2,.83)
  for(const s of [-1,1]) number(train,8.05,2.48,1.403*s,s<0?PI:0,1.46)
  disk(train,new T.MeshBasicMaterial({color:0xfffcd3}),-.67,3.94,0,.29,.06)
  glow(train,-.73,3.94,0,0xff9832,2.75,.65)
  glow(train,-.79,3.94,0,0xffcd6f,1.18,.95)
}

function wheels(parent,r,drive) {
  const p=group(parent)
  for(const s of [-1,1]) {
    const disc=(c,z,rad,width)=>cyl(p,c,0,0,z*s,rad,width,20,1,'z')
    disc(black,1.02,r,.23)
    disc(rim,1.144,r,.046)
    disc(drive?red:iron,1.174,r*.91,.06)
    disc(black,1.212,r*.79,.04)
    if(drive) for(let j=0;j<7;j++) box(p,red,0,0,1.24*s,.1,r*1.69,.105).rotation.z=PI*j/7
    disc(rim,1.28,r*.24,.14)
    if (drive) cyl(p,gold,0,-.44,1.43*s,.13,.31,8,1,'z')
  }
  bake(p)
  return p
}
function wagon(parent,x,passenger) {
  const p=group(parent,x), rng=random(129)
  box(p,iron,0,1.49,0,10.48,.27,2.94)
  box(p,black,0,1.15,0,11.38,.35,1.76)
  box(p,0x51241a,0,2.91,0,8.6,2.5,2.7)
  for(const s of [-1,1]) {
    for(let i=0;i<30;i++) {
      const col=[0x9b4422,0xac5426,0x85341c,0xa34b25][Math.floor(rng()*4)]
      box(p,col,-4.16+i*.287,2.87,1.376*s,.272,2.48,.07)
    }
    for (const y of [1.77,4.08]) box(p,plank,0,y,1.44*s,8.77,.17,.12)
    if (passenger) {
      for (let i=0;i<8;i++) {
        const a=i*1.06-3.68
        box(p,0xd18a46,a,3.14,1.45*s,.84,1.22,.07)
        box(p,iron,a,3.14,1.5*s,.71,1.06,.05)
        box(p,plank,a,3.4,1.54*s,.74,.05,.04)
      }
    } else {
      for (const a of [-4.25,-1.37,1.37,4.25]) box(p,0x502f23,a,2.91,s*1.48,.13,2.41,.12)
      for (const a of [-2.84,2.84]) box(p,0x65311e,a,2.92,1.48*s,3.46,.18,.13).rotation.z=Math.sign(a)*.67
      for(let j=0;j<10;j++) box(p,0x823419,0,1.87+j*.23,s*1.46,2.5,.21,.08)
    }
    box(p,iron,0,4.26,.76*s,8.98,.19,1.58).rotation.x=.135*s
    box(p,0x5f2518,4.33*s,2.92,0,.14,2.5,2.85)
    box(p,0x311e1c,4.412*s,2.8,0,.06,2.32,1.17)
    for(let i=0;i<6;i++) box(p,black,4.52*s,2.03+i*.405,1.01,.22,.06,.65)
    for(const z of [-1.34,1.34]) box(p,black,5.12*s,2.15,z,.075,1.15,.075)
    box(p,black,5.12*s,2.7,0,.08,.08,2.79)
    for(const z of [-1.19,1.19]) box(p,iron,3.21*s,1.03,z,2.65,.31,.16)
  }
  bake(p)
  return p
}

export function train(scene) {
  const root=group(scene), rng=random(31)
  engine(root)
  const tender=group(root,12.77)
  box(tender,black,0,1.43,0,5.83,.48,2.78)
  box(tender,iron,0,2.3,0,5.41,1.52,2.84)
  box(tender,black,0,3.05,0,5.54,.12,2.96)
  for(let i=0;i<74;i++) rock(tender,black,rng()*4.45-2.22,3+rng()*.39,rng()*2.13-1.05,.51,.39,.45)
  for(const s of [-1,1]){
    for (const y of [1.82,2.84]) box(tender,gold,0,y,s*1.44,4.92,.05,.03)
    for (const x of [-2.45,2.45]) box(tender,gold,x,2.33,s*1.44,.05,1.06,.03)
  }
  bake(tender)
  const large=wheels(null,.955,true),small=wheels(null,.57,false)
  const axles=[]
  function axle(x,big=false) {
    const w=(big?large:small).clone()
    root.add(w)
    w.position.set(x,.28+(big?.955:.57),0)
    axles.push([w,big?.955:.57])
  }
  for(const x of [3.42,5.52,7.62]) axle(x,true)
  for(const x of [.41,1.78,10.73,12.04,13.63,14.95]) axle(x)
  const rods=group(root)
  for(const s of [-1,1]){
    box(rods,rim,5.52,0,s*1.42,4.39,.19,.13)
    for(const x of [3.42,5.52,7.62]) cyl(rods,0x9f907c,x,0,s*1.51,.155,.14,8,1,'z')
  }
  bake(rods)
  const cars=[wagon(null,0,false),wagon(null,0,true)]
  for(let i=0;i<5;i++){
    const car=cars[i%2].clone(), x=21.4+i*11
    root.add(car); car.position.x=x
    for(const d of [-3.88,-2.56,2.56,3.88]) axle(x+d)
  }
  for(let x=3;x<71;x+=6) shadow(root,x,.098,0,12,5.1,.95)
  return {root,update(distance) {
    for(const [w,r] of axles) w.rotation.z=distance/r
    rods.position.set(.44*Math.sin(distance/.955),1.235-.44*Math.cos(distance/.955),0)
  }}
}
