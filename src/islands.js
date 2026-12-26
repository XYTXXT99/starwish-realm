import {random,clamp,dist,lerp} from './random.js'
import {ellipse,gradient,art,glow,star,stroke,sprite,surface} from './art.js'

export const groves=['花冠庭','回声台','逐浪屿','霜晶崖']
export const guardians=['千穗鹿','丹霞鹤','流光锦','雪棱豹']
export const lightColor=['#e9ffa6','#ffc1be','#9eeaff','#d6b8ff']
const radiusOnLine=(w,t)=>w/Math.hypot(Math.cos(t)/.437,Math.sin(t)/.233)
const heightScale=.889
// Circles, ellipses and bridges share one local coordinate frame with the walk grid.
// Islands shuffle destinations and props independently of every other area.
export function archipelago(w,g,rows,cols,cellSize){
 const rng=random(w.key+'isles'),ribbon=rng.shuffle([0,1,2,3])
 const tower={x:1440,y:1000,width:1090,guardian:-1}
 const ring=[[563,470],[2317,470],[563,1532],[2317,1532]].map(([x,y],i)=>({
    x:x+rng.span(-37,37),y:y+rng.span(-43,36),width:rng.span(853,931),guardian:ribbon[i]
 }))
 w.islands=[tower,...ring]
 w.paths=ring.map(p=>{
   const angle=Math.atan2(p.y-tower.y,p.x-tower.x)
   const len=dist(p,tower),a=radiusOnLine(tower.width,angle)-60,b=len-radiusOnLine(p.width,angle)+56
   return {x:tower.x,y:tower.y,angle,cos:Math.cos(angle),sin:Math.sin(angle),a,b,guardian:p.guardian}
 })
 function contains(x,y){
   return w.islands.some(o=>((x-o.x)/(o.width*.437))**2+((y-o.y)/(o.width*.233))**2<1)
   ||w.paths.some(b=>{
    let along=(x-b.x)*b.cos+(y-b.y)*b.sin,across=(x-b.x)*b.sin-(y-b.y)*b.cos
    return along>=b.a&&along<=b.b&&Math.abs(across)<46
   })
 }
 for(let i=0;i<rows*cols;i++){
   const x=(i%cols+.5)*cellSize,y=(Math.floor(i/cols)+.5)*cellSize
   const blocked=x>1370&&x<1510&&y>813&&y<956
   w.block[i]=+(!contains(x,y)||blocked)
 }
 w.start={x:1440,y:1136}
 const add=(type,pic,k,width,x,y,label='',details={})=>{
   const o={id:w.key+'.sky.'+w.objects.length,type,pic,k,width,x,y,label,at:{x,y},...details}
   w.objects.push(o)
   return o
 }
 add('beacon','sentinels',4,180,1440,966,'归航灯塔',{at:{x:1440,y:1006}})
 add('gate','relics',1,91,1158,1028,'风铃镇',{dest:0})
 add('seat','relics',7,112,1710,1022,'瞭望椅')
 add('wish','relics',2,111,1600,1135,'星辉祈愿')
 for(let [x,y,j] of [[1244,1127,0],[1641,929,3],[1274,939,2],[1540,838,0]])add('prop','trees',j,135,x,y)
 for(const island of ring){
   const {x,y,guardian:i}=island
   add('guardian','sentinels',i,154,x,y-16,guardians[i],{at:{x,y:y+32}})
   const accents=[['trees',2],['garden',13],['trees',3],['garden',14]]
   for(let side of [-1,1]){
    add('prop',...accents[i],rng.span(130,164),x+side*260,y+(y>tower.y&&side===Math.sign(tower.x-x)?5:-72))
   }
   add('chest','forage',[8,9,7,9][i],75,x+180,y+74,'云间遗珍',{goods:[29,14,11,7][i]})
   add('pick',i===3?'trees':'forage',[10,10,3,7][i],63,x-191,y+79,['月光花','月光花','银鳞鱼','星晶'][i],{goods:[8,8,11,7][i]})
   add('wild','pets',[6,4,5,10][i],68,x-104,y-94,['卷云羊','星占鸮','云海鲸','霜雪狼'][i],{goods:1})
 }
 w.objects=w.objects.filter(o=>!g.pickups[o.id])
 w.bucket=Math.floor(g.time/240)
 return w
}
function link(c,b,lit){
 const tone=lightColor[b.guardian]
 c.save()
 c.translate(b.x,b.y)
 c.rotate(b.angle)
 const len=b.b-b.a
 // Keep the opening and central medallion centered on the collision strip.
 const width=len+40
 c.translate((b.a+b.b)/2,0)
 c.drawImage(art.skybridge,-width*.5,-127,width,254)
 if(lit){
   for(let side of [-1,1]){
     for(let x of [-.46,-.30,-.154,.155,.306,.46]){
        glow(c,x*width,side===1?39:-59,28,tone+'a1')
     }
   }
   star(c,0,0,14,tone)
   glow(c,0,0,38,tone+'ad')
 }
 c.restore()
}
export function drawIslands(w,g,W,H){
 const cv=surface(W,H),ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true})
 const rng=random(w.key+'vines')
 ctx.drawImage(art.skies,0,0,W,H)
 ctx.fillStyle=gradient(ctx,0,0,0,H,'#423f8519','#ffffc414','#6b75c42e')
 ctx.fillRect(0,0,W,H)
 for(let isle of w.islands){
   const {x,y,width:s,guardian:i}=isle
   const h=s*heightScale
   ctx.drawImage(art.mesa,x-s/2,y-h*.392,s,h)
   for(let j=0;j<85;j++){
    const angle=rng.span(0,2*Math.PI),r=rng.span(.79,1)
    const a=x+Math.cos(angle)*s*.438*r,b=y+Math.sin(angle)*s*.238*r
    if(w.paths.some(p=>Math.abs((a-p.x)*p.sin-(b-p.y)*p.cos)<85))continue
    const choices=i===3?[5,6,6]:i===2?[2,4,4]:i===1?[1,10,10]:[10,10,11]
    sprite(ctx,'forage',rng.of(choices),a,b,rng.span(21,51))
   }
   if(i>=0){
    const lit=g.sky.rites[i]>=0
    glow(ctx,x,y-15,174,lightColor[i]+(lit?'d0':'8a'))
    sprite(ctx,'sentinels',5,x,y+37,209,147)
   }else{
    for(let [rx,ry] of [[292,155],[281,149],[279,145]]){
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.strokeStyle='#fff1b48f';ctx.lineWidth=3;ctx.stroke()
    }
    for(let j=0;j<24;j++){
      let a=Math.PI*j/12
      star(ctx,x+Math.cos(a)*286,y+Math.sin(a)*152,8,'#fff1b4')
    }
   }
 }
 for(let path of w.paths)link(ctx,path,g.sky.rites[path.guardian]>=0)
 w.sorted=w.objects.slice().sort((a,b)=>a.y-b.y)
 return cv
}
export function skyLights(c,v,t){
 for(const p of v.w.paths){
   if(v.g.sky.rites[p.guardian]<0)continue
   for(let i=0;i<5;i++){
    const u=(t*.22+i*.2)%1
    const s=lerp(p.b,p.a,u)
    star(c,p.x+s*p.cos,p.y+s*p.sin-14,4+Math.sin(u*Math.PI)*3,'#fffce7')
   }
 }
 if(v.g.sky.lit){
    glow(c,1440,734,124+18*Math.sin(t*2.1),'#ffe67dce')
    star(c,1440,734,24,'#fffbd5',.28,8,t*.4)
 }
}
