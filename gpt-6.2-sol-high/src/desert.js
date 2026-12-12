import * as T from 'three';
import { V, mat, box, ball, pebble, hex, matrix, linkMatrix, instances, random, TAU, ease } from './geometry.js';

export const sunDir=V(-.965,.185,.125).normalize();
const stonePalette=['#b96b46','#ab5437','#c17b51','#92442f','#a4593e','#d69564','#884633'];
const terrainPalette=['#a7684b','#ac704f','#b67a55','#ad704e','#b17450','#a66a48'].map(c=>new T.Color(c));
export function ground(x,z){const edge=ease(4.5,17,Math.abs(z));return -.27 + edge*(.34*Math.sin(x*.17+z*.48)+.48*Math.sin(x*.074-z*.22)+.73*Math.sin(z*.09-x*.017));}

export function makeSky(scene){
  const sky=new T.Mesh(new T.SphereGeometry(640,28,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,
    uniforms:{sun:{value:sunDir},horizon:{value:new T.Color('#efb281')},upper:{value:new T.Color('#6d7575')},gold:{value:new T.Color('#f5ae73')},disc:{value:new T.Color('#ffdfa4')},cloud:{value:new T.Color('#9c6655')}},
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;
      uniform vec3 sun, horizon, upper, gold, disc, cloud;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 d=normalize(direction);
        float a=length(d-sun), h=max(d.y,0.);
        vec3 c=mix(horizon,upper,smoothstep(-.018,.69,h));
        c=mix(c,gold,exp(-a*3.1)*.84);
        c+=vec3(.20,.089,.030)*exp(-a*8.6);
        float u=atan(d.z,-d.x), v=atan(-d.z,d.x)+3.141593;
        vec2 p=vec2(u*5.5,d.y*39.+sin(u*3.)*.8);
        vec2 q=vec2(v*5.5,d.y*39.+sin(v*3.)*.8);
        float n=noise(p)*.65+noise(p*2.08+4.)*.25+noise(p*4.4)*.1;
        if(d.x>.45) n=mix(n,noise(q)*.65+noise(q*2.08+4.)*.25+noise(q*4.4)*.1,smoothstep(.45,.88,d.x));
        float bands=smoothstep(.53,.73,n)*smoothstep(.028,.12,h)*(1.-smoothstep(.31,.59,h));
        c=mix(c,mix(cloud,gold,exp(-a*4.)*.6),bands*.50);
        c=mix(c,disc,1.-smoothstep(.074,.077,a));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky);return sky;
}

function terrain(scene,rng){
  const verts=[],colors=[];
  function surface(x0,x1,z0,z1,dx,dz){
    const nx=Math.ceil((x1-x0)/dx),nz=Math.ceil((z1-z0)/dz), grid=[];
    for(let i=0;i<=nx;i++){
      grid[i]=[];
      for(let j=0;j<=nz;j++){
        const x=x0+(x1-x0)*i/nx+(i&&i<nx?(rng()-.5)*dx*.68:0),z=z0+(z1-z0)*j/nz+(j&&j<nz?(rng()-.5)*dz*.72:0);
        grid[i][j]=[x,ground(x,z),z];
      }
    }
    function face(a,b,c){const col=terrainPalette[Math.floor(rng()*terrainPalette.length)].clone().multiplyScalar(.96+rng()*.08);verts.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);}
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
      if(rng()<.5){face(a,d,b);face(b,d,c);}else{face(a,d,c);face(a,c,b);}
    }
  }
  surface(-260,930,-4.8,4.8,2.1,1.6);
  surface(-260,930,4.8,200,2.1,4.1);
  surface(-260,930,-200,-4.8,2.1,4.1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat('#fff',{vertexColors:true}));mesh.receiveShadow=true;scene.add(mesh);
}

function rails(scene,rng,mobile){
  const min=-240,max=901,length=max-min,x=(max+min)/2;
  const bedVerts=[],bedColors=[];
  const c0=new T.Color('#775140'),c1=new T.Color('#8a5a43'),c2=new T.Color('#a36646');
  function row(x){return [[x,-.278,-2.62-rng()*.22],[x,.015,-1.69-rng()*.15],[x,.019,1.69+rng()*.15],[x,-.278,2.62+rng()*.22]];}
  let a=row(min);
  for(let px=min+1.4;px<=max;px+=1.4){const b=row(px);for(let j=0;j<3;j++)for(const p of [[a[j],a[j+1],b[j]],[b[j],a[j+1],b[j+1]]]){bedVerts.push(...p[0],...p[1],...p[2]);const c=(j===1?c0:j===2?c1:c2).clone().multiplyScalar(.92+rng()*.18);for(let k=0;k<3;k++)bedColors.push(c.r,c.g,c.b);}a=b;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(bedVerts,3));g.setAttribute('color',new T.Float32BufferAttribute(bedColors,3));g.computeVertexNormals();const bed=new T.Mesh(g,mat('#fff',{vertexColors:true}));scene.add(bed);bed.receiveShadow=true;
  for(const z of [-1.025,1.025]){
    const layers=[[.271,.09,.118,'#ac8c75'],[.205,.09,.060,'#594640'],[.150,.045,.148,'#61463b']];
    for(const [y,h,w,c] of layers){const m=new T.Mesh(new T.BoxGeometry(length,h,w),mat(c,{metalness:.22,roughness:.48}));m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);}
  }
  const colors=['#493327','#604232','#4f362d','#735241','#543e32'].map(c=>new T.Color(c));
  const record=[],shades=[],fasteners=[];
  for(let i=min;i<max;i+=.65){
    const y=.086+(rng()-.5)*.021;record.push(matrix(i,y,(rng()-.5)*.12,.27+rng()*.08,.14,3.54+rng()*.27,0,(rng()-.5)*.042,0));shades.push(colors[Math.floor(rng()*colors.length)]);
    if(!mobile)for(const z of [-1.151,-.898,.898,1.151])fasteners.push(matrix(i,.17,z,.074,.035,.063,0,rng(),0));
  }
  instances(scene,box,mat('#fff'),record,shades,false);
  if(fasteners.length)instances(scene,box,mat('#352c25',{metalness:.25}),fasteners,null,false);
}

function formations(scene){
  const rng=random(885), verts={},cols={};
  const c=stonePalette.map(p=>new T.Color(p));
  function mesa(x,z,rx,rz,h,variant=0){
    const n=7+Math.floor(rng()*4), rot=rng()*TAU, key=Math.floor((x+270)/90);
    const bands=variant===1?[[0,1.18],[.12,1.01],[.47,.73],[.55,.76],[.81,.59],[.94,.56],[1,.44]]:variant===2?[[0,1.2],[.16,1.06],[.36,.74],[.51,.59],[.67,.43],[.78,.42],[1,.17]]:[[0,1.16],[.09,1.06],[.32,.86],[.48,.72],[.53,.76],[.91,.71],[1,.58]];
    const outlines=Array.from({length:n},(_,i)=>[rot+i*TAU/n+(rng()-.5)*.30,.84+rng()*.31,(rng()-.5)*.09]);
    const driftX=(rng()-.5)*rx*.26,driftZ=(rng()-.5)*rz*.20;
    const base=ground(x,z)-.48;
    const rings=bands.map(([height,radius],j)=>outlines.map(([th,r,up])=>[x+Math.cos(th)*radius*r*rx+height*driftX,base+(height+up*(j===0?.1:j<bands.length-1?.7:1))*h,z+Math.sin(th)*radius*r*rz+height*driftZ]));
    if(!verts[key]){verts[key]=[];cols[key]=[];}
    const offset=rng()*.18;
    function tri(a,b,d,color,k){verts[key].push(...a,...b,...d);const col=c[color].clone().multiplyScalar(.84+offset+k);for(let i=0;i<3;i++)cols[key].push(col.r,col.g,col.b);}
    const stripes=variant===2?[3,4,0,1,2,0]:[6,1,4,5,1,2];
    const facets=outlines.map(()=>rng()*.23);
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n,a=rings[j][i],b=rings[j][k],d=rings[j+1][i],e=rings[j+1][k];
      tri(a,d,b,stripes[j],facets[i]);tri(b,d,e,stripes[j],facets[i]-(rng()-.5)*.12);
    }
    const cap=rings[rings.length-1];for(let i=0;i<n;i++)tri(cap[i],[x+driftX,base+h*1.011,z+driftZ],cap[(i+1)%n],5,facets[i]);
  }
  // Hand-placed silhouettes compose the opening and the narrow passage in the last shot.
  const landmarks=[[-49,34,11,13,16,0],[-58,47,19,15,23,1],[-29,45,13,13,15,1],[-76,30,7,9,13,1],[-91,55,26,17,25,0],[-143,52,36,23,25,0],[-131,18,24,13,15,0],[-151,2.9,22,1.65,7,2],[-172,-41,28,24,30,0],[-107,-32,23,11,17,0],[-92,-42,16,14,24,0],[-48,-43,18,11,22,1],[-39,-34,8,7,16,0],[-24,-28,6,6,13,1],[-12,-34,16,15,15,2],[9,-27,10,7,14,1],[35,-43,22,14,24,0],[59,27,13,10,13,1],[79,-32,23,18,21,0],[122,31,17,11,21,0],[146,27,7,8,15,1],[171,-27,18,12,22,0],[201,29,25,14,19,1],[250,-38,30,20,27,0],[280,44,26,20,27,0],[341,26,16,9,16,1],[397,-29,26,14,27,0],[465,28,17,10,21,0],[526,-27,21,10,21,0],[561,-15,26,9,23,0],[581,19,15,9,20,1],[597,16,22,9,25,0],[632,-14,31,8.5,32,1],[651,16,28,9,32,0],[691,-13.7,30,8.8,33,0],[708,19,36,11,30,1],[755,-17,27,11,31,1],[783,18,26,12,25,0]];
  landmarks.forEach(p=>mesa(...p));
  for(let i=0;i<67;i++){const x=-224+rng()*1087,z=(31+rng()*157)*(rng()<.5?1:-1);mesa(x,z,7+rng()*24,6+rng()*16,5+rng()*24,Math.floor(rng()*3));}
  const m=mat('#fff',{vertexColors:true});
  for(const key of Object.keys(verts)){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts[key],3));g.setAttribute('color',new T.Float32BufferAttribute(cols[key],3));g.computeVertexNormals();const mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
}

function scatter(scene,rng,mobile){
  for(let l=-240;l<900;l+=76){
    const fine=[],fineColors=[],coarse=[],coarseColors=[],cacti=[],cactusColors=[],herbs=[],herbColors=[];
    const rocks=['#89533b','#bc825e','#76503d','#a15e3f','#cf946b','#623e32'].map(c=>new T.Color(c));
    const greens=['#475546','#56634a','#64634a','#424d39'].map(c=>new T.Color(c));
    const straw=['#a17a50','#bd925f','#907047','#60543d'].map(c=>new T.Color(c));
    const pick=a=>a[Math.floor(rng()*a.length)];
    function rock(x,z,s,near=false){const a=near?fine:coarse,h=s*(.35+rng()*.7);a.push(matrix(x,ground(x,z)+h*.27+(Math.abs(z)<2.5?.23:0),z,s,h,s*(.62+rng()*.6),rng(),rng()*TAU,rng()));(near?fineColors:coarseColors).push(pick(rocks));}
    for(let i=0;i<(mobile?430:870);i++){const z=(1.34+Math.pow(rng(),2)*16)*(rng()<.5?1:-1);rock(l+rng()*76,z,.033+Math.pow(rng(),2)*.155,true);}
    for(let i=0;i<(mobile?74:125);i++){const z=(3.3+Math.pow(rng(),2)*37)*(rng()<.5?1:-1);rock(l+rng()*76,z,.15+Math.pow(rng(),3)*1.45);}
    function cactus(x,z,s){const y=ground(x,z), sw=rng()>.5?1:-1, col=pick(greens);const P=(a,b,c)=>V(x+a*s,y+b*s,z+c*s*sw);const stem=(a,b,r)=>{cacti.push(linkMatrix(a,b,r*s));cactusColors.push(col);};
      stem(P(0,0,0),P(.08,1.84,0),.15);stem(P(.08,1.83,0),P(.077,1.96,0),.112);
      stem(P(.03,.78,0),P(.08,1.01,.44),.10);stem(P(.08,.99,.43),P(.09,1.49,.47),.10);
      if(rng()<.78){stem(P(.05,1.02,0),P(-.12,1.21,-.37),.091);stem(P(-.12,1.19,-.37),P(-.11,1.64,-.39),.082);}
    }
    if(l===-12){cactus(-7,12.6,1.43);cactus(-23,19.5,1.67);cactus(-25,-8.4,.91);cactus(1,-8.4,1.31);}
    if(l===-88){cactus(-28,14.4,1.15);cactus(-44,-9.6,1.62);}
    for(let i=0;i<(mobile?10:17);i++){const x=l+3+rng()*72,z=(9+rng()*32)*(rng()<.5?1:-1);cactus(x,z,.44+rng()*1.23);}
    for(let i=0;i<(mobile?41:74);i++){
      const x=l+rng()*76,z=(3.05+Math.pow(rng(),2)*32)*(rng()<.5?1:-1),y=ground(x,z),size=.13+rng()*.37;
      for(let j=0;j<4;j++){const a=rng()*TAU,h=.54+rng()*.69,r=.25+rng()*.64;herbs.push(linkMatrix(V(x,y,z),V(x+Math.cos(a)*r*size,y+h*size,z+Math.sin(a)*r*size),.019*size+.009));herbColors.push(pick(straw));}
    }
    instances(scene,ball,matRock,fine,fineColors,false);
    instances(scene,pebble,matRock,coarse,coarseColors,true);
    instances(scene,hex,matRock,cacti,cactusColors,true);
    instances(scene,hex,matRock,herbs,herbColors,false);
  }
}
const matRock=mat('#fff');
export function makeDesert(scene,mobile){
  const rng=random(837);terrain(scene,rng);rails(scene,rng,mobile);formations(scene);scatter(scene,rng,mobile);
  const sky=makeSky(scene);
  scene.fog=new T.FogExp2('#c39170',.0104);
  const hemi=new T.HemisphereLight('#ffe3c4','#987158',2.08);scene.add(hemi);
  const sun=new T.DirectionalLight('#ffd29e',2.6);sun.castShadow=true;
  sun.shadow.mapSize.set(mobile?768:1536,mobile?768:1536);
  Object.assign(sun.shadow.camera,{left:-37,right:37,top:28,bottom:-28,near:1,far:155});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.036;sun.shadow.bias=-.0002;sun.shadow.radius=2;
  scene.add(sun,sun.target);
  return {sky,light(x,z){sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).addScaledVector(sunDir,89);}};
}