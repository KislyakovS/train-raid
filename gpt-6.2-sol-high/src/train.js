import * as T from 'three';
import { V, box, cylinder, hex, ball, mat, model, TAU, random } from './geometry.js';

const iron=mat('#221f20',{metalness:.27,roughness:.7}), ironEdge=mat('#4b423a',{metalness:.30}), black=mat('#181618'), silver=mat('#847061',{metalness:.4}), brass=mat('#bd884d',{metalness:.49,roughness:.55}), red=mat('#81382b'), darkRed=mat('#542b24'), soot=mat('#383134'), warm=mat('#f9ad55',{emissive:'#ff9d42',emissiveIntensity:2.1});
const timber=['#77503a','#8a5439','#9b6343','#83563d','#ad6b45','#7a4934'].map(x=>mat(x));
const cone=new T.CylinderGeometry(.76,1,1,10);
const cap=new T.SphereGeometry(1,12,6,0,TAU,0,Math.PI/2);
const discs=new T.CylinderGeometry(1,1,1,22);
const r90=Math.PI/2;

function headlight(engine){
  const size=128, canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');
  const color=ctx.createRadialGradient(64,64,1,64,64,64);color.addColorStop(0,'rgba(255,244,181,.86)');color.addColorStop(.21,'rgba(255,177,76,.43)');color.addColorStop(.45,'rgba(255,135,45,.12)');color.addColorStop(1,'rgba(255,135,45,0)');ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,blending:T.AdditiveBlending,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));sprite.position.set(.66,3.54,0);sprite.scale.set(3.1,3.1,1);engine.add(sprite);
}
function numberPlate(engine){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#755033';ctx.fillRect(0,0,128,64);ctx.fillStyle='#392821';ctx.fillRect(5,5,118,54);ctx.fillStyle='#edc391';ctx.font='bold 43px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('04',64,34);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const paint=new T.MeshBasicMaterial({map});
  for(const z of [-1.047,1.047]){const n=new T.Mesh(new T.PlaneGeometry(.72,.36),paint);n.position.set(-7.20,3.13,z);n.rotation.y=z>0?0:Math.PI;engine.add(n);}
}
function engineShape(){
  const m=model(),p=m.part;
  p(box,iron,-4.21,1.14,0,10.03,.46,2.38);p(box,red,-3.91,1.48,0,10.1,.16,2.76);p(box,iron,-4.05,1.59,0,9.82,.12,2.81);
  p(cylinder,iron,-3.41,2.64,0,1.21,6.65,1.21,0,0,r90);
  p(cylinder,black,-.17,2.64,0,1.26,.78,1.26,0,0,r90);
  p(discs,silver,.247,2.64,0,1.13,.061,1.13,0,0,r90);p(discs,iron,.294,2.64,0,1.066,.12,1.066,0,0,r90);
  p(discs,darkRed,.357,2.64,0,.57,.055,.57,0,0,r90);p(discs,brass,.395,2.64,0,.16,.07,.16,0,0,r90);
  for(let i=0;i<14;i++){const a=i*TAU/14;p(hex,silver,.368,2.64+Math.sin(a)*.991,Math.cos(a)*.991,.035,.035,.035,0,0,r90);}
  for(const x of [-5.82,-4.23,-2.62,-1.03])p(cylinder,ironEdge,x,2.64,0,1.224,.12,1.224,0,0,r90);
  p(cone,iron,-1.61,4.14,0,.43,.70,.43);p(cylinder,iron,-1.61,4.48,0,.46,.74,.46);p(cone,black,-1.61,4.85,0,.67,.40,.67,0,0,Math.PI);p(cylinder,ironEdge,-1.61,5.08,0,.68,.12,.68);p(cylinder,black,-1.61,5.148,0,.52,.014,.52);
  p(cap,iron,-3.65,3.69,0,.57,.60,.57);p(cylinder,brass,-3.65,3.93,0,.53,.19,.53);p(cap,iron,-5.22,3.77,0,.44,.43,.44);
  p(cone,brass,-4.54,4.14,0,.23,.26,.23);p(hex,ironEdge,-4.54,4.30,0,.12,.11,.12);
  p(box,darkRed,-7.40,2.74,0,2.36,2.27,2.04);p(box,black,-7.40,4.39,0,2.79,.19,2.49);p(box,iron,-7.40,4.51,0,2.59,.13,2.06);
  p(box,ironEdge,-7.40,1.73,0,2.65,.17,2.54);
  for(const z of [-1.043,1.043]){
    p(box,brass,-7.63,3.73,z,1.54,.71,.05);p(box,black,-7.63,3.73,z*1.03,1.37,.55,.054);
    p(box,timber[0],-7.94,3.72,z*1.065,.077,.55,.04);p(box,red,-6.36,3.64,z,.12,1.03,.07);
    m.link(hex,brass,V(-6.19,3.26,z*1.105),V(-.27,3.26,z*1.105),.043);
    for(const x of [-5.64,-3.85,-1.94])m.link(hex,ironEdge,V(x,3.21,z*1.105),V(x,3.18,z*.90),.036);
    m.link(hex,ironEdge,V(-6.37,2.20,z),V(-.28,1.89,z*1.18),.073);
  }
  p(box,red,.73,1.07,0,.26,.24,2.62);p(box,iron,.86,1.02,0,.25,.13,2.69);p(box,brass,2.25,.458,0,.15,.13,1.66);
  for(let i=-5;i<=5;i++){m.link(box,red,V(.82,1.03,i*.232),V(2.29,.43,i*.158),.106,.102);}
  m.link(box,darkRed,V(1.38,.788,-1.013),V(1.38,.788,1.013),.104,.13);
  p(box,ironEdge,.27,3.35,0,.69,.19,.74);p(cylinder,brass,.48,3.55,0,.325,.33,.325,0,0,r90);p(discs,warm,.658,3.55,0,.241,.043,.241,0,0,r90);p(cap,warm,.69,3.55,0,.16,.12,.16,0,0,-r90);
  const engine=m.done();headlight(engine);numberPlate(engine);return engine;
}

function wheelShape(r,big){
  const m=model(),p=m.part;
  p(cylinder,black,0,0,0,r,.217,r,r90);
  p(new T.TorusGeometry(r*.855,r*.079,4,22),big?red:ironEdge,0,0,.134,1,1,1);
  p(new T.TorusGeometry(r*.956,r*.036,4,22),silver,0,0,.112,1,1,1);
  p(discs,ironEdge,0,0,.134,r*.25,.095,r*.25,r90);
  p(hex,big?brass:silver,0,0,.19,r*.12,.063,r*.12,r90);
  for(let j=0;j<(big?10:6);j++){const a=j*TAU/(big?10:6);m.link(box,big?darkRed:ironEdge,V(Math.cos(a)*r*.21,Math.sin(a)*r*.21,.156),V(Math.cos(a)*r*.81,Math.sin(a)*r*.81,.156),r*.095,.079);}
  if(big)p(hex,silver,r*.32,0,.18,.095,.082,.095,r90);
  return m.done();
}
function wagonShape(kind){
  const tender=kind==='tender',size=tender?7.2:10.1,m=model(),p=m.part,rng=random(tender?12:19);
  p(box,iron,0,1.09,0,size,.44,2.49);p(box,ironEdge,0,1.34,0,size+.16,.17,2.8);
  for(const z of [-1,1]){
    p(box,darkRed,0,1.51,z*1.24,size+.04,.2,.26);
    if(tender){for(let j=0;j<7;j++)p(box,timber[(j+1)%6],0,1.69+j*.215,z*1.161,size-.22,.211,.16);}
    else for(let j=0;j<13;j++)p(box,timber[Math.floor(rng()*6)],0,1.7+j*.198,z*1.155,size-1.11,.195,.16);
    for(const x of tender?[-3.40,-1.17,1.17,3.40]:[-4.53,-3.07,-1.8,1.8,3.07,4.53]){
      p(box,tender?ironEdge:timber[0],x,tender?2.36:2.76,z*1.252,.132,tender?1.54:2.47,.115);
      if(!tender&&Math.abs(x)>2)p(box,ironEdge,x,1.69,z*1.315,.153,.28,.05);
    }
    if(!tender){
      p(box,timber[0],0,2.62,z*1.262,2.37,2.02,.105);
      for(let j=0;j<9;j++)p(box,timber[(j+3)%6],0,1.72+j*.218,z*1.327,2.12,.212,.064);
      for(const x of [-1.19,1.19])p(box,ironEdge,x,2.65,z*1.373,.082,2.06,.051);
      p(box,ironEdge,0,3.70,z*1.36,2.71,.092,.09);p(box,brass,.69,2.57,z*1.38,.23,.06,.073);
      for(const x of [-3.34,3.34]){p(box,timber[0],x,3.09,z*1.254,.96,.59,.096);p(box,black,x,3.09,z*1.309,.78,.42,.041);p(box,ironEdge,x,3.09,z*1.337,.044,.46,.048);}
    }
  }
  for(const x of [-1,1]){
    p(box,timber[1],x*(size*.5-.53),tender?2.3:2.76,0,.16,tender?1.48:2.50,2.32);
    p(box,iron,x*(size*.5+.35),1.02,0,.74,.22,.33);
    if(!tender){
      p(box,timber[3],x*(size*.5-.05),1.47,0,.95,.12,2.55);
      for(const z of [-1,1]){p(box,ironEdge,x*(size*.5+.28),1.95,z*1.21,.07,.94,.068);p(box,ironEdge,x*(size*.5-.08),2.40,z*1.21,.81,.068,.07);}
      const side=x<0?1:-1;
      for(let j=0;j<7;j++)p(box,ironEdge,x*(size*.5-.42),1.73+j*.36,side*.84,.12,.064,.43);
      p(box,ironEdge,x*(size*.5-.45),2.79,side*.63,.092,2.4,.062);p(box,ironEdge,x*(size*.5-.45),2.79,side*1.055,.092,2.4,.062);
    }
  }
  if(tender){
    p(box,ironEdge,0,3.17,0,size-.13,.15,2.48);p(box,black,0,3.27,0,size-.40,.13,2.08);
    for(let i=0;i<48;i++){const x=(rng()-.5)*(size-.52),z=(rng()-.5)*1.94;p(ball,i%3?black:soot,x,3.31+rng()*.16,z,.13+rng()*.25,.11+rng()*.22,.15+rng()*.20,rng(),rng(),rng());}
  }else{
    p(box,darkRed,0,4.048,0,size-.75,.12,2.68);
    for(let j=-3;j<=3;j++){const h=4.236-.039*j*j;p(box,red,0,h,j*.337,size-.8,.129,.367,-.16*j,0,0);}
    for(const x of [-4.08,4.08])p(box,ironEdge,x,4.14,0,.066,.059,2.44);
  }
  return m.done();
}

export function makeTrain(scene){
  const root=new T.Group();scene.add(root);const weights=[],wheels=[],rods=[];
  const engine=engineShape();root.add(engine);
  const wheelLarge=wheelShape(.985,true),wheelSmall=wheelShape(.592,false),wheelPilot=wheelShape(.50,false);
  function wheel(parent,type,x,y,z){const g=new T.Group();g.position.set(x,y,z);const copy=type.clone();copy.rotation.y=z<0?Math.PI:0;g.add(copy);parent.add(g);wheels.push([g,y-.31]);}
  for(const z of [-1.101,1.101]){
    for(const x of [-6.72,-4.66,-2.59])wheel(engine,wheelLarge,x,1.291,z);
    for(const x of [-.98,.49])wheel(engine,wheelPilot,x,.813,z*.887);
    const shaft=new T.Mesh(box,silver);shaft.position.set(-4.59,1.30,z*1.257);shaft.scale.set(4.40,.115,.10);shaft.castShadow=true;engine.add(shaft);rods.push(shaft);
  }
  const car= wagonShape('car');
  for(const [i,x] of [-12.29,-22.42,-33.16,-43.90,-54.64].entries()){
    const tender=i===0,w=tender?wagonShape('tender'):car.clone();w.position.x=x;root.add(w);weights.push(w);
    for(const z of [-1.025,1.025])for(const dx of tender?[-2.58,-1.78,1.78,2.58]:[-3.65,-2.75,2.75,3.65])wheel(w,wheelSmall,dx,.905,z);
  }
  return {root,update(x,t){root.position.x=x;for(const [w,r] of wheels)w.rotation.z=-x/r;const a=-x/.981;for(const rod of rods){rod.position.x=-4.60+.31*Math.cos(a);rod.position.y=1.30+.31*Math.sin(a);}engine.position.y=.021*Math.sin(t*21);weights.forEach((g,i)=>{g.position.y=.017*Math.sin(t*14+i*1.7);g.rotation.x=.007*Math.sin(t*8+i*2);});}};
}