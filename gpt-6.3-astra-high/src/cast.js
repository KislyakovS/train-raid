import * as T from 'three'
import {PI,group,box,rock,cyl,beam,bake,shadow,smooth,mix} from './shapes.js'

const leather=0x311a16,boot=0x21171b

function horse(root,coat) {
  const body=group(root), solid=group(body)
  rock(solid,coat,0,1.36,0,1.15,.52,.45)
  rock(solid,coat,-.66,1.36,0,.49,.59,.46)
  rock(solid,coat,.7,1.38,0,.54,.56,.45)
  beam(solid,coat,[-.62,1.4,0],[-1.28,2.24,0],.46,.57,8)
  beam(solid,leather,[-.37,1.71,0],[-1.2,2.45,0],.19,.74)
  for(let i=0;i<6;i++) rock(solid,leather,-.6-i*.107,1.73+i*.126,.21,.23,.22,.115).rotation.z=.34
  rock(solid,coat,-1.38,2.26,0,.414,.36,.28)
  beam(solid,coat,[-1.4,2.3,0],[-1.89,1.91,0],.286,.65,8)
  rock(solid,leather,-1.89,1.92,0,.211,.19,.203)
  for(const s of [-1,1]) {
    const z=s*.18
    beam(solid,coat,[-1.32,2.45,z],[-1.35,2.76,z*1.17],.092,.07)
    rock(solid,boot,-1.533,2.32,z*1.36,.058,.046,.048)
    beam(solid,leather,[-1.28,2.51,.224*s],[-1.63,1.91,.222*s],.042)
    beam(solid,leather,[-1.74,2.15,.19*s],[-1.54,1.88,.18*s],.032)
    beam(solid,0xe3aa55,[-1.67,1.99,.23*s],[-1.61,1.99,.23*s],.051)
    beam(solid,leather,[-1.67,1.99,.23*s],[-.51,2.17,.23*s],.023)
    box(solid,0x842f1c,.17,1.63,.387*s,.86,.54,.11).rotation.x=.29*s
    box(solid,0xe19946,.17,1.45,.46*s,.86,.055,.05)
    rock(solid,leather,.5,1.59,.41*s,.29,.26,.18)
  }
  rock(solid,leather,0,1.85,0,.61,.143,.479)
  bake(solid)
  const tail=group(body,1.02,1.59,0)
  beam(tail,leather,[0,0,0],[.64,-.42,0],.13,1.47)
  beam(tail,leather,[.59,-.39,0],[1.26,-.77,0],.18,.16)
  bake(tail)
  const legs=[]
  for(const s of [-1,1]) for(const f of [-1,1]){
    const hip=group(body,f*.7,1.35,s*.25)
    const knee=group(hip,0,-.655,0)
    beam(hip,coat,[0,0,0],[0,-.69,0],.213,.54,7)
    beam(knee,coat,[0,0,0],[0,-.51,0],.105,.69)
    beam(knee,f===1?leather:0xc79563,[0,-.48,0],[0,-.61,0],.093,1.18)
    rock(knee,boot,-.03,-.647,0,.137,.107,.116)
    legs.push({hip,knee,s,f})
  }
  shadow(root,.05,.024,0,4.4,1.83,.87)
  return phase=>{
    const jump=.105*Math.sin(phase)
    body.position.y=jump+.087
    body.rotation.z=.061*Math.cos(phase)
    tail.rotation.z=.26+.25*Math.sin(phase+.3)
    for(const {hip,knee,s,f} of legs){
      const a=phase+.59*s+f*1.06
      hip.rotation.z=Math.sin(a)*.75+.07*f
      knee.rotation.z=(f<0?1:-1)*(.13+.97*Math.max(0,Math.cos(a)))
    }
    return body.position.y
  }
}

function cowboy(parent,id) {
  const root=group(parent),torso=group(root)
  const coat=[0x30222a,0x663121,0x392827,0x3b4142][id]
  const hat=id===2?0xc58b42:0x26171a,scarf=id===3?0xe7a448:0xd3290e
  const skin=0xaf5930
  cyl(torso,coat,0,.37,0,.261,.78,7,1.17)
  rock(torso,coat,0,.69,0,.291,.205,.405)
  cyl(torso,leather,0,.088,0,.297,.14,9)
  rock(torso,skin,-.092,1.04,0,.232,.29,.211)
  rock(torso,leather,.009,1.073,0,.185,.257,.227)
  rock(torso,skin,-.307,1.04,0,.067,.059,.054)
  for(const s of [-1,1]){
    rock(torso,0x211518,-.25,1.089,s*.13,.046,.026,.037)
    beam(torso,leather,[-.28,.985,s*.035],[-.206,.973,s*.157],.037,.51)
  }
  cyl(torso,scarf,-.071,.87,0,.246,.197,9,1.05)
  const brim=group(torso,-.061,1.217,0)
  brim.rotation.z=-.106
  cyl(brim,hat,0,0,0,.485,.063,12).scale.z=.406
  cyl(brim,hat,0,.143,0,.265,.255,9,.84)
  cyl(brim,0x8c4e25,0,.077,0,.273,.072,9)
  if(id===3) rock(torso,0xffd66a,-.27,.64,.15,.058,.071,.058)
  bake(torso)
  const cloak=group(root,.159,.64,0)
  for(const s of [-1,1]){
    beam(cloak,coat,[0,0,s*.14],[.64,-.64,s*.24],.207,1.17,5)
    beam(cloak,coat,[.58,-.59,s*.24],[1.19,-.88,s*.336],.243,.135,4)
  }
  bake(cloak)
  const sash=group(root,.093,.88,0)
  beam(sash,scarf,[0,0,0],[.53,-.075,.07],.082,.77,4)
  beam(sash,scarf,[.5,-.075,.07],[1.009,.032,.16],.068,.15,4)
  bake(sash)
  const limbs=[]
  for(const s of [-1,1]) {
    const arm=group(root,0,.69,.288*s)
    beam(arm,coat,[0,0,0],[-.36,-.23,0],.112,.87)
    beam(arm,coat,[-.36,-.23,0],[-.745,-.206,-.103*s],.1,.81)
    rock(arm,skin,-.793,-.204,-.1*s,.099,.098,.092)
    bake(arm)
    const thigh=group(root,0,.02,.203*s)
    beam(thigh,0x32262a,[0,0,0],[0,-.49,0],.144,.85)
    const shin=group(thigh,0,-.49,0)
    beam(shin,boot,[0,0,0],[0,-.462,0],.122,.68)
    box(shin,boot,-.084,-.472,0,.325,.16,.19)
    bake(shin)
    limbs.push({arm,thigh,shin,s})
  }
  const prop=group(limbs[1].arm,-.846,-.169,-.091)
  box(prop,0x383440,-.109,.045,0,.412,.092,.089)
  box(prop,leather,.034,-.025,0,.093,.195,.092)
  return {root,update(t,stand,recoil=0,bend=0) {
    const climbing=stand*(1-smooth(27.5,28.5,t))
    prop.visible=stand>.95&&climbing<.1
    sash.rotation.z=-.134+.133*Math.sin(t*18)+.067*Math.cos(t*23)
    cloak.rotation.z=.32+.21*Math.sin(t*11+id)-stand*.54
    for(const {arm,thigh,shin,s} of limbs){
      const knee=bend+.38*climbing*(1+s*Math.sin(10*t))
      arm.rotation.z=stand*(-.32-recoil*(s>0?.23:0))+.04*Math.sin(t*13)-climbing*(.36+.44*s*Math.sin(9*t))
      thigh.rotation.x=-s*mix(.59,.18,stand)
      thigh.rotation.z=mix(-.83,s*.33,stand)-knee
      shin.rotation.z=mix(1.11,-.12,stand)+2*knee
    }
  }}
}

export const shots=[31.2,32.13,33.48,34.41,35.35,36.98,38.18,38.94]
export function cast(scene) {
  const riders=[0,1,2].map(id=>{
    const base=group(scene)
    return {base,gallop:horse(base,[0x80391f,0x3c2320,0xbb6734][id]),person:cowboy(scene,id)}
  })
  const guard=cowboy(scene,3)
  const muzzles=[new T.Vector3(),new T.Vector3()]
  return {riders,muzzles,update(t,poster,narrow){
    const mount=smooth(24.2,25.55,t),climb=smooth(26.35,28.28,t)
    const phase=t*12.16
    for(const [i,{base,gallop,person}] of riders.entries()){
      base.visible=person.root.visible=poster?i===0:(t>8&&t<46)
      if(!base.visible) continue
      const u=smooth(11,24.3,t-i*.56)
      const x=poster?3.85-narrow*2.15:mix(47+i*3,[16.55,20,24][i],u)+.36*Math.sin(1.57*t+i)+smooth(24,40,t)*(i?5:21)
      const z=poster?5.27-narrow*1.26:mix(8+i*1.17,[2.94,5.74,8.24][i],smooth(14,24.2,t))+.19*Math.sin(t*2+i)
      base.position.set(x,0,z)
      const size=poster ? .985-narrow*.09 : 1
      base.scale.setScalar(size)
      person.root.scale.setScalar(size)
      base.rotation.y=poster?-.45+narrow*.21:-.03-.13*Math.sin(u*PI)
      const bounce=gallop(poster?-.24:phase+i*1.7)
      const m=i?0:mount, c=i?0:climb
      const roofX=18.16+1.62*smooth(28,32,t)+.45*Math.sin(t*1.37)
      const recoil=Math.max(0,...shots.filter((_,k)=>k%2===0).map(v=>1-Math.abs(t-v-.046)*7))
      const duck=.3*smooth(32,32.3,t)*(1-smooth(32.4,33,t))+.31*smooth(36.85,37.1,t)*(1-smooth(37.6,38,t))
      person.root.position.set(mix(mix(x,16.51,m),roofX,smooth(.57,1,c)),
        mix(mix((1.91+bounce)*size,2.58,m),5.41-duck,c)+Math.sin(m*PI)*1.44+Math.sin(c*PI)*.73,
        mix(mix(z,.93,m),.32,c))
      person.root.rotation.set(.16*Math.sin(m*PI),base.rotation.y*(1-m)-PI*c,(poster ? .34 : .24)*(1-m)+.26*Math.sin(c*PI)+recoil*.103)
      person.update(t,m,recoil,2.4*duck*c)
      if(!i) muzzles[0].copy(person.root.position).add(new T.Vector3(1.12,.91,-.21))
    }
    const rise=smooth(25.2,27.7,t)
    const crouch=smooth(38.1,39,t)
    guard.root.visible=!poster&&t>25.2&&t<43
    guard.root.position.set(24.44-.65*smooth(29,34,t),2.71+2.65*rise-.4*crouch,mix(-1.68,-.33,rise))
    const recoil=Math.max(0,...shots.filter((_,k)=>k%2).map(v=>1-Math.abs(t-v-.046)*7))
    guard.root.rotation.z=.095-recoil*.15
    guard.update(t,1,recoil,.87*crouch)
    muzzles[1].copy(guard.root.position).add(new T.Vector3(-1.06,.77,.21))
  }}
}
