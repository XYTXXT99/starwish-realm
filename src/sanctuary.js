import * as M from './model.js'
import * as C from './catalog.js'
import {skyRef,bestFood,spirits,routeFor,journeys,caress,promise,send,pickUp,bondThreshold} from './bonds.js'
import {invite,visits,attention} from './meadow.js'
import {syncTeam} from './play.js'
import {$,icon,picture,item,actions,col,row,grid,heading,note,meter,text,badge} from './ui.js'
import {path} from './art.js'
import {habitats,asPose,mountPet} from './pet-art.js'
export {habitats}
const show=(a,i)=>a.open('pet',{id:i})
const awayText=(g,t)=>t.end<=g.day?'已归来 · 领取':'第 '+t.end+' 日归来'
export function pets(a,u,d){
 const {g}=a,{btn}=u,animals=Object.keys(g.animals).map(Number)
 const ready=g.away.filter(t=>t.end<=g.day)
 return row(col('幻兽图鉴',animals.length+' / 12　·　'+animals.filter(i=>g.animals[i].heart).length+' 只缔结羁绊'),
   '<div class="petTools">'+btn('幻兽庭院',()=>a.open('meadow'),'primary')+btn(item(19,24)+(g.chick?'剩 '+g.chick.left+' 天':'孵化 ×'+M.value(g,19)),()=>{
    const msg=M.birth(g);if(msg){a.notify(msg);a.refresh()}
   },'light',!!g.chick||!g.bag[19])+'</div>')+
   (ready.length?actions(...ready.map(t=>btn(M.petName(g,t.id)+'带回了礼物',()=>show(a,t.id),'primary'))):'')+
   grid(C.creatures,(name,i)=>{
    let anim=g.animals[i],travel=routeFor(g,i)
    return btn('<span class="habitat">'+picture('pets',i,106)+'</span>'+badge(C.petGrade[i])+
     '<strong>'+(anim?.heart?icon('heart',14):'')+M.petName(g,i)+'</strong><small>'+
      (travel?awayText(g,travel):g.pet===i?'出战中 · Lv.'+M.petLevel(g,i):anim?'Lv.'+M.petLevel(g,i):'未契约')+'</small>',
      ()=>show(a,i),'pet '+(g.pet===i?'selected':'')+' habitat'+skyRef[i]+(anim?' tamed':''))
   },'four menagerie')+
   actions(btn(icon('compass',17)+'外出寻宝 '+g.away.length+'/2',()=>a.open('away')),btn(icon('wish',17)+'幻兽祈愿',()=>a.open('wish',{pool:1}),'primary'))
}
export function pet(a,u,d){
 const {g}=a,{btn,ico,mount}=u,i=d.id,p=g.animals[i],level=M.petLevel(g,i)
 const t=routeFor(g,i),s=spirits[i],name=M.petName(g,i)
 const touch=k=>{
   const msg=caress(g,i,k)
   if(!msg)return
   d.msg=msg
   d.pose=k?'frolic':'nuzzle'
   a.hear(i,!!k)
   a.refresh()
   let el=$('.petScene')
   el?.classList.add(k?'romp':'purr')
 }
 const toggle=()=>{
  g.pet=g.pet===i?-1:i;g.hp=Math.min(g.hp,M.maxHP(g));syncTeam(a.v);a.audio('good');a.refresh()
 }
 const nav=dir=>{d.id=(i+dir+12)%12;d.msg='';d.pose=null;a.refresh()}
 const travel=t?text(C.areas[journeys[t.where][1]][0],awayText(g,t))+actions(
   t.end<=g.day?btn('收下礼物',()=>{
    const msg=pickUp(g,i)
    if(msg){a.audio('rare');a.refresh();a.open('message',{title:'欢迎回家',message:msg,pic:['pets',i]})}
   },'primary'):btn('提前召回',()=>a.open('message',{title:'提前召回',message:'这次无法获得寻宝奖励。仍要召回'+name+'吗？',cancel:true,done:()=>{g.away=g.away.filter(x=>x!==t);a.back()}}))
 ):''
 const actionsForPet=t?travel:p?
  actions(btn(g.pet===i?'留在家中':'带上它',toggle,'primary'),btn('喂食',()=>a.open('gift',{pet:i})),btn('取名',()=>a.open('nickname',{id:i})),
   btn(s[0],()=>touch(1),'natural'),btn('去庭院',()=>a.open('meadow',{id:i})), g.pet!==i?btn('去寻宝',()=>a.open('away',{id:i})):'')+
  (p.love>=bondThreshold||p.heart?actions(btn(icon('heart',17)+(p.heart?'回顾羁绊':'聆听心愿'),()=>a.open('kindred',{id:i}),'glint')):note('亲密度达到 16，开启专属故事。每天摸摸和玩耍各可提升一次。')):
  note('可通过祈愿、孵蛋或庭院结识。庭院里每天可以款待一位客人，信任进度 '+visits(g,i)+' / '+attention(i)+'。')+
  actions(btn('邀请到庭院',()=>{if(invite(g,i))a.open('meadow',{id:i})},'primary'),btn('前往祈愿',()=>a.open('wish',{pool:1})))
 const pose=asPose(d.pose||(p&&!t&&g.time>=1080?'snooze':'wild'))
 mount(root=>mountPet(a,root,i,pose))
 return `<div class="bio beast"><div class="petScene ${pose==='snooze'?'sleepy':''}" style="--scene:url('${path(habitats[skyRef[i]])}')">
 ${btn('<canvas class="petPortrait" width="840" height="840"></canvas>',()=>touch(0),'scratch natural '+(pose!=='snooze'&&[0,4,5,8,11].includes(i)?'float':'ground'),!p||!!t,p&&!t?'摸摸'+name:'幻兽立绘')}
 ${btn(icon('book',14)+'画册',()=>a.open('fieldbook',{id:i,pose}),'openPoses')}
 ${ico('prev',()=>nav(-1),'上一只','backPet')+ico('next',()=>nav(1),'下一只','nextPet')}
 ${p&&!t?'<span>'+icon('heart',14)+' 轻触摸摸</span>':''}
 <div class="wisps">${Array.from({length:7},(_,j)=>'<i style="--n:'+j+'">'+icon('heart',18)+'</i>').join('')}</div></div><section>
 ${row(badge(C.petGrade[i])+'<small>'+C.creatures[i]+'</small>',p?'<small>Lv.'+level+'　亲密度 '+p.love+'</small>':'')}
 <h2>${name}</h2>${p?meter(p.love,bondThreshold,'love'):''}
 <p class="beastWords" aria-live="polite">${d.msg||C.quirks[i]}</p>
 ${row(col('出战效果',C.petPower[i]+Math.ceil(C.petValues[i]*(.88+level*.12))+([1,3,4,5,6,9].includes(i)?'%':'')),col('喜欢',item(bestFood[i],24)+C.itemNames[bestFood[i]]),'petTraits')}
 ${note((p?.heart?'羁绊技':'待解锁')+' · '+s[3]+'　'+s[4])}
 ${actionsForPet}</section></div>`
}
export function kindred(a,u,d){
 const {g}=a,i=d.id,s=spirits[i],p=g.animals[i]
 return '<div class="vignette" style="--scene:url('+path(habitats[skyRef[i]])+')">'+picture('pets',i,202)+'</div>'+
   text(M.petName(g,i)+' · '+s[3],s[6])+(p.heart?note('你们选择了'+s[6+p.heart]+'。战斗中每隔 9 秒，它会'+s[4]+'。')+actions(u.btn('回到身边',()=>a.back(),'primary')):note('你们的选择会写进旅行日志。两种选择都能解锁羁绊技和 160 星钻。')+
   actions(...[0,1].map(j=>u.btn(s[7+j],()=>{
     let msg=promise(g,i,j)
     if(msg){a.audio('rare');a.jump('message',{title:'心意相通',message:msg+' 获得 160 星钻。',pic:['pets',i]})}
   },j?'light':'primary'))))
}
export function away(a,u,d){
 const {g}=a,{btn}=u
 const idle=Object.keys(g.animals).map(Number).filter(i=>g.pet!==i&&!routeFor(g,i))
 if(!idle.includes(d.id))d.id=idle[0]
 const current=g.away.map(t=>btn(picture('pets',t.id,52)+col(M.petName(g,t.id),awayText(g,t)),()=>show(a,t.id),'choice')).join('')
 return (current?heading('寻宝队伍')+'<div class="grid two">'+current+'</div>':'')+
   (g.away.length>=2?note('两支小队都已出发，等它们回来吧。'):!idle.length?note('先让出战的幻兽留在家中，或结识新幻兽。')+(g.pet>=0?actions(btn('查看'+M.petName(g,g.pet),()=>show(a,g.pet))):''):
   heading('选择一只在家的幻兽')+grid(idle,i=>btn(picture('pets',i,44)+col(M.petName(g,i)),()=>{d.id=i;a.refresh()},'choice '+(i===d.id?'selected':'')),'market')+
   heading('目的地')+grid(journeys,([name,area,days,loot],j)=>{
     const open=g.visited.includes(area)
     return row(col(name+' · '+days+' 天',C.areas[area][0]+'　'+loot.map(i=>item(i,26)).join('')),btn(open?'出发':'尚未到访',()=>{
        if(send(g,d.id,j)){a.audio('open');a.notify(M.petName(g,d.id)+'出发了');a.back()}
     },'primary',!open),'slot')
   },'single')+note('归来时会带回材料、金币和星钻。缔结羁绊的幻兽保证额外带回一张祈愿券。'))
}
