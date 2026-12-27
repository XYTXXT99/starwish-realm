// A portrait is registered by its two eyes and lip line, rather than by its bounding box.
// Every local pose is expressed relative to that coordinate frame.
import {anchors} from './anchors.js'
import {art,highDetail,surface,ellipse,gradient,radial,star} from './art.js'
import {clamp,lerp} from './random.js'
import {eyes} from './people.js'
const {sin,cos,abs,min,max,PI}=Math
const kinds={1:[0,6,13,16,35,58,69,76,83,86,94],3:[42,43],4:[38,100]}
export const race=o=>Number(Object.keys(kinds).find(k=>kinds[k].includes(portraitID(o)))||([18,27,30,40,50,55,60,68,79,85,105].includes(portraitID(o))?2:0))
export const portraitID=o=>o.face>=102?o.face^1:o.face

export const idLook=(o)=>[o.face,o.shade,o.coat,o.eyes,o.feature,o.hair].join('-')
export const toneName=['晨雾','月白','蔷薇','琥珀','苔青','暮蓝','鸢尾','茶晶']
export const hueShift=o=>[0,-10,9,-17,16,26,-27,35,46,-44,60,-60][Math.floor(o.coat/12)]
const hues=[0,217,337,32,160,198,265,18]
export function toneTint(o){
 const a=(hues[o.shade%8]+(Math.floor(o.shade/8)-8)*.9)*Math.PI/180
 return [cos(a),cos(a-2.0944),cos(a+2.0944)]
}
const cache=new Map()
function remember(key,result){
 cache.delete(key)
 cache.set(key,result)
 if(cache.size>44)cache.delete(cache.keys().next().value)
 if(result.cv.width===512){
  let n=0
  for(const k of [...cache.keys()].reverse())if(k.endsWith('-512')&&++n>6)cache.delete(k)
 }
 return result
}
function transform(o,icon=false) {
 const id=portraitID(o),index=Math.floor(id/6),name='cast'+(index+1)
 if(!icon)highDetail(name)
 const large=!icon&&art[name]
 const width=large?512:192
 const key=idLook(o)+'-'+width
 if(cache.has(key)){
   const rig=cache.get(key)
   cache.delete(key);cache.set(key,rig)
   return rig
 }
 const cv=surface(width),c=cv.getContext('2d',{willReadFrequently:true})
 const atlas=large||art.faces
 const [x,y,u,v,m,n]=anchors[id]
 const a=Math.atan2(v-y,u-x),cx=x+u,cy=y+v,r=Math.hypot(u-x,v-y)*2
 const ix=id%3,iy=Math.floor(id%6/3)
 if(!atlas)return
 // Omit the narrow gutters and feather the lower edge inside the presentation frame.
 const unit=width/512
 const left=large?0:index%3*576,top=large?0:Math.floor(index/3)*384
 c.drawImage(atlas,left+ix*width+8*unit,top+iy*width+7*unit,496*unit,490*unit,8*unit,7*unit,496*unit,490*unit)
 const result={cv,x,y,u,v,m,n,a,cx,cy,r,key}
 let d
 try{d=c.getImageData(0,0,width,width)}catch{return remember(key,result)}
 const buf=d.data
 const hair=hues[o.shade%8]+(Math.floor(o.shade/8)-8)*.9
 const color=hueShift(o)+o.coat%12-6,cosine=cos(a),sine=sin(a)
 const C=cos(color*.01745),S=sin(color*.01745)
 const pigment=angle=>[44*cos(angle),40*cos(angle-2.0944),47*cos(angle+2.0944)]
 const hairTone=pigment(hair*.01745),eyeTone=pigment(eyes[o.eyes]*.01745)
 const mixHue=(idx,light,tone,weight)=>{
  let red=light+tone[0],green=light+tone[1],blue=light+tone[2]
  buf[idx]=lerp(buf[idx],red,weight);buf[idx+1]=lerp(buf[idx+1],green,weight);buf[idx+2]=lerp(buf[idx+2],blue,weight)
 }
 for(let i=0;i<buf.length;i+=4){
   if(index===14)buf[i+3]=clamp((buf[i+3]-135)*2.3,0,255)
   if(buf[i+3]===0)continue
   let px=(i/4%width)/unit,py=Math.floor(i/(width*4))/unit
   let lx=((px-cx)*cosine+(py-cy)*sine)/r,ly=(-(px-cx)*sine+(py-cy)*cosine)/r
   let R=buf[i],G=buf[i+1],B=buf[i+2],L=.26*R+.55*G+.19*B
   const oval=lx*lx*.88+(ly+.08)*(ly+.08)*.5
   const skin=R>B+8&&R>=G&&G>=B-19&&R-G<87&&R>70
   // Restrict color changes to fabric, peripheral hair and the inner iris.
   if(ly>1.32&&(!skin||B>G+14)){
    const wt=clamp((ly-1.32)*2.2,0,1)
    buf[i]=lerp(R,L+(R-L)*C+(G-B)*S*.577,wt)
    buf[i+1]=lerp(G,L+(G-L)*C+(B-R)*S*.577,wt)
    buf[i+2]=lerp(B,L+(B-L)*C+(R-G)*S*.577,wt)
   }else if(oval>.89&&ly<1.38&&o.shade%8&&!(skin&&ly>.45)){
    let mix=.32*clamp((oval-.89)*2,0,1)*clamp(1.4-ly,0,1)*clamp(L/85,0,1)*clamp((255-L)/65,0,1)
    mixHue(i,L,hairTone,mix)
   }else if(abs(ly)<.075&&L>18&&L<191){
    let t=((abs(lx)-.5)/.088)**2+(ly/.068)**2
    if(t<1)mixHue(i,L,eyeTone,.68*(1-t*t))
   }
 }
 c.putImageData(d,0,0)
 return remember(key,result)
}
function facePart(c,rig,x,y,rx,ry,draw){
 c.save();c.translate(x*2,y*2);c.rotate(rig.a);c.scale(rx,ry)
 draw();c.restore()
}
// Use the light from each cheek and brow ridge to paint a translucent eyelid.
// Sampling each side independently keeps jewellery, skin tones and rim light intact.
function lidTexture(rig,x,y,side,male){
 const eye=side<0?'left':'right'
 if(rig[eye])return rig[eye]
 const cv=surface(80,50),ctx=cv.getContext('2d',{willReadFrequently:true})
 const w=rig.r*(male?.268:.273),h=rig.r*(male?.119:.134)
 const px=26/w,py=13/h
 ctx.save()
 ctx.translate(40,25);ctx.scale(px,py);ctx.rotate(-rig.a)
 ctx.drawImage(rig.cv,-x*2,-y*2,512,512)
 ctx.restore()
 const orig=ctx.getImageData(0,0,80,50).data,layer=ctx.createImageData(80,50),d=layer.data
 const lum=i=>orig[i]*.26+orig[i+1]*.55+orig[i+2]*.19
 const sample=(x,y)=>{
   let group=[]
   for(let j=y-3;j<=y+3;j++)for(let i=x-8;i<=x+8;i+=2){
    const k=4*(j*80+clamp(i,0,79))
    if(orig[k+3]>120)group.push(k)
   }
   group.sort((a,b)=>lum(a)-lum(b))
   const k=group[Math.floor(group.length*.70)]||4*(80*y+x)
   return [orig[k],orig[k+1],orig[k+2]]
 }
 const start=sample(40,42),top=sample(40,10)
 for(let i=0;i<80;i++){
  const l=sample(i,41),u=sample(i,10)
  const dx=(i-40)/26
  for(let j=0;j<50;j++){
   const k=(j*80+i)*4,dy=(j-25)/13+side*dx*.115
   const dist=(dx*.84)**2+((dy+.065)*.81)**2
   const f=clamp((1.15-dist)*2.62,0,1)
   if(!f)continue
   for(let ch=0;ch<3;ch++){
     const light=lerp(start[ch],l[ch],.5),dark=lerp(top[ch],u[ch],.48)
     const tone=lerp(light,max(light*.55,dark),.37-.29*dy)
     const fold=(.076+.061*abs(dx))*Math.exp(-((dy+.58)**2)*6)
     const shade=.94+.045*(1-dx*dx)-fold-.058*Math.exp(-((dy-.48)**2)*18)
     d[k+ch]=tone*shade+(ch===0?3:-3)+sin(i*36.83+j*13.655)*1.6
   }
   d[k+3]=255*f
  }
 }
 ctx.putImageData(layer,0,0)
 return rig[eye]={cv,w,h}
}
function lid(c,rig,x,y,b,side,male){
 if(b<=.001)return
 const {cv,w,h}=lidTexture(rig,x,y,side,male)
 facePart(c,rig,x,y,w,h,()=>{
   // Draw the painted skin down to the moving edge. The lash tapers at both ends.
   const edge=lerp(-1.03,.61,b)
   const curve=(extra=0)=>{
    c.moveTo(-1.13,side*.14+extra)
    c.quadraticCurveTo(-.03,edge*2+extra,1.13,-side*.14+extra)
   }
   c.save()
   if(b<.96){
    c.beginPath();curve(.25)
    c.lineTo(1.65,0);c.lineTo(1.65,-2);c.lineTo(-1.65,-2);c.lineTo(-1.65,0)
    c.clip()
   }
   c.globalAlpha=min(b*2.7,1)
   c.drawImage(cv,-40/26,-25/13,80/26,50/13)
   c.restore()
   c.globalAlpha=min(1,b*3)
   c.scale(side,1)
   const thick=male?.205:.275
   c.fillStyle=male?'#361d22e8':'#301a23f2'
   c.beginPath()
   c.moveTo(-.96,.13)
   c.bezierCurveTo(-.27,edge*1.34,.41,edge*1.32,1.16,-.20)
   c.bezierCurveTo(.62,edge*1.43+thick,-.05,edge*1.42+thick,-.96,.13)
   c.fill()
   if(!male){
    c.beginPath()
    c.moveTo(.45,edge*.79);c.quadraticCurveTo(.94,edge*.43,1.22,.005)
    c.quadraticCurveTo(.87,edge*.68+.12,.45,edge*.79);c.fill()
   }
 })
}
function expression(c,rg,o,t,opts) {
 const {x,y,u,v,m,n,a,r}=rg
 let beat=(t+o.face*.367)%(3.9+o.feature%4*.35)
 const blink=t?clamp((abs(beat-.20)-.022)/.105,0,1):1
 const closed=1-blink*blink*(3-2*blink)
 lid(c,rg,x,y,closed,-1,o.male)
 lid(c,rg,u,v,closed,1,o.male)
 if(t&&blink>.8){
  const dx=(opts.x||0)*1.3+sin(t*.97)*.54,dy=(opts.y||0)*1.05
  for(let [ix,iy] of [[x,y],[u,v]]){
   ellipse(c,ix*2-3+dx,iy*2-2+dy,.88,.89,'#fffbebcb')
  }
 }
 if(t&&opts.speaking){
  const open=.18+.82*abs(sin(t*10.8)*cos(t*4.2))
  facePart(c,rg,m,n,r*.205,r*.058,()=>{
   c.fillStyle='#522634c4'
   c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(-.05,-open*.47,1,-.05);c.quadraticCurveTo(.04,open*1.43,-1,0);c.fill()
   ellipse(c,0,.04,.57,.16*open,'#f3dfd4c4')
  })
 }
 if(opts.smile)for(let q of [[x,y],[u,v]])ellipse(c,q[0]*2,q[1]*2+r*.32,r*.37,r*.28,radial(c,q[0]*2,q[1]*2+r*.32,r*.37,'#df69502c','#cd5d5300'))
}
// Head and shoulder transforms are weighted at the base of the neck. Iris and
// mouth controls stay in local space as the head follows a pointer.
export function portrait(cv,o,t=0,opts={}){
 const rig=transform(o,opts.icon)
 if(!rig)return
 const {cx,cy,r}=rig,c=cv.getContext('2d')
 c.clearRect(0,0,cv.width,cv.height);c.save()
 const phase=t?o.face+t:0, breath=sin(phase*1.89)
 const pointer=clamp(opts.x||0,-1,1)
 const rot=t?sin(phase*1.2)*.008+pointer*.012:0
 const factor=opts.icon?max(cv.width/306,cv.height/313):max(cv.width/485,cv.height/486)
 const faceWidth=1+(o.feature%12-5.5)*.004
 c.translate(cv.width*.5,cv.height*(opts.icon?.445:.37))
 if(o.hair%2===1)c.scale(-1,1)
 c.scale(factor*faceWidth,factor*(1+((o.feature/12|0)-5.5)*.003))
 const tx=opts.icon?cx:clamp(cx,245,266),ty=opts.icon?cy:182
 c.translate(-tx,-ty+breath*1.95)
 c.translate(cx,cy+115)
 c.rotate(rot)
 c.translate(-cx,-cy-115)
 c.drawImage(rig.cv,0,0,512,512)
 expression(c,rig,o,t,opts)
 c.restore()
}
