import {path} from './art.js'
import {range,random} from './random.js'
import * as C from './catalog.js'
import * as M from './model.js'
import {text,row,col,grid,icon,actions,note,heading,coins,item,meter,timeText,$} from './ui.js'
import {req} from './life.js'
import {circuit,assist,turn,light,circuitReward,ports} from './clockwork.js'
const rooms=[
 ['hearth','窗边的木头被午后的阳光晒得发暖。钥匙挂上门钩，行囊终于可以放下了。','镜子后的旧照片','相片上只有一把空椅子。你坐下时，照片里忽然多了一个人。'],
 ['inn','临窗还空着一张桌。炉子上温着苹果茶，湿外套就挂在这里吧。','壁炉旁的木勺','勺柄上有二十八道刻痕。掌柜说，那是第一批客人留下的日历。'],
 ['potion','蓝色的那瓶是送给失眠旅人的。别拔错塞子，架子上的蝴蝶还睡着。','一滴会发光的露水','在瓶子里摇一摇，你看见一小片下着雨的森林。'],
 ['guild','烛火下面是新送来的委托。翻开地图前，记得先把风吹乱的纸压好。','指向家的罗盘','指针转了两圈，稳稳地指向了你来时走过的那条街。'],
 ['forge','锤声要落在火焰最亮的时候。你来拉风箱，下一柄剑也许就有名字了。','一枚歪掉的钉子','这是铁匠打的第一件东西，用来挂工坊开门时的第一张订单。'],
 ['market','今天的菜是天没亮就运来的。想试试摆摊？蓝篷马车的钥匙在这里。','落在秤盘上的羽毛','这片羽毛足足重了一袋面粉。摊主说，今天风向正好。'],
 ['clock','每晚钟声都会慢四分钟。小镇把这点时间留给赶路的人，好让他们从容道别。','少了一根的分针','小钟上缺的那一根针，正被一只麻雀用作巢门的门闩。'],
 ['bakery','第一炉面包要听它自己唱。面包皮咔嚓响的时候，就可以切开了。','一张沾了糖的纸条','“给最后一个来的人留一份。”字迹被糖浆晕成了一朵小花。'],
 ['glass','温室里有三种风。沿花香往里走，最轻的那一阵，是昨晚刚出的芽。','玻璃上的指印','一只叶脉透明的蝴蝶停在指印上，把整个春天都带了进来。'],
 null,
 ['chapel','把想说的话轻轻说给彩窗听。明天早晨，你会在第一束光里得到回音。','半截白蜡烛','烛光把两道影子投在墙上。一道是现在的你，另一道穿着远行的斗篷。'],
 ['boat','涨潮时鱼喜欢绕着第三根木桩。浪拍船舷两次，就放长一点线。','刻有海浪的纽扣','纽扣背后刻着一座小岛的轮廓。船长把第一艘船的名字告诉了你。']
]
const focus=[
  [['床铺',20,58,'rest'],['家园布置',54,45,'house'],['换装',80,64,'dress'],['幻兽庭院',28,24,'meadow']],
  [['点心订单',17,52,'kitchen'],['住宿',65,41,'rest'],['听琴',80,74,'harp']],
  [['购买药剂',18,59,'potions'],['调配',54,47,'craft'],['月瓶星阵',80,72,'circuit']],
  [['成就',18,37,'awards'],['地图',45,70,'map'],['委托板',82,39,'jobs']],
  [['装备',21,40,'character'],['锻造',45,66,'forge'],['淬火星阵',79,49,'circuit']],
  [['摆摊',18,66,'stall'],['逛集市',49,48,'shop'],['今日订单',80,65,'kitchen']],
  [['节日钟声',22,56,'clock'],['校准星盘',56,37,'circuit'],['星愿手记',81,71,'journal']],
  [['烘焙',22,45,'craft'],['今日订单',54,67,'kitchen'],['采购',80,39,'shop']],
  [['照料农田',19,64,'farm'],['寻找幻兽',45,40,'pets'],['培育花种',77,61,'garden']],
  [],
  [['圣堂祝福',24,62,'shrine'],['晨光星阵',51,37,'circuit'],['结伴',81,62,'people']],
  [['收购订单',20,53,'kitchen'],['海钓',50,43,'fish'],['渔具摊',80,67,'shop']]
]
const targets=[['木匠'],['旅店主','酿酒师'],['药草师','见习魔女'],['骑士长','佣兵','龙骑士'],['铁匠','机械师'],['香料商','花艺师'],['钟表匠','占星师'],['面包师'],['园艺师'],[],['吟游诗人','守灯人'],['渔人','航海家']]
const puzzles={2:'月瓶星阵',4:'淬火星阵',6:'校准星盘',10:'晨光星阵'}
const serviceData={potions:['shop',{potion:true}],stall:['shop',{tab:3}],forge:['craft',{tab:1}],jobs:['journal',{tab:1}],character:['character',{tab:1}]}
export const roomScene=i=>rooms[i]?.[0]
export function inside(a,u,d){
 const {g}=a,{btn}=u,id=d.id
 const [key,caption,secret,story]=rooms[id]
 const resident=id===0?(g.spouse==null?null:g.npcs[g.spouse]):
  g.npcs.slice(0,18).find(n=>targets[id].includes(n.job))||g.npcs[(id*7+g.day)%11]
 const stamp=k=>'find'+k
 const total=()=>rooms.filter((r,j)=>r&&g.flags[stamp(j)]).length
 const found=g.flags[stamp(id)]
 const act=action=>{
   if(action==='shrine'){
     if(g.flags.blessing===g.day){a.notify('明天再来聆听晨钟吧。');return}
     g.hp=M.maxHP(g);g.flags.blessing=g.day;M.give(g,{1:60})
     a.audio('good');a.open('message',{title:'晨光圣堂',message:'你在温暖的光中恢复了全部生命，还获得了 60 星钻。'});return
   }
   if(action==='circuit')return a.open('starmill',{id,title:puzzles[id]})
   const [name,params]=serviceData[action]||[action,{id}]
   a.open(name,{...params})
 }
 const search=()=>{
   const fresh=!g.flags[stamp(id)]
   let prize=''
   if(fresh){
    g.flags[stamp(id)]=true
    prize=M.getRewards(g,total()===11?{2:10,1:240}:{1:40,0:55})
    M.tick(g,'relic');M.train(g,4,2);a.audio('spark');M.record(g,'在'+C.buildings[id]+'找到「'+secret+'」。')
   }
   a.open('message',{title:secret,message:story+'<br><br>风铃镇拾遗　'+total()+' / 11'+(fresh?'<br>获得 '+prize:'')+(total()<11?'<br>找到全镇 11 件旧物，可额外获得 10 张祈愿券。':'')})
 }
 const one=([name,x,y,key])=>`<div class="hotspot" style="left:${x}%;top:${y}%">${btn('<i></i>'+name,()=>act(key),'place')}</div>`
 const who=resident?btn(u.face(resident.look)+col(resident.name,resident.job)+icon('chat',18),()=>a.open('talk',{id:resident.id}),'resident'):''
 return `<div class="venue"><div class="tableau" style="--scene:url('${path(key)}')">
  <div class="twinkle"></div>
  <div class="venueClock">${icon(g.time>1080?'moon':'sun',17)} 第 ${g.day} 日　${timeText(g.time)}</div>
  ${focus[id].map(one).join('')}<div class="hotspot relicSpot" style="left:${[68,36,34,67,58,65,38,36,65,0,67,34][id]}%;top:${[80,68,24,53,27,28,79,29,26,0,26,79][id]}%">
  ${btn(icon(found?'check':'wish',18),search,'glimmer '+(found?'dormant':''),false,found?secret:'调查发光处')}</div>
 </div><div class="houseLine">${who}<p>${caption}</p>${btn(icon('prev',15)+'离开',()=>a.close(),'light')}</div></div>`
}
import {finishPeace} from './sky.js'
export function starmill(a,u,d){
 const g=a.g,station=d.id
 const played=g.flags['circuit'+station]===g.day
 const s=d.s??=circuit(g.seed+'-'+g.day+'|'+station,station===12?5:station===6?4:3)
 const active=light(s),n=s.grid.length
 const update=()=>{
   if(station===12&&light(s).size===n)return finishPeace(a,3)
   const m=circuitReward(g,s,station)
   if(m){a.audio('rare');a.jump('message',{title:'星光流转',message:'最后一颗星亮了起来。你转动了 '+s.steps+' 次星盘，获得 '+m+'。'})}
   else a.refresh()
 }
 const rotate=i=>{s.grid[i]=turn(s.grid[i]);s.steps++;a.audio('click');update()}
 const line=(bit,i)=>'<path d="M50 50L'+['50 0','100 50','50 100','0 50'][i]+'" />'
 const art=(f,i)=>'<svg viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="5">'+ports.map((bit,j)=>f&bit?line(bit,j):'').join('')+'</g><circle cx="50" cy="50" r="10" fill="currentColor"/>'+(i===s.origin?'<path d="M50 19L59 41 81 50 59 59 50 81 41 59 19 50 41 41Z" fill="#ffdd80" stroke="#fff" stroke-width="2"/>':'')+'</svg>'
 return played?text('星盘正在运转','今天已经修好了，明天会出现新的星阵。')+actions(u.btn('返回',()=>a.back(),'primary')):
  row(col('点按星块，顺时针旋转','从金色星芒出发，连通所有星星。'),'<b>'+active.size+' / '+n+'</b>')+
  '<div class="circuitBoard" style="--w:'+s.width+'">'+s.grid.map((f,i)=>u.btn(art(f,i),()=>rotate(i),active.has(i)?'live':'',false,'旋转第 '+(i+1)+' 块')).join('')+'</div>'+
  actions(u.btn('重新摆放',()=>{s.grid=s.start.slice();s.steps=0;a.refresh()},'light'),u.btn('提示下一步',()=>{assist(s);update()},'primary'))+note('已转动 '+s.steps+' 次 · 可以随时使用提示。'+(station===12?'连通所有星星就能拿到灯火。':'每处星盘每天可领取一次奖励。'))
}
const orders={
 1:[[15,16,17,31,32,37],['炉边的客人','远行的商队','借宿的游吟诗人']],
 5:[[12,13,14,20,21,22,24,26,27,28],['学校的午餐','郊外野餐队','船队的补给']],
 7:[[13,14,23,29,20,9],['第一炉面包','甜品柜的新作','生日宴会']],
 11:[[11,30,36,39,15],['船员的晚饭','灯塔送餐','船长的告别宴']]
}
export function kitchen(a,u,d){
 const {g}=a,k=d.id,[list,people]=orders[k],r=random(g.seed+'orders'+g.day+'@'+k)
 let owner=r.of(people),stock=r.shuffle(list).slice(0,3)
 return heading(owner,coins(g,[0,1]))+
  note('每家每天有三个订单。只接想做的单，第二天会换一批。')+
  grid(stock,(i,j)=>{
    let cnt=C.prices[i]>=70?1:r.n(2)+2
    let cost={[i]:cnt},loot={0:Math.round(C.prices[i]*cnt*2.5),1:60+j*25}
    const flag='order'+k+'#'+j,done=g.flags[flag]===g.day
    return row(item(i,58)+col(C.itemNames[i],req(g,cost)+'<br>'+M.contents(loot)),u.btn(done?'已送到':'交付',()=>{
     if(g.flags[flag]===g.day||!M.pay(g,cost))return
     g.flags[flag]=g.day
     M.train(g,2,3);M.tick(g,'sell',cnt);M.tick(g,'diner')
     a.notify('订单完成 · '+M.getRewards(g,loot));a.audio('good');a.refresh()
    },'primary',done||!M.can(g,cost)),'slot')
  },'single')+actions(u.btn('制作',()=>a.open('craft')),u.btn('集市',()=>a.open('shop')))
}
export function garden(a,u,d){
 const {g}=a,k=M.season(g)
 const output=[[23,25],[22,24],[20,28],[25,14]][k]
 return text('本季培育 · '+C.seasons[k],'用一朵月光花和一份香蜜换取本季的温室收成。每天可以培育一次。')+
 req(g,{8:1,29:1})+grid(output,i=>u.btn(item(i,70)+col(C.itemNames[i],'×4'),()=>{
    if(g.flags.glass===g.day||!M.pay(g,{8:1,29:1}))return
    g.flags.glass=g.day;M.train(g,1,4);M.tick(g,'harvest',4);a.notify('培育成功 · '+M.getRewards(g,{[i]:4}));a.back()
 },'choice',g.flags.glass===g.day||!M.can(g,{8:1,29:1})),'two')+actions(u.btn('制作香蜜',()=>a.open('craft')),u.btn('农田',()=>a.open('farm')))
}
