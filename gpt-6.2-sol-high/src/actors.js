import * as T from 'three';
import { V, box, hex, ball, pebble, mat, model, TAU, random, lerp, ease } from './geometry.js';
import { ground } from './desert.js';
const dark=mat('#231c19'), denim=mat('#383537'), skin=mat('#b97e57'), tan=mat('#9a613d'), hair=mat('#292020'), hooves=mat('#302520');
const coats=['#3c2923','#79513b','#434442','#3d322b'].map(c=>mat(c,{side:T.DoubleSide}));
const scarves=['#b94c38','#dbad70','#a1714c','#79564c'].map(c=>mat(c));
const furs=['#8c4a31','#5c463e','#b18055'].map(c=>mat(c));
const manes=['#38241d','#2d2726','#503322'].map(c=>mat(c));
function human(i,mounted){
  const coat=coats[i],root=new T.Group(),torso=model(),t=torso.part;
  t(pebble,coat,0,.37,0,.24,.45,.315,0,0,.04);t(box,tan,-.007,.14,0,.39,.09,.478);t(box,denim,.033,.39,0,.32,.38,.246);
  t(hex,scarves[i],.046,.70,0,.128,.18,.142);t(ball,scarves[i],-.11,.63,.079,.13,.06,.10);
  t(pebble,skin,.068,.88,0,.143,.193,.137,0,0,-.05);t(ball,hair,-.020,.85,0,.126,.133,.137);t(ball,skin,.187,.873,0,.059,.044,.036);
  t(hex,i===1?tan:dark,.031,1.005,0,.333,.053,.304,0,Math.PI*.14,-.098);
  t(pebble,i===1?tan:coat,.023,1.107,0,.197,.153,.176,0,.24,-.098);t(hex,tan,.029,1.044,0,.188,.034,.177,0,0,-.09);
  const top=torso.done();root.add(top);
  const limbs=[], arms=[]; let prop;
  for(const z of [-1,1]){
    const calf=model(),arm=model();
    const a=mounted?V(.07,-.005,z*.18):V(0,0,z*.17), b=mounted?V(.24,-.32,z*.383):V(.025,-.38,z*.17), c=mounted?V(.06,-.66,z*.39):V(-.036,-.74,z*.16);
    calf.link(hex,denim,a,b,.111);calf.link(hex,coat,b,c,.09);calf.part(pebble,dark,c.x+.061,c.y,c.z,.163,.083,.086);const g=calf.done();root.add(g);limbs.push(g);
    const shoulder=V(.018,.58,z*.232),p0=V(),p1=V(.122,-.21,z*.041),p2=V(.407,-.16,-z*.018);
    arm.link(hex,coat,p0,p1,.108);arm.link(hex,coat,p1,p2,.081);arm.part(pebble,skin,p2.x,p2.y,p2.z,.088,.071,.068);
    const g2=arm.done();g2.position.copy(shoulder);top.add(g2);arms.push(g2);
    if(!mounted&&z===1){prop=new T.Mesh(box,dark);prop.position.set(p2.x+.092,p2.y+.029,p2.z);prop.scale.set(.175,.057,.063);g2.add(prop);}
  }
  const tailGeo=new T.BufferGeometry();const p=new Float32Array(2*5*3);tailGeo.setAttribute('position',new T.BufferAttribute(p,3));tailGeo.setIndex([0,2,1,1,2,3,2,4,3,3,4,5,4,6,5,5,6,7,6,8,7,7,8,9]);
  const flap=new T.Mesh(tailGeo,coat);flap.castShadow=true;flap.frustumCulled=false;top.add(flap);
  function update(t,stride,action=0,grab=0){
    top.rotation.z=-.064-.17*stride-.27*action;top.position.y=.024*Math.sin(t*16+i);
    arms.forEach((g,j)=>{g.rotation.z=mounted?.046*Math.sin(t*13+j):action*.39+grab*(1.12+(j?1:-1)*.52*Math.sin(t*11));g.rotation.y=grab*(j?1:-1)*.30;});
    if(prop)prop.visible=grab<.12;
    if(!mounted)limbs.forEach((g,j)=>{g.rotation.z=(j?1:-1)*stride*.62-grab*.30;g.rotation.x=(j?1:-1)*action*.13;});
    for(let j=0;j<5;j++)for(let k=0;k<2;k++){const s=j/4,z=k?1:-1;const l=(j*2+k)*3;p[l]=-.17-s*(.47+stride*.44);p[l+1]=.41-s*(.5-stride*.26)+s*Math.sin(t*13+i+j*.73)*.106;p[l+2]=z*(.232+s*.16)+s*Math.sin(t*9+j)*.082;}
    tailGeo.attributes.position.needsUpdate=true;tailGeo.computeVertexNormals();
  }
  return {root,update};
}
function horse(i){
  const root=new T.Group(),body=model(),fur=furs[i],mane=manes[i],p=body.part;
  p(pebble,fur,-.12,1.40,0,.83,.45,.346,0,0,.03);p(pebble,fur,-.69,1.43,0,.38,.39,.322);
  p(pebble,fur,.43,1.44,0,.37,.45,.313);p(pebble,mane,-.09,1.74,0,.44,.112,.361);
  p(box,tan,-.12,1.83,0,.49,.11,.44);p(pebble,scarves[i],-.19,1.72,.32,.35,.127,.046);p(pebble,scarves[i],-.19,1.72,-.32,.35,.127,.046);
  const sway=body.done();root.add(sway);
  const neck=model();neck.link(pebble,fur,V(-.01,-.04,0),V(.43,.64,0),.37,.245);neck.link(pebble,mane,V(-.16,.19,0),V(.27,.76,0),.09,.124);
  neck.part(pebble,fur,.55,.69,0,.31,.23,.197,0,0,-.57);neck.part(pebble,mane,.78,.52,0,.21,.122,.151,0,0,-.44);
  neck.part(ball,fur,.42,.91,.096,.073,.178,.057,0,0,.13);neck.part(ball,fur,.41,.92,-.10,.067,.165,.053,0,0,.19);
  for(const z of [-1,1]){neck.part(ball,dark,.587,.722,z*.157,.043,.041,.039);neck.part(box,tan,.687,.64,z*.155,.228,.045,.023,0,0,-.67);}
  const head=neck.done();head.position.set(.35,1.52,0);sway.add(head);
  const tail=model();tail.link(pebble,mane,V(0,0,0),V(-.48,-.17,0),.096);tail.link(pebble,mane,V(-.26,-.12,0),V(-.83,-.33,0),.113);const tailGroup=tail.done();tailGroup.position.set(-.83,1.565,0);sway.add(tailGroup);
  const legs=[];
  for(const x of [-.65,.43])for(const z of [-.225,.225]){
    const pivot=new T.Group();pivot.position.set(x,1.33,z);sway.add(pivot);
    const upper=model();upper.link(pebble,fur,V(0,.134,0),V(x>0?.006:-.13,-.54,0),x>0?.12:.17,.109);pivot.add(upper.done());
    const knee=new T.Group();knee.position.set(x>0?.006:-.13,-.52,0);pivot.add(knee);
    const lower=model();lower.link(hex,fur,V(0,.03,0),V(.05,-.65,0),.064);lower.part(pebble,hooves,.091,-.685,0,.138,.101,.078);knee.add(lower.done());legs.push([pivot,knee]);
  }
  const cowboy=human(i,true);cowboy.root.position.set(-.09,1.96,0);sway.add(cowboy.root);
  return {root,cowboy,update(t){const a=t*14+i*1.6;sway.position.y=.057+.13*Math.cos(a*2);sway.rotation.z=.065*Math.sin(a);head.rotation.z=.072*Math.cos(a+.6);tailGroup.rotation.z=.16*Math.sin(a);tailGroup.rotation.y=.23*Math.cos(a*.51);legs.forEach(([g,k],j)=>{const a2=a+(j>>1)*2.1+(j%2)*.7;g.rotation.z=.62*Math.sin(a2);k.rotation.z=(j<2?1:-1)*(.13+.69*Math.pow(Math.max(0,Math.cos(a2)),2));});cowboy.update(t,1);}};
}

const chaseX=(i,t)=>[-21.55,-27.9,-32.2][i]+(1-ease(10.4,26.8,t))*(-29-i*1.45);
const chaseZ=(i,t)=>[3.0,5.25,8.52][i]+(1-ease(10.5,20.0+i*.6,t))*(12.5+i*3.25)+Math.sin(t*1.6+i)*.26;
export const hoofAt=(i,t,front)=>[front+chaseX(i,t),chaseZ(i,t)];
export const SHOTS=[32.25,33.42,34.26,35.65,36.32];
export function shotData(idx,front){return {muzzle:V(front+(idx%2===0?-22.75:-18.18),5.31,idx%2===0?.35:.44),impact:V(front+(idx%2===0?-18.1:-24.4),4.19,1.19)};}
export function makeActors(scene){
  const herd=[0,1,2].map(i=>horse(i));herd.forEach(h=>scene.add(h.root));
  const jumper=human(0,false),guard=human(3,false);scene.add(jumper.root,guard.root);
  return {update(t,front){
    herd.forEach((h,i)=>{const [x,z]=hoofAt(i,t,front);const drift=ease(37.8+i*.5,44,t);const px=x-drift*(29+i*6),pz=z+drift*(18+i*5);h.root.visible=t>9.75&&t<44;h.root.position.set(px,ground(px,pz),pz);h.root.rotation.y=.28*(1-ease(14,22,t))-.40*drift;h.cowboy.root.visible=i!==0||t<27.15;h.update(t);});
    jumper.root.visible=t>=27.15&&t<45;guard.root.visible=t>=30.85&&t<44;
    if(t>=27.15&&t<45){
      const jump=ease(27.15,28.27,t),climb=ease(28.55,30.77,t),run=ease(30.8,32.0,t);
      const [x,z]=hoofAt(0,t,front);const y=lerp(ground(x,z)+1.96,2.22,jump)+Math.sin(jump*Math.PI)*1.03;
      jumper.root.position.set(lerp(x,front-27.12,jump)+climb*.89+run*2.9,y+climb*2.74,lerp(z,1.1,jump)-climb*.73);
      jumper.root.rotation.y=lerp(1.37,0,ease(29.95,30.77,t))+ease(37.3,38.2,t)*.68;
      const recoil=SHOTS.reduce((v,s,i)=>i%2===0?Math.max(v,Math.max(0,1-Math.abs(t-s)/.14)):v,0);
      jumper.update(t,Math.sin(t*(climb<1?17:13))*(climb<1?.75:run<1?.49:.08),recoil,1-ease(30.35,31.0,t));
    }
    if(t>=30.85&&t<44){
      const exit=ease(36.8,37.4,t);guard.root.position.set(front-17.71+exit*.65,4.96-exit*.51,.42-exit*1.05);guard.root.rotation.y=Math.PI+exit*.76;
      guard.update(t,.09,SHOTS.reduce((v,s,i)=>i%2?Math.max(v,Math.max(0,1-Math.abs(t-s)/.14)):v,0)+exit*.5);
    }
  }};
}

export function makeTumbleweed(scene){
  const rng=random(9145),m=model(),wood=[mat('#8b603a'),mat('#be8650'),mat('#67472d'),mat('#d6a86d')];
  for(let i=0;i<34;i++){
    const a=rng()*TAU,y=rng()*2-1,w=Math.sqrt(1-y*y),v=V(Math.cos(a)*w,y,Math.sin(a)*w),offset=V(rng()-.5,rng()-.5,rng()-.5);
    let last=offset.clone().multiplyScalar(.22);
    for(let j=1;j<=6;j++){
      const b=j/6,point=v.clone().multiplyScalar(.79*b).addScaledVector(offset,Math.sin(b*2.9)*.54).add(V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(.1));
      m.link(hex,wood[(i+j)%4],last,point,.021-j*.002);if(j>2&&rng()>.39){const twig=point.clone().addScaledVector(offset,.36).addScaledVector(v,.08);m.link(hex,wood[i%4],point,twig,.011);}
      last=point;
    }
  }
  const ball=m.done();scene.add(ball);
  return {update(local,baseX,end=false){
    ball.visible=local>=0&&local<8.5;if(!ball.visible)return;
    const z=(end?5.4:4.5)-local*2.18+.46*Math.sin(local*2.6),x=baseX+local*(end?1.55:-1.21)+.53*Math.sin(local*2.1);
    const pop=.50*Math.pow(Math.max(0,Math.sin(local*6.2)),3)+.26*Math.pow(Math.max(0,Math.sin((local-.22)*11)),6);
    const y=ground(x,z)+.69+pop+(Math.abs(z)<2? .21:0);ball.position.set(x,y,z);ball.rotation.set(-local*3.41,local*.81+Math.sin(local*3)*.28,local*1.71+Math.sin(local*1.9)*.26);ball.scale.setScalar(end?.86:1.04);
  }};
}