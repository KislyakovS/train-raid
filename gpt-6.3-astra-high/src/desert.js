import * as T from 'three'
import {PI,TAU,group,box,rock,cyl,beam,stone,gem,bake,mesh,put,instances,random,mod} from './shapes.js'

function sky(scene) {
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{portrait:{value:0}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 ray;
      uniform float portrait;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.37,43.32)))*4982.19);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec3 sun=normalize(mix(vec3(.604,.177,-1.),vec3(1.19,.44,-1.),portrait));
        float r=distance(d,sun);
        vec3 c=mix(vec3(1.,.705,.376),vec3(.994,.459,.221),smoothstep(.0,.32,h));
        c=mix(c,vec3(.335,.234,.33),smoothstep(.23,.82,h));
        vec2 uv=vec2(atan(d.x,-d.z)*3.1,h*57.);
        float cloud=noise(uv)+.32*noise(uv*2.7)+.15*noise(uv*5.);
        c=mix(c,vec3(1.,.78,.53),.36*smoothstep(.82,.88,cloud)*smoothstep(.02,.23,h));
        c+=vec3(.15,.26,.115)*exp(-r*3.1)+vec3(.32,.23,.17)*exp(-r*9.);
        c=mix(c,vec3(1.,1.,.818),1.-smoothstep(.072+.025*portrait,.074+.025*portrait,r));
        gl_FragColor=vec4(c,1.);
      }
    `
  })
  const dome = new T.Mesh(new T.SphereGeometry(325,48,32),mat)
  dome.renderOrder=-5
  scene.add(dome)
  return dome
}

function butte(seed,far=false){
  const rng=random(seed),pos=[],cols=[], color=new T.Color()
  function triangle(a,b,c,shade,light) {
    pos.push(...a,...b,...c)
    color.set(shade).multiplyScalar(light)
    for(let i=0;i<3;i++) cols.push(color.r,color.g,color.b)
  }
  function spire(x,z,w,h,d){
    const n=9+Math.floor(rng()*6)
    const points=Array.from({length:n},(_,i)=>{
      const a=i*TAU/n
      return [Math.sin(a)*(.84+rng()*.29),Math.cos(a)*(.85+rng()*.28),rng()*.024]
    })
    let last
    for (const [y,r,col] of [
      [-.11,1.8,0x793222],[.17,1.36,0xb3542d],[.31,1,0x9b3b20],[.38,.94,0x83311f],
      [.4,.87,0xcb5830],[.73,.8,0xaa4325],[.77,.84,0x93321f],[.92,.8,0xb24724],
      [.955,.73,0xde6630],[1,.7,0xae4323]
    ]) {
      const row=points.map(([u,v,f])=>[x+u*w*(r+rng()*.054),h*(y+f),z+v*d*(r+rng()*.054)])
      for(let i=0;last&&i<n;i++){
        const j=(i+1)%n, a=last[i],b=last[j],c=row[j],e=row[i]
        const shade=.48+.51*Math.max(0,Math.sin(i*TAU/n-1))+.19*rng()
        triangle(a,b,c,col,shade)
        triangle(a,c,e,col,shade*.94)
        if(y===1) triangle(e,c,[x,h,z],0xf88942,1)
      }
      last=row
    }
  }
  spire(0,0,.7,1,.76)
  for(const s of [-1,1]){
    spire(.55*s,.03,.33,.62+rng()*.37,.55)
    spire(.87*s,-.2,.23,.22+rng()*.44,.44)
  }
  for(let i=0;i<7;i++) spire(rng()*1.7-.85,.58,.09+rng()*.19,.22+rng()*.72,.24)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  const obj=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  if(far) obj.material.color.setRGB(.73,.65,.71)
  return obj
}

function cactus(kind) {
  const p=group(null), c=kind?0x535730:0x435432,light=0x748042
  cyl(p,c,0,1.41,0,.209,2.84,8,.84)
  rock(p,light,0,2.8,0,.187,.2,.187)
  for(const s of [-1,1]){
    const y=s===1?1.39:.93
    const a=kind&&s===1?.79:.53
    beam(p,c,[0,y,0],[.35*s,y+.04,0],.144)
    beam(p,c,[.35*s,y+.04,0],[.53*s,y+.23,0],.144)
    cyl(p,c,.53*s,y+.23+a*.5,0,.139,a,7,.89)
    rock(p,light,.53*s,y+.23+a,0,.129,.15,.129)
  }
  for(let i=0;i<7;i++){
    const a=i*TAU/7
    beam(p,light,[0,.12,0],[Math.cos(a)*.38,.54,Math.sin(a)*.38],.054,.05,4)
  }
  return bake(p).geometry
}
function yucca(seed) {
  const p=group(null),rng=random(seed)
  for(let i=0;i<23;i++){
    const a=rng()*TAU,r=.19+rng()*.71
    beam(p,[0xab7327,0x785121,0xd39838,0x655124][i%4],[0,-.04,0],
      [Math.cos(a)*r,1-r*.82+rng()*.27,Math.sin(a)*r],.068+rng()*.045,.015,3)
  }
  return bake(p).geometry
}

function track(parent,mobile) {
  const ballast=group(parent)
  for(const s of [-1,1]) {
    const z=1.023*s
    box(ballast,0x47312b,0,.174,z,412,.171,.09)
    box(ballast,0x89654c,0,.25,z,412,.071,.151)
    box(ballast,0x503b30,0,.124,z,412,.035,.23)
  }
  box(ballast,0x75402d,0,-.025,0,414,.09,3.8)
  bake(ballast,false)
  const sleeper=group(null)
  box(sleeper,0x623620,0,.056,0,.305,.132,3.11)
  for(const z of [-1.17,-.87,.87,1.17]) box(sleeper,0x352623,0,.145,z,.12,.067,.088)
  const ties=instances(parent,bake(sleeper).geometry,480,false)
  const rng=random(519)
  for(let i=0;i<480;i++){
    const v=.65+rng()*.47
    put(ties,i,(i-240)*.8,0,0,1,1,1,0,.015*rng(),0,new T.Color(v,v,v))
  }
  const stones=instances(parent,gem,mobile?670:1800,false,new T.MeshLambertMaterial())
  for(let i=0;i<stones.count;i++){
    const r=.028+rng()**2*.145
    put(stones,i,rng()*48-24,.018,(rng()-.5)*5.5,r*1.6,r*.67,r,rng(),rng(),rng(),[0x985230,0x8c5c43,0x5b3931,0xb5794f][i%4])
  }
  return (d,focus)=>{
    ties.position.x=mod(d,.8)
    stones.position.x=mod(d-focus+24,48)-24+focus
  }
}

function terrain(scene,mobile){
  const rng=random(818)
  const obj=group(scene)
  // Two identical half-periods, with the wrap well outside the action.
  const length=160
  function scatter(g,count,place,cast,hasColors=true){
    const inst=instances(obj,g,count*2,cast,hasColors?undefined:new T.MeshLambertMaterial())
    for(let i=0;i<count;i++){
      const values=place(i)
      put(inst,i,...values)
      values[0]+=length
      put(inst,count+i,...values)
    }
  }
  const side=()=>rng()>.5?1:-1
  const spread=()=>rng()*length-length
  scatter(stone,mobile?420:910,()=>{
    const r=.055+rng()**4*.54, z=(2.51+rng()**1.72*32)*side()
    return [spread(),-.035,z,r*1.51,r*.75,r,rng(),rng(),rng(),[0xbc6034,0xab4c29,0x97432c,0xd97b3d][Math.floor(rng()*4)]]
  },true,false)
  for(let j=0;j<2;j++) {
    scatter(cactus(j),18,()=>{
      const s=.45+rng()*.84
      return [spread(),-.08,side()*(10+rng()*32),s,s,s,0,(rng()-.5)*1.6]
    },true)
    scatter(yucca(j*71+4),mobile?39:83,()=>{
      const s=.26+rng()**2*.85
      return [spread(),-.04,side()*(3.25+rng()**1.7*23),s,s,s,0,rng()*5]
    },true)
  }
  scatter(gem,230,()=>{
    const s=.55+rng()**2*4.9
    return [spread(),-.013,side()*(2.2+rng()*41),s,.033,s*.45,0,rng()*.32,0,
      rng()>.48?0xc36a35:0xe38945]
  },false,false)
  const pole=group(null)
  cyl(pole,0x4b2a1c,0,3.63,0,.141,7.36,8,.64)
  for (const y of [6.15,6.83]){
    box(pole,0x48251b,0,y,0,.17,.138,2.11)
    for(const z of [-.89,-.42,.42,.89]) cyl(pole,0x342729,0,y+.15,z,.069,.29,6)
  }
  for(const s of [-1,1]) {
    beam(pole,0x432517,[0,5.51,0],[0,6.22,s*.8],.05)
  }
  const ends=instances(scene,bake(pole.clone()).geometry,2,true)
  put(ends,0,-13,0,-7.1,1,1,1)
  put(ends,1,-365,0,-7.1,1,1,1)
  for(const s of [-1,1]){
    let prev=[0,7.05,.89*s]
    for(let j=1;j<=12;j++){
      const tip=[32*j/12,7.05-1.6*Math.sin(j/12*PI),.89*s]
      beam(pole,0x38222a,prev,tip,.021,1,4)
      prev=tip
    }
  }
  // Leave an open stretch of track where the sun breaks through.
  const posts=bake(pole).geometry
  const lines=instances(scene,posts,20,true)
  const locations=[]
  for(let i=-19;i<=4;i++) if(i!==-1&&!(i>=-12&&i<=-10))locations.push(i*32+19)
  for(const [i,x] of locations.entries())put(lines,i,x,0,-7.1,1,1,1)
  const specials=group(scene)
  mesh(specials,cactus(1),new T.MeshLambertMaterial({vertexColors:true}),-1.9,0,-4.75,1.12,1.04,1.12)
  for(const [x,z,r] of [[-1.42,-4.41,.84],[-2.2,-4.11,1.13],[-6.3,3.1,.66],[1,8.5,.8],[5.3,9.3,.96]]) {
    mesh(specials,yucca(92),new T.MeshLambertMaterial({vertexColors:true}),x,0,z,r,r,r)
    rock(specials,0x9c4220,x-.25,.02,z+.23,r*.58,r*.49,r*.73)
  }
  const floor=new T.Mesh(new T.PlaneGeometry(620,560),new T.MeshLambertMaterial({color:0xd7793d}))
  floor.rotation.x=-PI/2; floor.position.y=-.018;floor.receiveShadow=true
  scene.add(floor)
  return (d,focus)=>{
    obj.position.x=mod(d-focus+80,length)-80+focus
    lines.position.x=ends.position.x=d
    specials.position.x=d
    specials.visible=d<110
  }
}

export function desert(scene,mobile) {
  const dome=sky(scene)
  const sun=new T.DirectionalLight(0xffda92,3.3)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(mobile?1024:2048)
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:21,bottom:-21,near:1,far:113})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.023
  sun.shadow.bias=-.00018
  scene.add(sun,sun.target,new T.HemisphereLight(0xffe5d6,0xffab7a,1.1))
  const fill=new T.DirectionalLight(0xffcf9a,1.08)
  fill.position.set(-6,4,2)
  scene.add(fill)
  const scenery=terrain(scene,mobile), rails=track(scene,mobile)
  const mesas=[],rng=random(61)
  const variants=Array.from({length:6},(_,i)=>butte(183*i+3,i>3))
  function add(x,z,w,h,d,id,period=370) {
    const m=variants[id].clone()
    m.position.set(x,-.34,z)
    m.scale.set(w,h,d)
    scene.add(m)
    mesas.push({m,x,period})
    return m
  }
  for(let j=0;j<46;j++){
    const x=(j%23)*17-190
    const far=add(x,(j<23?-1:1)*(83+rng()*42),14+rng()*27,7+rng()**2*23,14,j%2+4,391)
    if(j<23&&x>-16&&x<133)far.scale.y*=.29
  }
  for (const s of [-1,1]){
    for(let i=0;i<9;i++){
      const x=-174+i*41
      if(s<0&&x>-34&&x<80)continue
      add(x,s*(42+rng()*33),6+rng()*18,6+rng()*21,12,i%4)
    }
  }
  add(-4,-31,10,14.4,8,1)
  add(8.7,-32,3.54,10.31,4,2)
  add(16,-41,3.21,6.86,5,0)
  add(38,-54,5.51,7.44,6,3)
  add(52,-50,10,11,8,0)
  add(62,-36,7,19,6,3)
  add(63,-20,16,7,9,2)
  // Outcrop the riders pass, and the narrows at the end of the run.
  add(-60,12.6,5.1,6.6,2.6,2,1000)
  add(-66,13,3.8,4,2.6,1,1000)
  for (const s of [-1,1]) for(let i=0;i<5;i++){
    add(-519-i*22+s*4,s*(21+rng()*4),14+rng()*10,20+rng()*16,11, i%4,1800)
  }
  const birds=group(scene)
  for(let i=0;i<9;i++) {
    const x=rng()*12,y=7+rng()*3.8,z=rng()*4
    for(const s of [-1,1]){
      beam(birds,0x512723,[x,y,z],[x+s*.2,y+.136,z],.05,.45,3)
      beam(birds,0x512723,[x+s*.2,y+.136,z],[x+s*.45,y+.15,z],.033,.02,3)
    }
  }
  bake(birds,false)
  return (d,cam,focus)=>{
    dome.material.uniforms.portrait.value=Math.min(1,Math.max(0,(1.24-cam.aspect)/.78))
    dome.position.copy(cam.position)
    sun.target.position.set(focus,0,0)
    sun.position.set(focus+18,17,-42)
    rails(d,focus);scenery(d,focus)
    for(const {m,x,period} of mesas) {
      m.position.x=mod(x+d+period/2,period)-period/2
      m.visible=Math.abs(m.position.x-cam.position.x)<210
    }
    birds.position.set(d*.84+12,1+Math.sin(d*.015),-30)
  }
}
