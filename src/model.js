import {range,clamp,random,title} from './random.js'
import {citizens,worldFlavor} from './people.js'
import {tales,goals,voices,memories,badges} from './tales.js'
import * as C from './catalog.js'
import {bestFood} from './bonds.js'

export const newGarden=()=>({guest:-1,visits:{}})
export const newSky=()=>({rites:[-1,-1,-1,-1],lit:false,fish:0,leader:-1})
export function create(seed,name,look,talent=0,mode=1,pet=1){
 let g={version:1,sightings:[],sky:newSky(),garden:newGarden(),seed,name,world:title(seed),look,talent,mode,day:1,time:480,area:0,x:0,y:0,
   flavor:worldFlavor(seed),npcs:citizens(seed),skills:range(7,()=>0),level:1,xp:0,hp:100,
   bag:{0:420+(talent===2?250:0),1:320,2:10,3:0,5:4,6:2,8:2,9:4,13:3,15:3,18:2},
   gear:[0,1,2,3],equip:[0,3,-1],spells:[0,2],
   party:[],partners:[],pet,animals:{[pet]:{love:0,nick:''}},pity:[[0,0,0],[0,0,0]],wishes:[],wishTarget:[-1,-1],
   rolls:{},history:[],visited:[0],flags:{},stats:{level:1,trip:1,observe:0},choices:{},orders:[],plot:[],story:0,
   stamps:[],notices:[],log:[],away:[],room:[{i:0,x:0,y:0},{i:1,x:3,y:1},{i:6,x:5,y:0},{i:12,x:0,y:2}],
   decor:{0:1,1:1,6:1,12:1,7:1,13:1,32:1},floor:0,store:null,chick:null,
   pickups:{},enemies:{},questCount:0,dungeon:0,furthest:0,gifted:{},edited:0,play:0,side:{},fetes:[],fair:[],dayMail:[],ending:false}
 g.flavor.event=[...g.flavor.event.filter(i=>i!==5),5]
 g.hp=maxHP(g)
 g.plot=range(6,i=>i===0?{i:12,when:1}:null)
 g.npcs=uniqueCast(g.npcs,look)
 record(g,'你在'+g.world+'醒来。怀里有十张祈愿券，和一张没有画完的星图。')
 return g
}
function uniqueCast(people,hero){
 const ids=new Set([hero.face])
 for(let n of people){
  let j=n.look.face
  while(ids.has(j))j=(j+2)%108
  n.look.face=j;ids.add(j)
 }
 return people
}
export function record(g,text){
 g.log.unshift({day:g.day,text});g.log.length=Math.min(70,g.log.length)
}
export function tick(g,k,n=1){
 g.stats[k]=(g.stats[k]||0)+n
}
export function stepRng(g,tag){
 g.rolls[tag]=(g.rolls[tag]||0)+1
 return random(g.seed+'-'+tag+'-'+g.rolls[tag])
}
export function season(g){return (g.flavor.season+Math.floor((g.day-1)/7))%4}
export function fair(g){return g.day%7===3||g.day%7===0}
export function weather(g){
 if(g.area===4)return 3
 if(g.day===1)return g.flavor.weather
 let r=random(g.seed+'cloud'+g.day)
 return r.of([0,0,0,season(g)===3?4:1,1,2,3])
}
export function skill(g,i){return Math.min(25,Math.floor(Math.sqrt(g.skills[i]/4)))}
export function train(g,i,amount=1){g.skills[i]+=amount;xp(g,amount*4)}
export function needXP(g){return 42+g.level*18}
export function xp(g,amount){
 if(g.pet===4)amount*=1+petBonus(g)/100
 g.xp+=Math.round(amount)
 while(g.xp>=needXP(g)){
  g.xp-=needXP(g);g.level++;g.hp=maxHP(g);g.stats.level=g.level
  g.notices.push('升至 Lv.'+g.level+' · 生命已恢复')
 }
}
export const petLevel=(g,i)=>1+Math.floor(Math.sqrt((g.animals[i]?.love||0)/4))
export const petBonus=g=>g.pet<0?0:Math.ceil(C.petValues[g.pet]*(.88+petLevel(g,g.pet)*.12))
export const petName=(g,i)=>g.animals[i]?.nick||C.creatures[i]
export const maxHP=g=>100+g.level*8+(g.talent===0?25:0)+(C.equipment[g.equip[1]]?.amt||0)+(g.pet===7?petBonus(g):0)+(g.choices[2]===2?35:0)
export const power=g=>Math.floor((11+g.level*2+skill(g,0)+g.equip.reduce((n,i)=>n+(i<0||C.equipment[i].slot===1?0:C.equipment[i].amt),0)+(g.choices[0]===2?4:0)+([0,8,10,11].includes(g.pet)?petBonus(g):0))*(g.talent===0?1.18:1)*(g.sky?.leader===1?1.12:1)*(1+.08*g.party.filter(i=>g.npcs[i].pages?.[2]?.choice===0).length))
export const value=(g,i)=>Number.isInteger(+i)?(g.bag[i]||0):(g.stats[i]||0)
export const what=i=>C.itemNames[i]||goals[i]
export function can(g,req){return Object.entries(req).every(([k,n])=>value(g,k)>=n)}
export function give(g,map,sign=1){
 for(let [k,n] of Object.entries(map)){
  if(C.itemNames[k])g.bag[k]=(g.bag[k]||0)+sign*n
 }
}
export const contents=(o)=>Object.entries(o).filter(([k,n])=>n>0).map(([k,n])=>what(k)+' ×'+n).join('、')
export function pay(g,req){if(!can(g,req))return false;give(g,req,-1);return true}
export function getRewards(g,loot){give(g,loot);return contents(loot)}
export const spellOpen=(g,i)=>i<3||g.level>=i*2-3
export function price(g,i,buy=false){
 const rate=1+(g.flavor.rule===3?.15:0)+skill(g,2)*.016+(g.talent===2?.2:0)+(g.pet===6?petBonus(g)/100:0)
 const mul=random(g.seed+'mkt'+g.day+'-'+i).span(.87,1.21)
 return Math.round(C.prices[i]*mul*(buy?2.12:Math.min(rate,1.86)*(g.sky?.leader===2?1.15:1)))
}
export function trade(g,i,qty,buy){
 if(!C.prices[i]||qty<1)return
 const coins=price(g,i,buy)*qty
 if(!pay(g,buy?{0:coins}:{[i]:qty}))return
 give(g,buy?{[i]:qty}:{0:coins})
 if(!buy){tick(g,'sell',qty);train(g,2,Math.min(qty,4))}
 return buy?'购入 '+C.itemNames[i]+' ×'+qty:'出售成功 · +'+coins+' 金币'
}
export function make(g,i){
 if(!C.dishes[i]||!pay(g,C.dishes[i]))return
 const extra=stepRng(g,'cook')()<(g.choices[2]===0?.25:0)+.012*skill(g,5)
 train(g,5,2);tick(g,'craft')
 return '制作成功 · '+getRewards(g,{[i]:extra?2:1})
}
export function forge(g,i){
 const item=C.equipment[i]
 if(!item||g.gear.includes(i)||!pay(g,item.cost))return
 g.gear.push(i);train(g,5,3)
 return '锻造完成 · '+item.name
}
export function plant(g,id,i){
 if(!C.crops.includes(i)||g.plot[id]||!pay(g,{0:C.seedPrice(i)}))return
 g.plot[id]={i,when:g.day+C.growing(i)}
 if(weather(g)===1&&C.growing(i)>1)g.plot[id].when-=1
 return '种下了'+what(i)+' · 第 '+g.plot[id].when+' 日成熟'
}
export function reap(g,id){
 const crop=g.plot[id]
 if(!crop||crop.when>g.day)return
 const n=2+(g.sky?.leader===2)+(g.flavor.rule===0)+(g.talent===1)+(g.choices[1]===0)
   +(stepRng(g,'reap')()<skill(g,1)*.017+(g.pet===1?petBonus(g)/100:0))
 g.plot[id]=null;tick(g,'harvest',n);train(g,1,2)
 return '收获 '+getRewards(g,{[crop.i]:n,1:12})
}
export function forage(g,e){
 if(g.pickups[e.id]||!e.goods)return
 let r=stepRng(g,'pick')
 let bonus=(g.pet===9||e.goods===6&&g.pet===3)?petBonus(g)*.01:0
 let count=(r()<.16+bonus+.01*skill(g,4)?2:1)
 let loot={[e.goods]:count}
 if(e.goods===6){tick(g,'mine');if(g.flavor.rule===2||r()<.29)loot[7]=1}
 if(e.goods===7)tick(g,'mine')
 if(r()<.13)loot[1]=30
 if(e.type==='chest'){
  loot[0]=r.n(81)+70;loot[1]=100+r.n(70)+(g.talent===4?70:0)+(g.flavor.rule===4?80:0)+(g.pet===2?petBonus(g):0)+(g.choices[4]===1?55:0)
  if(r()<.18)loot[2]=1
  if(r()<.1)loot[19]=1
  tick(g,'chest')
 }
 tick(g,'pick');train(g,4,e.type==='chest'?3:1)
 g.pickups[e.id]=g.day
 return '获得 '+getRewards(g,loot)
}
export function catchFish(g,perfect){
 let r=stepRng(g,'fish')
 let n=(1+(g.talent===3)+(g.flavor.rule===1&&g.area===2)+(g.choices[2]===1))*(r()<skill(g,3)*.012+(g.pet===5?petBonus(g)/100:0)?2:1)
 let loot={11:n,1:perfect?42:16}
 if(perfect&&r()<.35)loot[7]=1
 tick(g,'fish');train(g,3,2)
 return (perfect?'完美！':'上钩！')+getRewards(g,loot)
}
export function storeGoods(g,i,n){
 if(g.store||!C.edible.includes(i)||!pay(g,{[i]:n}))return
 g.store={i,n,income:Math.round(price(g,i)*n*(g.choices[4]===0?1.95:1.45))}
 return '已经上架，明早送达货款。'
}
export function nextDay(g){
 if(g.store){
  give(g,{0:g.store.income});tick(g,'sell',g.store.n);train(g,2,g.store.n)
  record(g,'摊位卖出'+what(g.store.i)+' ×'+g.store.n+'，收入 '+g.store.income+' 金币。')
  g.dayMail.push('摊位收入 '+g.store.income+' 金币');g.store=null
 }
 g.day++;g.time=420;g.enemies={};g.pickups={};g.gifted={}
 g.hp=maxHP(g)
 if(g.chick&&--g.chick.left<=0){
  let pet=g.chick.id;g.chick=null
  adopt(g,pet);g.dayMail.push('孵化成功 · '+C.creatures[pet]);record(g,'蛋里钻出了一只'+C.creatures[pet]+'！')
 }
 if(g.sky?.leader===0){give(g,{2:1});g.dayMail.push('星邮 · 祈愿券 ×1')}
 if(g.choices[0]===0){give(g,{0:90});g.dayMail.push('渡船收入 90 金币')}
 if(g.choices[0]===1){give(g,{8:2});g.dayMail.push('月藤开花 · 月光花 ×2')}
 if(fair(g))g.dayMail.push(C.seasonsFair[season(g)]+'开始了！点时间打开节庆日历，可以邀约出游。')
 if(g.plot.some(p=>p&&p.when<=g.day))g.dayMail.push('农田有作物成熟了')
 if(g.animals[g.pet])g.animals[g.pet].love++
 for(const trip of g.away)if(trip.end===g.day)g.dayMail.push(petName(g,trip.id)+'带着礼物回来了，去幻兽图鉴看看吧！')
 g.orders=g.orders.filter(o=>o.accepted)
}
export function adopt(g,i){
 if(g.animals[i]){g.animals[i].love+=4;return false}
 if(g.garden?.guest===i)g.garden.guest=-1
 g.animals[i]={love:0,nick:''};return true
}
export function birth(g){
 if(g.chick||!pay(g,{19:1}))return
 const r=stepRng(g,'egg'),ids=range(12).filter(i=>!g.animals[i])
 g.chick={id:r.of(ids.length?ids:range(12)),left:2}
 return '孵化开始 · 两天后破壳'
}
export function feed(g,i,k){
 const a=g.animals[i]
 if(!a||!C.edible.includes(k)||!pay(g,{[k]:1}))return
 a.love+=(k===bestFood[i]?7:4)*(g.choices[3]===2?2:1)
 train(g,6)
 return petName(g,i)+(k===bestFood[i]?'一下就认出了最爱的味道。':'吃得很满足。')+' 亲密度 +'+(k===bestFood[i]?7:4)*(g.choices[3]===2?2:1)
}

export const wishPrice=(g,n)=>({2:Math.min(n,value(g,2)),1:Math.max(0,n-value(g,2))*160})
export const poolList=(g,pool)=>pool===0?g.npcs.slice(18):C.creatures.map((name,id)=>({name,id,grade:C.petGrade[id]}))
export function owns(g,pool,id){return pool?!!g.animals[id]:g.partners.includes(id)}
export function recruit(g,pool,id){
 if(pool){return adopt(g,id)}
 if(g.partners.includes(id))return false
 g.partners.push(id);if(!g.party.length)g.party.push(id)
 return true
}
export function draw(g,pool,count){
 if(![1,10].includes(count)||!pay(g,wishPrice(g,count)))return
 const list=poolList(g,pool),p=g.pity[pool],out=[]
 for(let j=0;j<count;j++){
  const r=stepRng(g,'wish'+pool),u=r()
  let grade=u<.005?3:u<.05?2:u<.30?1:0
  if(p[0]>=9)grade=Math.max(1,grade)
  if(p[1]>=49)grade=Math.max(2,grade)
  if(p[2]>=99)grade=3
  for(let i=0;i<3;i++)p[i]=grade>i?0:p[i]+1
  const picks=list.filter(k=>k.grade===grade)
  const featured=picks.find(k=>k.id===g.wishTarget[pool])
  const e=featured&&r()<.5?featured:r.of(picks)
  let fresh=recruit(g,pool,e.id)
  let rebate=fresh?0:[1,3,12,30][grade]
  if(rebate)give(g,{3:rebate})
  out.push({pool,id:e.id,grade,fresh,rebate,day:g.day})
  tick(g,'draw')
 }
 g.wishes.unshift(...out.slice().reverse());g.wishes.length=Math.min(150,g.wishes.length)
 return out
}
export const shardCost=t=>[6,15,40,88][t]
export function redeem(g,pool,id){
 const k=poolList(g,pool).find(k=>k.id===id)
 if(!k||owns(g,pool,id)||!pay(g,{3:shardCost(k.grade)}))return
 recruit(g,pool,id);return '获得 '+k.name
}
export function gift(g,npc,k){
 if(!npc||npc.gave===g.day||+k<5||!pay(g,{[k]:1}))return
 npc.gave=g.day;tick(g,'gift')
 const fav=+k===npc.gift,days=(g.day-1)%28+1===npc.bday
 const bonus=like(g,npc,(fav?11:5)*(days?2:1))
 return (fav?'你还记得我最喜欢什么！':'谢谢你特地带给我。')+'  好感 +'+bonus
}
export function like(g,npc,amount){
 let a=npc.affinity
 npc.affinity=clamp(a+amount+Math.floor(skill(g,6)*.25),0,100)
 g.stats.friend=Math.max(g.stats.friend||0,npc.affinity)
 train(g,6)
 return npc.affinity-a
}
export function talk(g,n){
 const r=random(g.seed+'talk'+g.day+'n'+n.id)
 if(n.last===g.day){
   n.spoke=(n.spoke||0)+1
   let text=[...voices[n.nature],'我从'+n.from+'来，没事就喜欢'+n.hobby+'。你呢？','这几天很想要一份'+what(n.gift)+'。如果你路过集市能帮我留意一下吗？',
   '我有个朋友叫'+g.npcs[n.friend].name+'，有机会也介绍给你认识。','那边有条小路通往月光森林。看见古树就知道快到啦。',
   n.affinity>=25?memories[n.secret]:'其实，我还有个秘密。等我们再熟悉一点就告诉你。']
   return text[(r.n(text.length)+n.spoke)%text.length]
 }
 let msg=r.of(voices[n.nature])
 if(!n.last){
  tick(g,'meet')
  msg='我叫'+n.name+'，是从'+n.from+'来的'+n.job+'。'+msg
 }else if(n.affinity>=25&&r()<.38)msg=memories[n.secret]
 else if(weather(g)===1)msg='下雨了，屋檐下的位置留给你。'+msg
 else if(g.time>=1140)msg='这么晚还没回家？'+msg
 n.last=g.day;n.spoke=0
 let a=like(g,n,4+(g.choices[1]===1?2:0))
 return msg+(a?'  · 好感 +'+a:'')
}
export function request(g,id){
 let n=g.npcs[id],o=g.orders.find(x=>x.id===id)
 if(o)return o
 const r=random(g.seed+':jobs:'+id+'@'+g.day+'-'+n.quest)
 const small=[5,6,8,9,10,11,12,13,14],large=[15,16,17,18,20,21,22,23,24,25,26,27,28,29]
 const k=g.day>1&&r()<.32?r.of(large):r.of(small)
 const num=C.prices[k]>50?1:r.n(2)+2
 return {id,k,num,prize:{0:Math.ceil(C.prices[k]*num*1.7)+40,1:80+r.n(5)*20},reason:r.n(6),accepted:false}
}
export function complete(g,id){
 const job=request(g,id),n=g.npcs[id]
 if(n.completed===g.day||!pay(g,{[job.k]:job.num}))return
 n.completed=g.day;n.quest++
 g.orders=g.orders.filter(o=>o.id!==id)
 like(g,n,9);tick(g,'quest');train(g,4,2)
 const msg='完成了'+n.name+'的委托 · '+getRewards(g,job.prize)
 record(g,msg);return msg
}
export function storyDecision(g,j){
 const id=g.flavor.event[g.story],e=tales[id],choice=e?.choices[j]
 if(!choice||!pay(g,choice[2]))return
 g.choices[id]=j;g.story++;g.tracking=null
 train(g,4,5)
 let reward={0:160,1:260,2:1}
 if(id===1&&j===2)reward[2]+=5
 if(id===3&&j===0)reward[19]=1
 if(id===3&&j===1&&!adopt(g,0))reward[3]=12
 if(id===4&&j===2)reward[1]+=900
 if(id===5){
   if(j===0)reward[2]+=10
   if(j===1){if(g.gear.includes(25))reward[3]=40;else g.gear.push(25)}
   if(j===2)reward[0]+=2600
   g.ending=true
 }
 const result=choice[3]+' · '+getRewards(g,reward)
 record(g,e.title+' · '+choice[0]+'。'+result)
 return result
}
export function claim(g,i){
 const [title,key,amt]=badges[i]
 if(g.stamps.includes(i)||value(g,key)<amt)return
 g.stamps.push(i)
 return title+' · '+getRewards(g,{1:120,0:100})
}
export function noteSighting(g,i){
 if(!Number.isInteger(i)||i<0||i>15)return
 g.sightings??=[]
 if(g.sightings.includes(i))return
 g.sightings.push(i)
 g.stats.observe=g.sightings.length
}
export function win(g,e){
 if(g.enemies[e.id])return
 noteSighting(g,e.k)
 g.enemies[e.id]=true;tick(g,'kill')
 const r=stepRng(g,'combat'),boss=e.k>=8
 let prize={0:boss?180:18+r.n(20),1:boss?170:10+r.n(12),[r.of([5,6,7,8,9,10,11,18])]:boss?3:1}
 if(boss){
  tick(g,'boss');prize[2]=1;if(r()<.45)prize[19]=1
  if(g.area===3)g.furthest=Math.max(g.furthest,g.dungeon+1)
 }
 train(g,0,boss?10:3)
 if(g.pet>=0)g.animals[g.pet].love++
 return C.beastNames[e.k]+' · '+getRewards(g,prize)
}
