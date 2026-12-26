import {picture,actions,row,col,grid,note,heading,icon,text} from './ui.js'
import {travelWith,optionsFor,readLetter,occasion,milestones,chapters,talents,lettersFor,past} from './letters.js'
import {path} from './art.js'
import {petName} from './model.js'
const print=(a,u,n,entry)=>u.btn(icon('download',17)+'纪念画',()=>a.open('postcard',{id:n.id,entry}))
const ready=(g,e)=>e.day<g.day&&e.chapter>=0&&!e.opened
export function invitations(a,u,d){
 const {g}=a,n=g.npcs[d.id],opts=optionsFor(g,n)
 const trip=(entry)=>{
   const m=occasion(n,entry),locked=n.affinity<milestones[entry.chapter]
   const caption=entry.chapter<0?'随心闲游':'个人故事 · '+chapters[entry.chapter]
   return u.btn('<span class="inviteArt" style="--at:url('+path(m.scene)+')"></span><span>'+caption+'</span><strong>'+m.title+'</strong><span>'+(locked?'好感 '+milestones[entry.chapter]+' 开启':'前往 '+icon('next',15))+'</span>',()=>{
    a.speak();a.jump('outing',{id:n.id,entry,background:m.scene})
   },'inviteScene'+(locked?' locked':''),locked)
 }
 return row(u.face(n.look)+col('与'+n.name+'一起出游','好感 '+n.affinity+'　·　同一人每天可出游一次'),g.pet>=0?picture('pets',g.pet,48):'')+
 grid(opts,trip,'trips '+(opts.length===2?'two':'three'))+
 note('选择地点后可以返回。做出决定才会记下这次出游。'+(g.pet>=0?petName(g,g.pet)+'也会和你们一起出发。':''))+
 (past(g,n).length?actions(u.btn('查看共同回忆',()=>a.jump('album',{id:n.id}))):'')
}
export function outing(a,u,d){
 const {g}=a,n=g.npcs[d.id],e=d.entry,evt=occasion(n,e)
 const take=j=>{
   const result=travelWith(g,n,e,j)
   if(!result)return a.back()
   const prev=a.stack.at(-2)
   if(prev?.key==='talk')prev.data.msg='谢谢你陪我出来。'+(e.chapter<0?occasion(n,result.entry).letter:'明天记得看看信箱。')
   a.audio('rare')
   a.jump('keepsake',{id:n.id,...result})
 }
 const frame='<div class="paperFace">'+u.face(n.look,'big',true,n.affinity>20)+(g.pet>=0?picture('pets',g.pet,110,'outingPet'):'')+'</div>'
 return '<div class="bio dialog stroll">'+frame+'<section><small>'+n.name+'　·　'+(e.chapter<0?'闲游':chapters[e.chapter])+'</small><h2>'+evt.title+'</h2>'+
 '<div class="speech">'+evt.story+'</div>'+
 grid(evt.answers,(s,j)=>u.btn(col(s,e.chapter===2?talents[j]:'' )+icon('next',15),()=>take(j),'choice'),'single')+
 actions(u.btn('换个地方',()=>a.jump('invitations',{id:n.id}),'light'))+
 note(e.chapter===2?'这次选择将决定同行时生效的能力。':e.chapter>=0?'明天会收到一封来信。':'一起度过一段自由时光。')+'</section></div>'
}
export function keepsake(a,u,d){
 const {g}=a,n=g.npcs[d.id],e=d.entry,m=occasion(n,e)
 const pending=ready(g,e),tomorrow=e.chapter>=0&&g.day<=e.day
 const head='<div class="letterHead" style="--at:url('+path(m.scene)+')">'+u.face(n.look)+col(m.title,'第 '+e.day+' 日 · '+n.name)+(e.pet>=0?picture('pets',e.pet,82):'')+'</div>'
 const ack=()=>{
   const reward=readLetter(g,n,e.chapter)
   if(reward){a.audio('good');a.notify(reward);a.refresh()}
 }
 return head+heading(m.answers[e.choice])+(d.thanks?note(d.thanks):'')+
 (tomorrow?text('在明天见','临别时，'+n.name+'去买了张新信纸。明天打开「同行」就能读到这封信。'):
 e.chapter<0?'<p>'+m.letter+'</p>':
 '<div class="letterBody"><small>给 '+g.name+'</small><p>'+m.letter+'</p><b>'+n.name+'</b></div>')+
 (e.chapter===2?note('同行能力已生效　'+talents[e.choice]):'')+
 actions(u.btn('返回',()=>a.back()),print(a,u,n,e),pending?u.btn('收下随信礼物',ack,'primary'):e.opened?note('礼物已收下'):'')
}
export function album(a,u,d){
 const {g}=a,n=g.npcs[d.id]
 const all=n?[n]:g.npcs
 const entries=all.flatMap(actor=>past(g,actor).map(e=>({entry:e,n:actor})))
 entries.sort((a,b)=>Number(ready(g,b.entry))-Number(ready(g,a.entry))||b.entry.day-a.entry.day)
 const unread=all.reduce((s,actor)=>s+lettersFor(g,actor).length,0)
 const open=(n,e)=>a.open('keepsake',{id:n.id,entry:e})
 return heading((n?n.name+'的故事':'往来书信')+' · '+unread+' 封待收')+
 (n?note('初识、往事和约定分别在好感 15、35、60 时开启。完成前一章后，次日可继续。'):'')+
 (entries.length?grid(entries,({entry:e,n})=>u.btn(u.face(n.look)+col(occasion(n,e).title,'第 '+e.day+' 日　'+n.name)+
 '<small class="'+(ready(g,e)?'coral':'')+'">'+(e.chapter<0?'闲游':e.opened?'已读':ready(g,e)?'新信':'明日寄达')+'</small>',()=>open(n,e),'choice'),'two'):
 note('还没有出游记录。和一位朋友达到 15 好感，交谈时邀请对方出游。'))+
 note('每位朋友永久保留三篇个人故事和最近五次闲游。每场回忆都能保存为纪念画。')
}
