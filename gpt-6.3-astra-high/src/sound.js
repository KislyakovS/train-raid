import {smooth} from './shapes.js'
import {shots} from './cast.js'

// All sounds share one locally generated loop of white noise. Short envelopes
// and filtered resonances give wood, metal and steam different attacks.
export function soundtrack() {
  let ctx,buffer,master,wind,rumble,steam,next,lastScene=-1
  const whistle=[]
  function noise(dest,type,hz,gain,q=.7) {
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    source.buffer=buffer
    source.loop=true
    filter.type=type
    filter.frequency.value=hz
    filter.Q.value=q
    amp.gain.value=gain
    source.connect(filter).connect(amp).connect(dest)
    source.start(0,Math.random()*1.8)
    return {source,filter,amp}
  }
  function init() {
    if(ctx)return
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=0
    const limiter=ctx.createDynamicsCompressor()
    master.connect(limiter).connect(ctx.destination)
    buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    wind=noise(master,'bandpass',380,.2,.9)
    rumble=noise(master,'lowpass',145,0)
    steam=noise(master,'bandpass',1760,0)
    for (const [freq,gain] of [[315,.16],[397,.098],[471,.135],[637,.039],[789,.027]]) {
      const o=ctx.createOscillator(),amp=ctx.createGain()
      o.frequency.value=freq
      amp.gain.value=0
      o.connect(amp).connect(master)
      o.start()
      whistle.push({o,amp,freq,gain})
    }
  }
  function tap(when,hz,length,amount,body=0){
    const env=ctx.createGain()
    env.gain.value=0
    env.connect(master)
    env.gain.setValueAtTime(.0001,when)
    env.gain.exponentialRampToValueAtTime(Math.max(amount,.001),when+.004)
    env.gain.exponentialRampToValueAtTime(.0001,when+length)
    const n=noise(env,'bandpass',hz,1,1.3)
    n.source.stop(when+length)
    if(body) {
      const o=ctx.createOscillator()
      o.type='triangle'
      o.frequency.setValueAtTime(body,when)
      o.frequency.exponentialRampToValueAtTime(body*.4,when+length*.87)
      o.connect(env);o.start(when);o.stop(when+length)
    }
  }
  function update(t) {
    const now=ctx.currentTime
    const near=(.05+.95*smooth(0,7,t))*(1-smooth(47,54,t))
    const gallop=smooth(12,16,t)*(1-smooth(25,31,t))
    const rails=near*(1-.59*smooth(11,17,t)+.59*smooth(38,40,t))
    const horn=smooth(43.19,43.48,t)*(1-smooth(45.46,46.6,t))+
      .91*smooth(46.43,46.55,t)*(1-smooth(47.06,47.87,t))
    const set=(param,v)=>param.setTargetAtTime(v,now,.058)
    set(wind.filter.frequency,405+115*Math.sin(t*1.52)+91*Math.sin(t*.77))
    set(wind.amp.gain,.23+.091*Math.sin(t*2.7))
    set(rumble.amp.gain,rails*1.27)
    set(steam.amp.gain,.24*horn+rails*(.042+.15*Math.max(0,Math.sin(t*19.4))**3))
    for(const {o,amp,freq,gain} of whistle){
      set(amp.gain,horn*gain)
      set(o.frequency,freq*(.96+.047*horn-.067*smooth(45,47,t)+.003*Math.sin(28*t)))
    }
    // Schedule a little ahead of the renderer, even on a slow GPU.
    if(lastScene<0||t<lastScene||Math.abs(lastScene-t)>.35||next<now-.2)next=now
    while(next<now+.1){
      const when=Math.max(now,next)
      tap(when,734,.18,.38*rails,126)
      tap(when+.074,1530,.122,.27*rails,96)
      if(gallop>.01){
        for(let i=0;i<3;i++)tap(when+[.014,.115,.19][i],410+135*i,.115,.32*gallop,190+22*i)
      }
      next+=.258
    }
    if(t-lastScene<.35) for(const v of shots) if(t>=v&&lastScene<v) {
      tap(now,1420,.31,.89,172)
      tap(now+.089,4390,.16,.28)
    }
    lastScene=t
  }
  function play(){
    init()
    ctx.resume()
    next=ctx.currentTime;lastScene=-1
    master.gain.setTargetAtTime(.69,ctx.currentTime,.028)
  }
  function pause(){
    if(!ctx)return
    master.gain.setTargetAtTime(0,ctx.currentTime,.012)
    for(const {amp} of whistle)amp.gain.setTargetAtTime(0,ctx.currentTime,.012)
  }
  return {init,play,pause,update}
}
