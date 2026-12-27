import {fetchArt,path,sheet} from './art.js'
import {animal,packForEnemy} from './fauna.js'
import {navigate} from './play.js'
import {range} from './random.js'
import {patterns} from './duel.js'
import {bestFood,skyRef,spirits} from './bonds.js'
import {areas,creatures,quirks,itemNames,beastNames,petGrade,ranks} from './catalog.js'
import {picture,icon,actions,grid,col,note,row} from './ui.js'

import {habitats,artFocus,poseAtlas,poseText,poseKeys,poseNames,asPose,pictureLink} from './pet-art.js'
export const notes=[
 [1,'pond','靠一片嫩叶辨认方向。雨水太多的时候，整群会像散落的绿宝石一样顺着山路滚下去。','它把身体压得很低时，离开它脚下的圆圈。'],
 [1,'forest','伞盖上每一粒白斑都是一颗孢子。林中忽然多出一圈红伞，就知道它昨晚在这里打过喷嚏。','从树根之间穿过，用远程武器拉开距离。'],
 [1,'vault','睡觉时把双翼裹得严严实实，醒来先叫一声，听听有没有同伴答应。','它会沿红线发射音波，向两侧移动。'],
 [3,'vault','一件忘了主人的旧斗篷。它会替迷路的人指路，只是指的永远是百年前的出口。','看准红线，侧身躲开飞来的幽火。'],
 [3,'vault','避雨半日的矿工们回来时，发现矿石已经规规矩矩地堆在洞口。地上留着两枚很大的脚印。','石拳落下前会停顿，趁这时撤出红圈。'],
 [1,'forest','爱把火伞菇藏在树根下。每到秋天，找不到旧藏的赤鬃兽就会气冲冲地翻完整座山。','避开正面，绕开它身边的红圈。'],
 [2,'beach','每退一次潮，壳上的晶体就增厚一层。渔人敲一敲它蜕下的壳，就能猜出明天的天气。','它会向外抛出碎晶，拉开距离更容易看清方向。'],
 [2,'snow','它从雪山一路跟着冷流走到海边，耳后的冰棱里封着一片片不会融化的雪。','避开近身撕咬，留意附近的其他敌人。'],
 [1,'forest','月光森林里最早的一棵树。赶上鸟儿筑巢的季节，它会把脚陷进泥里，一连好几天都不挪动。','先走出脚下的根须，再靠近古木躲避年轮。'],
 [3,'vault','不喜欢洞顶发光的矿石。它攒下许多黑色羽毛，打算给整片星空缝一张帘子。','遗迹偶数层。避开扇形龙焰后，再侧移躲开直线。'],
 [3,'vault','斑驳的胸甲里早已空无一物。只有换岗时，胸前的一颗纽扣会自己扣好。','遗迹奇数层。避开剑锋后远离震地范围。'],
 [2,'beach','深海来的龙把冰凉的鼻尖探出水面，沿岸风铃都会响起来。灯塔里的人据此调整航标。','从圆环内侧切入，再向十字交会处的斜角闪避。'],
 [4,'wildflower','它把最好的树荫借给了春天。紫藤一年只开一次，这天它会低下头，等晚来的客人入席。','准备南瓜派、葡萄气泡饮和蜂蜜松饼。'],
 [4,'clouds','它会沿着山谷的回声飞上三圈，直到最后一只小鸟也能跟上。','帮六对幻兽找回被风吹散的倒影。'],
 [4,'pond','它的尾鳍扫过水面，云层上便多出一条路。传说那是河流在寻找自己的源头。','从星河里钓起三点星光。完美收竿可获得两点。'],
 [4,'snow','初雪总落在它的鼻尖上。它会趁着夜色，用爪子把山谷里的星星一颗颗拨亮。','转动星盘，让二十五颗星光重新相连。']
]
const group=k=>k<12?0:k<20?1:k<24?2:3
export const indexNames=['幻兽','野外','首领','守护者']
const first=[0,12,20,24,28]
const species=k=>k<12?creatures[k]:beastNames[k-12]
const scope=k=>k<12?'pets':'monsters'
const areaOf=(g,i)=>[2,5,7].includes(i)&&g.area===3||i===0&&g.area===2?g.area:notes[i][0]
function find(a,i){
 const {g}=a,area=areaOf(g,i)
 if(area===4&&!g.ending){a.notify('完成星图六章后可前往风栖群岛。');return}
 const locate=()=>i>=12?a.v.w.objects.find(o=>o.type==='guardian'&&o.k===i-12):a.v.w.foes.find(o=>o.k===i)
 if(!locate()&&g.area!==area){a.travel(area)}
 else a.close()
 const e=locate()
 if(!e){
   a.notify(i===9||i===10?'请留意遗迹的层数，魔龙在偶数层，守卫在奇数层。':'今天没在这里找到它，可以去别处看看。')
   return
 }
 // Walk close to the creature without automatically engaging in a fight.
 if(i>=12)navigate(a.v,e,e)
 else{
   const p=a.v.hero,t=Math.atan2(p.y-e.y,p.x-e.x)
   navigate(a.v,{x:e.x+230*Math.cos(t),y:e.y+230*Math.sin(t)})
 }
}
export function artPlate(c,id,t,moving,pose='wild'){
 const pet=id<12,k=pet?id:id-12
 const w=c.canvas.width,h=c.canvas.height
 const center=w*.5
 c.clearRect(0,0,w,h)
 if(pet&&!moving&&pose!=='wild'){
   artFocus(c,id,pose,center,h*.104,w*.77,h*.73,t);return
 }
 const airborne=pet?[0,4,5,8,11].includes(k):[2,3,9,11,13,14].includes(k)
 const span=pet?[91,93,87,76,90,97,94,116,96,85,108,123][k]:65
 const stride=t*(pet?1.22:1.1)
 const size=moving?airborne?.463:.507:airborne?.596:.702
 const flip=pet?[2,5,10].includes(k):[0,6,7,11,12,13,14,15].includes(k)
 const state=moving?(pet?{step:span*stride/15,strideTime:.12}:{k,motion:.12,stride:stride*60}):null
 c.save()
 c.translate(center+(moving?Math.sin(t*1.8)*w*.035:0),h*(airborne?.857:.865))
 const s=h*size/68
 c.scale(s,s)
 animal(c,pet?'pets':'monsters',k,0,0,68,t,moving?1:flip?-1:1,0,state)
 c.restore()
}
export function fieldbook(a,u,d){
 const g=a.g,{btn,tabs,mount}=u,id=d.id??=2
 const pet=id<12,i=pet?id:id-12
 const k=group(id),list=range(first[k+1]-first[k],j=>first[k]+j)
 const select=n=>{
   d.id=(n+28)%28
   a.refresh()
   document.querySelector('.screen-fieldbook .content').scrollTop=0
 }
 const pose=pet&&!d.motion?asPose(d.pose):'wild'
 const link=pictureLink(id,pose)
 const choosePose=j=>{if(j===poseKeys.length){a.open('kindred',{id:i,seek:true,title:'幻兽故事'});return}d.pose=poseKeys[j];d.motion=false;a.refresh()}
 const copy=async()=>{
   const el=document.querySelector('.artLink')
   try{
     await navigator.clipboard.writeText(link)
     a.notify('已复制「'+name+'」的画册链接')
   }catch{
     if(!el?.isConnected)return
     el.hidden=false;el.select();a.notify('已选中链接，长按或用 Ctrl + C 复制')
   }
 }
 const back=[0,1,2,3].map(j=>g?j===0?Object.keys(g.animals).length:(g.sightings||[]).filter(t=>group(t+12)===j).length:0)
 const data=pet?null:notes[i]
 const [area,bg,lore,tip]=data||[0,habitats[skyRef[i]],quirks[i],spirits[i][1]]
 const background=path(bg)
 const atlas=pet?poseAtlas(i,pose):sheet(scope(id),i)[0]
 const stats=pet?(g?.animals[i]?'已结识　·　亲密度 '+g.animals[i].love:'喜欢'+itemNames[bestFood[i]]):g?.sightings?.includes(i)?'已观察':'野外笔记'
 const feature=pet?spirits[i][3]+'　·　'+spirits[i][4]:i<8?'':patterns[i-8].map(v=>v[1]).join('　')
 const name=species(id)
 const control=()=>{d.motion=!d.motion;a.refresh()}
 mount(root=>{
   const cv=root.querySelector('.fieldImage'),c=cv.getContext('2d')
   let start=performance.now(),old=0
   const frame=now=>{
     if(now-old<33)return
     old=now
     const t=(now-start)/1000
     artPlate(c,id,a.config.still&&!d.motion?0:t,d.motion,pose)
   }
   const ensure=async()=>{
     try{
       await fetchArt(atlas)
       if(!cv.isConnected)return
       cv.style.visibility='visible'
       frame(start+40)
       if(d.motion||!a.config.still)a.onFrame=frame
       if(d.motion)fetchArt(pet?'gait'+Math.floor(i/3):packForEnemy(i)).catch(()=>{if(cv.isConnected)a.notify('暂未加载到动作，正在显示立绘。')})
     }catch{if(cv.isConnected)root.querySelector('.reloadArt').hidden=false}
   }
   ensure()
 })
 return tabs(indexNames,k,j=>select(first[j]))+
 `<div class="fieldBook"><div class="fieldScene ${pose==='snooze'?'sleepy':''}" style="--scene:url('${background}')">
 <div class="reloadArt" hidden>${btn('重新展开画稿',()=>a.refresh())}</div>
 <canvas class="fieldImage" style="visibility:hidden" data-pose="${pose}" data-art="${id}" width="920" height="800" aria-label="${name}"></canvas>
 ${u.ico('prev',()=>select(id-1),'上一只','pageCreature prevCreature')}${u.ico('arrow',()=>select(id+1),'下一只','pageCreature nextCreature')}
 ${pet?btn(icon(a.config.se?'volume':'mute',15)+'听声音',()=>a.hear(id,false,true),'motionToggle petSound natural'):''}
 ${btn(icon(d.motion?'book':'play',15)+(d.motion?'看立绘':'看动作'),control,'motionToggle')}</div>
 <section><small>${pet?ranks[petGrade[i]]+'　·　幻兽':areas[area][0]}　/　${stats}</small><h2>${name}</h2>
 ${pet?'<div class="poseStrip">'+tabs([...poseNames,'故事'],d.motion?-1:poseKeys.indexOf(pose),choosePose)+'</div>':''}
 <p>${lore}</p><p class="tactics">${pet&&pose!=='wild'?poseText(i,pose):tip}</p>
 ${feature?note(feature):''}
 ${actions(g?pet?btn('幻兽档案',()=>a.open('pet',{id:i}),'primary'):btn(area===4&&!g.ending?'完成星图后开启':'去寻找',()=>find(a,i),'primary',area===4&&!g.ending):btn('进入游戏',()=>a.close(),'primary'),pet?btn(icon('download',16)+'小像',()=>a.open('beastPrint',{id:i,pose}),'light',false,'幻兽小像'):'',btn(icon('copy',16)+'分享画册',copy,'light'))}
 <input class="artLink" value="${link}" aria-label="画册链接" readonly hidden>
 </section></div>
 <div class="fieldLine"><span>${g?(pet?'已结识':'已观察')+' '+back[k]+' / '+list.length:'星愿大陆　·　生灵画册'}</span>
 <span>${String(id+1).padStart(2,'0')} / 28</span></div>`+
 grid(list,j=>btn(picture(scope(j),j<12?j:j-12,57),()=>select(j),id===j?'selected':'light',false,species(j)),'speciesIndex size'+list.length)
}
