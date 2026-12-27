import {posed,poseAtlas} from './pet-art.js'
import {animal,gaitPose} from './fauna.js'
import {art,ellipse,glow,radial,gradient,star,fetchArt} from './art.js'
import {clamp,dist} from './random.js'
import {petName,season,value} from './model.js'
import {seasons,itemNames} from './catalog.js'
import {caress,bestFood} from './bonds.js'
import {col,icon,actions,item,picture,note} from './ui.js'
import {arrange,simulate,rewardCatch,tea,attention,visits,present,callToPlay,toss,member,hearts,seasonsArt,guest} from './meadow.js'

const {cos,sin,PI,max,min}=Math
function drawToy(c,b,q,t,still){
 let {x,y,up,spin}=b
 if(!still&&b.stage==='bring'&&q.strideTime>0){
   const pose=gaitPose(q.id,68,t,q.step),scale=q.size/68
   x=q.x+q.dir*(pose.mouthX*scale+8)
   up=-pose.mouthY*scale-9
 }
 c.save()
 ellipse(c,x,y,19,6,'#1f29425e')
 glow(c,x,y-up,46,'#ffd16682')
 c.translate(x,y-up);c.rotate(spin)
 ellipse(c,0,0,19,19,radial(c,-6,-5,25,'#fff9cc','#f8ba53','#c03530','#771929'))
 c.lineWidth=2.3;c.strokeStyle='#623b22';c.stroke()
 c.clip();c.strokeStyle='#ffefb6'
 for(let k of [0,1,2]){
   c.beginPath();c.ellipse(0,0,6,23,k*PI/3,0,PI*2);c.stroke()
 }
 star(c,0,0,9,'#fff3b4',.5,6)
 c.restore()
}
function petOnGrass(c,p,t,selected,still,pose){
 const hop=still?0:sin(p.hop/.54*PI)*22
 const {x,y,size}=p
 if(selected){
   ellipse(c,x,y,size*.43,size*.081,'#ffe6a22c')
   c.strokeStyle='#59492d99';c.lineWidth=6;c.stroke()
   c.strokeStyle='#fff4b5';c.lineWidth=3;c.stroke()
   star(c,x,y+size*.083,10,'#935b2e')
   star(c,x,y+size*.083,8,'#ffeb91')
 }
 // Put both the running sprites and the idle illustration in the same
 // coordinate system used by companions on the world map.
 c.save();c.translate(x,y)
 const scale=size/68
 c.scale(scale,scale)
 if(!pose||!posed(c,p.id,pose,0,-hop/scale,68))animal(c,'pets',p.id,0,-hop/scale,68,still?0:t,p.dir,0,still?null:p)
 c.restore()
}
export function paintGarden(canvas,g,s,options={}){
 const c=canvas.getContext('2d'),width=s.width,height=s.height
 const k=season(g),bg=art[seasonsArt[k]],night=g.time>=1080,t=options.still?0:s.t
 c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
 if(bg){
   const scale=max(width/bg.width,height/bg.height)
   const w=scale*bg.width,h=scale*bg.height
   c.drawImage(bg,(width-w)*.5,(height-h)*.25,w,h)
 }else{
   c.fillStyle=gradient(c,0,0,0,height,'#bedad7','#c1cb85','#71a158');c.fillRect(0,0,width,height)
 }
 if(night){
   c.fillStyle=gradient(c,0,0,0,height,'#10234b94','#2c397570','#2930586a');c.fillRect(0,0,width,height)
   glow(c,width*.31,height*.15,height*.175,'#ffbd5e91')
 }
 const order=s.actors.slice().sort((a,b)=>a.y-b.y)
 for(const p of order){
   const selected=!options.print&&p.id===s.focus
   const pose=s.ball?.id===p.id?null:p.pose&&p.until>s.t?p.pose:night&&!selected&&!p.strideTime?'snooze':null
   petOnGrass(c,p,t,selected,options.still,pose)
 }
 if(!options.print){
   const q=member(s,guest(g))
   if(q){
     let x=q.x,y=q.y+q.size*.093+20
     c.fillStyle='#1e3e4ae6';c.beginPath();c.roundRect(x-50,y-16,100,32,16);c.fill()
     c.textAlign='center';c.fillStyle='#ffefb9';c.font='bold 20px "Microsoft YaHei",sans-serif'
     c.fillText('做客中',x,y+7)
   }
 }
 if(s.ball)drawToy(c,s.ball,member(s,s.ball.id),t,options.still)
 for(let i=0;i<(night?38:21);i++){
   let x=((i*.637+t*.01+.033*cos(t*.7+i*8))%1+1)%1*width,y=((i*17.4+t*.035+sin(i)*.1)+1)%1*height
   if(night||k===1){
     const light=1+.5*cos(t*1.53+i)
     glow(c,x,y,16*light,'#ffe794a5')
     ellipse(c,x,y,2.3*light,2.3*light,'#fff9bd')
   }else if(k===3)ellipse(c,x,y,2.7,2.7,'#fffffff1')
   else ellipse(c,x,y,5.7,2.5,k===0?'#ffcacaed':'#d97835de',sin(t+i)*2)
 }
 for(const h of s.hearts)if(h.time>0){
   const u=h.time
   c.save();c.translate(h.x+sin(u*2+h.phase*1.15)*85*u,h.y-u*102)
   c.scale(1+u,1+u);c.globalAlpha=1-u;c.font='bold 23px Georgia,serif'
   c.strokeStyle='#fff1c6';c.lineWidth=2.5;c.strokeText('♥',0,0)
   c.fillStyle='#cf5147';c.fillText('♥',0,0)
   c.restore()
 }
}
function labelPhoto(c,g,scene){
 const w=scene.width,h=scene.height
 c.save()
 c.strokeStyle='#fff0c8de';c.lineWidth=2;c.strokeRect(18,18,w-36,h-36)
 for(let x of [18,w-18])for(let y of [18,h-18])star(c,x,y,10,'#ffe4b1')
 c.fillStyle='#142744c2';c.beginPath();c.roundRect(w/2-190,h-72,380,49,24);c.fill()
 c.fillStyle='#ffdf9f';c.textAlign='center';c.font='bold 22px "Songti SC","Microsoft YaHei",sans-serif'
 c.fillText(g.world+'　·　'+seasons[season(g)]+'日庭院　·　第 '+g.day+' 天',w/2,h-40,345)
 c.restore()
}
export function meadowPrint(a,u,d){
 const {g}=a
 const download=()=>{
    const anchor=document.createElement('a')
    anchor.download='星愿大陆-庭院合影-第'+g.day+'日.png'
    anchor.href=document.querySelector('.gardenPrint img').src;anchor.click()
 }
 u.mount(async root=>{
   const wrap=root.querySelector('.gardenPrint')
   try{
     await Promise.all([fetchArt(seasonsArt[season(g)]),...sleepSheets(g,present(g))])
     if(!wrap.isConnected)return
     const canvas=document.createElement('canvas')
     canvas.width=1920;canvas.height=1200
     const s=arrange(g,1280,800,d.id)
     for(let p of s.actors)p.y-=20
     paintGarden(canvas,g,s,{print:true,still:true});labelPhoto(canvas.getContext('2d'),g,s)
     let img=document.createElement('img')
     img.alt='幻兽们在庭院里的合影';img.src=canvas.toDataURL()
     await img.decode();wrap.replaceChildren(img)
     root.querySelector('.gardenDownload').disabled=false
   }catch{wrap.textContent='暂时没有加载到庭院画稿，稍后可以再试。'}
 })
 return '<div class="gardenPrint travelPrint">正在等大家站好…</div>'+note('今天留在庭院的伙伴和正在做客的幻兽一起入镜。手机上也可以长按图片保存。')+
 actions(u.btn('回到庭院',()=>a.back()),u.btn(icon('download',17)+'保存合影',download,'primary gardenDownload',true))
}
function hit(s,point){
 const actors=s.actors.slice().sort((a,b)=>b.y-a.y)
 return actors.find(p=>dist({x:p.x,y:p.y-p.size*(s.night&&p.id!==s.focus?.28:p.air?.59:.4)},point)<p.size*.48)
}
const sleepSheets=(g,ids)=>g.time<1080?[]:Array.from(new Set(ids.map(id=>poseAtlas(id,'snooze')))).map(k=>fetchArt(k).catch(()=>{}))
export function meadow(a,u,d){
 const {g}=a,{btn,ico}=u
 const narrow=window.innerWidth<640&&window.innerHeight>window.innerWidth
 const width=narrow?880:1280,height=800
 const ids=present(g)
 if(!d.field||d.field.width!==width||d.field.actors.length!==ids.length||!d.field.actors.every(p=>ids.includes(p.id)))d.field=arrange(g,width,height,d.id)
 const s=d.field,id=d.id=s.focus
 if(id==null)return note('伙伴都出门寻宝去了。等它们回家后再来玩吧。')+actions(btn('看看寻宝队',()=>a.open('away'),'primary'))
 const p=member(s,id),wild=!g.animals[id],fav=bestFood[id],fed=g.flags.gardenTea===g.day
 const onBusy=()=>{if(!s.ball)return false;a.notify('等它把球带回来吧。');return true}
 const change=next=>{if(callToPlay(s,next)){d.msg='';d.id=next;a.refresh()}}
 const step=direction=>change(ids[(ids.indexOf(id)+direction+ids.length)%ids.length])
 const throwToy=(x,y)=>{
   if(wild||onBusy())return
   if(toss(s,x,y))a.audio('dash')
 }
 const pat=()=>{
   if(onBusy()||wild)return
   hearts(s,p);p.hop=.4;p.pose='nuzzle';p.until=s.t+4;d.msg=caress(g,id,false);a.audio('good');a.refresh()
 }
 const friendship=()=>{
   const text=tea(g,id)
   if(!text)return
   d.msg=text;p.pose='treat';p.until=s.t+5;hearts(s,p);p.hop=.54;a.audio(g.animals[id]?'rare':'spark');a.refresh()
 }
 const guide=()=>a.open('guide',{target:petName(g,id)+'的心意',needs:{[fav]:1}})
 const controls=wild?
  (fed?btn('明日再来',()=>a.open('rest')):value(g,fav)?btn(item(fav,24)+'款待它',friendship,'primary'):btn('找'+itemNames[fav],guide,'primary')):
  btn('摸摸',pat)+btn('抛绣球',()=>throwToy(),'primary')+btn('喂食',()=>a.open('gift',{pet:id}))
 const status=wild?'客人　信任 '+visits(g,id)+' / '+attention(id):'亲密度 '+g.animals[id].love
 const help=wild?'喜欢'+itemNames[fav]+'。每天可款待一位客人，信任满了就会留下。':'点草地抛球，点伙伴切换。每只每天首次取回亲密度 +3，当日首球还有 40 星钻。'
 u.mount(root=>{
   let cv=root.querySelector('.meadowCanvas'),text=root.querySelector('.yardText')
   let prev=0
   const redraw=()=>paintGarden(cv,g,s,{still:a.config.still})
   redraw()
   if(p.pose&&p.until>s.t)fetchArt(poseAtlas(p.id,p.pose)).catch(()=>{})
   for(const sheet of sleepSheets(g,ids))sheet.then(()=>{if(cv.isConnected)redraw()})
   fetchArt(seasonsArt[season(g)]).then(()=>{if(cv.isConnected)redraw()}).catch(()=>{if(cv.isConnected)a.notify('暂时无法加载庭院画稿，仍可以玩耍。')})
   cv.onclick=e=>{
     if(onBusy())return
     let r=cv.getBoundingClientRect(),point={x:(e.clientX-r.left)/r.width*width,y:(e.clientY-r.top)/r.height*height}
     const q=hit(s,point)
     if(q){
       if(q.id===id&&!wild)pat()
       else change(q.id)
     }else if(!wild)throwToy(point.x,point.y)
     else text.textContent=help
   }
   if(!wild)a.space=()=>throwToy()
   a.onFrame=now=>{
     if(!cv.isConnected)return
     const elapsed=min(.06,prev?(now-prev)/1000:0)
     if(prev&&now-prev<(a.config.low?48:31))return
     prev=now
     const caught=simulate(s,elapsed,a.config.still)
     if(caught!=null){
        d.msg=rewardCatch(g,caught)
        a.audio('good');a.refresh()
        return
     }
     if(s.ball)text.textContent=s.ball.stage==='bring'?'它带着绣球跑回来了！':'绣球飞出去啦！'
     redraw()
   }
 })
 const prev=ids.length>1?ico('prev',()=>step(-1),'上一只','light'):''
 const next=ids.length>1?ico('next',()=>step(1),'下一只','light'):''
 return `<div class="meadowLayout"><div class="yard"><canvas role="img" aria-label="幻兽们的四季庭院" class="meadowCanvas" width="${width}" height="${height}"></canvas>
 <div class="yardInfo"><span>${seasons[season(g)]}　·　第 ${g.day} 日</span>${btn('合影',()=>a.open('meadowPrint',{id}),'yardPrint')}</div></div>
 <div class="yardControls"><div class="yardLine"><div class="yardSelect">${prev}${picture('pets',id,52)}${col(petName(g,id),status)}${next}</div>
 <div class="actions">${controls}${btn('查看',()=>a.open('pet',{id}),'light')}</div></div>
 <div class="yardText" aria-live="polite">${d.msg||help}</div></div></div>`
}
