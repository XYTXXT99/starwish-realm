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
function transform(o,icon=false) {
 const id=portraitID(o),index=Math.floor(id/6),name='cast'+(index+1)
 if(!icon)highDetail(name)
 const large=!icon&&art[name]
 const width=large?512:192
 const key=idLook(o)+'-'+width
 if(cache.has(key))return cache.get(key)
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
 try{d=c.getImageData(0,0,width,width)}catch{cache.set(key,result);return result}
 const buf=d.data
 const hair=hues[o.shade%8]+(Math.floor(o.shade/8)-8)*.9
 const color=hueShift(o)+o.coat%12-6,cosine=cos(a),sine=sin(a)
 const mixHue=(idx,light,angle,weight)=>{
  let red=light+44*cos(angle),green=light+40*cos(angle-2.0944),blue=light+47*cos(angle+2.0944)
  buf[idx]=lerp(buf[idx],red,weight);buf[idx+1]=lerp(buf[idx+1],green,weight);buf[idx+2]=lerp(buf[idx+2],blue,weight)
 }
 for(let i=0;i<buf.length;i+=4){
   if(buf[i+3]===0)continue
   let px=(i/4%width)/unit,py=Math.floor(i/(width*4))/unit
   let lx=((px-cx)*cosine+(py-cy)*sine)/r,ly=(-(px-cx)*sine+(py-cy)*cosine)/r
   let R=buf[i],G=buf[i+1],B=buf[i+2],L=.26*R+.55*G+.19*B
   const oval=lx*lx*.88+(ly+.08)*(ly+.08)*.5
   const skin=R>B+8&&R>=G&&G>=B-19&&R-G<87&&R>70
   // Restrict color changes to fabric, peripheral hair and the inner iris.
   if(ly>1.32&&(!skin||B>G+14)){
    const wt=clamp((ly-1.32)*2.2,0,1)
    const C=cos(color*.01745),S=sin(color*.01745)
    buf[i]=lerp(R,L+(R-L)*C+(G-B)*S*.577,wt)
    buf[i+1]=lerp(G,L+(G-L)*C+(B-R)*S*.577,wt)
    buf[i+2]=lerp(B,L+(B-L)*C+(R-G)*S*.577,wt)
   }else if(oval>.89&&ly<1.38&&o.shade%8&&!(skin&&ly>.45)){
    let mix=.32*clamp((oval-.89)*2,0,1)*clamp(1.4-ly,0,1)*clamp(L/85,0,1)*clamp((255-L)/65,0,1)
    mixHue(i,L,hair*.01745,mix)
   }else if(abs(ly)<.075&&L>18&&L<191){
    let t=((abs(lx)-.5)/.088)**2+(ly/.068)**2
    if(t<1)mixHue(i,L,eyes[o.eyes]*.01745,.68*(1-t*t))
   }
 }
 c.putImageData(d,0,0)
 cache.set(key,result)
 if(cache.size>44)cache.delete(cache.keys().next().value)
 if(large){let n=0;for(const k of [...cache.keys()].reverse())if(k.endsWith('-512')&&++n>10)cache.delete(k)}
 return result
}
function facePart(c,rig,x,y,rx,ry,draw){
 c.save();c.translate(x*2,y*2);c.rotate(rig.a);c.scale(rx,ry)
 draw();c.restore()
}
function lid(c,rig,x,y,t,openness,side,male,eyeShade){
 if(openness>.998)return
 let w=rig.r*.292,h=rig.r*(male?.122:.147),b=1-openness
 facePart(c,rig,x,y,w,h,()=>{
   c.globalAlpha=b>.4?1:b*2.5
   let low=-.92+1.64*b
   let g=gradient(c,0,-1.36,0,.88,eyeShade+'00',eyeShade,eyeShade,'#8d5146')
   c.beginPath();c.moveTo(-1.08,0);c.bezierCurveTo(-.45,-1.42,.54,-1.47,1.1,-.12)
   c.quadraticCurveTo(.07,low*1.97,-1.08,0);c.fillStyle=g;c.fill()
   c.lineWidth=.15;c.strokeStyle='#3a2326';c.stroke()
   c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(.08,low*1.93,1,-.09);c.lineWidth=.23;c.strokeStyle='#251421';c.stroke()
 })
}
function expression(c,rg,o,t,opts) {
 const {x,y,u,v,m,n,a,r}=rg
 let beat=(t+o.face*.367)%(3.9+o.feature%4*.35)
 const blink=t?clamp((abs(beat-.20)-.022)/.105,0,1):1
 const color=[14,26,31,44,64,72,75,80].includes(o.face)?'#a56449':'#e7b29f'
 lid(c,rg,x,y,t,blink,-1,o.male,color)
 lid(c,rg,u,v,t,blink,1,o.male,color)
 if(t&&blink>.8){
  const dx=(opts.x||0)*1.3+sin(t*.97)*.54,dy=(opts.y||0)*1.05
  for(let [ix,iy] of [[x,y],[u,v]]){
   ellipse(c,ix*2-3+dx,iy*2-2+dy,.88,.89,'#fffbebcb')
  }
 }
 if(t&&opts.speaking){
  const open=.18+.82*abs(sin(t*10.8)*cos(t*4.2))
  facePart(c,rg,m,n,r*.258,r*.09,()=>{
   c.fillStyle='#522634c4'
   c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(-.05,-open*.47,1,-.05);c.quadraticCurveTo(.04,open*1.43,-1,0);c.fill()
   ellipse(c,0,.04,.57,.16*open,'#f3dfd4c4')
  })
 }
 if(opts.smile)for(let q of [[x,y],[u,v]])ellipse(c,q[0]*2,q[1]*2+34,35,30,radial(c,q[0]*2,q[1]*2+34,35,'#d8534a44','#cd5d5300'))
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
