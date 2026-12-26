import {url} from './art.js'
let bg,ctx
export function soundInit(config){
 try{
  if(!bg){bg=new Audio(url('assets/first-light.mp3'));bg.loop=true}
  if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  bg.volume=config.music*.68
  if(config.music&&bg.paused&&!document.hidden)bg.play().catch(()=>{})
  if(!config.music||document.hidden)bg.pause()
 }catch{}
}
export function chime(k,gain=.4){
 if(!ctx||gain<=0)return
 let [f,d,kind,to]={click:[780,.085,'sine',510],spark:[880,.48,'sine',1580],attack:[238,.13,'sawtooth',52],hurt:[168,.16,'triangle',33],dash:[310,.14,'triangle',79],spell:[430,.43,'sine',1120],open:[460,.24,'sine',679],rare:[690,1.25,'sine',1482],good:[502,.29,'sine',878]}[k]||[720,.13,'sine',680]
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
