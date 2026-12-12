import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeDesert } from './desert.js';
import { makeTrain } from './train.js';
import { makeActors, makeTumbleweed } from './actors.js';
import { makeEffects } from './effects.js';
import { makeSound } from './sound.js';
import { V, ease, lerp, clamp } from './geometry.js';
import './style.css';

const $=id=>document.getElementById(id);
const viewport=$('viewport');
const play=$('play'),pause=$('pause'),restart=$('restart'),scrub=$('scrub'),cinema=$('cinema'),free=$('free'),sound=$('sound');
const chapters=[...document.querySelectorAll('.chapter')],segments=[...document.querySelectorAll('.segment')];
const beats=[{start:0,name:'МАРЕВО'},{start:12,name:'ПОГОНЯ'},{start:25,name:'НАЛЁТ'},{start:40,name:'КАНЬОН'}];
const duration=52;
const trainAt=t=>-13+12.7*t;

function unavailable(message){
  $('fallback').hidden=false;
  if(message)$('fallback-text').textContent=message;
  for(const el of [play,pause,restart,scrub,cinema,free,sound,...chapters])el.disabled=true;
}

function boot(){
  const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<750;
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:!mobile,powerPreference:mobile?'low-power':'high-performance'});
  if(!gl){unavailable();return;}
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:!mobile});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,mobile?1.35:1.75));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=mobile?T.BasicShadowMap:T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  viewport.append(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.075,1000);
  const desert=makeDesert(scene,mobile),train=makeTrain(scene),actors=makeActors(scene),tumble=makeTumbleweed(scene),effects=makeEffects(scene,mobile,trainAt);
  const audio=makeSound(),orbit=new OrbitControls(camera,canvas);
  orbit.enabled=false;orbit.enableDamping=true;orbit.dampingFactor=.075;orbit.enablePan=false;
  orbit.minDistance=5;orbit.maxDistance=67;orbit.minPolarAngle=.22;orbit.maxPolarAngle=Math.PI*.48;
  const aim=V(), follow=V(), newFollow=V(), delta=V(), pos=V();
  let t=0,playing=false,started=false,looped=false,freeMode=false,muted=true,audioTask=0,dirty=true,lost=false,previous=performance.now(),lastBeat=-1,lastSecond=-1,frameId=0;
  let narrow=false;
  function resize(){
    const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
    narrow=w/h<1.12;camera.aspect=w/h;
    camera.fov=narrow?61:w/h<1.7?48:42;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);dirty=true;
  }
  const observer=new ResizeObserver(resize);observer.observe(viewport);resize();
  function cinematic(x){
    if(t<12){
      const ride=ease(1.0,9.85,t);
      pos.set(lerp(11.9,x+9.3,ride),lerp(3.2,2.38,ride),lerp(narrow?11.2:10.65,narrow?14.1:11.9,ride));
      aim.set(lerp(narrow?-37:-34.5,x-23.6,ride),lerp(3.75,2.52,ride),lerp(narrow?2.4:-1.3,-.25,ride));
    }else if(t<25){
      const p=ease(12,25,t);
      pos.set(x+lerp(narrow?-1.5:-7.3,narrow?-11.6:-18.95,p),lerp(5.3,narrow?4.7:3.8,p),lerp(narrow?20.5:17.6,narrow?16.6:11.8,p));
      aim.set(x+lerp(narrow?-43:-36.5,narrow?-29.3:-26.9,p),lerp(2.62,2.77,p),lerp(narrow?12:5.2,narrow?5.3:2.55,p));
    }else if(t<31.45){
      const p=ease(25,27.05,t), lift=ease(28.55,31.45,t);
      pos.set(x+lerp(narrow?-11.6:-18.95,-21.45,p)-lift*4.4,lerp(narrow?4.7:3.8,4.7,p)+lift*1.95,lerp(narrow?16.6:11.8,narrow?12.35:8.35,p)+lift*.8);
      aim.set(x+lerp(narrow?-29.3:-26.9,-25.5,p)+lift*3.97,lerp(2.77,3.27,p)+lift*1.53,lerp(narrow?5.3:2.55,1.44,p)-lift*.98);
    }else if(t<38.35){
      const p=ease(31.45,38.35,t);
      pos.set(x+lerp(-25.85,-23.9,p),lerp(6.65,5.63,p),lerp(9.15,7.8,p)+(narrow?5:0));
      aim.set(x+lerp(-21.53,-20.71,p),4.80,.46);
    }else if(t<40){
      const p=ease(38.35,40,t);
      pos.set(x+lerp(-.36,-4.65,p),lerp(.72,.86,p),lerp(3.42,3.12,p)+(narrow?1:0));
      aim.set(x+lerp(-10.2,-11.4,p),lerp(1.36,1.61,p),.56);
    }else{
      const p=ease(40,47,t),w=ease(46,51.25,t);
      pos.set(lerp(469.5,474.2,p),lerp(3.62,2.12,w),lerp(9.7,7.65,w)+(narrow?1.5:0));
      aim.set(lerp(566,550,w),lerp(5.9,3.4,w),lerp(-.5,-3.3,w));
    }
    camera.position.copy(pos);camera.lookAt(aim);
  }
  function draw(){
    const x=trainAt(t);
    train.update(x,t);actors.update(t,x);
    const outro=t>=46;
    tumble.update(outro?t-46:t<8.5?t+1.04:-1,outro?490.4:narrow?-7.4:4.7,outro);
    if(freeMode){
      newFollow.set(x-14,2.6,.15);delta.subVectors(newFollow,follow);
      orbit.target.add(delta);camera.position.add(delta);follow.copy(newFollow);
    }else cinematic(x);
    scene.fog.density=.0104+(freeMode?0:.0023*(1-ease(.5,5.4,t))+.0125*ease(44.2,49.5,t));
    desert.sky.position.copy(camera.position);
    desert.light(lerp(camera.position.x,freeMode?orbit.target.x:aim.x,.36),lerp(camera.position.z,0,.7));
    effects.update(t,x,camera);
    renderer.render(scene,camera);
    const titleOpacity=freeMode?0:1-ease(started?.32:2.1,started?2.1:4.1,t);
    $('title-card').style.opacity=titleOpacity;
    $('fade').style.opacity=String(Math.max(ease(50.95,51.94,t),looped&&t<.84?1-ease(0,.84,t):0));
  }
  function updateUI(){
    const index=t>=40?3:t>=25?2:t>=12?1:0;
    if(index!==lastBeat){
      lastBeat=index;$('beat-no').textContent=`0${index+1}`;$('beat-name').textContent=beats[index].name;
      chapters.forEach((b,j)=>{b.classList.toggle('current',j===index);if(j===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
      segments.forEach((s,j)=>s.classList.toggle('selected',j===index));
    }
    const sec=Math.floor(t);
    if(sec!==lastSecond){lastSecond=sec;$('time').textContent=`00:${String(sec).padStart(2,'0')}`;scrub.setAttribute('aria-valuetext',`${sec} с`);}
    scrub.value=t;
    segments.forEach((s,j)=>s.firstElementChild.style.transform=`scaleX(${clamp((t-beats[j].start)/((beats[j+1]?.start??duration)-beats[j].start),0,1)})`);
  }
  function controls(){
    play.disabled=playing;pause.disabled=!playing;
    $('state-label').textContent=playing?'ВОСПРОИЗВЕДЕНИЕ':started?'ПАУЗА':'ОЖИДАНИЕ';
    $('state-dot').classList.toggle('is-playing',playing);
    cinema.setAttribute('aria-pressed',String(!freeMode));free.setAttribute('aria-pressed',String(freeMode));
    $('orbit-hint').hidden=!freeMode;
    sound.setAttribute('aria-pressed',String(!muted));
    $('sound-icon').setAttribute('d',muted?'m13 8 4 4m0-4-4 4':'M13 8a3 3 0 0 1 0 4m2-6a6 6 0 0 1 0 8');
    sound.title=!audio.available?'Web Audio недоступен':muted?'Включить звук':'Выключить звук';sound.disabled=!audio.available;
  }
  function frame(now){
    if(lost)return;
    const dt=Math.max(0,(now-previous)/1000);previous=now;
    if(playing&&!document.hidden){
      const next=t+dt;
      if(next>=duration){t=next%duration;looped=true;audio.silent();}else t=next;
      if(looped&&t>=.84)looped=false;
      updateUI();audio.update(t,!muted);
    }
    if(freeMode)orbit.update();
    if(playing||dirty){draw();dirty=false;}
    frameId=requestAnimationFrame(frame);
  }
  function seek(time){t=clamp(time,0,duration);looped=false;dirty=true;audio.silent();updateUI();}
  function playMovie(){if(lost||playing)return;if(t>=duration-.02)seek(0);started=playing=true;previous=performance.now();controls();dirty=true;}
  function pauseMovie(){if(!playing)return;playing=false;audio.silent();controls();dirty=true;}
  function fromStart(){seek(0);if(!playing)started=false;controls();}
  function switchCamera(value){
    if(lost||freeMode===value)return;
    freeMode=value;orbit.enabled=value;
    if(value){follow.set(trainAt(t)-14,2.6,.15);orbit.target.copy(follow);camera.position.copy(follow).add(V(14,7,17));orbit.update();}
    controls();dirty=true;
  }
  orbit.addEventListener('change',()=>{if(freeMode)dirty=true;});
  play.addEventListener('click',playMovie);pause.addEventListener('click',pauseMovie);restart.addEventListener('click',fromStart);
  scrub.addEventListener('input',()=>seek(Number(scrub.value)));
  chapters.forEach(b=>b.addEventListener('click',()=>seek(Number(b.dataset.time))));
  cinema.addEventListener('click',()=>switchCamera(false));free.addEventListener('click',()=>switchCamera(true));
  sound.addEventListener('click',async()=>{
    const id=++audioTask;
    if(!muted){muted=true;audio.silent();controls();}
    else{const unlocked=await audio.unlock();if(id!==audioTask||lost)return;muted=!unlocked;controls();}
  });
  window.addEventListener('keydown',e=>{
    if(lost||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return;
    if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();playing?pauseMovie():playMovie();}
    if(e.code==='KeyR')fromStart();
  });
  document.addEventListener('visibilitychange',()=>{previous=performance.now();if(document.hidden)audio.silent();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frameId);audio.silent();unavailable('Браузер потерял связь с видеокартой. Обновите страницу, чтобы снова открыть сцену.');});
  updateUI();controls();draw();frameId=requestAnimationFrame(frame);
}
try{boot();}catch(err){console.error(err);unavailable('Не удалось запустить 3D-сцену. Обновите страницу или попробуйте другой браузер с поддержкой WebGL 2.');}