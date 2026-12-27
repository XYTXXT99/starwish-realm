import {route,W,H} from './terrain.js'
import {dist} from './random.js'
import {interactables,navigate} from './play.js'
import {drawMap} from './paint.js'
import {areas} from './catalog.js'
import {$,note,col,picture,grid} from './ui.js'

function approach(e){
  return e.type==='enemy'?e:e.at||e
}
const places=['stroll','story','carnival','beacon','guardian','building','jobs','well','wish','farm','sell','fish','wild','seat','event','chest','floor','enemy']
const label=e=>e.type==='fish'?'钓鱼':e.label
// Group the same resource or service into one button. Measure the length of the
// actual traversable path, especially important on opposite sides of a bridge.
export function mapGroups(v,resources=false){
 const candidates=[...interactables(v),...v.w.foes.filter(e=>e.k>=8)].filter(o=>resources?o.type==='pick':places.includes(o.type))
 const groups=new Map()
 for(const e of candidates){
   let k=label(e)
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(e)
 }
 const distance=o=>{
   let at=v.hero,len=0
   for(const p of route(v.w,at,approach(o),32)){
      len+=dist(p,at);at=p
   }
   return len
 }
 return Array.from(groups,([name,all])=>{
   const e=all.length===1?all[0]:all.map(o=>[o,distance(o)]).sort((a,b)=>a[1]-b[1])[0][0]
   return {name,e,all}
 }).sort((a,b)=>places.indexOf(a.e.type)-places.indexOf(b.e.type))
}
function pointOnImage(o){
 const high={stroll:.47,building:.52,guardian:.43,beacon:.62,wish:.39,story:.39,carnival:.58,seat:.26}
 return {x:o.x,y:o.y-o.width*(high[o.type]||0)}
}
export function map(a,u,d){
 const {g,v}=a,{btn,mount}=u
 const grouped=mapGroups(v,d.resources)
 const go=e=>{a.close();navigate(v,approach(e),e)}
 const defaultText='点地图行走，点地点名称自动前往。多个同名目标会优先选择近处。'
 mount(el=>{
   const chart=$('#largeMap'),note=$('#previewNote'),entries=el.querySelectorAll('.waypoints button')
   const set=(group,target=group?.e)=>{
     drawMap(chart,v)
     note.textContent=defaultText
     if(!group)return
     const c=chart.getContext('2d'),ratio=chart.width/W
     const path=route(v.w,v.hero,approach(target),32)
     c.save()
     c.lineJoin='round';c.beginPath();c.moveTo(v.hero.x*ratio,v.hero.y*ratio)
     for(let q of path)c.lineTo(q.x*ratio,q.y*ratio)
     c.strokeStyle='#0b374cb7';c.lineWidth=8;c.stroke()
     c.setLineDash([6,5]);c.lineWidth=4;c.strokeStyle='#fffbc8';c.stroke()
     c.restore()
     for(const o of group.all){
       let {x,y}=pointOnImage(o)
       c.beginPath();c.arc(x*ratio,y*ratio,o===target?22:13,0,2*Math.PI)
       c.strokeStyle='#20374f';c.lineWidth=9;c.stroke();c.strokeStyle=o===target?'#ffdf77':'#fffbe0';c.lineWidth=5;c.stroke()
     }
     note.textContent='前往 '+group.name+(group.all.length>1?'　·　本区 '+group.all.length+' 处':'')
   }
   set(null)
   entries.forEach((b,i)=>{
     b.onpointerenter=b.onfocus=()=>set(grouped[i]);b.onpointerleave=b.onblur=()=>set(null)
     b.onfocus=()=>{if(b.matches(':focus-visible'))set(grouped[i])}
     b.onblur=()=>set(null)
   })
   const local=e=>{
     const r=chart.getBoundingClientRect()
     const p={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}
     let winner=null,best=Math.min(122,Math.max(76,14*W/r.width))
     for(const group of grouped)for(const o of group.all){
       const length=dist(pointOnImage(o),p)
       if(length<best){best=length;winner={group,o}}
     }
     return {p,...winner}
   }
   let current
   chart.onpointermove=e=>{
     if(e.pointerType==='touch')return
     const {group,o}=local(e)
     if(current===o)return
     current=o;set(group,o)
     chart.style.cursor=o?'pointer':'crosshair'
   }
   chart.onpointerleave=()=>{current=null;set(null)}
   chart.onclick=e=>{
     const {p,o}=local(e)
     if(o&&o.type!=='enemy')go(o)
     else{a.close();navigate(v,p)}
   }
 })
 const mode=n=>{d.resources=n;a.refresh()}
 return `<div class="maplayout"><section class="chart">
 <canvas id="largeMap" width="960" height="720" aria-label="${areas[g.area][0]}地图"></canvas>
 <div class="mapKey"><span>自己</span><span>居民</span><span>敌人</span><span>宝箱与信</span></div>
 <p id="previewNote">${defaultText}</p>
 </section><section><small>快速传送</small>
 ${grid(areas,([name,t,id,k],i)=>btn(picture(id,k,38)+col(name,g.area===i?'回到入口':i===4&&!g.ending?'完成六章开启':g.visited.includes(i)?'已探索':'初访 +100 星钻'),()=>a.travel(i),'choice '+(g.area===i?'selected':''),i===4&&!g.ending),'two')}
 <div class="mapFilter"><b>${areas[g.area][0]}</b><div>${btn('地点',()=>mode(false),d.resources?'light':'primary')+btn('采集',()=>mode(true),d.resources?'primary':'light')}</div></div>
 ${grouped.length?grid(grouped,({name,e,all})=>btn(name+(all.length===1||e.type==='farm'?'':'<small>×'+all.length+'</small>'),()=>go(e),'light '+(e.type==='enemy'?'dangerRoute':'')),'three waypoints'):note('今天已采完，休息后再来看看。')}
 </section></div>`
}
