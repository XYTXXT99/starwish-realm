import {dist,range,clamp} from './random.js'
import {ellipse,star,stroke,glow} from './art.js'

const {PI,cos,sin,abs}=Math
const TAU=2*PI
// Each score is a cycle of three telegraphs. Low-health variations change
// geometry, never the locked coordinates of a telegraph already in progress.
export const patterns=[
 [['roots','千根破土'],['nova','古木年轮'],['burst','叶刃回旋']],
 [['fan','暮翼流焰'],['lance','焚夜'],['roots','龙焰陨落']],
 [['lance','重剑裁决'],['crush','黑曜震地'],['cross','破阵斩']],
 [['nova','潮汐倒卷'],['cross','浮冰裂隙'],['fan','霜浪']],
 [['roots','藤花盛放'],['cross','春枝交缠'],['nova','返青']],
 [['lance','鹤翎穿云'],['fan','落霞千羽'],['burst','回声']],
 [['burst','星雨'],['nova','藏月'],['lance','溯流']],
 [['cross','霜爪'],['roots','踏雪'],['crush','雪崩']]
]
const tactics={
 roots:['离开脚下花印',1.08],nova:['靠近圆心或远离外圈',1.24],burst:['从弹幕间隙穿过',1.05],
 lance:['向两侧避开',.98],fan:['绕到身后',1.04],cross:['躲进斜角空隙',1.21],crush:['远离中心',1.02]
}
export const phase=e=>e.hp*2<=e.max?2:1
export function intent(e,hero,mode=1){
 const n=e.sequence||0,[key,name]=patterns[e.k-8][n%3]
 const [hint,delay]=tactics[key],enraged=phase(e)===2
 const time=delay*[1.25,1,.92][mode]*(enraged?.93:1)
 const target={x:hero.x,y:hero.y}
 const aim=Math.atan2(target.y-e.y,target.x-e.x)
 const zones=[],shots=[]
 const disc=(center,r,inner=0)=>zones.push({x:center.x,y:center.y,r,inner})
 const strip=(p,angle,reach,half,before=reach)=>zones.push({x:p.x,y:p.y,angle,reach,half,before})
 const radius=enraged?92:80
 switch(key){
   case 'roots':{
     disc(target,radius)
     const count=enraged?4:2
     for(let j=0;j<count;j++){
       const angle=aim+PI*.5+j*TAU/count
       disc({x:target.x+cos(angle)*165,y:target.y+sin(angle)*165},radius-22)
     }
     break
   }
   case 'nova':disc(e,enraged?294:262,enraged?86:105);break
   case 'crush':disc(dist(e,hero)>136?target:e,enraged?151:127);break
   case 'lance':{
     strip(e,aim,520,54,49)
     if(enraged)for(let side of [-1,1])strip(e,aim+side*.67,449,26,20)
     break
   }
   case 'cross':{
     let theta=n*.37+e.k*.87
     strip(target,theta,352,enraged?51:39)
     strip(target,theta+PI/2,352,enraged?51:39)
     break
   }
   case 'fan':{
     let half=enraged?3:2
     for(let i=-half;i<=half;i++)shots.push(aim+i*.38)
     break
   }
   case 'burst':{
     const count=enraged?12:9
     for(let i=0;i<count;i++)shots.push(aim+TAU*i/count)
     break
   }
 }
 return {key,name,hint,time,left:time,x:e.x,y:e.y,zones,shots,speed:enraged?245:216}
}
export function inside(z,p){
 if(z.r){
   const d=dist(p,z)
   return d<=z.r&&d>=z.inner
 }
 const dx=p.x-z.x,dy=p.y-z.y
 const at=dx*cos(z.angle)+dy*sin(z.angle)
 return at>=-z.before&&at<=z.reach&&abs(dy*cos(z.angle)-dx*sin(z.angle))<=z.half
}
export function threatened(warn,p){
 return warn.zones.some(z=>inside(z,p))
}
function zone(c,z,countdown,burst){
 c.save();c.translate(z.x,z.y)
 c.beginPath()
 if(z.r){
   c.arc(0,0,z.r,0,TAU)
   if(z.inner){c.moveTo(z.inner,0);c.arc(0,0,z.inner,0,TAU,true)}
 }else{
   c.rotate(z.angle)
   c.rect(-z.before,-z.half,z.before+z.reach,2*z.half)
 }
 c.fillStyle=burst?'#ffbf797c':'rgba(196,42,31,'+(.27+countdown*.14)+')';c.fill('evenodd')
 c.lineWidth=4.5;c.strokeStyle=burst?'#ff7a3f':'#941d25d9';c.stroke()
 c.lineWidth=2;c.strokeStyle='#ffe8ae';c.stroke()
 c.clip('evenodd')
 if(z.r){
   const r=z.inner+(z.r-z.inner)*countdown
   c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=4;c.strokeStyle='#ffcc7ea6';c.stroke()
   c.beginPath();c.arc(0,0,r,0,TAU)
   if(z.inner){c.moveTo(z.inner,0);c.arc(0,0,z.inner,0,TAU,true)}
   c.fillStyle='#fd683848';c.fill('evenodd')
   const v=burst?z.r*.83:(z.r+z.inner)/2
   for(let j=0;j<9;j++)star(c,cos(j*TAU/9)*v,sin(j*TAU/9)*v,burst?13:5,'#fff5bdb6')
 }else{
   c.fillStyle='#ff995759';c.fillRect(-z.before,-z.half,(z.before+z.reach)*countdown,z.half*2)
   for(let i=-z.before+16;i<z.reach;i+=62){
     const x=i+countdown*25
     stroke(c,[x-8,-12,x+6,0,x-8,12],'#fff0bfb8',3)
   }
 }
 c.restore()
}
export function drawIntent(c,w,hit=false){
 const p=hit?1:clamp(1-w.left/w.time,0,1)
 for(const z of w.zones)zone(c,z,p,hit)
 if(!w.shots.length)return
 c.save()
 c.translate(w.x,w.y-30)
 for(const a of w.shots){
   c.save();c.rotate(a)
   const end=w.speed*1.8
   stroke(c,[18,0,end,0],'#b22b316e',12)
   stroke(c,[18,0,end,0],'#ffdb9a9b',2)
   let x=24+p*114
   stroke(c,[x-12,-10,x,0,x-12,10],'#fff2caef',4)
   glow(c,x,0,18,'#ff8e54d1')
   c.restore()
 }
 c.restore()
}
export function drawWarning(c,e){
 const w=e.warn
 if(w.zones){drawIntent(c,w);return}
 if(w.shots)stroke(c,[e.x,e.y-36,w.x,w.y-36],'#fc6e56b0',3)
 else{
   ellipse(c,w.x,w.y,w.r,w.r,'#c2342b66')
   c.lineWidth=2;c.strokeStyle='#ffe1c3';c.stroke()
   ellipse(c,w.x,w.y,w.r*(1-w.left/w.time),w.r*(1-w.left/w.time),'#fc7048a8')
 }
}
