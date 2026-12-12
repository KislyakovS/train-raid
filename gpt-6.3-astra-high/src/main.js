import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {clamp,mix,smooth} from './shapes.js'
import {train} from './train.js'
import {desert} from './desert.js'
import {cast} from './cast.js'
import {effects} from './effects.js'
import {soundtrack} from './sound.js'

const $=selector=>document.querySelector(selector)
const canvas=$('#screen')
const mobile=matchMedia('(max-width: 760px), (pointer: coarse)').matches
const error=()=>$('#error').hidden=false
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false})
if (!gl) error()
else launch()

function launch(){
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene()
  scene.fog=new T.FogExp2(0xffa759,.0115)
  const camera=new T.PerspectiveCamera(36,1,.047,420)
  const orbit=new OrbitControls(camera,canvas)
  orbit.enabled=false
  orbit.maxPolarAngle=Math.PI*.492
  orbit.minDistance=2.1
  orbit.maxDistance=64
  orbit.screenSpacePanning=false
  const world=desert(scene,mobile), locomotive=train(scene), people=cast(scene)
  const fx=effects(scene,mobile,people),audio=soundtrack()
  let playing=false,poster=true,free=false,audible=false,dirty=true,t=0,last=0
  const duration=54, target=new T.Vector3(),position=new T.Vector3()

  function resize(){
    const w=innerWidth,h=innerHeight
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.35:1.75,Math.sqrt(3000000/(w*h))))
    renderer.setSize(w,h,false)
    dirty=true
  }
  resize()
  window.addEventListener('resize',resize)
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();pause();error()})
  canvas.addEventListener('webglcontextrestored',()=>{$('#error').hidden=true;dirty=true})
  orbit.addEventListener('change',()=>dirty=true)

  // Camera coordinates are relative to the engine. A fixed world shot adds d to both X values.
  function narrowScreen(){return clamp((1.43-camera.aspect)/.96)}
  const hero=[-9,2.1,10.2,2.65,2.48,0,36]
  function frame(a,b=a,u=0){
    const [x,y,z,tx,ty,tz,fov]=a.map((v,i)=>mix(v,b[i],u))
    position.set(x,y,z);target.set(tx,ty,tz)
    const narrow=narrowScreen()
    camera.fov=fov+narrow*(poster?23:26)
    if(!poster&&narrow){
      // Keep the train and tumbleweed in the vertical frame, and leave
      // enough room for both silhouettes on the roof.
      const rail=narrow*(1-smooth(3.1,6,t))
      position.z-=rail*1.1
      target.z+=rail*.6
      position.z-=narrow*1.46*smooth(47,51,t)
      if(t>=24.2&&t<36) {
        const roof=smooth(27,29.3,t)
        target.x=mix(tx,16.75,narrow*(1-roof))
        target.x=mix(target.x,21.73,narrow*roof)
        position.z+=narrow*roof*1.88
        camera.fov+=narrow*roof*6
      }
    }
    if(poster&&narrow){
      position.x-=5.8*narrow;position.z+=1.3*narrow
      target.x+=.45*narrow
    }
    camera.position.copy(position)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
  }
  function direct(d){
    if(poster) frame(hero)
    else if(t<10.8){
      if(t<4.7) {
        const u=smooth(.2,4.7,t)
        frame([d+.5, .49,3.55,d+7.5,.69,-.38,44],[d+.5, .65,3.99,d+12.5,1.19,0,39],u)
      } else if(t<7) frame([-28.25,.65,3.99,-16.25,1.19,0,39],hero,1-(1-(t-4.7)/2.3)**1.39)
      else frame(hero,[-.6,2.74,11.31,7.88,2.1,0,43],smooth(7,10.8,t))
    } else if(t<15.2) {
      const u=smooth(10.8,15.2,t)
      frame([-.6,2.74,11.31,7.88,2.1,0,43],[32,3.49,22,44.5,2.01,6.6,38],u)
    } else if(t<24.2) {
      const r=people.riders[0].base.position,u=smooth(15.2,24.2,t)
      frame([r.x-9,1.56,18,r.x+1.5,1.96,6.4,39],[r.x-4.81,2.28,12.41,r.x+.85,2.15,2.62,36],u)
    } else if(t<30) {
      const u=smooth(24.2,29.3,t)
      frame([11.74,2.28,12.41,17.4,2.15,2.62,36],[16,5.63,10.1,20.8,5.18,0,33],u)
      const jump=.68*Math.sin(Math.PI*smooth(24.2,25.9,t))
      target.y+=jump
      camera.lookAt(target)
    } else if(t<36) frame([19.58,4.83,10.37,21.1,5.44,0,32],[23.36,5.16,9,21.62,5.5,0,35],smooth(30,36,t))
    else if(t<39.55) frame([16.39,5.91,2.8,22,5.72,0,36],[17.31,5.96,2.54,22.26,5.68,0,37],smooth(36,39.55,t))
    else if(t<42.52)frame([7.83,.56,4.18,4,1.02,1.23,46],[3.95,.64,4.08,4.2,1.08,1.05,46],smooth(39.55,42.52,t))
    else if(t<46) frame([-9,2.15,9.3,1.91,2.49,0,39],[1.33,2.3,13,-2,2.82,0,41],smooth(42.52,46,t))
    else {
      const u=smooth(46,51.4,t)
      frame([d-480,3.3,10,d-499,3.8,0,41],[d-470,.79,4.3,d-478,1.42,.3,44],u)
    }
    if(!poster) {
      const jitter=t<6?.014*smooth(0,5,t):.009
      camera.position.y+=jitter*Math.sin(29*t)+.014*Math.cos(t*2.7)
    }
  }

  function draw(){
    const d=poster?0:(t-7)*12.5
    people.update(t,poster,narrowScreen())
    locomotive.update(d)
    if(!free) direct(d)
    const focus=free?orbit.target.x:target.x
    world(d,camera,focus)
    fx(t,d,poster)
    scene.fog.density=(poster||free) ? .0115 : .0115+.008*(1-smooth(3,6,t))+.031*smooth(50,54,t)
    renderer.render(scene,camera)
    $('main').classList.toggle('screening',!poster)
    $('#fade').style.opacity=poster||free?0:1-smooth(0,.55,t)+smooth(53.35,54,t)
    const bar=$('input')
    bar.value=t
    bar.style.setProperty('--progress',t/duration*100+'%')
    $('time span').textContent='00:'+String(Math.floor(t)).padStart(2,'0')
    dirty=false
  }
  function pause(){
    playing=false
    audio.pause()
    $('#play').classList.remove('active')
    $('#play span').textContent='Старт'
  }
  function play(){
    if(t>=duration)t=0
    poster=false;playing=true;dirty=true;last=performance.now()
    $('#play').classList.add('active')
    $('#play span').textContent='Пауза'
    if(audible) audio.play()
  }
  function toggle(){playing?pause():play()}
  $('#play').onclick=toggle
  $('#reset').onclick=()=>{t=0;play()}
  $('input').oninput=e=>{
    poster=false;t=+e.target.value;dirty=true
  }
  $('#sound').onclick=e=>{
    audible=!audible
    const btn=e.currentTarget
    btn.classList.toggle('active',audible)
    btn.setAttribute('aria-pressed',String(audible))
    btn.title=audible?'Выключить звук':'Включить звук'
    btn.setAttribute('aria-label',btn.title)
    if(audible) {audio.init();if(playing)audio.play()}
    else audio.pause()
  }
  $('#fullscreen').onclick=async()=>{
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  if(!document.fullscreenEnabled) $('#fullscreen').style.display='none'
  document.addEventListener('fullscreenchange',()=>{
    const b=$('#fullscreen')
    b.classList.toggle('active',!!document.fullscreenElement)
    b.title=document.fullscreenElement?'Выйти из полноэкранного режима':'Во весь экран'
    b.setAttribute('aria-label',b.title)
  })
  let tipTimer
  function mode(value){
    if(free===value)return
    free=value;dirty=true
    orbit.enabled=free
    $('#free').setAttribute('aria-pressed',String(free))
    $('#cine').setAttribute('aria-pressed',String(!free))
    canvas.style.cursor=free?'grab':'auto'
    const tip=$('#tip')
    clearTimeout(tipTimer)
    tip.style.opacity=free?1:0
    if(free) {
      if(!poster&&(t<5.4||t>47)) frame(hero)
      orbit.target.copy(target)
      orbit.update()
      tip.textContent=mobile?'Поворот одним пальцем, масштаб — двумя':'Тяните для поворота · Колесо для приближения · Правая кнопка для сдвига'
      tipTimer=setTimeout(()=>tip.style.opacity=0,3600)
    }
  }
  $('#free').onclick=()=>mode(true)
  $('#cine').onclick=()=>mode(false)
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){
      e.preventDefault();toggle()
    }
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  renderer.setAnimationLoop(now=>{
    if(playing){
      const dt=clamp((now-last)/1000,0,.2)
      t=(t+dt)%duration
      if(audible)audio.update(t)
    }
    last=now
    if(playing||dirty)draw()
  })
}
