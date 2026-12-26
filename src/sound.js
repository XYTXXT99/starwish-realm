import {url} from './art.js'
let ctx,target,fade,active,volume=0
const music=new Map()
export const score=area=>area===3?'vault':area?'wander':'first-light'
function channel(name){
 if(music.has(name))return music.get(name)
 const el=new Audio(url('assets/'+name+'.mp3'))
 el.loop=true
 const part={el,level:0}
 // A GainNode also works on mobile browsers with a read-only media volume.
 try{
   if(ctx&&(location.protocol!=='file:'||globalThis.STAR_EMBED)){
    const gain=ctx.createGain()
    gain.gain.value=0
    ctx.createMediaElementSource(el).connect(gain);gain.connect(ctx.destination)
    part.gain=gain
   }
 }catch{}
 if(!part.gain)el.volume=0
 music.set(name,part)
 return part
}
function mix(part,level){
 part.level=level
 if(part.gain)part.gain.gain.setTargetAtTime(volume*level,ctx.currentTime,.022)
 else part.el.volume=volume*level
}
function quiet(){
 clearInterval(fade);fade=0
 for(const part of music.values()){
  part.el.pause()
  mix(part,0)
 }
 active=null
}
function blend(part){
 const when=performance.now(),start=Array.from(music.values(),p=>[p,p.level])
 clearInterval(fade);active=part
 const tick=()=>{
   const t=Math.min(1,(performance.now()-when)/1250)
   for(let [p,level] of start){
    const goal=p===part?1:0
    mix(p,Math.sqrt(level**2*(1-t)+goal*t))
    if(t===1&&p!==part)p.el.pause()
   }
   if(t===1){clearInterval(fade);fade=0}
 }
 tick()
 fade=setInterval(tick,35)
}
export function soundInit(config,area=0){
 try{
  if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)()
  if(!document.hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
 try{
  volume=config.music*.68
  target=score(area)
  if(!config.music||document.hidden){quiet();return}
  const wanted=channel(target)
  if(active===wanted&&!wanted.el.paused){
    for(let part of music.values())mix(part,part.level)
    return
  }
  wanted.el.play().then(()=>{
    if(!volume||document.hidden||music.get(target)!==wanted){
      if(wanted!==active)wanted.el.pause()
      return
    }
    if(active!==wanted)blend(wanted)
  }).catch(()=>{})
 }catch{}
}
export function chime(k,gain=.4){
 if(!ctx||gain<=0)return
 let [f,d,kind,to]={warning:[163,.36,'sine',296],impact:[133,.52,'triangle',35],click:[780,.085,'sine',510],spark:[880,.48,'sine',1580],attack:[238,.13,'sawtooth',52],hurt:[168,.16,'triangle',33],dash:[310,.14,'triangle',79],spell:[430,.43,'sine',1120],open:[460,.24,'sine',679],rare:[690,1.25,'sine',1482],good:[502,.29,'sine',878]}[k]||[720,.13,'sine',680]
 let osc=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime
 osc.type=kind
 osc.frequency.value=f;osc.frequency.exponentialRampToValueAtTime(to,now+d*.68)
 g.gain.setValueAtTime(.00001,now);g.gain.linearRampToValueAtTime(gain*(kind==='sawtooth'?.065:.19),now+.009);g.gain.exponentialRampToValueAtTime(.0001,now+d)
 osc.connect(g);g.connect(ctx.destination);osc.start(now);osc.stop(now+d+.03)
}

export function harp(i,volume){
 if(!ctx)return
 let t=ctx.currentTime
 for(let j=1;j<=4;j++){
  let osc=ctx.createOscillator(),g=ctx.createGain()
  osc.frequency.value=[261.63,293.66,329.63,392,440,523.25][i]*j
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(.23*volume/(j*j)+.0001,t+.012)
  g.gain.exponentialRampToValueAtTime(.0001,t+1.7/j)
  osc.connect(g);g.connect(ctx.destination);osc.start();osc.stop(t+1.8)
 }
}
