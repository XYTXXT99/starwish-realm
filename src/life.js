import * as C from './catalog.js'
import * as M from './model.js'
import {range,clamp,random} from './random.js'
import {tales,goals,badges} from './tales.js'
import {drawMap} from './paint.js'
import {homeArea} from './terrain.js'
import {species} from './people.js'
import {race} from './portrait.js'
import {navigate} from './play.js'
import {$,$$,icon,picture,item,actions,keyCap,col,row,grid,heading,note,coins,meter,duration,num,text,safe,badge} from './ui.js'

export const req=(g,map)=>`<span class="need">${Object.entries(map).map(([i,n])=>`<span class="${M.value(g,i)>=n?'yes':'no'}">${Number.isInteger(+i)?item(i,24):icon('check',16)}${M.what(i)} ${M.value(g,i)}/${n}</span>`).join('')}</span>`
const credit=(i,n)=>`<span class="price">${item(i,22)}${num(n)}</span>`
function exchange(a,fn,exit=false){
 const result=fn()
 if(!result){a.notify('当前条件不足');return}
 a.notify(result);a.audio('good')
 if(exit)a.back()
 else a.refresh()
}
export function bag(a,u,d){
 let {btn,tabs}=u,g=a.g,t=d.tab||0
 const list=Object.keys(g.bag).map(Number).filter(i=>i>=5&&g.bag[i]>0&&(t===0||(t===1?C.edible.includes(i):!C.edible.includes(i))))
 const pick=list.includes(d.pick)?d.pick:list[0]
 let actionsHtml=''
 if(pick!=null){
  const canEat=C.edible.includes(pick),egg=pick===19
  actionsHtml=row(item(pick,62)+col(C.itemNames[pick],num(g.bag[pick])+' 份 · 单价 '+M.price(g,pick)+' 金币'+(canEat?' · 恢复 '+C.restore(pick)+' 生命':'')),
   actions(egg?btn('孵化',()=>exchange(a,()=>M.birth(g)),'primary',!!g.chick):canEat?btn('使用',()=>a.consume(pick),'primary',g.hp>=M.maxHP(g)):'',
    btn('出售',()=>a.open('trade',{i:pick,buy:false}))))
 }
 return coins(g,[0,1,2,3])+tabs(['全部','可食用','材料'],t,i=>{d.tab=i;a.refresh()})+
 (list.length?grid(list,i=>btn(item(i,56)+'<small>'+C.itemNames[i]+'</small><em>×'+num(g.bag[i])+'</em>',()=>{d.pick=i;a.refresh()},'thing '+(pick===i?'selected':'')),'inventory')+`<div class="foot">${actionsHtml}</div>`:note('这里还没有物品。'))+
 actions(btn('装备',()=>a.open('character',{tab:1})),btn('制作',()=>a.open('craft')),btn('集市',()=>a.open('shop')))
}
export function character(a,u,d){
 const {btn,tabs,face}=u,{g}=a
 const tab=d.tab||0
 const stats=()=>`<div class="sheetHero"><div class="paperFace">${face(g.look,'big',true)}</div><div class="summary"><small>${species[race(g.look)]}　·　${C.talents[g.talent][0]}</small><h2>${g.name} <small>Lv.${g.level}</small></h2>
 ${row('生命',g.hp+' / '+M.maxHP(g))}${meter(g.hp,M.maxHP(g),'hp')}
 ${row('经验',g.xp+' / '+M.needXP(g))}${meter(g.xp,M.needXP(g),'xp')}
 ${row('攻击力','<b>'+M.power(g)+'</b>')}
 ${actions(btn('换装',()=>a.open('dress')),btn('装备',()=>{d.tab=1;a.refresh()},'primary'))}</div></div>${note(C.talents[g.talent][1])}${grid(C.skillNames,(k,i)=>row(col(k+' · '+M.skill(g,i)+' 级',C.skillTips[i]),''),'two')}`
 const worn=()=>grid(C.gearSlots,(s,i)=>{let eq=C.equipment[g.equip[i]];return btn((eq?picture('tools',eq.icon,42):icon('plus'))+col(s,eq?.name||'未装备'),()=>{d.slot=i;a.refresh()},'choice '+(d.slot===i?'selected':''))},'three')+
 heading('行囊中的装备',btn('锻造',()=>a.open('craft',{tab:1}),'light'))+
 grid(g.gear.filter(i=>d.slot==null||C.equipment[i].slot===d.slot),id=>{
  let eq=C.equipment[id],on=g.equip[eq.slot]===id
  return row(picture('tools',eq.icon,52)+col(eq.name,eq.desc),btn(on?'已穿戴':'装备',()=>{g.equip[eq.slot]=id;g.hp=Math.min(g.hp,M.maxHP(g));a.audio('good');a.refresh()},on?'light':'primary',on),'slot')
 },'single')+actions(btn('全部装备',()=>{d.slot=null;a.refresh()}))
 let slot=d.spellSlot||0
 const spells=()=>tabs(['Q · '+C.combatSpells[g.spells[0]][0],'F · '+C.combatSpells[g.spells[1]][0]],slot,i=>{d.spellSlot=i;a.refresh()})+
 grid(C.combatSpells,([k,desc,cooldown,tone],i)=>row(icon(['sun','star','heart','wish','sun','dash'][i],19)+col(k+' · '+cooldown+' 秒',desc),btn(!M.spellOpen(g,i)?'Lv.'+(i*2-3)+' 解锁':g.spells[slot]===i?'已携带':'携带',()=>{
   if(g.spells[1-slot]===i)g.spells[1-slot]=g.spells[slot]
   g.spells[slot]=i;a.refresh()
 },'light',!M.spellOpen(g,i)||g.spells[slot]===i),'slot'),'single')
 return tabs(['旅人','装备','魔法'],tab,i=>{d.tab=i;a.refresh()})+[stats,worn,spells][tab]()
}
export function dress(a,u,d){
 const {face,btn,ico,tabs}=u,g=a.g
 const o=d.look??={...g.look}
 let group=Math.floor(o.coat/12)
 return `<div class="sheetHero"><div class="paperFace">${face(o,'big',true)}</div><div class="summary">
 ${heading('衣装染色')}${grid(range(12),i=>btn(''+(i+1),()=>{o.coat=i*12+6;a.refresh()},'choice '+(i===group?'selected':'')),'four')}
 ${heading('发色光泽')+row(ico('prev',()=>{o.shade=(o.shade+127)%128;a.refresh()},'上一发色'),(o.shade+1)+' / 128'+ico('next',()=>{o.shade=(o.shade+1)%128;a.refresh()},'下一发色'))}
 ${actions(btn('确定换装',()=>{g.look=o;a.back()},'primary'))}</div></div>`
}
export function shop(a,u,d){
 const {tabs,btn}=u,g=a.g,i=d.tab||0
 let sell=i===1
 let list=sell?range(40).filter(k=>k>=5&&g.bag[k]>0):[5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]
 if(d.potion&&!sell)list=[18,8,9,7,25,19]
 const market=()=>grid(list,k=>btn(item(k,45)+col(C.itemNames[k],(sell?'持有 '+g.bag[k]:'购入')+' · '+M.price(g,k,!sell)+' 金币'),()=>a.open('trade',{i:k,buy:!sell}),'choice'),'market')
 const decor=()=>grid(C.furnitureNames,(s,k)=>btn(picture(...C.furnishing(k),51)+col(s,C.furnishCost(k)+' 金币 · 有 '+(g.decor[k]||0)),()=>a.open('fBuy',{i:k}),'choice'),'market')
 const store=()=>{
  if(g.store)return heading('今日已营业')+row(item(g.store.i,60)+col(C.itemNames[g.store.i]+' ×'+g.store.n,'次日收取货款'),credit(0,g.store.income),'slot')+note('休息到第二天后，就可以摆放新的商品。')
  list=C.edible.filter(k=>g.bag[k]>0)
  return note('每天上架一批食品，次日到账。摊位收入比直接出售高 45%。')+
   (list.length?grid(list,k=>btn(item(k,45)+col(C.itemNames[k],'持有 '+g.bag[k]),()=>a.open('trade',{i:k,stall:true}),'choice'),'market'):note('暂无存货，可以去制作料理。'))
 }
 return coins(g)+tabs(['购买','出售','家居','我的摊位'],i,k=>{d.tab=k;d.potion=false;a.refresh()})+[market,market,decor,store][i]()
}
export function trade(a,u,d){
 const {btn,ico}=u,g=a.g,{i,buy,stall}=d
 let price=M.price(g,i,buy),max=buy?Math.floor(g.bag[0]/price):g.bag[i]||0
 let q=d.qty=clamp(d.qty||1,1,Math.max(1,max))
 let sum=stall?Math.round(price*q*(g.choices[4]===0?1.95:1.45)):price*q
 return coins(g,[0])+`<div class="center">${item(i,110)}<h2>${C.itemNames[i]}</h2>${note('持有 '+(g.bag[i]||0)+' 份')}</div>`+
 actions(ico('minus',()=>{d.qty--;a.refresh()},'减少'),'<b class="count">'+q+'</b>',ico('plus',()=>{d.qty++;a.refresh()},'增加'),btn('最大',()=>{d.qty=max;a.refresh()},'light'))+
 actions(btn((stall?'上架，次日收款':buy?'购入':'出售')+credit(0,sum),()=>exchange(a,()=>stall?M.storeGoods(g,i,q):M.trade(g,i,q,buy),true),'primary',q>max))
}
export function fBuy(a,u,d){
 let g=a.g,k=d.i,p=C.furnishCost(k)
 return coins(g,[0])+`<div class="center">${picture(...C.furnishing(k),154)}<h2>${C.furnitureNames[k]}</h2></div>`+actions(u.btn('买入 '+credit(0,p),()=>{if(M.pay(g,{0:p})){g.decor[k]=(g.decor[k]||0)+1;a.notify('已放入家园仓库');a.back()}},'primary',g.bag[0]<p))
}
export function craft(a,u,d){
 const {btn,tabs}=u,g=a.g,i=d.tab||0
 let items=i?C.equipment.map((e,k)=>k):Object.keys(C.dishes).map(Number)
 const cost=k=>i?C.equipment[k].cost:C.dishes[k]
 items.sort((a,b)=>(a===d.focus?-2:b===d.focus?2:0)+Number(M.can(g,cost(b)))-Number(M.can(g,cost(a))))
 return tabs(['烹饪与药剂','装备锻造'],i,j=>{d.tab=j;a.refresh()})+
 note(i?'在野外采集木料、铁矿和星晶，也可以在集市购买。':'食材来自农田、渔场和集市。制作后可以食用、送礼或摆摊。')+
 grid(items,k=>{
  const has=i&&g.gear.includes(k),e=C.equipment[k]
  return row((i?picture('tools',e.icon,54):item(k,54))+col(i?e.name:C.itemNames[k],(i?e.desc+'　':'')+req(g,cost(k))),has||M.can(g,cost(k))?btn(has?'已拥有':i?'锻造':'制作',()=>exchange(a,()=>i?M.forge(g,k):M.make(g,k)),'primary',has):btn('找材料',()=>a.open('guide',{target:i?e.name:M.what(k),needs:cost(k)}),'light'),'slot')
 },'single')
}
export function farm(a,u,d){
 const {btn}=u,g=a.g
 const active=d.index??g.plot.findIndex(p=>!p)
 let cur=g.plot[active],ripe=p=>p&&p.when<=g.day
 return row(col('第 '+g.day+' 日','雨天播种可缩短生长期'),coins(g,[0]))+grid(g.plot,(p,k)=>btn((p?item(p.i,55):icon('plus',32))+'<small>'+(ripe(p)?'可收获':p?'还需 '+(p.when-g.day)+' 天':'空地')+'</small>',()=>{d.index=k;a.refresh()},'tile '+(active===k?'selected':'')+(ripe(p)?' ripe':'')),'plots')+
 actions(btn('一键收获',()=>{for(let k=0;k<6;k++)M.reap(g,k);d.index=undefined;a.notify('收获已放入行囊');a.audio('good');a.refresh()},'',!g.plot.some(ripe)),btn('休息至明早',()=>a.open('rest'),'light'))+
 (cur?row(item(cur.i,64)+col(M.what(cur.i),'第 '+cur.when+' 日成熟'),btn('收获',()=>{d.index=undefined;exchange(a,()=>M.reap(g,active))},'primary',!ripe(cur))):
 active<0?note('农田已种满。等明天再来看吧。'):heading('为 '+(active+1)+' 号田选择种子')+
 grid(C.crops.slice().sort((i,j)=>+(j===d.focus)-+(i===d.focus)),i=>btn(item(i,45)+col(M.what(i),C.growing(i)+' 天 · '+C.seedPrice(i)+' 金币'),()=>{d.index=undefined;exchange(a,()=>M.plant(g,active,i))},'choice',g.bag[0]<C.seedPrice(i)),'market'))
}
export function house(a,u,d){
 const {btn,tabs}=u,g=a.g
 const act=[ 'rest','rest','craft','rest','dress','journal','rest','craft','craft','fish','jobs','awards','farm','harp','rest','dress']
 const selected=g.room.find(s=>s.x===d.x&&s.y===d.y)
 const stock=i=>(g.decor[i]||0)-g.room.filter(q=>q.i===i).length
 const select=(x,y)=>{
  let at=g.room.find(q=>q.x===x&&q.y===y)
  if(!at&&d.hold!=null&&(stock(d.hold)>0||d.move)){
    if(d.move){d.move.x=x;d.move.y=y;d.move=null}
    else g.room.push({x,y,i:d.hold})
    M.tick(g,'place');d.hold=null;a.audio('good')
  }
  d.x=x;d.y=y;a.refresh()
 }
 const pick=selected?.i
 return `<div class="house">
 <div class="room floor${g.floor}">${range(24,j=>{
  const x=j%6,y=Math.floor(j/6),o=g.room.find(p=>p.x===x&&p.y===y)
  return btn(o?picture(...C.furnishing(o.i),84):(d.hold!=null?icon('plus',20):''),()=>select(x,y),'space '+(d.x===x&&d.y===y?'chosen':''),false,(o?C.furnitureNames[o.i]:'空位置')+' '+(j+1))
 }).join('')}</div><div class="inventoryBar">
 ${d.hold!=null?row(col(C.furnitureNames[d.hold],'选择要放置的空位置'),btn('取消',()=>{d.hold=null;d.move=null;a.refresh()})):
 selected?row(col(C.furnitureNames[pick]),actions(act[pick]?btn('互动',()=>a.open(act[pick]),'primary'):'',btn('移动',()=>{d.move=selected;d.hold=pick;a.refresh()}),btn('收起',()=>{g.room.splice(g.room.indexOf(selected),1);a.refresh()}))):
 note('选取下方物品后点空位摆放，点家具可移动或收起。')}
 ${heading('家园仓库',actions(btn('换地板',()=>{g.floor=(g.floor+1)%4;a.refresh()},'light'),btn('家居铺',()=>a.open('shop',{tab:2}),'light')))}
 ${grid(Object.keys(g.decor).map(Number).filter(i=>stock(i)>0),i=>btn(picture(...C.furnishing(i),48)+'<em>×'+stock(i)+'</em><small>'+C.furnitureNames[i]+'</small>',()=>{d.hold=i;d.move=null;a.refresh()},'thing '+(i===d.hold?'selected':'')),'inventory')}</div></div>`
}
export function journal(a,u,d){
 const {btn,tabs}=u,g=a.g,i=d.tab||0
 let current=g.flavor.event[g.story],e=tales[current]
 const main=()=>{
  if(!e)return text('六盏星灯已经亮起','这本旅行手记还有许多空白页。回家、出海、重访朋友，明天的故事由你继续写。')+actions(btn('回顾旅程',()=>a.open('ending'),'primary'))+history()
  return `<div class="story"><small>星图　${g.story+1} / 6　·　可自由选择</small><h2>${e.title}</h2><p>${e.text}</p></div>`+
   grid(e.choices,([n,t,c],k)=>row(col(n,t+'<br>'+req(g,c)),M.can(g,c)?btn('选择',()=>a.open('decide',{id:current,k}),'primary'):btn(g.tracking===k?'已跟踪':'怎么做',()=>a.open('guide',{pick:k}),g.tracking===k?'selected':'light'),'slot'),'single')+
   note('三选一。物品交付会扣除，累计进度会保留。每一章都可以用生活技能完成。')
 }
 const history=()=>grid(g.log,l=>row('<small>第 '+l.day+' 日</small><span>'+l.text+'</span>','','slot'),'single')
 const orders=()=>grid(g.npcs.slice(0,18).sort((a,b)=>Number(g.orders.some(o=>o.id===b.id))-Number(g.orders.some(o=>o.id===a.id))),n=>{
  let q=M.request(g,n.id),done=n.completed===g.day
  return row(u.face(n.look)+col(n.name+' · '+(done?'已完成':q.accepted?'已接取':'委托'),done?'明日再来':req(g,{[q.k]:q.num})+'　'+credit(1,q.prize[1])),btn('查看',()=>a.open('job',{id:n.id}),'light',done),'slot')
 },'single')
 return tabs(['星图','居民委托','旅行日志'],i,j=>{d.tab=j;a.refresh()})+[main,orders,history][i]()
}
export function decide(a,u,d){
 let e=tales[d.id],choice=e.choices[d.k]
 return text(e.title,choice[0]+'。'+choice[1])+req(a.g,choice[2])+note('选择会改变这个世界，之后将无法重选。')+
 actions(u.btn('再想想',()=>a.back()),u.btn('确定选择',()=>{
   const msg=M.storyDecision(a.g,d.k)
   if(!msg)return
   a.reloadArea();a.audio('rare');a.close()
   a.open('message',{title:choice[0],message:msg,done:()=>a.g.ending?a.jump('ending'):a.jump('journal')})
 },'primary'))
}
export function ending(a,u,d){
 const g=a.g
 return `<div class="story ending"><small>星愿大陆 · 六章终</small><h2>${g.world}的灯亮了</h2>
 <p>${g.name}，你走过了 ${g.visited.length} 片土地，认识了 ${M.value(g,'meet')} 位朋友。第 ${g.day} 天，回家的路也成了星图的一部分。</p></div>`+
 grid(g.flavor.event,id=>col(tales[id].title,tales[id].choices[g.choices[id]]?.[0]||''),'two')+
 actions(u.btn('继续自由生活',()=>a.close(),'primary'))
}
export function awards(a,u,d){
 const g=a.g
 return heading('已点亮 '+g.stamps.length+' / '+badges.length,coins(g,[1]))+
 grid(badges.map((_,i)=>i).sort((a,b)=>+g.stamps.includes(a)-g.stamps.includes(b)),i=>{
  const [title,k,n]=badges[i],v=M.value(g,k),done=g.stamps.includes(i)
  return row(icon('award',24)+col(title,goals[k]+'　'+v+' / '+n),u.btn(done?'已领取':credit(1,120),()=>exchange(a,()=>M.claim(g,i)),'light',done||v<n),'slot')
 },'two')
}
export function map(a,u,d){
 const {btn,mount}=u,{g,v}=a
 mount(()=>{
  const map=$('#largeMap')
  drawMap(map,v)
  map.onclick=e=>{const b=map.getBoundingClientRect();let p={x:(e.clientX-b.left)*2880/b.width,y:(e.clientY-b.top)*2160/b.height};a.close();navigate(v,p)}
 })
 const targets=v.w.objects.filter(o=>['building','story','gate','fish','wish','chest','floor','sell','jobs'].includes(o.type))
 return `<div class="maplayout"><section><canvas id="largeMap" width="960" height="720"></canvas>
 ${note('点图寻路 · 蓝色是你，绿色是居民，红色是敌人。')}</section><section><small>快速传送</small>
 ${grid(C.areas,([name,t,id,k],i)=>btn(picture(id,k,38)+col(name,g.area===i?'你在这里':g.visited.includes(i)?'已探索':'初访 +100 星钻'),()=>a.travel(i),'choice '+(g.area===i?'selected':'')),'two')}
 ${heading(C.areas[g.area][0]+' · 导航')}
 ${grid(targets.map(o=>[o.label,o]).concat(v.w.foes.filter(e=>e.k>=8).map(e=>[e.label,e])),([n,e])=>btn(n,()=>{a.close();navigate(v,e,e)},'light'),'three')}
 </section></div>`
}
