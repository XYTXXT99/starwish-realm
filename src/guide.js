import {crops,dishes,prices} from './catalog.js'
import {tales} from './tales.js'
import {can,value,price,what} from './model.js'
import {navigate} from './play.js'
import {dist} from './random.js'
import {row,col,icon,item,note,heading,actions,grid} from './ui.js'

export const instructions={
 sell:['从行囊出售，或在集市摆摊到次日收款。','去出售','shop',{tab:1}],
 harvest:['每块田地能收获多份作物。收成按份计算。','去农田','farm'],
 meet:['在风铃镇和不同居民首次交谈。同行页可以找到每个人。','找人','people'],
 fish:['到河边钓鱼，浮标进入金色区时按空格或点收竿。','寻找钓点','fish'],
 quest:['从手记挑选居民委托。备齐物品后可以直接交付。','查看委托','journal',{tab:1}],
 friend:['每天聊天、完成委托，送对方喜欢的礼物，也能邀请出游。','找朋友','people'],
 craft:['用小麦制作面包，或用月光花和红浆果配药。','去制作','craft'],
 chest:['地图上的金色星光标出宝箱和遗失的信。每天都会刷新。','寻找宝箱','chest'],
 kill:['带上同行伙伴，点击敌人会自动靠近并攻击。','迎战小怪','enemy'],
 boss:['推荐先在角色页装备武器，并带上两位同行伙伴。躲开首领招式的红色范围。','前往首领','boss']
}
export function tracked(g){
 const id=g.flavor.event[g.story],entry=tales[id]?.choices[g.tracking]
 return entry&&{id,title:entry[0],need:entry[2],index:g.tracking}
}
export function progress(g,need){
 const part=Object.entries(need).find(([k,num])=>value(g,k)<num)
 return part?what(part[0])+' '+value(g,part[0])+' / '+part[1]:'条件达成 · 可选择'
}
export function nearestTask(v,task){
 let list=task==='enemy'?v.w.foes.filter(e=>e.k<8):task==='boss'?v.w.foes.filter(e=>e.k>=8):v.w.objects.filter(e=>typeof task==='number'?e.type==='pick'&&e.goods===task:e.type===task)
 return list.sort((a,b)=>dist(v.hero,a)-dist(v.hero,b))[0]
}
export function seek(a,task){
 let e=nearestTask(a.v,task)
 if(!e){
  a.notify('本区今天没有剩余目标，换个地区或休息一天再来吧。')
  return
 }
 a.close()
 navigate(a.v,e,e)
}
function sources(a,u,k){
 const g=a.g,{btn}=u
 const how=instructions[k]
 if(how){
   const [description,name,page,data]=how
   let local=['fish','chest','enemy','boss'].includes(page)
   return note(description)+actions(
     !local?btn(name,()=>a.open(page,{...data}),'light'):nearestTask(a.v,page)?btn(name,()=>seek(a,page),'primary'):'',
     local?btn('地图传送',()=>a.open('map'),'light'):''
   )
 }
 const i=Number(k)
 if(i===0)return note('采集材料后卖给集市。也可以打开宝箱、完成委托或经营摊位。')+actions(
   btn('出售物品',()=>a.open('shop',{tab:1}),'light'),
   btn('居民委托',()=>a.open('journal',{tab:1}),'light'))
 const nearby=nearestTask(a.v,i)
 const places=({5:'各地都能找到木料。小镇里留心货箱，森林里找枯枝。',6:'在岩石旁寻找铁矿，深星遗迹矿脉更多。',7:'寻找蓝晶矿，也可以采集铁矿，有机会同时获得星晶。',8:'寻找一丛白色月光花。',9:'野外红色果丛，风铃镇周围也有。',10:'林间红伞菇或遗迹内的荧光菌丛。',11:'各地水边都能钓到。星沉海岸也能捡到渔获。',19:'击败首领或开宝箱有几率获得，可在幻兽图鉴中孵化。'})[i]
 return note(places||(crops.includes(i)?'在农田里种植，休息后收获。':dishes[i]?'在工坊备齐原料即可制作。':'可以在集市寻找。'))+
 actions(nearby?btn('寻找附近材料',()=>seek(a,i),'primary'):'',
 !nearby&&places&&i!==19?btn('查看地图',()=>a.open('map'),'light'):'',
 i===11&&nearestTask(a.v,'fish')?btn('去钓鱼',()=>seek(a,'fish'),'light'):'',
 crops.includes(i)?btn('去播种',()=>a.open('farm',{focus:i}),'light'):'',
 dishes[i]?btn('查看配方',()=>a.open('craft',{focus:i}),'light'):'',
 prices[i]&&i<=29?btn('购买 · '+price(g,i,true)+' 金币',()=>a.open('trade',{i,buy:true}),'light'):'')
}
export function guide(a,u,d){
 const g=a.g,{btn}=u
 const chapter=tales[g.flavor.event[g.story]]
 const entry=d.pick!=null?chapter?.choices[d.pick]:null
 const needs=entry?.[2]||d.needs||{}
 const complete=can(g,needs)
 const trackedHere=entry&&g.tracking===d.pick
 const enable=()=>{
  g.tracking=trackedHere?null:d.pick
  a.notify(trackedHere?'已取消跟踪':'点击左侧目标随时查看进度')
  if(trackedHere)a.refresh()
  else a.close()
 }
 return heading(entry?.[0]||d.target||'取得方法')+
 (entry?note(entry[1]+'　跟踪目标不会锁定选项。'):'')+
 grid(Object.entries(needs),([k,n])=>{
  const got=value(g,k),i=Number(k)
  return '<section class="needRoute">'+row((Number.isInteger(i)?item(i,44):icon('compass',26))+col(what(k),Number.isInteger(i)?'交付时消耗':'累计进度保留'),'<b class="'+(got>=n?'':'coral')+'">'+got+' / '+n+'</b>')+
   (got<n?sources(a,u,k):'')+'</section>'
 },'single')+
 actions(btn('返回',()=>a.back()),entry?btn(trackedHere?'取消跟踪':'跟踪目标',enable,complete?'light':'primary'):'',
 entry&&complete?btn('选择这条路',()=>a.open('decide',{id:g.flavor.event[g.story],k:d.pick}),'primary'):'')
}
