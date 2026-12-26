import {season,fair,can,pay,getRewards,stepRng,catchFish,adopt,give,value,maxHP,record,petName} from './model.js'
import {seasonsFair,festivals,creatures,services,areas,buildings} from './catalog.js'
import {finishPeace} from './sky.js'
import {syncTeam} from './play.js'
import {req} from './life.js'
import {range} from './random.js'
import {icon,actions,text,grid,heading,row,note,picture,item,coins,col,$,timeText} from './ui.js'
export function message(a,u,d){
 return (d.pic?'<div class="center">'+picture(...d.pic,115)+'</div>':'')+'<p>'+d.message+'</p>'+actions(d.cancel?u.btn('取消',()=>a.back()):'',u.btn(d.button||'确定',d.done||(()=>a.back()),'primary'))
}
export function rest(a,u,d){
 let {g}=a
 return heading('第 '+g.day+' 日 · '+timeText(g.time),coins(g,[0]))+text('放下行囊，睡个好觉','醒来时会恢复全部生命，进入下一天。田地生长、摊位结算，野外资源和敌人也会刷新。')+
 actions(u.btn('等到傍晚',()=>{g.time=1120;a.close();a.notify('夜色渐浓，街灯亮了。')},'',g.time>=1110),u.btn('睡到明早',()=>a.dawn(),'primary'))
}
export function clock(a,u,d){
 const g=a.g,k=season(g),[name,t,needs]=festivals[k]
 let open=fair(g),done=g.fair.includes(g.day)
 return text(seasonsFair[k]+' · '+name,t)+req(g,needs)+
 note(done?'已经献上礼物。':open?'今天正在举办，参与可得 3 张祈愿券与 500 金币。':'每季第 3、7 日开放。本季第 '+((g.day-1)%7+1)+' 天。')+
 actions(u.btn('参加节日',()=>{
  if(!open||done||!pay(g,needs))return
  g.fair.push(g.day);let m=getRewards(g,{0:500,2:3});record(g,seasonsFair[k]+' · '+m);a.audio('rare');a.jump('message',{title:'钟声响彻小镇',message:'集市的人群向你挥手，满天金色花瓣从钟楼洒下。获得 '+m})
 },'primary',!open||done||!can(g,needs)))
}
export function fish(a,u,d){
 let {g}=a
 if(!d.cast){
  return '<div class="center">'+picture('items',11,126)+'</div>'+text(d.sky?'星河倒映在云里':'河面泛起了波纹',d.sky?'浮标进入金色区域就收竿，靠近中央可获得两点星光，也可按空格收竿。':'浮标进入金色区域就收竿，越接近中央，收获越好。可以用空格键收竿。')+actions(u.btn('抛竿',()=>{d.cast=true;d.pos=stepRng(g,'float')()*.42+.29;a.refresh()},'primary'))
 }
 if(d.result)return '<div class="center">'+item(11,105)+'</div>'+note(d.result)+actions(u.btn('离开',()=>a.back()),d.sky&&g.sky.fish>=3?u.btn('归还三点星光',()=>finishPeace(a,2),'primary'):u.btn('再钓一次',()=>{d.result=null;d.pos=stepRng(g,'float')()*.42+.29;a.refresh()},'primary'))
 const half=g.talent===3?.205:g.mode===0?.185:.141
 const start=performance.now()
 const pointer=()=>.5+.48*Math.sin((performance.now()-start)*.0026-1.56)
 u.mount(()=>{const el=$('#float');a.onFrame=()=>el.style.left=pointer()*100+'%'})
 const hit=()=>{
  if(performance.now()-start<240)return
  const diff=Math.abs(pointer()-d.pos);d.result=diff<half?catchFish(g,diff<.052):'鱼甩开了钩子。下一次等它游进金色区域。'
  if(d.sky){
   if(diff<half)g.sky.fish=Math.min(3,g.sky.fish+(diff<.052?2:1))
   d.result+=(diff<.052?'　完美收竿！':'')+'　星光 '+g.sky.fish+' / 3'
  }
  a.audio(diff<half?'spark':'dash');a.refresh()
 }
 a.space=hit
 return text('瞄准金色区域','小鱼靠近了，准备收竿。')+
 `<div class="fishing"><i style="left:${(d.pos-half)*100}%;width:${half*200}%"></i><b id="float"></b></div>`+actions(u.btn('收竿',hit,'primary'))
}
export function wild(a,u,d){
 let e=d.e,g=a.g
 const cost={[e.k%2?9:11]:2}
 return '<div class="center">'+picture('pets',e.k,155)+'</div>'+
 text('野生的'+creatures[e.k],g.animals[e.k]?'你们已经结识了。再次喂食可以提升 4 点亲密度。':'它慢慢靠过来，想和你交朋友。')+req(g,cost)+
 actions(u.btn('喂食结识',()=>{
  if(!pay(g,cost))return
  adopt(g,e.k);if(g.pet<0)g.pet=e.k
  syncTeam(a.v);a.remove(e);a.audio('good');a.notify('幻兽已加入图鉴');a.jump('pet',{id:e.k})
 },'primary',!can(g,cost)))
}
export function mystery(a,u,d){
 const {g}=a,e=d.e
 const notes=[
 ['水里的月亮','纸上画着深夜浮起的月亮。把纸船放回水中，静等回应。',{8:3},{1:80}],
 ['旧地图','字迹被雨水洗淡，只剩两枚圆点。一枚指向矿坑，一枚指向林间。',{7:2},{5:5,9:3}],
 ['雨后的包裹','包裹压着一封来信。上面写着，“送给第一个需要它的人”。',{15:2,18:2},{1:130}],
 ['旅店的遗失物','信封上沾着面粉，夹了两张旧票。',{0:260},{2:1}],
 ['行商的约定','邮票画着一只小鸟，喙里衔着一点星光。',{3:2},{1:80,9:3}],
 ['灶台边的便条','“给晚归的人留了一点吃的。别忘记关上院门。”',{16:2},{17:1,14:2}]
 ]
 let [title,s,l,r]=notes[e.event],pick=k=>{
  const reward={...k}
  if(g.talent===4)reward[1]=(reward[1]||0)+70
  let m=getRewards(g,reward);record(g,title+' · '+m)
  a.remove(e);a.notify(m);a.audio('good');a.close()
 }
 const label=k=>Object.entries(k).map(([i,t])=>item(i,25)+' ×'+t).join(' ')
 return text(title,s)+heading('选择一份回礼')+actions(u.btn(label(l),()=>pick(l)),u.btn(label(r),()=>pick(r)))
}
export function gateway(a,u,d){
 const {g}=a,dest=d.dest
 let [name,t,pic,k]=areas[dest]
 return '<div class="center">'+picture(pic,k,140)+'</div>'+text(name,t)+actions(u.btn('查看地图',()=>a.open('map')),u.btn('立即出发',()=>a.travel(dest),'primary'))
}
export function harp(a,u,d){
 return text('小屋里的竖琴','轻触琴弦，音符会从窗户飘出去。')+grid('宫 商 角 徵 羽 高宫'.split(' '),(n,i)=>u.btn(n,()=>a.harp(i),'chord'),'plots')
}
export function act(a,e){
 const {g,v}=a
 if(!e)return
 function info(title,message,done=null){
   a.open('message',{title,message,done})
 }
 function gain(loot){
   a.audio('spark');a.notify(getRewards(g,loot))
 }
 if(e.type==='building')return a.open('inside',{id:e.num,title:buildings[e.num]})
 switch(e.type){
  case 'pick':case 'chest':{
   if(g.pickups[e.id])return
   let msg=a.forage(e);if(msg){a.remove(e);a.notify(msg);a.audio(e.type==='pick'?'good':'spark')}
   return
  }
  case 'beacon':return a.open('beacon')
  case 'guardian':return a.open('keeper',{id:e.k,title:e.label})
  case 'event':return a.open('mystery',{e})
  case 'pet':return a.open('pet',{id:e.id})
  case 'npc':return a.open('talk',{id:e.n.id})
  case 'farm':return a.open('farm',{index:e.index})
  case 'story':return a.open('journal')
  case 'fish':return a.open('fish')
  case 'wild':return a.open('wild',{e})
  case 'wish':return a.open('wish')
  case 'jobs':return a.open('journal',{tab:1})
  case 'sell':return a.open('shop',{tab:3})
  case 'gate':return a.open('gateway',{dest:e.dest})
  case 'well':
   if(g.flags.well===g.day)return info('祈福井','水面倒映着你实现的愿望。明天再来吧。')
   g.flags.well=g.day;return gain(stepRng(g,'well').of([{2:1},{1:100},{8:4},{0:300},{7:2}]))
  case 'floor':
   if(g.furthest<=g.dungeon)return info('通往下一层','守卫的封印还在。打败本层首领后才能下行。')
   return info('星阶亮了','进入遗迹第 '+(g.dungeon+2)+' 层，迎接更强的对手。',()=>{g.dungeon++;a.travel(3)})
  case 'seat':
   g.hp=maxHP(g);a.notify('歇脚片刻 · 生命已恢复');a.audio('good')
 }
}
