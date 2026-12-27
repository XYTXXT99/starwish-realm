import {rememberWalk} from './strolls.js'
import {arrival,highlight} from './arrival.js'
export {encounter} from './arrival.js'
import * as M from './model.js'
import * as C from './catalog.js'
import {natures,species} from './people.js'
import {race} from './portrait.js'
import {bestFood} from './bonds.js'
import {unread,affinitySkill,recall,talents,lettersFor} from './letters.js'
import {memories} from './tales.js'
import {homeArea} from './terrain.js'
import {syncTeam,navigate} from './play.js'
import {req} from './life.js'
import {random,range,clamp} from './random.js'
import {$,$$,icon,picture,item,actions,col,row,grid,heading,note,coins,meter,text,safe,badge} from './ui.js'
const relation=(g,n)=>g.spouse===n.id?'伴侣':n.affinity>=80?'挚友':n.affinity>=40?'知己':n.affinity>=20?'朋友':n.affinity>0?'相识':'初见'
const available=(g,n)=>n.id<18||g.partners.includes(n.id)
const teamBtn=(a,u,n)=>{
 let {g,v}=a,joined=g.party.includes(n.id)
 return u.btn(joined?'离队':g.party.length===2?'队伍已满':n.id<18&&n.affinity<20?'好感 20 同行':'邀请同行',()=>{
  if(joined)g.party=g.party.filter(i=>i!==n.id)
  else g.party.push(n.id)
  syncTeam(v);a.refresh();a.notify(joined?'已离开队伍':'加入冒险队伍')
 },'primary',!joined&&((n.id<18&&n.affinity<20)||g.party.length>=2))
}
export function people(a,u,d){
 const {g}=a,{btn,tabs,face}=u
 const i=d.tab??0,all=g.npcs.filter(n=>i===0?n.id<18:i===1?g.partners.includes(n.id):g.party.includes(n.id))
 return tabs(['镇上居民','契约伙伴','出战队伍 '+g.party.length+'/2'],i,j=>{d.tab=j;a.refresh()})+
 (all.length?grid(all.sort((a,b)=>b.affinity-a.affinity),n=>btn(face(n.look)+col(n.name+(g.party.includes(n.id)?' · 同行':''),n.job+'　'+(n.affinity?'♥ '+n.affinity:n.id<18?C.areas[homeArea(n,g)][0]:C.professions[n.role]))+(n.id>=18?badge(n.grade):icon('next',14)),()=>a.open('profile',{id:n.id}),'choice'),'two'):
 note(i===1?'前往星辉祈愿，邀请新伙伴入住。':'尚未选择同行伙伴。普通居民好感 20 即可邀请，契约伙伴可以直接同行。'))+
 actions(btn('信件与回忆'+(unread(g)?' · '+unread(g):''),()=>a.open('album'),unread(g)?'glint':'light'),btn(icon('pet',17)+'幻兽',()=>a.open('pets')),btn(icon('wish',17)+'前往祈愿',()=>a.open('wish'),'primary'))
}
function hero(a,u,n,content,dialog=false){
 return `<div class="bio ${dialog?'dialog':''}"><div class="paperFace">${u.face(n.look,'big',true,n.affinity>20)}</div><section>
 <small>${n.id>=18?badge(n.grade):species[race(n.look)]}　${n.job} · ${natures[n.nature]}</small>
 <h2>${n.name}</h2>${row('<span class="coral">'+icon('heart',15)+' '+n.affinity+' / 100</span>','<small>'+relation(a.g,n)+'</small>')}${meter(n.affinity,100,'love')}
 ${content}</section></div>`
}
export function profile(a,u,d){
 const n=a.g.npcs[d.id],{g}=a,{btn}=u
 const location=homeArea(n,g),here=g.party.includes(n.id)
 return hero(a,u,n,text(n.from+' · 喜欢'+n.hobby,'生辰　每年 第 '+n.bday+' 天<br>喜欢的礼物　'+C.itemNames[n.gift])+
   note('同行天赋 · '+C.professions[n.role]+'　'+C.assist[n.role])+
   (n.affinity>=25?note(memories[n.secret]):'')+
   (affinitySkill(n)!=null?note(talents[affinitySkill(n)]):'')+
   (n.pages||n.walks?actions(btn('共同回忆　'+(n.pages?.length||0)+' / 3',()=>a.open('album',{id:n.id}))):'')+
   (available(g,n)?actions(teamBtn(a,u,n),btn(here?'对话':'寻访 · '+C.areas[location][0],()=>{
    a.close()
    if(here){a.open('talk',{id:n.id});return}
    if(location!==g.area)a.travel(location)
    let p=a.v.w.actors.find(o=>o.k===n.id)
    if(p)navigate(a.v,p,p)
   })):note('尚未缔结契约，可通过祈愿或星辉碎片结识。')))
}
export function talk(a,u,d){
 const {g}=a,{btn}=u,n=g.npcs[d.id]
 if(!d.msg){
   const before=n.affinity,line=M.talk(g,n),memory=rememberWalk(g,n,true),gain=n.affinity-before
   d.msg=memory?memory+(gain?'  · 好感 +'+gain:''):line
   a.speak()
 }
 const reply=msg=>{d.msg=msg;a.speak();a.refresh()}
 return hero(a,u,n,`<div class="speech">${d.msg}</div>`+
 grid([
   ['聊聊',()=>{const line=M.talk(g,n);reply(n.spoke%5===4?rememberWalk(g,n)||line:n.spoke%5===1?recall(g,n)||line:line)}],
   ['赠送礼物',()=>a.open('gift',{id:n.id}),n.gave===g.day],
   [n.id>=18?'查看档案':'居民委托',()=>a.open(n.id>=18?'profile':'job',{id:n.id}),n.completed===g.day],
   [n.affinity<15?'好感 15 出游':n.outing===g.day?'今日已出游':'一起出游',()=>a.open('invitations',{id:n.id}),n.affinity<15||n.outing===g.day]
 ],([t,f,off])=>btn(t,f,'',off),'two')+
 actions(teamBtn(a,u,n),n.pages||n.walks?btn(lettersFor(g,n).length?'新来信':'回忆',()=>a.open('album',{id:n.id}),'light'):'',btn('告别',()=>a.close(),'light'))+
 (n.affinity>=80&&g.spouse==null?actions(btn('缔结星约',()=>a.open('promise',{id:n.id}),'primary')):'')
 +note('喜欢 '+M.what(n.gift)+'　·　'+n.hobby),true)
}
export function promise(a,u,d){
 const g=a.g,n=g.npcs[d.id]
 return text('与'+n.name+'许下星约','从今以后，在星图和手记里彼此相伴。一个世界可选择一位伴侣。')+
 req(g,{8:9,7:3})+actions(u.btn('以后再说',()=>a.back()),u.btn('在星空下约定',()=>{
  if(g.spouse==null&&n.affinity>=80&&M.pay(g,{8:9,7:3})){
    g.spouse=n.id;M.record(g,'你与'+n.name+'在星愿喷泉前交换了誓言。')
    a.audio('rare');a.close();a.open('message',{title:'星光为证',message:'“明天，和以后的每一个明天，都一起去看日出吧。”'})
  }
 },'primary',!M.can(g,{8:9,7:3})))
}
export function gift(a,u,d){
 const g=a.g,n=g.npcs[d.id],pet=d.pet!=null
 const choices=Object.keys(g.bag).map(Number).filter(i=>g.bag[i]>0&&(pet?C.edible.includes(i):i>=5))
 const prefer=pet?bestFood[d.pet]:n.gift
 return heading(pet?'喂食 '+M.petName(g,d.pet):'送给 '+n.name)+note('喜欢 '+M.what(prefer)+' · 点选后送出一份')+
 (choices.length?grid(choices,(k)=>u.btn(item(k,48)+col(M.what(k),'持有 '+g.bag[k]),()=>{
   const msg=pet?M.feed(g,d.pet,k):M.gift(g,n,k)
   if(!msg)return
   if(pet)a.hear(d.pet,k===prefer)
   else a.audio('good')
   const previous=a.stack.at(-2)
   if(pet&&previous?.key==='pet'){
     previous.data.msg=msg;previous.data.pose=k===prefer?'treat':'nuzzle'
   }else if(pet&&previous?.key==='meadow'){
     previous.data.msg=msg
     const scene=previous.data.field,who=scene?.actors.find(p=>p.id===d.pet)
     if(who){who.pose=k===prefer?'treat':'nuzzle';who.until=scene.t+5}
   }else a.notify(msg)
   a.back()
   if(a.panel?.key==='talk'){a.panel.data.msg=msg;a.speak();a.refresh()}
 },'choice '+(pet?'natural ':'')+(k===prefer?'selected':'')),'market'):note('没有可以赠送的物品，先去采集或购物吧。'))
}
export function job(a,u,d){
 const {g}=a,n=g.npcs[d.id],{btn}=u
 let q=M.request(g,n.id),done=n.completed===g.day
 return row(u.face(n.look)+col(n.name,n.job),done?'今日已完成':q.accepted?'已接取':'新委托')+
 (done?note('谢谢你！明天再来吧。'):text(['集市上的缺货单','给远方的朋友','一场小小的庆祝','意外的订单','补给不足','迟到的礼物'][q.reason],
  ['摊主把最后一份留给了邻居。我这边还差一点。','想给远方的朋友捎点这里的东西。','今晚有客人要来，能帮我凑齐清单吗？','刚收到一封急信，对方愿意出个好价钱。','出门时忘了检查背包。能帮个忙吗？','一位朋友明天就要远行了。我想送他一份礼物。'][q.reason])+
 req(g,{[q.k]:q.num})+heading('报酬')+note(M.contents(q.prize)+' · 好感 +9')+
 actions(btn(q.accepted?'放弃委托':'接下委托',()=>{
  if(q.accepted)g.orders=g.orders.filter(o=>o!==q)
  else {q.accepted=true;g.orders.push(q)}
  a.notify(g.orders.includes(q)?'委托已保留':'已放弃委托');a.refresh()
 }),M.can(g,{[q.k]:q.num})?btn('现在交付',()=>{const s=M.complete(g,n.id);if(s){a.notify(s);a.audio('good');a.back()}},'primary'):btn('找材料',()=>a.open('guide',{target:n.name+'的委托',needs:{[q.k]:q.num}}),'light') ))
}
export function nickname(a,u,d){
 return '<label class="field">名字<input id="nickname" maxlength="8" value="'+M.petName(a.g,d.id)+'"></label>'+actions(u.btn('确定',()=>{let s=safe($('#nickname').value).trim();if(s){a.g.animals[d.id].nick=s;a.back()}},'primary'))
}
const getVisual=(g,u,k,sz=84)=>k.pool?picture('pets',k.id,sz):u.face(g.npcs[k.id].look,'cardFace')
const wishName=(g,k)=>k.pool?C.creatures[k.id]:g.npcs[k.id].name
export function wish(a,u,d){
 const {btn,tabs,face}=u,g=a.g,pool=d.pool||0
 const p=g.pity[pool],target=g.wishTarget[pool]
 const list=M.poolList(g,pool)
 let main=list.find(n=>n.id===target)||list.at(-1)
 function start(n){
  let cost=M.wishPrice(g,n)
  if(!M.can(g,cost)){a.notify('星钻不足 · 探索宝箱、完成委托或成就可获得');return}
  const fire=()=>{
   const results=M.draw(g,pool,n)
   if(!results)return
   syncTeam(a.v);a.store();a.open(a.config.still?'results':'summon',{results,pool})
  }
  if(cost[1]>0)a.open('message',{title:'确认祈愿',message:'将花费 '+M.contents(cost)+'，进行 '+n+' 次祈愿。',cancel:true,done:()=>{a.back();fire()}})
  else fire()
 }
 const go=n=>{
   let cost=M.wishPrice(g,n)
   return btn('<b>'+(n===1?'祈愿一次':'十连祈愿')+'</b><small>'+Object.entries(cost).filter(([i,q])=>q).map(([i,q])=>item(+i,20)+q).join(' + ')+'</small>',()=>start(n),n===10?'primary roll':'roll')
 }
 return row(tabs(['星辰契约','幻兽之森'],pool,i=>{d.pool=i;a.refresh()}),coins(g,[2,1,3]))+
 `<div class="banner"><div class="feature">${pool?picture('pets',main.id,352):face(main.look,'big',true)}</div><section>
 <small>${target>=0?'心愿目标':'常驻祈愿'}</small><h2>${pool?'幻兽之森':'星辰契约'}</h2>
 ${badge(main.grade)} <b>${main.name}</b><p>${pool?C.quirks[main.id]:'来自'+main.from+'的'+main.job+'。'+C.assist[main.role]+'。'}</p>
 <div class="pity">${['SR 以上','SSR 以上','UR'].map((s,i)=>'<span>'+s+' <b>'+p[i]+' / '+[10,50,100][i]+'</b></span>').join('')}</div></section></div>`+
 actions(go(1),go(10))+actions(btn('心愿与兑换',()=>a.open('pool',{pool}),'light'),btn('概率说明',()=>a.open('odds'),'light'),btn('祈愿记录',()=>a.open('records'),'light'))
}
export function odds(a,u){
 return heading('每抽基础概率')+grid(C.ranks,(s,i)=>row(badge(i),['70%','25%','4.5%','0.5%'][i]),'two')+
 text('每个卡池独立累计','连续 9 抽未出 SR 或更高，第 10 抽至少 SR。连续 49 抽未出 SSR 或更高，第 50 抽至少 SSR。连续 99 抽未出 UR，第 100 抽必出 UR。达到相应品质时计数清零。十连逐张结算。')+
 text('心愿和重复','同品质默认等概率。选中心愿后，抽中对应品质时有一半机会直接获得目标，另一半从同品质全体等概率抽取。重复获得的 R、SR、SSR、UR 分别返还 1、3、12、30 枚星辉碎片。重复幻兽额外增加 4 亲密度。')+
 note('每抽优先消耗 1 张祈愿券，券不足时每抽 160 星钻。游戏内不售卖抽卡资源。')
}
export function pool(a,u,d){
 const {btn}=u,{g}=a,p=d.pool,list=M.poolList(g,p)
 return row(col('选择心愿','每池可选一位，点选后可取消。'),coins(g,[3]))+grid(list,k=>{
  let cost=M.shardCost(k.grade),picked=g.wishTarget[p]===k.id,got=M.owns(g,p,k.id)
  return row(getVisual(g,u,{...k,pool:p},56)+col(k.name,badge(k.grade)),actions(btn(picked?'已选':'心愿',()=>{g.wishTarget[p]=picked?-1:k.id;a.refresh()},picked?'selected':'light'),
   btn(got?'已有':cost+' 兑换',()=>a.open('message',{title:'兑换'+k.name,message:'花费 '+cost+' 星辉碎片，直接获得该契约。',cancel:true,done:()=>{let msg=M.redeem(g,p,k.id);if(msg){a.notify(msg);syncTeam(a.v);a.audio('rare')}a.back()}}),'light',got||g.bag[3]<cost)),'slot')
 },'two')
}
export function records(a,u){
 const {g}=a
 return heading('祈愿记录','<small>最近 150 抽</small>')+(g.wishes.length?grid(g.wishes,(k,i)=>row(
   badge(k.grade)+col(wishName(g,k),'第 '+k.day+' 日 · '+(k.fresh?'新契约':'碎片 +'+k.rebate)),
   u.btn(icon('play',15)+'回看',()=>a.open('encounter',{card:k}),'light replayCard',false,'回看'+wishName(g,k)+' 第'+(i+1)+'条'),'slot'),'single'):note('还没有祈愿记录。'))
}
export function summon(a,u,d){
 const {btn,mount}=u,star=highlight(d.results),best=star.grade
 const reveal=()=>{if(a.panel?.key==='summon')a.jump('results',d)}
 if(a.config.still)return results(a,u,d)
 mount(root=>{
   a.audio('spell')
   const wrap=root.querySelector('.reveal')
   a.cancelAnim=setTimeout(()=>{
     if(!wrap.isConnected)return
     wrap.classList.add('arrived')
     a.audio(best>=2?'rare':'good')
     if(star.pool)a.hear(star.id)
     a.cancelAnim=setTimeout(reveal,1990)
   },1600)
 })
 return `<div class="reveal" style="--rank:${C.rarities[best]}"><div class="orbit">${icon('wish',100)}</div>${d.results.map((q,i)=>'<i style="--rank:'+C.rarities[q.grade]+';--i:'+i+'"></i>').join('')}
 <h2>星辉降临</h2>${arrival(a,u,star)}${btn('跳过 '+icon('next',14),reveal,'ghost')}</div>`
}
export function results(a,u,d){
 const {g}=a
 const featured=highlight(d.results)
 const again=()=>a.open('encounter',{card:featured})
 return '<h2 class="center">祈愿回响</h2>'+grid(d.results,(k,i)=>u.btn(
  getVisual(g,u,k,101)+badge(k.grade)+'<strong>'+wishName(g,k)+'</strong><small>'+(k.fresh?'初次相遇':'碎片 +'+k.rebate)+'</small>',
  ()=>a.open(k.pool?'pet':'profile',{id:k.id}),'pull grade'+k.grade),'cards '+(d.results.length===1?'only':''))+
  actions(u.btn(icon('play',15)+'回看登场',again,'ghost'),u.btn('收下',()=>a.back(),'primary'))
}
