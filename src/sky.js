import {random,range} from './random.js'
import {guardians,groves} from './islands.js'
import {path} from './art.js'
import {navigate} from './play.js'
import * as M from './model.js'
import {req} from './life.js'
import {heading,icon,col,grid,actions,picture,note,text,row,meter} from './ui.js'

const meals={31:1,32:1,37:1}
const hopes=[
 ['花宴','wildflower','花园还记得上次开宴的日子。那天，四位守护者约好在这座灯塔下再见。你愿意替我摆好餐桌吗？','收下最后一块松饼，鹿角上的花苞一朵接一朵地绽开。'],
 ['归巢','clouds','风把一群小家伙的倒影吹散了。帮我把它们一对一对找回来，它们就能循着彼此的影子回家。','一声清亮的鹤鸣越过云海。小小的身影沿着羽翼投下的阴影，排着队踏上石桥。'],
 ['星河','pond','抬头看，那条看不见的河也有潮汐。试着从云里钓起三点星光，我会把它们送回天上。','金鳞翻动，三点星光泼洒开来。那条河映在你的眼睛里，比银河更长。'],
 ['初雪','snow','每一颗星都能找到另一颗。转动这座从雪里挖出来的星盘，让它们重新牵起手。','雪豹踏着新亮起的星座走来。爪垫下的冰轻轻裂开，露出一片紫色的花海。']
]
const blessings=[
 ['星邮','每天早晨收到 1 张祈愿券。','wish'],
 ['长风','攻击提高 12%，受到的伤害降低 12%。','fight'],
 ['沃土','各块农田多产 1 份作物，出售收益提高 15%。','flower']
]
export const countLights=g=>g.sky.rites.filter(v=>v>=0).length
export const canRite=(g,i)=>g.ending&&g.area===4&&i>=0&&i<4&&g.sky.rites[i]===-1
export function grant(g,i,combat=false){
 if(!canRite(g,i))return
 if(!combat&&(i===0&&!M.pay(g,meals)||i===2&&g.sky.fish<3))return
 M.noteSighting(g,i+12)
 g.sky.rites[i]=combat?1:0
 g.stats.runes=countLights(g)
 const msg=guardians[i]+'交给你「'+hopes[i][0]+'」之光。'
 M.record(g,groves[i]+' · '+(combat?'通过守护者的考验。':hopes[i][3])+msg)
 M.train(g,combat?0:4,8)
 return msg+' 获得 '+M.getRewards(g,{1:380,2:2,3:5})+'。'
}
export function kindle(g,i){
 if(!g.ending||g.area!==4||countLights(g)!==4||!blessings[i]||g.sky.leader===i)return
 const fresh=!g.sky.lit
 g.sky.lit=true;g.sky.leader=i
 if(fresh){
  g.stats.beacon=1
  M.record(g,'千岛归航 · 你唤醒了云海灯塔。夜航的船只从此看得见回家的路。')
  return '四道风从不同方向吹来，花香、羽毛、星屑与初雪一齐涌进塔心。天边，一艘悬着旧帆的船，朝你闪了三次信号。'+
    ' 获得 '+M.getRewards(g,{0:1600,1:1600,2:10,19:1})
 }
 return '灯塔的祝福已改为「'+blessings[i][0]+'」。'
}
export function flipBoard(g){
 const rand=random(g.seed+'birds@'+g.day)
 const kinds=rand.shuffle(range(12)).slice(0,6)
 return {deck:rand.shuffle([...kinds,...kinds]),found:[],peek:[],moves:0}
}
export function flip(board,k){
 if(!Number.isInteger(k)||k<0||k>=12||board.found.includes(k))return
 if(board.peek.length===2)board.peek=[]
 if(board.peek.includes(k))return
 board.peek.push(k)
 if(board.peek.length<2)return 'open'
 board.moves++
 if(board.deck[board.peek[0]]===board.deck[k]){
   board.found.push(...board.peek)
   board.peek=[]
   return board.found.length===12?'done':'pair'
 }
 return 'miss'
}
function walkTo(a,index){
 const target=a.v.w.objects.find(o=>index===4?o.type==='beacon':o.type==='guardian'&&o.k===index)
 if(!target)return
 a.close();navigate(a.v,target,target)
}
export function afterTrial(a,i,result){
 if(!result)return
 a.audio('rare')
 a.reloadArea();a.close()
 const finished=countLights(a.g)===4
 a.open('message',{title:groves[i]+' · '+hopes[i][0],message:(a.g.sky.rites[i]?'守护者收起了利爪，向你低下头。':hopes[i][3])+result+(finished?' 四座岛屿的光已经齐聚。':''),pic:['sentinels',i],button:finished?'回到灯塔':'继续探索',done:()=>finished?walkTo(a,4):a.close()})
}
export function finishPeace(a,i){afterTrial(a,i,grant(a.g,i))}
export function pairs(a,u,d){
 const b=d.board??=flipBoard(a.g)
 const act=k=>{
   let result=flip(b,k)
   if(result==='done'){finishPeace(a,1);return}
   if(result==='pair')a.audio('good')
   if(result)a.refresh()
 }
 return row(col('找出六对相同的幻兽','一次翻开两张。不同的牌会在下次翻牌时合上。'),'<b>'+b.found.length/2+' / 6</b>')+
 grid(b.deck,(p,i)=>{
  const seen=b.peek.includes(i)||b.found.includes(i)
  return u.btn(seen?picture('pets',p,80):icon('star',28),()=>act(i),'mirage '+(seen?'shown':''),b.found.includes(i),'翻开第 '+(i+1)+' 张')
 },'pairs')+note('已翻 '+b.moves+' 对 · 没有时间限制')
}
export function challenge(v,i){
 const g=v.g,o=v.w.objects.find(o=>o.type==='guardian'&&o.k===i)
 if(!canRite(g,i)||!o||v.w.foes.length)return false
 const lv=4+Math.floor(g.level*.64),max=Math.round((380+27*lv)*[.75,1,1.28][g.mode])
 const at={x:o.x,y:o.y-44}
 v.w.foes.push({id:'cloud'+i,type:'enemy',k:i+12,lv,label:guardians[i],...at,at,origin:{...at},width:154,hp:max,max,timer:1.25,aggro:8,slow:0,flash:0})
 v.hero.iframes=1.7
 return true
}
export function keeper(a,u,d){
 const g=a.g,{btn}=u,i=d.id,id=i+12,h=hopes[i],done=g.sky.rites[i]>=0
 const summon=()=>{if(challenge(a.v,i)){a.close();a.notify('避开红色区域。通过地图离开可终止试炼。')}else a.notify('请先结束正在进行的试炼')}
 const peace=[
   ()=>req(g,meals)+actions(M.can(g,meals)?btn('摆好餐桌',()=>finishPeace(a,i),'primary'):btn('备齐料理',()=>a.open('guide',{target:'千穗鹿的花宴',needs:meals}),'primary')),
   ()=>actions(btn('寻找倒影',()=>a.open('pairs'),'primary')),
   ()=>meter(g.sky.fish,3)+actions(g.sky.fish>=3?btn('归还三点星光',()=>finishPeace(a,i),'primary'):btn('垂钓星光　'+g.sky.fish+'/3',()=>a.open('fish',{sky:true}),'primary')),
   ()=>actions(btn('修复古星盘',()=>a.open('starmill',{id:12,title:'群岛星盘'}),'primary'))
 ]
 return '<div class="bio"><div class="vignette grove" style="--scene:url('+path(h[1])+')">'+picture('monsters',id,345)+'</div><section>'+
 '<small>风栖群岛　·　'+groves[i]+'</small><h2>'+guardians[i]+'</h2>'+
 '<div class="speech">'+(done?(g.sky.rites[i]?'守护者向你致意。你们在交手中认出了彼此的勇气。':h[3]):h[2])+'</div>'+
 (done?note('已获得「'+h[0]+'」之光。')+actions(btn('去归航灯塔',()=>walkTo(a,4),'primary')):
 peace[i]()+actions(btn('以战斗接受试炼',()=>a.open('message',{title:'与'+guardians[i]+'切磋',message:'挑战成功也能点亮这座岛。若想中途退出，可以在地图传送离开。',button:'开始试炼',cancel:true,done:summon}),'light'))+note('两条路线只需完成其一，获得的灯火相同。'))+'</section></div>'
}
export function beacon(a,u){
 const {g}=a,{btn}=u,lit=countLights(g)
 const set=k=>{
   const msg=kindle(g,k)
   if(!msg)return
   a.audio('rare');a.refresh()
   a.open('message',{title:'归航 · '+blessings[k][0],message:msg,pic:['sentinels',4]})
 }
 return '<div class="story beacon"><small>风栖群岛 · '+lit+' / 4</small><h2>归航灯塔</h2><p>'+
  (lit<4?'天上的航路已经沉睡很久。寻访四位守护者，带回它们珍藏的灯火。':g.sky.lit?'每当你想起这段旅途，可以来这里换一种祝福。':'灯芯已亮。选一种祝福，指引第一艘归来的船。')+'</p></div>'+
  grid(guardians,(n,i)=>btn(picture('sentinels',i,52)+col(n+' · '+groves[i],hopes[i][0]+'　'+(g.sky.rites[i]<0?'前往':g.sky.rites[i]?'切磋完成':'心愿完成')),()=>walkTo(a,i),'choice '+(g.sky.rites[i]<0?'':'selected')),'two')+
  (lit===4?heading('归航祝福 · 随时可更换')+grid(blessings,([name,desc,glyph],i)=>btn(icon(glyph,21)+col(name,desc),()=>set(i),'choice '+(g.sky.leader===i?'selected':''),g.sky.leader===i),'single'):'')
}
