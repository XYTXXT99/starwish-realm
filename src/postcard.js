import {surface,fetchArt,gradient,star,glow,sprite,cells,sheet,ellipse} from './art.js'
import {portrait,portraitID} from './portrait.js'
import {anchors} from './anchors.js'
import {actions,note,icon} from './ui.js'
import {petName} from './model.js'
import {occasion} from './letters.js'
import {random} from './random.js'

const views=['village','forest','beach','vault','clouds']
const place=['风铃镇','月光森林','星沉海岸','深星遗迹','风栖群岛']
const serif='"Songti SC","STSong","SimSun",serif'
const sans='"Microsoft YaHei",sans-serif'
// Draw portraits from the same game rig. Keep the eyes on the upper third,
// and point the gaze towards the centre even for a mirrored hairstyle.
function sitter(c,look,x,y,width,right){
 const cv=surface(640)
 const [a,b,d,e,m,n]=anchors[portraitID(look)]
 const angle=Math.atan2(e-b,d-a)
 const dir=(m-(a+d)/2)*Math.cos(angle)+(n-(b+e)/2)*Math.sin(angle)
 const hair=Math.abs(dir)<2?look.hair:+((dir>0)===right)
 portrait(cv,{...look,hair},0,{smile:true})
 const ctx=cv.getContext('2d')
 ctx.globalCompositeOperation='destination-in'
 ctx.fillStyle=gradient(ctx,0,0,640,0,'#0000','#000','#000','#000','#000','#000','#000','#000','#000','#0000')
 ctx.fillRect(0,0,640,640)
 const lower=ctx.createLinearGradient(0,0,0,640)
 for(let [h,col] of [[0,'#0000'],[.047,'#000'],[.805,'#000'],[1,'#0000']])lower.addColorStop(h,col)
 ctx.fillStyle=lower
 ctx.fillRect(0,0,640,640)
 c.save()
 c.shadowColor='#0e263b88';c.shadowBlur=25;c.shadowOffsetY=12
 c.drawImage(cv,x-width/2,y,width,width)
 c.restore()
}
async function compose(g,n,entry,scene,title){
 const sheetName=o=>'cast'+(1+Math.floor(portraitID(o)/6))
 const look=entry?.look||g.look
 const [art]=await Promise.all([fetchArt(scene),fetchArt(sheetName(look)),n?fetchArt(sheetName(n.look)):null])
 const cv=surface(1560,1010),c=cv.getContext('2d')
 const day=entry?.day||g.day,pet=entry?.pet??g.pet
 const rng=random(g.seed+'.portrait.'+day+scene)
 const text=(s,x,y,size,color='#fff4d6',font=serif,align='center',width=1200)=>{
   c.font='600 '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y,width)
 }
 const sceneHeight=888,scale=Math.max(cv.width/art.width,sceneHeight/art.height)
 c.drawImage(art,(cv.width-art.width*scale)/2,0,art.width*scale,art.height*scale)
 c.fillStyle=gradient(c,0,0,0,240,'#0b203db8','#0c244400')
 c.fillRect(0,0,1560,240)
 c.fillStyle=gradient(c,0,550,0,910,'#10223800','#1426338c','#10222e')
 c.fillRect(0,550,1560,460)
 c.fillStyle='#10222e';c.fillRect(0,888,1560,130)
 if(n){
  sitter(c,look,388,62,766,false)
  sitter(c,n.look,1172,62,766,true)
 }else sitter(c,look,pet<0?780:549,60,781,false)
 if(pet>=0){
   const [name,j]=sheet('pets',pet),[, ,w,h]=cells[name][j]
   const x=n?780:1050,y=n?787:786
   const ratio=(n?382:549)/Math.max(w,h)
   glow(c,x,y-168,308,'#fff7ca50')
   ellipse(c,x,y-35,170,25,'#0c203149')
   c.save()
   c.shadowBlur=23;c.shadowOffsetY=8;c.shadowColor='#0a223eaa'
   sprite(c,name,j,x,y,w*ratio,h*ratio)
   c.restore()
 }
 for(let k=0;k<92;k++){
   const x=38+rng()*1484,y=90+rng()*690
   if(y<510&&(Math.abs(x-380)<167||Math.abs(x-1150)<162||!n))continue
   const r=rng.span(2,8)
   glow(c,x,y,r*3,'#ffe3a357')
   star(c,x,y,r,'#fff6c9b8')
 }
 c.fillStyle=gradient(c,0,707,0,852,'#10222e00','#10222eb8','#10222e')
 c.fillRect(0,707,1560,190)
 for(let pad of [24,33]){
  c.strokeStyle=pad===24?'#fff3b8bf':'#ffde9760'
  c.lineWidth=pad===24?2:1;c.strokeRect(pad,pad,1560-pad*2,1010-pad*2)
 }
 for(let x of [29,1531])for(let y of [29,981])star(c,x,y,15,'#ffefb1',.36)
 c.save();c.shadowColor='#142d44';c.shadowBlur=11;c.shadowOffsetY=2
 text('星  愿  大  陆',780,98,30)
 star(c,632,87,10,'#ffe3a4');star(c,928,87,10,'#ffe3a4')
 c.restore()
 text(title,780,835,51,'#fff3d6')
 const names=[g.name,n?.name,pet>=0?(entry?.name||petName(g,pet)):''].filter(Boolean).join('   ·   ')
 text(names,780,892,30,'#f5e4b4',serif,'center',1100)
 c.strokeStyle='#f2d28d55';c.beginPath();c.moveTo(76,913);c.lineTo(1484,913);c.stroke()
 text(g.world+'    第 '+day+' 日',78,956,24,'#cbded9',sans,'left',550)
 text('世界码    '+g.seed,1482,956,24,'#cbded9',sans,'right',745)
 return cv
}
export function postcard(a,u,d){
 const g=a.g,n=g.npcs[d.id],entry=d.entry
 const moment=d.stroll||d.festival||(entry&&occasion(n,entry))
 const scene=moment?.scene||(g.time>1080&&g.area!==3?'night':views[g.area])
 const title=moment?.title||(g.pet<0?'我的旅途':'有你同行')+' · '+place[g.area]
 const download=()=>{
   const el=document.createElement('a')
   el.download='星愿大陆-第'+(entry?.day||g.day)+'日.png'
   el.href=document.querySelector('.travelPrint img').src
   el.click()
 }
 u.mount(async root=>{
   const wrap=root.querySelector('.travelPrint'),button=root.querySelector('.printDownload')
   try{
    const canvas=await compose(g,n,entry,scene,title)
    if(!wrap.isConnected)return
    const img=document.createElement('img')
    img.alt=title+'的旅行纪念画'
    img.src=canvas.toDataURL('image/png')
    await img.decode()
    wrap.replaceChildren(img);button.disabled=false
   }catch{
    wrap.textContent='这幅画暂时没能洗出来，请检查连接后重试。'
   }
 })
 return '<div class="travelPrint" aria-live="polite">正在绘制纪念画…</div>'+
 note('画中包含角色名和世界码。保存为图片，也可以在手机上长按图片保存。')+
 actions(u.btn('返回',()=>a.back()),u.btn(icon('download',17)+'保存纪念画',download,'primary printDownload',true))
}
