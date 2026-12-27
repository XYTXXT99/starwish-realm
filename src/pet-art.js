import {art,fetchArt,cells,sprite,gradient,glow,radial,ellipse,star,surface} from './art.js'
import {creatures,itemNames,quirks} from './catalog.js'
import {bestFood,skyRef,spirits} from './bonds.js'
import {petName} from './model.js'
import {random} from './random.js'
import {actions,icon,note} from './ui.js'
export const habitats=['wildflower','pond','clouds','snow']
export const poseKeys=['wild','nuzzle','frolic','snooze','treat']
export const poseNames=['初见','撒娇','玩耍','小憩','点心']
export const asPose=key=>poseKeys.includes(key)?key:'wild'
export const poseAtlas=(i,pose)=>asPose(pose)+Math.floor(i/6)
export const pictureLink=(i,pose)=>'https://xytxxt99.github.io/starwish-realm/?gallery='+(i+1)+(i<12&&asPose(pose)!=='wild'?'&pose='+pose:'')
const dreams=[
 '睡梦里，小铃铛轻轻响了两下。','梦里也有一片晒过太阳的草地。','小灯里的火苗，随着呼吸一明一暗。','尾巴尖藏着一小段没做完的梦。',
 '今天轮到星星替它守夜。','云上的鲸，梦见了离家很远的海。','梦里的那朵云，终于落在了枕边。','林子静下来，角上的新芽又长了一点。',
 '羽毛里还留着最后一缕晚霞。','风吹竹叶，听起来像一场小雨。','今夜的雪，悄悄填平了来时的脚印。','晨光还没醒，它也想多睡一会儿。'
]
const flavors=[
 '先尝掉最上面那颗草莓。','两只前爪抱得紧紧的，生怕它跑掉。','铜灯落在鱼鳞上，照出第二个小太阳。','先用爪尖试探一下，再低头开饭。',
 '面包还温热，翅尖沾了一点碎屑。','鱼羹里的泡泡，映着一整片天空。','它闻见了玉米熟透时的甜香。','最红的那颗，刚好藏在叶子下面。',
 '比晚霞还要鲜艳，正合它的心意。','咬下第一口，竹林里响起一声脆响。','它挑出了最亮的一条银鳞鱼。','蜜罐见了底，龙须上还挂着一点甜。'
]
export function poseText(i,k){
 return k==='nuzzle'?spirits[i][1]:k==='frolic'?spirits[i][2]:k==='snooze'?dreams[i]:k==='treat'?flavors[i]:quirks[i]
}
function drawPose(c,k,i,x,y,w,h){
 // The tip of the whale's nose and the brush of the fox overlap by three rows
 // in the atlas. Split the gutter so neither silhouette is trimmed.
 if(k==='nuzzle0'&&(i===2||i===5)){
   c.save();c.beginPath()
   const gap=i===2?11*h/499:12*h/506
   if(i===2){
     c.rect(x-w/2,y-h,w,h-gap)
     c.rect(x-w*.25,y-gap,w*.75,gap)
   }else{
     c.rect(x-w/2,y-h+gap,w,h-gap)
     c.rect(x-w/2,y-h,w*.31,gap)
   }
   c.clip()
   sprite(c,k,i,x,y,w,h);c.restore()
 }else sprite(c,k,i%6,x,y,w,h)
}
export function posed(c,i,pose,x,y,size){
 const key=poseAtlas(i,pose)
 if(!art[key])return false
 const [,,w,h]=cells[key][i%6],s=size/Math.max(w,h)
 c.save()
 c.translate(x,y)
 c.scale(1,.153)
 const radius=w*s*.54
 ellipse(c,0,-radius*.19,radius,radius,radial(c,0,-radius*.19,radius,'#130e2770','#1412283f','#09091800'))
 c.restore()
 drawPose(c,key,i,x,y,w*s,h*s)
 return true
}
export function artFocus(c,i,pose,cx,top,width,height,t=0){
 const atlas=poseAtlas(i,pose)
 if(!art[atlas])return
 const [,,w,h]=cells[atlas][i%6],s=Math.min(width/w,height/h)
 const levitate=[0,4,5,8,11].includes(i)&&pose!=='snooze'
 const baseline=top+height-(height-h*s)*(levitate?.51:.22)
 const hover=levitate?height*(.035+.018*Math.sin(t*2+i)):0
 c.save()
 c.translate(cx,baseline)
 c.scale(1,.16)
 const r=w*s*.47
 ellipse(c,0,0,r,r,radial(c,0,0,r,'#140c2855','#130b2223','#0b092300'))
 c.restore()
 drawPose(c,atlas,i,cx,baseline-hover,w*s,h*s)
}
export function mountPet(a,root,i,pose){
 const cv=root.querySelector('.petPortrait'),c=cv.getContext('2d')
 const refresh=k=>{
  if(!cv.isConnected)return
  c.clearRect(0,0,cv.width,cv.height)
  artFocus(c,i,k,420,79,660,660)
  cv.dataset.pose=k
 }
 const atlas=poseAtlas(i,'wild')
 if(art[atlas])refresh('wild')
 else fetchArt(atlas).then(()=>{if(!cv.dataset.pose)refresh('wild')}).catch(()=>{
   if(cv.isConnected&&!cv.dataset.pose)a.notify('立绘加载中断，请稍后重新选择。')
 })
 if(pose!=='wild')fetchArt(poseAtlas(i,pose)).then(()=>refresh(pose)).catch(()=>{
   if(cv.isConnected)a.notify('暂时没有加载到这个姿势，正在显示初见立绘。')
 })
}
const habitatNames=['花野','林间溪谷','浮空花园','霜雪松林']
export async function painting(g,i,key){
 const pose=asPose(key),place=skyRef[i]
 const bgname=habitats[place]
 const [bg]=await Promise.all([fetchArt(bgname),fetchArt(poseAtlas(i,pose))])
 const cv=surface(1200,1500),c=cv.getContext('2d')
 c.imageSmoothingQuality='high'
 const height=1320,scale=Math.max(1200/bg.width,height/bg.height)
 c.drawImage(bg,(1200-bg.width*scale)/2,(height-bg.height*scale)/2,bg.width*scale,bg.height*scale)
 c.fillStyle='#112d3f';c.fillRect(0,height,1200,1500-height)
 const night=pose==='snooze'
 if(night){c.fillStyle=gradient(c,0,0,0,1140,'#192552ac','#29295771','#0730468d');c.fillRect(0,0,1200,height)}
 c.fillStyle=gradient(c,0,0,0,390,'#091931bf','#0c253300');c.fillRect(0,0,1200,390)
 c.fillStyle=gradient(c,0,845,0,1320,'#122d3f00','#0c273a8a','#112d3f');c.fillRect(0,845,1200,475)
 c.save()
 c.shadowColor='#14142485';c.shadowOffsetY=15;c.shadowBlur=33
 artFocus(c,i,pose,600,155,1032,931)
 c.restore()
 const rng=random('print-'+i+pose)
 for(let j=0;j<70;j++){
   const x=56+rng()*1088,y=146+rng()*930
   if(x>215&&x<985&&y>260&&y<984)continue
   const r=rng.span(2,9)
   glow(c,x,y,r*4,'#ffc96545')
   star(c,x,y,r,'#fff4c9bf')
 }
 const ink=(v,x,y,size,color='#fff4db',align='center',width=1010)=>{
   c.font='bold '+size+'px "Songti SC","STSong","SimSun",serif'
   c.textAlign=align;c.fillStyle=color
   c.shadowColor='#0d1d36af';c.shadowBlur=10;c.shadowOffsetY=3
   c.fillText(v,x,y,width)
   c.shadowBlur=0;c.shadowOffsetY=0
 }
 for(let x of [27,38]){c.strokeStyle=x===27?'#ffde9bbb':'#ffdf9977';c.lineWidth=x===27?3:1;c.strokeRect(x,x,1200-2*x,1500-2*x)}
 for(let x of [33,1167])for(let y of [33,1467])star(c,x,y,17,'#ffe7a5',.46)
 star(c,600,74,16,'#ffe098')
 ink('星  愿  大  陆',600,135,36)
 const name=g?petName(g,i):creatures[i]
 const sub=pose==='treat'?'最爱 · '+itemNames[bestFood[i]]:pose==='frolic'?spirits[i][0]:poseNames[poseKeys.indexOf(pose)]
 ink(name,600,1192,84,'#fff3d1')
 ink(poseText(i,pose),600,1277,33,'#fffbe6')
 c.fillStyle='#dca76687';c.fillRect(83,1341,1034,2)
 star(c,600,1342,11,'#ffd077')
 ink(habitatNames[place]+'　·　'+sub,84,1413,29,'#ffe1a8','left',530)
 ink('幻兽录　'+String(i+1).padStart(2,'0')+' / 12　'+creatures[i],1117,1413,29,'#dae9e4','right',427)
 return cv
}
export function beastPrint(a,u,d){
 const {g}=a,i=d.id,pose=asPose(d.pose)
 u.mount(async root=>{
  const wrap=root.querySelector('.artCard'),btn=root.querySelector('.saveArt')
  try{
    const canvas=await painting(g,i,pose)
    if(!wrap.isConnected)return
    const im=new Image()
    im.alt=creatures[i]+' · '+poseNames[poseKeys.indexOf(pose)]
    im.src=canvas.toDataURL()
    await im.decode()
    if(!wrap.isConnected)return
    wrap.replaceChildren(im);btn.disabled=false
  }catch{if(wrap.isConnected)wrap.textContent='没有载入绘画，请检查连接后重试。'}
 })
 const download=()=>{
   const a=document.createElement('a')
   a.download='星愿大陆-'+creatures[i]+'-'+poseNames[poseKeys.indexOf(pose)]+'.png'
   a.href=document.querySelector('.artCard img').src;a.click()
 }
 return '<div class="artCard travelPrint">画笔正蘸着星光…</div>'+
 note('可以保存到相册。手机上也可长按图片保存。')+
 actions(u.btn('返回画册',()=>a.back()),u.btn(icon('download',17)+'保存小像',download,'primary saveArt',true))
}
