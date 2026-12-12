import { random, ease } from './geometry.js';
import { SHOTS } from './actors.js';

export function makeSound(){
  const Ctx=window.AudioContext||Reflect.get(window,'webkitAudioContext');
  let ctx,master,wind,rumble,noise,last=-1,ready=false;
  function init(){
    if(!Ctx)return false;
    ctx=new Ctx();master=ctx.createGain();master.gain.value=0;
    const compressor=ctx.createDynamicsCompressor();master.connect(compressor).connect(ctx.destination);
    const rate=ctx.sampleRate,rng=random(13);
    noise=ctx.createBuffer(1,Math.floor(rate*3),rate);const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(rng()-.5)*2;
    function bed(type,freq,q){const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=noise;source.loop=true;filter.type=type;filter.frequency.value=freq;filter.Q.value=q;source.connect(filter).connect(gain).connect(master);gain.gain.value=0;source.start();return {gain:gain.gain,freq:filter.frequency};}
    wind=bed('bandpass',380,.48);rumble=bed('lowpass',118,.83);return true;
  }
  function hit(freq,duration,amplitude,type='bandpass'){
    const now=ctx.currentTime,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();source.buffer=noise;filter.type=type;filter.frequency.value=freq;filter.Q.value=.85;
    g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(amplitude,now+.009);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.connect(filter).connect(g).connect(master);source.start(now,(now*2.35)%1.95);source.stop(now+duration+.01);
  }
  function tone(freq,end,duration,amp,type='sine',attack=.014){
    const now=ctx.currentTime,source=ctx.createOscillator(),g=ctx.createGain();source.type=type;source.frequency.setValueAtTime(freq,now);source.frequency.exponentialRampToValueAtTime(end,now+duration);
    g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(amp,now+attack);g.gain.exponentialRampToValueAtTime(.0001,now+duration);source.connect(g).connect(master);source.start(now);source.stop(now+duration+.013);
  }
  function whistle(){for(const [f,v] of [[298,.074],[368,.047],[451,.046],[738,.017]])tone(f,f*.94,2.24,v,'triangle',.24);hit(650,1.5,.075);}
  return {
    available:!!Ctx,
    async unlock(){if(!ctx&&!init())return false;try{await ctx.resume();ready=ctx.state==='running';return ready;}catch{return false;}},
    silent(){if(!ctx)return;master.gain.setTargetAtTime(0,ctx.currentTime,.055);last=-1;},
    update(t,active){
      if(!ready||!active)return;
      const now=ctx.currentTime,volume=(.38+.62*ease(0,10,t))*(1-.88*ease(45,50.7,t)),horse=ease(11,17,t)*(1-ease(37.8,42.2,t));
      master.gain.setTargetAtTime(.64,now,.065);wind.gain.setTargetAtTime(.071+.07*volume,now,.11);wind.freq.setTargetAtTime(310+volume*440,now,.095);
      rumble.gain.setTargetAtTime(volume*.28,now,.12);
      if(last>=0&&t>last&&t-last<.3){
        const tick=Math.floor(t*8.15);
        if(tick!==Math.floor(last*8.15)){hit(tick%2?1080:660,.074,volume*(tick%4===0?.37:.23));tone(tick%2?78:65,41,.093,volume*.13,'triangle');}
        if(horse>.02&&Math.floor(t*11.3)!==Math.floor(last*11.3)){const n=Math.floor(t*11.3)%5;tone(123+n*13,61,.118,horse*.16,'triangle');hit(280+n*55,.087,horse*.24,'lowpass');}
        if(last<42.1&&t>=42.1)whistle();
        for(const s of SHOTS)if(last<s&&t>=s){hit(1020,.38,.43);tone(89,39,.2,.17,'triangle');}
      }
      last=t;
    }
  };
}