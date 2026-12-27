import {art,cells,surface,ellipse,star} from './art.js'
import {hueShift,toneTint,idLook,portraitID} from './portrait.js'
import {lerp,clamp} from './random.js'
const parts=new Map()
const {sin,cos,abs,max,min}=Math
export const figureKey=o=>'stride'+String(Math.floor(o.face/6)+1).padStart(2,'0')
// Locate the clear area between the soles. Long skirts use a shorter free
// section than riding boots, so the fabric stays attached throughout a step.
function legs(b,w,h,male){
 const cut=male?.67:.78
 let x=Math.floor(w*.33),y=h,score=-1
 const occupied=(x,y)=>b[(y*w+x)*4+3]>97
 for(let i=Math.floor(w*.14);i<=w*.59;i++){
  let j=h-1
  while(j>h*cut&&!occupied(i,j))j--
  let offset=abs(i-w*.34)
  let val=(h-j)-offset*.52
  if(val>score){score=val;x=i;y=j}
 }
 let left=0,right=0
 for(let j=y;j<h;j++)for(let i=0;i<w;i++)if(occupied(i,j)){if(i<x)left++;else right++}
 if(min(left,right)<w*h*.0038)return null
 return {x,y:Math.min(h*.9,y+h*.013)}
}
function body(o){
 const key=idLook(o)
 if(parts.has(key))return parts.get(key)
 let sheet=figureKey(o),id=portraitID(o)%6

 if(!art[sheet])return
 const [l,t,w,h]=cells[sheet][id]
 const cv=surface(w,h)
 const c=cv.getContext('2d',{willReadFrequently:true})
 c.drawImage(art[sheet],l,t,w,h,0,0,w,h)
 const d=c.getImageData(0,0,w,h),b=d.data,ang=(hueShift(o)+o.coat%12-6)*Math.PI/180
 const C=cos(ang),S=sin(ang)*.57735,shade=toneTint(o)
 for(let j=0;j<h;j++){
   const y=j/h,blend=clamp((y-.14)*12,0,1)
   for(let i=0;i<w;i++){
    const a=(w*j+i)*4
    // The seventeenth sheet carries a faint translucent mist. Leave that
    // lighting to the world, and keep the rig opaque through the fabric.
    if(sheet==='stride17')b[a+3]=clamp((b[a+3]-102)*1.79,0,255)
    if(b[a+3]<10)continue
    const r=b[a],g=b[a+1],z=b[a+2]
    if(r>z+8&&r>=g&&g>=z-19&&r-g<87&&r>70&&(y<.2||y>.46&&y<.65||y>.66))continue
    const L=.26*r+.55*g+.19*z
    if(y<.205&&o.shade%8){
     const u=.34*(1-blend)*min(1,L/85,(255-L)/65)
     b[a]=lerp(r,L+44*shade[0],u);b[a+1]=lerp(g,L+40*shade[1],u);b[a+2]=lerp(z,L+47*shade[2],u)
    }else{
     let w=blend*clamp((max(r,g,z)-min(r,g,z)+22)/42,0,1)
     b[a]=lerp(r,L+(r-L)*C+(g-z)*S,w)
     b[a+1]=lerp(g,L+(g-L)*C+(z-r)*S,w)
     b[a+2]=lerp(z,L+(z-L)*C+(r-g)*S,w)
    }
   }
 }
 c.putImageData(d,0,0)
 const rig={cv,w,h,leg:legs(b,w,h,o.male)}
 parts.set(key,rig)
 if(parts.size>42)parts.delete(parts.keys().next().value)
 return rig
}
export function drawFigure(c,o,height,step=0,t=0){
 const rig=body(o)
 if(!rig)return
 const {cv,w,h,leg}=rig
 const dx=w*.39
 c.save();c.scale(height/h,height/h)
 c.translate(-dx,-h)
 const breath=t?sin(t*2.3+o.face)*h*.003:0
 if(leg&&step){
   const yy=Math.floor(leg.y)
   for(let k=0;k<2;k++){
    const side=k?1:-1,l=k?leg.x:0,r=k?w:leg.x,mid=l+(r-l)*.5
    const foot=Math.max(0,step*side)
    c.save()
    c.translate(mid,yy+1)
    c.rotate(side*step*.21)
    c.drawImage(cv,l,yy,r-l,h-yy,l-mid,-2,r-l,h-yy+1-foot*2)
    c.restore()
   }
   c.drawImage(cv,0,0,w,yy+1,0,breath,w,yy+2-breath)
 }else c.drawImage(cv,0,breath,w,h-breath)
 c.restore()
}
export function actor(c,p,o,h,t,hero,still=false){
 let x=p.x,y=p.y,step=p.moving?sin(p.step):0
 c.save();c.translate(x,y)
 ellipse(c,6,-1,h*.22,h*.071,'#24203943')
 ellipse(c,0,-2,h*.14,h*.032,'#231a3457')
 if(hero){
  c.beginPath();c.ellipse(0,-2,29,10,0,0,Math.PI*2);c.strokeStyle='#fff3bdde';c.lineWidth=1.55;c.stroke()
  c.fillStyle='#ffde860e';c.fill()
 }
 c.scale(p.dir===1?-1:1,1)
 c.translate(0,-abs(step)*2)
 const bend=p.slash>0?sin(p.slash*10)*.13:p.roll>0?.24:.018*step
 c.rotate(-bend)
 if(!still&&p.hurt>.24)c.filter='brightness(1.26) sepia(.2)'
 drawFigure(c,o,h,step,t)
 c.restore()
 if(hero){
   const yy=y-h-17+sin(t*3)*2
   star(c,x,yy,11,'#573d2269',.4)
   star(c,x,yy,9,'#ffdc86',.38)
   star(c,x,yy,5,'#fff7cf',.28)
 }
}
