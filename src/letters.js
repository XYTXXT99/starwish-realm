import {random} from './random.js'
import {careers,secrets,rambles} from './vignettes.js'
import {memories} from './tales.js'
import {like,give,record,tick,petName,contents} from './model.js'

export const milestones=[15,35,60]
export const chapters=['初识','往事','约定']
const opening=['走！有件事想请你帮忙。','这件事，我想了几天才敢问你。','也许今天会是值得记住的一天。','我直说啦。','这儿很安静，刚好能慢慢说。','你也觉得奇怪吧？','来猜猜我今天碰到了什么。','谢谢你愿意抽时间来。']
export const talents=['并肩 · 同行时旅人攻击提高 8%','守望 · 同行时旅人受伤降低 8%']
export const affinitySkill=n=>n.pages?.[2]?.choice
export const lettersFor=(g,n)=>(n.pages||[]).filter(e=>e.day<g.day&&!e.opened)
export const unread=g=>g.npcs.reduce((sum,n)=>sum+lettersFor(g,n).length,0)
export function optionsFor(g,n){
 const part=n.pages?.length||0
 const tasks=random(g.seed+'.ramble.'+n.id+'.'+g.day).shuffle([0,1,2,3,4,5,6,7]).slice(0,2)
 const scenes=tasks.map(k=>({k,chapter:-1}))
 if(part<3)scenes.unshift({k:-1,chapter:part})
 return scenes
}
export function occasion(n,e){
 const personal=e.chapter>=0
 const secret=secrets[n.secret],trade=Object.hasOwn(careers,n.job)?careers[n.job]:careers.学者
 const act=e.chapter===0?trade:personal?secret:rambles[e.k]
 const final=e.chapter===2,offset=final?5:0
 let story=act[2+offset]
 if(e.chapter===0)story=opening[n.nature]+story
 if(e.chapter===1)story=memories[n.secret]+story
 if(final)story=secret[5+n.pages[1].choice]+secret[7]
 return {
   title:act[0]+(final?' · 归处':''),scene:act[1],story,
   answers:act.slice(3+offset,5+offset),letter:e.choice==null?'':act[5+offset+e.choice],
   reward:personal?{1:[85,120,200][e.chapter],...(final?{2:2}:{})}:{1:55,[act[7]]:1}
 }
}
export function travelWith(g,n,e,choice){
 if(!n||n.outing===g.day||n.affinity<15||n.id>=18&&!g.partners.includes(n.id)||![0,1].includes(choice))return
 if(!optionsFor(g,n).some(o=>o.k===e.k&&o.chapter===e.chapter)||e.chapter>=0&&n.affinity<milestones[e.chapter])return
 const entry={chapter:e.chapter,k:e.k,choice,day:g.day,pet:g.pet,opened:false,look:{...g.look}}
 const evt=occasion(n,entry),personal=entry.chapter>=0
 if(personal)(n.pages??=[]).push(entry)
 else{
  (n.walks??=[]).unshift(entry)
  n.walks.length=Math.min(n.walks.length,5)
 }
 n.outing=g.day
 tick(g,'date')
 if(personal)tick(g,'pages')
 if(entry.chapter===2)tick(g,'oath')
 const grew=like(g,n,personal?10:7)
 if(g.pet>=0)g.animals[g.pet].love+=2
 give(g,evt.reward)
 const thanks=[grew?'好感 +'+grew:'',g.pet>=0?petName(g,g.pet)+'亲密度 +2':'',contents(evt.reward)].filter(Boolean).join('　')
 record(g,'与'+n.name+' · '+evt.title+'。'+evt.answers[choice]+'。'+(personal?'明早会有信来。':evt.letter))
 return {entry,thanks}
}
export function readLetter(g,n,i){
 const e=n.pages?.[i]
 if(!e||e.day>=g.day||e.opened)return
 e.opened=true
 tick(g,'read')
 const gift=[{[n.gift]:1},{3:3},{2:1}][i]
 give(g,gift)
 const msg=n.name+'随信送来了 '+contents(gift)
 record(g,msg)
 return msg
}
export function past(g,n){
 return [...(n.pages||[]),...(n.walks||[])].sort((x,y)=>y.day-x.day)
}
export function recall(g,n){
 const entry=past(g,n)[0]
 if(!entry||entry.day>=g.day)return
 const evt=occasion(n,entry)
 return entry.chapter===2?'那天，在'+evt.title.replace(' · 归处','')+'，我们做了个约定。我一直记得。':
 '还记得「'+evt.title+'」吗？'+evt.letter
}
