import * as T from 'three';
import { V, box, ball, mat, matrix, linkMatrix, random, ease } from './geometry.js';
import { ground } from './desert.js';
import { hoofAt, SHOTS, shotData } from './actors.js';

export function makeEffects(scene,mobile,trainAt){
  const rng=random(6758),slots=mobile?118:245;
  const seeds=Array.from({length:521},()=>[rng(),rng(),rng(),rng()]);
  const sprites=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  const cloudPos=new T.InstancedBufferAttribute(new Float32Array(slots*3),3).setUsage(T.DynamicDrawUsage);
  const cloudInfo=new T.InstancedBufferAttribute(new Float32Array(slots*4),4).setUsage(T.DynamicDrawUsage);
  sprites.setAttribute('cloudPos',cloudPos);sprites.setAttribute('cloudInfo',cloudInfo);
  const cloudMat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{
    density:{value:scene.fog.density},haze:{value:scene.fog.color},charcoal:{value:new T.Color('#302b2a')},rust:{value:new T.Color('#c98353')},whiteSmoke:{value:new T.Color('#e8cdaf')},flash:{value:new T.Color('#ff9b37')}
  },vertexShader:`attribute vec3 cloudPos;attribute vec4 cloudInfo;
  varying vec2 uvp;varying vec3 meta;varying float distanceTo;
  void main(){
    uvp=position.xy;meta=cloudInfo.yzw;
    vec4 center=viewMatrix*vec4(cloudPos,1.);distanceTo=-center.z;
    float a=cloudInfo.w*6.283;
    vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*cloudInfo.x;
    gl_Position=projectionMatrix*(center+vec4(p,0.,0.));
  }`,fragmentShader:`varying vec2 uvp;varying vec3 meta;varying float distanceTo;
  uniform float density;uniform vec3 haze,charcoal,rust,whiteSmoke,flash;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){
    float r=length(uvp),n=noise(uvp*3.1+meta.z*13.)*.74+noise(uvp*7.+meta.z*8.)*.26;
    float a=(1.-smoothstep(.20,.94,r+(n-.55)*.32))*meta.x;
    vec3 col=meta.y<.5?charcoal:meta.y<1.5?rust:whiteSmoke;
    col*=.77+n*.46+uvp.y*.19;
    if(meta.y>2.5){a=(1.-smoothstep(.01,.92,r))*meta.x;col=mix(vec3(1.,.87,.53),flash,smoothstep(.03,.62,r));}
    float fog=1.-exp(-distanceTo*distanceTo*density*density);
    gl_FragColor=vec4(mix(col,haze,fog),a*(1.-fog*.72));
    #include <colorspace_fragment>
  }`});
  const clouds=new T.Mesh(sprites,cloudMat);clouds.frustumCulled=false;clouds.renderOrder=4;scene.add(clouds);
  const sparkMat=new T.MeshBasicMaterial({color:'#ffbb61',toneMapped:false});
  const sparks=new T.InstancedMesh(box,sparkMat,65);sparks.frustumCulled=false;scene.add(sparks);
  const shingle=new T.InstancedMesh(ball,mat('#734d37'),mobile?14:32);shingle.frustumCulled=false;shingle.receiveShadow=true;scene.add(shingle);
  const debris=Array.from({length:shingle.count},()=>[rng(),rng(),rng(),rng(),rng()]);
  const next=V(), previous=V(), cameraDir=V();
  const data=[];
  function cloud(x,y,z,s,a,type,seed){if(a>.005)data.push([x,y,z,s,a,type,seed]);}
  return {update(t,x,camera){
    cloudMat.uniforms.density.value=scene.fog.density;
    data.length=0;
    const step=mobile?.22:.115,last=Math.floor(t/step);
    for(let i=last-Math.ceil(6.3/step);i<=last;i++){
      const at=i*step, a=t-at, [r,j,k,f]=seeds[(i+521*2)%521], born=trainAt(at)-1.61;
      cloud(born+a*(1.9+r*.5),5.08+a*(1.36+r*.59)+k*.38*a,-a*(.31+j*.49)+(r-.5)*a*.54,.47+a*(.52+r*.17),(.73+r*.22)*(1-ease(.09,6.37,a)),0,f);
    }
    const interval=mobile?.19:.115, lastTrack=Math.floor(t/interval);
    for(let i=lastTrack-Math.ceil(2.5/interval);i<=lastTrack;i++){
      const at=i*interval,a=t-at,[r,j,k]=seeds[(i+521)%521], born=trainAt(at);
      cloud(born-5-r*43+a*.98,.1+a*.56,j<.45?-1.5-a*.38:1.75+a*.28,.39+a*.73,.43*(1-ease(.02,2.50,a)),1,k);
    }
    const pace=mobile?.235:.125, lastHoof=Math.floor(t/pace);
    for(let i=lastHoof-Math.ceil(2.2/pace);i<=lastHoof;i++){
      const at=i*pace;if(at<10.25||at>42.5)continue;
      const a=t-at;
      for(let j=0;j<3;j++){
        const [r,k,l,f]=seeds[(i*3+j)%521], [hx,hz]=hoofAt(j,at,trainAt(at));
        const drift=ease(37.8+j*.5,44,at), px=hx-drift*(29+j*6),pz=hz+drift*(18+j*5);
        cloud(px-.69+a*(.96+r*.39),ground(px,pz)+.17+a*(.51+l*.54),pz+(k-.55)*(.42+a*1.1),.29+a*(.64+r*.35),.53*(1-ease(.12,2.18,a)),1,f);
      }
    }
    if(t>41){const step=mobile?.16:.085;const end=Math.floor(Math.min(t,45.4)/step);for(let i=Math.ceil(41.8/step);i<=end;i++){
      const at=i*step,a=t-at;if(a>4.5)continue;const [r,j,k,f]=seeds[i%521],p=trainAt(at);
      cloud(p-1.6+a*(1.42+r),5.03+a*(2.15+j*.92),(k-.5)*(.31+a*1.32),.58+a*(1.12+r*.35),.73*(1-ease(.38,4.52,a)),2,f);
      if(!mobile||i%2===0)cloud(p+.5+a*.65,.62+a*.69,(r>.5?1:-1)*(1.23+a*1.15),.62+a*.84,.55*(1-ease(.24,3.8,a)),2,j);
    }}
    let n=0;
    for(const [idx,at] of SHOTS.entries()){
      const a=t-at;if(a<0||a>1.3)continue;
      const {muzzle,impact}=shotData(idx,x);
      if(a<.10)cloud(muzzle.x,muzzle.y,muzzle.z,.42+a*1.2,.98*(1-a*5),3,.25);
      cloud(muzzle.x+a*(idx%2===0?1:-1),muzzle.y+.185*a,muzzle.z+.51*a,.15+a*.42,.63*(1-ease(.05,1.3,a)),2,idx*.194);
      if(a<.77){
        for(let j=0;j<(mobile?11:21);j++){
          const [r,k,l,f]=seeds[idx*22+j],a2=a-.055;if(a2<0||a2>.22+r*.48||n>=65)continue;
          const dx=(k-.5)*8,dy=2.3+l*3.6,dz=.5+f*3.2;
          const pos=(p,w)=>p.set(impact.x+dx*w,impact.y+dy*w-w*w*8,impact.z+dz*w);
          pos(next,a2);pos(previous,Math.max(0,a2-.028-r*.031));
          sparks.setMatrixAt(n++,linkMatrix(previous,next,.018*(1-a2*.82)));
        }
      }
    }
    sparks.count=n;sparks.instanceMatrix.needsUpdate=true;
    camera.getWorldDirection(cameraDir);
    data.sort((a,b)=>(b[0]-a[0])*cameraDir.x+(b[1]-a[1])*cameraDir.y+(b[2]-a[2])*cameraDir.z);
    for(let i=0;i<Math.min(data.length,slots);i++){const [x,y,z,s,a,type,f]=data[i];cloudPos.setXYZ(i,x,y,z);cloudInfo.setXYZW(i,s,a,type,f);}
    sprites.instanceCount=Math.min(data.length,slots);cloudPos.needsUpdate=true;cloudInfo.needsUpdate=true;
    for(const [i,[r,k,l,f,j]] of debris.entries()){
      const px=9.9-r*12,pz=(2.0+k*1.7)*(l<.27?-1:1),v=.04+f*.08;
      const jolt=Math.max(.10,1-Math.abs(x-px)/38)*(t<10?1:0);
      shingle.setMatrixAt(i,matrix(px,ground(px,pz)+v+(Math.abs(pz)<2.6?.16:0)+jolt*.125*Math.pow(Math.max(0,Math.sin(t*37+i*1.11)),4),pz,v,v*.68,v*.87,j+i,j*t*.4,0));
    }
    shingle.instanceMatrix.needsUpdate=true;
  }};
}