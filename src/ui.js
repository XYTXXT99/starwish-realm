import {icon} from './icons.js'
import {portrait,portraitID} from './portrait.js'
import {fetchArt} from './art.js'
import {sprite,cells,sheet,art} from './art.js'
import {goodsPicture,itemNames,rarities,ranks} from './catalog.js'
import {value} from './model.js'
export {icon}
export const $=q=>document.querySelector(q)
export const $$=q=>Array.from(document.querySelectorAll(q))
export const safe=s=>String(s).replace(/[<>&"'`]/g,'')
export const timeText=t=>[Math.floor(t/60)%24,Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join('∶')
export const duration=t=>Math.floor(t/3600)+' 时 '+Math.floor(t/60)%60+' 分'
export const pick=(a,k)=>a[((k%a.length)+a.length)%a.length]
export const num=n=>Math.floor(n).toLocaleString('zh-CN')
export const picture=(id,k,sz=48,cls='')=>`<canvas class="picture ${cls}" width="${Math.min(512,Math.ceil(sz*2))}" height="${Math.min(512,Math.ceil(sz*2))}" data-pic="${id},${k}" style="width:${sz}px;height:${sz}px" aria-hidden="true"></canvas>`
export const item=(i,n=32)=>picture(...goodsPicture(+i),n)
export const badge=(grade)=>`<b class="grade" style="--rank:${rarities[grade]}">${ranks[grade]}</b>`
export const meter=(a,b,tone='',txt='')=>`<div class="meter ${tone}"><i style="width:${Math.min(100,Math.max(0,a*100/b))}%"></i>${txt?`<span>${txt}</span>`:''}</div>`
export const coins=(g,list=[0,1,2])=>`<div class="coins">${list.map(i=>`<span title="${itemNames[i]}">${item(i,23)}${num(value(g,i))}</span>`).join('')}</div>`
export const note=txt=>`<div class="note">${txt}</div>`
export const heading=(title,suffix='')=>`<div class="heading"><h3>${title}</h3>${suffix}</div>`
export const grid=(a,fn,cls='')=>`<div class="grid ${cls}">${a.map(fn).join('')}</div>`
export const row=(left,right='',cls='')=>`<div class="row ${cls}">${left}${right}</div>`
export const col=(title,sub='')=>`<div class="col"><strong>${title}</strong>${sub?`<small>${sub}</small>`:''}</div>`
export const keyCap=t=>`<kbd>${t}</kbd>`
export const text=(title,p)=>`<h3>${title}</h3><p>${p}</p>`
export const actions=(...buttons)=>`<div class="actions">${buttons.join('')}</div>`
export function pictureFill(el){
 for(let cv of el.querySelectorAll('canvas[data-pic]')){
   let [id,k]=cv.dataset.pic.split(',');k=+k
   const [a,b]=sheet(id,k)
   if(!cells[a]?.[b])continue
   const draw=()=>{
     const [, ,w,h]=cells[a][b],s=cv.width/Math.max(w,h)
     sprite(cv.getContext('2d'),a,b,cv.width/2,cv.height/2,w*s,h*s,.5,.5)
   }
   if(art[a])draw()
   else fetchArt(a).then(()=>{if(cv.isConnected)draw()}).catch(()=>{})
 }
}
export function scope(){
 let seq=0,acts={},looks=[],onmount=[]
 const bind=f=>{let id=++seq;acts[id]=f;return id}
 const mount=f=>onmount.push(f)
 const btn=(label,fn,cls='',disabled=false,hint='')=>`<button type="button" class="${cls}" data-a="${bind(fn)}" ${disabled?'disabled':''} ${hint?'aria-label="'+safe(hint)+'" title="'+safe(hint)+'"':''}>${label}</button>`
 const ico=(k,f,hint,cls='')=>btn(icon(k),f,'round '+cls,false,hint)
 const tabs=(names,j,f)=>`<nav class="tabs">${names.map((l,i)=>btn(l,()=>f(i),i===j?'on':'')).join('')}</nav>`
 const face=(o,cls='',big=false,smile=false)=>{
   const id=looks.push({o,big,smile})-1
   return `<canvas class="face ${cls}" data-face="${id}" width="${big?560:152}" height="${big?560:152}"></canvas>`
 }
 const install=(el,html,app)=>{
  el.innerHTML=html
  el.onclick=event=>{
   const b=event.target.closest('button[data-a]')
   if(!b||!el.contains(b)||b.disabled)return
   if(!b.classList.contains('natural'))app.audio('click')
   acts[b.dataset.a]?.(event)
  }
  pictureFill(el)
  for(let cv of el.querySelectorAll('[data-face]')){
    let {o,big,smile}=looks[cv.dataset.face]
    if(!o)continue
    portrait(cv,o,0,{icon:!big,smile})
    if(big){
      cv.animated={o,smile}
      const sheet='cast'+(1+Math.floor(portraitID(o)/6))
      fetchArt(sheet).then(()=>{if(cv.isConnected)portrait(cv,o,0,{smile})}).catch(()=>{})
    }
  }
  for(let f of onmount)f(el)
 }
 return {btn,ico,face,bind,mount,tabs,install}
}
export function animatePortraits(app,t){
 if(app.config.still||!app.panel)return
 for(let cv of $$('canvas.face.big')){
   if(!cv.animated)continue
   const {o,smile}=cv.animated
   const r=cv.getBoundingClientRect()
   portrait(cv,o,t,{smile,speaking:app.speaking>performance.now(),x:(app.pointer.x-r.left-r.width*.5)/innerWidth,y:(app.pointer.y-r.top-r.height*.5)/innerHeight})
 }
}
