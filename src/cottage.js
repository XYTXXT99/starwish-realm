import {art,fetchArt,cells,sprite,star,glow,ellipse,radial,surface} from './art.js'
import {actor} from './figures.js'
import {posed,poseAtlas} from './pet-art.js'
import {animal} from './fauna.js'
import {furnishing,furnitureNames} from './catalog.js'
import {range} from './random.js'
import {icon,picture,actions,col,grid,row,heading,note} from './ui.js'
import {floorNames,roomArt,occupants,comfort,restAtHome,switchRoom,stock,space,history,chooseSpace,putAway} from './furnishing.js'

const utility=['rest','rest','craft','rest','dress','journal','rest','craft','craft','fish','journal','awards','farm','harp','rest','dress']
const hSize=[229,162,140,164,228,220,192,166,163,173,166,195,188,206,228,221]
const {sin,cos}=Math
const point=j=>[161+j%6*205.6,337+Math.floor(j/6)*164]
function fixture(c,i,x,y){
 const [id,k]=furnishing(i)
 const [,,w,h]=cells[id][k]
 const s=Math.min(192/w,(hSize[i]||(i>=40?201:175))/h)
 c.save()
 c.translate(x,y)
 c.scale(1,.27)
 const r=w*s*.63
 ellipse(c,0,-9,r,r,radial(c,0,-9,r,'#22132778','#21132145','#23051900'))
 c.restore()
 sprite(c,id,k,x,y,w*s,h*s)
}
function roomPainter(cv,g,people){
 const c=cv.getContext('2d'),base=surface(1350,900),b=base.getContext('2d')
 const room=range(24,j=>space(g,j%6,Math.floor(j/6)))
 const residentSlots=Object.keys(people).map(Number),first=Math.min(...residentSlots)
 b.drawImage(art[roomArt[g.floor]],0,0,1350,900)
 for(let j=0;j<24&&j<first;j++)if(room[j])fixture(b,room[j].i,...point(j))
 c.imageSmoothingQuality='high'
 c.setTransform(cv.width/1350,0,0,cv.height/900,0,0)
 return t=>{
   c.drawImage(base,0,0)
   for(let j=first;j<24;j++){
    const [x,y]=point(j),p=people[j]
    if(room[j])fixture(c,room[j].i,x,y)
    if(p?.type==='pet'){
      c.save();c.translate(x,y);c.scale(1.65,1.65)
      if(g.time<1080||!posed(c,p.id,'snooze',0,0,86))animal(c,'pets',p.id,0,0,85,t,x<672?1:-1)
      c.restore()
    }else if(p)actor(c,{x:x+(x<672?10:-10),y,dir:x<672?1:-1},p.look,230,t,false,true)
   }
   c.save()
   c.globalCompositeOperation='screen'
   for(let j=0;j<24;j++){
     const [x,y]=point(j),i=room[j]?.i
     if(i===6||i===23||i===30||i===43||i===47){
       const radius=96+sin(t*4.7+j)*6+cos(t*7.2)*4
       glow(c,x,y-(i===30||i===43||i===47?122:47),radius,'#ff802972')
     }
     if(i===9||i===26||i===46)glow(c,x,y-80,115,'#63fbff4f')
   }
   const moon=g.floor===2
   glow(c,620,240,358,moon?'#749ff51d':'#fed09721')
   for(let j=0;j<36;j++){
    const x=335+(j*197)%570+17*sin(j+t*.33),y=188+(j*63)%478-21*sin(j*.3+t*.39)
    c.globalAlpha=.34+.32*cos(t*1.2+j)
    star(c,x,y,2+(j%4),moon?'#c8f8ff':'#fff5b7',.48)
   }
   c.restore()
 }
}
async function prepareRoom(g,people){
 const pet=Object.values(people).find(p=>p.type==='pet')
 await Promise.all([fetchArt(roomArt[g.floor]),pet&&g.time>=1080?fetchArt(poseAtlas(pet.id,'snooze')).catch(()=>{}):null])
}
export function housePrint(a,u){
 const g=a.g
 u.mount(async root=>{
   const frame=root.querySelector('.housePrint')
   try{
    await prepareRoom(g,occupants(g))
    if(!frame.isConnected)return
    const cv=surface(1800,1200)
    roomPainter(cv,g,occupants(g))(1)
    const im=new Image()
    im.alt='星落小屋 · '+floorNames[g.floor]
    im.src=cv.toDataURL()
    await im.decode()
    if(!frame.isConnected)return
    frame.replaceChildren(im);root.querySelector('.saveHome').disabled=false
   }catch{frame.textContent='画稿没有载入，请稍后重试。'}
 })
 const download=()=>{
   const link=document.createElement('a')
   link.download='星愿大陆-'+floorNames[g.floor]+'-第'+g.day+'日.png'
   link.href=document.querySelector('.housePrint img').src;link.click()
 }
 return '<div class="housePrint travelPrint">正在等大家站好…</div>'+note('保存布置好的房间和家人的合影。手机上也可以长按图片保存。')+actions(u.btn('回到小屋',()=>a.back()),u.btn(icon('download',17)+'保存合影',download,'primary saveHome',true))
}
export function house(a,u,d){
 const g=a.g,{btn}=u
 const redraw=()=>{a.audio('good');a.refresh()}
 const spaceHint=comfort(g)
 const placing=d.hold!=null
 const people=placing?{}:occupants(g)
 const selected=space(g,d.x,d.y),i=selected?.i
 const visit=p=>{
   if(p.type==='pet')a.open('pet',{id:p.id})
   else if(p.type==='hero')a.open('character',{background:roomArt[g.floor]})
   else a.open('talk',{id:p.id,background:roomArt[g.floor]})
 }
 const select=(x,y)=>{
   const result=chooseSpace(g,d,x,y)
   if(result==='placed')redraw()
   else if(!result)a.notify('请选择空位。移动已摆好的家具时可以交换位置。')
   else a.refresh()
 }
 const place=(k,move=null)=>{
   d.hold=k;d.move=move;d.x=d.y=null
   a.panel.scroll=0;a.refresh()
   const pane=document.querySelector('.screen-house .content')
   if(pane)pane.scrollTop=0
 }
 const ready=Object.keys(g.decor).map(Number).filter(k=>stock(g,k)>0)
 const entry=j=>{
   const x=j%6,y=Math.floor(j/6),f=space(g,x,y),p=people[j]
   const title=p?p.name:(f?furnitureNames[f.i]:'空位置')+' '+(j+1)
   const active=(d.x===x&&d.y===y||d.move?.x===x&&d.move?.y===y)
   return btn(placing&&!f?icon('plus',17):'',p?()=>visit(p):()=>select(x,y),'roomTile'+(active?' chosen':'')+(p||f?' inhabited':''),false,title)
 }
 const editing=placing?
   row(col(furnitureNames[d.hold],d.move?'点空位移动，点家具互换':'点房间里的空位摆放'),btn('取消',()=>place(null))):
   selected?row(col(furnitureNames[i]),actions(utility[i]?btn('互动',()=>a.open(utility[i]),'primary'):'',btn('移动',()=>place(i,{x:d.x,y:d.y})),btn('收起',()=>{putAway(g,d);redraw()}))):
   note('点家具互动或挪动。点旅人、伴侣和幻兽，可以看看他们。')
 const tea=()=>{
    const message=restAtHome(g)
    if(message){a.audio('good');a.open('message',{title:'小屋茶会',message})}
 }
 const drank=g.flags.homeTea===g.day
 u.mount(async root=>{
   const cv=root.querySelector('.cabinBoard canvas')
   try{
    await prepareRoom(g,people)
    if(!cv.isConnected)return
    const render=roomPainter(cv,g,people)
    render(0)
    let last=0
    if(!a.config.still)a.onFrame=now=>{
      if(now-last<41)return
      render(now*.001);last=now
    }
   }catch{if(cv.isConnected)a.notify('房间暂时没有载入，重开小屋可以重试。')}
 })
 const large=spaceHint>=15
 return `<div class="cabin">
 <section>${heading(floorNames[g.floor],actions(btn('换景',()=>{switchRoom(g,d);redraw()}),btn('撤销',()=>{history(g,d);a.refresh()},'light',!d.undo?.length),btn('重做',()=>{history(g,d,true);a.refresh()},'light',!d.redo?.length)))}
 <div class="cabinBoard"><canvas width="1350" height="900" aria-label="${floorNames[g.floor]}"></canvas><div class="cabinGrid ${placing?'laying':''}">${range(24,entry).join('')}</div></div>
 <div class="homeTools">${editing}</div></section>
 <aside>
 ${row(btn(icon('pet',18)+'幻兽庭院',()=>a.open('meadow'),'primary'),btn(icon('download',17)+'全家福',()=>a.open('housePrint'),'light'))}
 <div class="homeTea">${row(col('小屋茶会',spaceHint+' 种家具 · '+(large?'赠祈愿券':spaceHint>=6?'可领茶点':'摆满 6 种开席')),btn(drank?'今日已享用':'喝茶',tea,'',drank||spaceHint<6))}<small>每天一次，摆满 15 种另赠祈愿券。</small></div>
 ${heading('家园仓库',btn('家居铺',()=>a.open('shop',{tab:2}),'light'))}
 ${ready.length?grid(ready,k=>btn(picture(...furnishing(k),50)+'<em>×'+stock(g,k)+'</em><small>'+furnitureNames[k]+'</small>',()=>place(k),'thing '+(k===d.hold?'selected':'')),'cabinStock'):note('都已安置妥当。家居铺还有更多摆设。')}
 </aside></div>`
}
