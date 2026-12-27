import {random,range,clamp,dist,lerp} from './random.js'
import {art,cells,sheet,surface,sprite,gradient,radial,glow,star,ellipse,stroke} from './art.js'
import {W,H,waterline,buildWorld} from './terrain.js'
import {drawIslands,skyLights,lightColor} from './islands.js'
import {drawWarning,drawIntent} from './duel.js'
import {animal} from './fauna.js'
import {actor} from './figures.js'
import {weather,season,maxHP,fair} from './model.js'
import {itemNames} from './catalog.js'

const {PI,cos,sin,max,min,abs,round}=Math
const TAU=PI*2
const grad=(c,x,y,r,a,b)=>{c.fillStyle=radial(c,x,y,r,a,b);c.fillRect(x-r,y-r,r*2,r*2)}
function pebble(c,x,y,w,h,t,color){
 c.save();c.translate(x,y);c.rotate(t)
 c.fillStyle='#82512c49';c.beginPath();c.roundRect(-w/2,-h/2+2,w,h,5);c.fill()
 c.fillStyle=color;c.beginPath();c.roundRect(-w/2,-h/2,w,h,4);c.fill()
 stroke(c,[-w*.36,-h*.41,w*.38,-h*.41],'#fffaefa2',1.7);c.restore()
}
const profiles=new Map()
function occlusion(pic,k){
 const key=pic+'-'+k
 if(profiles.has(key))return profiles.get(key)
 const [, ,w,h]=cells[pic][k]
 const cv=surface(64,Math.round(64*h/w)),c=cv.getContext('2d',{willReadFrequently:true})
 sprite(c,pic,k,0,0,cv.width,cv.height,0,0)
 c.globalCompositeOperation='source-in'
 c.fillStyle='#0a2031'
 c.fillRect(0,0,cv.width,cv.height)
 profiles.set(key,cv)
 return cv
}
// Mirror the outer edges of a tile without a seam between differing brush strokes.
const materials=new Map()
function texture(c,id,size){
 const key=id+'-'+size
 let tex=materials.get(key)
 if(!tex){
  tex=surface(size*2)
  const ctx=tex.getContext('2d'),im=art.earth,S=im.width/2
  for(let x of [1,-1])for(let y of [1,-1]){
   ctx.setTransform(x,0,0,y,x<0?2*size:0,y<0?2*size:0)
   ctx.drawImage(im,id%2*S+4,Math.floor(id/2)*S+4,S-8,S-8,0,0,size,size)
  }
  materials.set(key,tex)
 }
 return c.createPattern(tex,'repeat')
}
// Woodland trails taper and lose their outline in loose soil. Their noisy
// shoulders use a separate stream, independent of the world and its rewards.
function trail(c,w,paths,area){
 const rng=random(w.key+'-trail')
 const colors=[[],['#b09165','#a58657','#c9ad81','#80613e'],['#eecc9a','#e4b784','#d7b480','#f1d598'],['#777398','#4f4c70','#7875a0','#a09dc7']][area]
 c.save()
 for(let {pts,width} of paths){
  if(width===55)continue
  c.globalAlpha=area===2?.33:.49
  c.strokeStyle=area===3?'#252845':colors[1]
  c.beginPath();c.moveTo(pts[0][0],pts[0][1])
  for(let [x,y] of pts.slice(1))c.lineTo(x,y)
  c.lineWidth=width*.87;c.stroke()
  for(let i=0;i<pts.length;i++){
   const [x,y]=pts[i],q=pts[i+1]||pts[i-1],t=Math.atan2(q[1]-y,q[0]-x)
   const hw=width*(.46+sin(i*.5)*.054)
   for(let n=0;n<52;n++){
    const d=rng.span(-1,1),along=rng.span(-13,13)
    const xx=x+sin(t)*d*hw+cos(t)*along,yy=y-cos(t)*d*hw+sin(t)*along
    const len=rng.span(8,23),tone=rng.of(colors)
    c.globalAlpha=rng.span(.09,.31)*(1-.57*abs(d))
    ellipse(c,xx,yy,len,len*rng.span(.38,.68),tone,t+rng.span(-.65,.65))
   }
   if(area===3&&i%2===0){
    c.globalAlpha=.5
    pebble(c,x,y,31+rng.n(12),20+rng.n(7),rng.span(-.25,.25),rng.of(colors))
   }
  }
 }
 c.restore()
}
// During idle preparation, a yielded context flushes a small batch of deferred draws.
// Only the ground can be shared. Recreate actors and interactables from the
// current save so a cached view never brings back loot or a completed event.
let town
const sceneKey=g=>[g.seed,season(g),+fair(g),...range(4,i=>g.choices[i]??'-')].join(':')
const idle=fn=>globalThis.requestIdleCallback?requestIdleCallback(fn,{timeout:100}):setTimeout(fn,18)
export function releaseTown(){town=null}
export function prepareTown(g){
 const key=sceneKey(g)
 if(town?.key===key)return
 const job=town={key}
 function step(deadline){
   if(town!==job||job.base)return
   const end=performance.now()+min(9,deadline?.timeRemaining?.()??7)
   if(!job.iterator)job.iterator=terrainSteps(buildWorld(g,0),g)
   do{
     const next=job.iterator.next()
     if(!next.done&&next.value)next.value.getImageData(0,0,1,1)
     if(next.done){
       job.base=next.value
       job.iterator=null
       return
     }
   }while(performance.now()<end)
   idle(step)
 }
 idle(step)
}
function terrain(w,g){
 if(w.area===4)return drawIslands(w,g,W,H)
 w.sorted=w.objects.filter(o=>o.type!=='frill').sort((a,b)=>a.y-b.y)
 if(!w.area){
   const key=sceneKey(g)
   if(town?.key!==key)town={key}
   if(town.base)return town.base
 }else if((globalThis.navigator?.deviceMemory??4)<=4){
    releaseTown()
 }
 const iter=(!w.area&&town.iterator)||terrainSteps(w,g)
 let next
 do{next=iter.next()}while(!next.done)
 if(!w.area)town={key:town.key,base:next.value}
 return next.value
}
function* terrainSteps(w,g){
 const tile=surface(W,H),c=tile.getContext('2d',{alpha:false,willReadFrequently:true}),a=w.area,ss=season(g)
 const r=random(w.key+'terrain')
 if(!a){
   let grass=surface(646)
   grass.getContext('2d').drawImage(art.field,0,0,646,646)
   c.fillStyle=c.createPattern(grass,'repeat')
 }else c.fillStyle=texture(c,[0,1,0,2][a],[0,438,505,554][a])
 c.fillRect(0,0,W,H)
 yield
 let base=['#37705b','#155863','#d4b679','#2c2f48'][a]
 let wash=[.21,.21,.11,.37][a]
 c.globalAlpha=wash;c.fillStyle=base;c.fillRect(0,0,W,H);c.globalAlpha=1
 if(ss&&a<2){c.fillStyle=['','#599c841a','#d4792f69','#d7eff6ce'][ss];c.fillRect(0,0,W,H)}
 // These light pools have very broad, soft edges. Composite them on a
 // quarter-scale surface, keeping grass, paths, stones and foliage at full detail.
 const veil=surface(W/4,H/4),ink=veil.getContext('2d',{willReadFrequently:true})
 ink.scale(.25,.25)
 for(let j=0;j<280;j++){
   let x=r.n(W),y=r.n(H)
   let col=r.of(a===3?['#1f183cad','#166985aa','#30275799']:a===2?['#fcedc985','#ffe6b7b7','#b3845656']:['#276e5881','#1638556c','#ffcf837a','#f9ff9151'])
   grad(ink,x,y,r.span(50,240),col,col.slice(0,7)+'00')
 }
 c.drawImage(veil,0,0,W,H)
 yield
 for(let i=0;i<24500;i++){
   if(i%1250===0)yield c
   let x=r.n(W),y=r.n(H)
   const col=r.of(['#f7f7c25a','#244a3738','#59884038','#f9e88a91'])
   if(i%5||a>1)ellipse(c,x,y,r.span(.7,3),r.span(.4,1.6),a===3?'#c9bdff24':col)
   else{
    const sz=r.span(2.3,6.8)
    stroke(c,[x-2,y-sz*.6,x,y,x+2,y-sz,x,y,x-3,y-sz],col,.94)
    if(i%45===0){ellipse(c,x+2,y-sz,2,1.5,'#fffad7');ellipse(c,x-2,y-sz,2,1.5,'#f7d383')}
   }
 }
 yield
 const material=a===3?['#57566c','#474460','#514962','#514665']:a===1?['#b69764','#b5996c','#a68a5b','#bb9d69']:['#edd1a0','#e3c196','#efcf9b','#e5c290']
 c.lineJoin='round';c.lineCap='round'
 const paths=w.roads.map(({a,b,bend,width})=>{
   let pts=[],len=dist(a,b)
   for(let i=0;i<=max(1,round(len/20));i++){
     let u=i/max(1,round(len/20))
     pts.push([lerp(a.x,b.x,u)+sin(PI*u)*bend,lerp(a.y,b.y,u)+sin(TAU*u)*bend*.32])
   }
   return {pts,width}
 })
 const stones=surface(448,334)
 stones.getContext('2d').drawImage(art.paving,0,0,448,334)
 const paving=c.createPattern(stones,'repeat')
 if(a)trail(c,w,paths,a)
 else for(let [grow,cl] of [[30,'#5e473624'],[15,'#65452a33'],[6,a===3?'#403c53':'#a78f5e'],[2,a===0?paving:material[1]]]){
   for(let {pts,width} of paths)stroke(c,pts.flat(),cl,width+grow)
 }
 for(let {pts,width} of paths)if(!a||width!==55)for(let [x,y] of pts){
   for(let i=0;i<(a===0?8:16);i++){
    let t=r()*TAU,dd=r.span(0,width*.61)
    ellipse(c,x+cos(t)*dd,y+sin(t)*dd,r.span(1,9),r.span(1,6),r.of(material)+(a?'36':'6d'))
   }
 }
 for(let {pts,width} of paths){
  for(let i=0;i<pts.length;i++){
   const [x,y]=pts[i]
   if(a===0){
    let k=pts[i+1]||pts[i-1],t=Math.atan2(k[1]-y,k[0]-x)
    for(let j of [-1,1]){
      let v=j*width*r.span(.52,.63),xx=x-sin(t)*v,yy=y+cos(t)*v
      if(r()<.32)ellipse(c,xx,yy,r.span(2,6),r.span(1,3),r.of(['#ceb88993','#e3c49782','#59753e70']))
    }
   }else if(a!==3&&width!==55&&r()<.18)pebble(c,x+r.span(-42,42),y+r.span(-31,31),18,11,r.span(-.22,.22),r.of(material))
  }
 }
 yield
 if(a===0){
  // Radiating stone pavers around the well and two plazas.
  for(let [x,y,R] of [[1455,898,237],[1455,1360,151],[818,1130,104]]){
   c.save();c.translate(x,y);c.scale(1,.66)
   ellipse(c,0,0,R+2,R+2,'#947351')
   ellipse(c,0,0,R-1,R-1,paving)
   let cols=['#d9bc919a','#dec19786','#ebcd9d9a','#e0c29a96','#e6caa47e']
   for(let rad=12;rad<=R;rad+=23){
     let n=round(TAU*rad/36)
     let da=TAU/n
     for(let i=0;i<n;i++){
      c.beginPath();c.arc(0,0,rad,(i+rad%2*.45)*da,(i+.97+rad%2*.45)*da)
      c.strokeStyle='#69452472';c.lineWidth=23;c.lineCap='butt';c.stroke()
      c.strokeStyle=r.of(cols);c.lineWidth=21;c.stroke()
     }
   }
   for(let scale of [.82,.86,.986]){
     c.beginPath();c.arc(0,0,R*scale,0,TAU);c.lineWidth=scale===.86?5:2
     c.strokeStyle=scale===.86?'#90714eb9':'#fbeac9';c.stroke()
   }
   star(c,0,0,R*.83,'#c49b625e',.42,8)
   c.strokeStyle='#fcf5d2ae';c.lineWidth=1.5;c.stroke()
   for(let i=0;i<8;i++)star(c,R*.69*cos((i+.5)*PI/4),R*.69*sin((i+.5)*PI/4),8,'#fff3cc')
   c.restore()
  }
  c.fillStyle='#70623855';c.beginPath();c.roundRect(826,1287,285,175,20);c.fill()
  c.fillStyle='#95653e';c.beginPath();c.roundRect(831,1288,275,165,20);c.fill()
 }
 yield
 if(a<3){
  const sea=(offset,col)=>{
   c.fillStyle=col;c.beginPath();c.moveTo(0,H)
   for(let x=0;x<=W;x+=6)c.lineTo(x,waterline(w,x)+offset+sin(x*.035)*3)
   c.lineTo(W,H);c.fill()
  }
  sea(-14,'#66553170');sea(-5,'#886745');sea(6,'#65513f');sea(20,'#f9edb9')
  sea(28,gradient(c,0,a===2?1390:1670,0,H,'#9df0d2','#4ac3c1','#247fa7','#26588d'))
  c.globalAlpha=.6
  sea(31,texture(c,3,565))
  c.globalAlpha=1
  for(let i=0;i<1350;i++){
   let x=r.n(W),y=waterline(w,x)+r.span(0,56)
   ellipse(c,x,y,r.span(3,18),r.span(1,5),r.of(['#abc9a98d','#69b39ec7','#c3ffee6b','#fffad9ba','#c0ecd7ae']))
  }
  for(let i=0;i<85;i++){
    let x=r.n(W)
    if(abs(x-w.bridge)<120)continue
    let y=waterline(w,x)+r.n(20)
    if(r()<.62)sprite(c,a===2?'forage':'trees',a===2?r.of([2,4,4]):r.of([6,11,11]),x,y+5,r.span(42,92))
    else if(a===0)ellipse(c,x,y+35,r.span(17,36),r.span(6,17),'#457351af')
  }
  const x=w.bridge,y=waterline(w,x)-60,open=g.choices[0],width=a===0?152:108
  c.fillStyle='#09263850';c.fillRect(x-width/2+5,y+7,width+15,1992-y)
  for(let i=y;i<1970;i+=17)pebble(c,x,i,width,17,0,r.of(['#be8855','#b58156','#cd995f','#b07f50']))
  for(let side of [-1,1]){
   let xx=x+width*.5*side
   for(let k=y;k<1975;k+=57){
    c.fillStyle='#5b3e2f';c.fillRect(xx-7,k-29,15,40)
    ellipse(c,xx,k-29,9,6,'#e7bb85');ellipse(c,xx,k-29,6,3,'#a45f35')
    if(a===0&&open===1)sprite(c,'trees',5,xx,k-9,73)
   }
   stroke(c,[xx,y-21,xx,1953],'#673b23',8);stroke(c,[xx,y-25,xx,1950],'#d2a771',5)
  }
  if(a===0&&open===0)sprite(c,'extra',5,x+197,1890,232)
  if(a===0&&open===2)sprite(c,'trees',3,x-155,1800,227)
 }
 yield
 const objects=w.objects.slice().sort((a,b)=>a.y-b.y)
 let batch=0
 for(let o of objects){
  if(++batch%32===0)yield c
  if(o.type==='frill'){
    if(a!==0||dist(o,{x:1455,y:898})>241&&dist(o,{x:1455,y:1360})>157)sprite(c,o.pic,o.k,o.x,o.y,o.width)
  }else if(o.type==='prop'||o.type==='building'){
   const x=o.x,y=o.y,r=o.width
   if(r>60){
    const hh=r*cells[o.pic][o.k][3]/cells[o.pic][o.k][2]
    c.save()
    // Shadows follow each silhouette and fall towards the east.
    c.translate(x,y-2);c.transform(1,0,-.48,.27,0,0)
    c.globalAlpha=o.type==='building'?.20:.23
    c.drawImage(occlusion(o.pic,o.k),-r*.5,-hh,r,hh)
    c.restore()
   }
   c.save();c.translate(x+r*.14,y-r*.088);c.scale(1,.35)
   grad(c,0,0,r*.86,'#15292687','#14293600')
   c.restore()
   if(r>130)ellipse(c,x+r*.04,y-r*.066,r*.45,r*.107,'#10193936',.035)
  }
 }
 return tile
}
function label(c,x,y,txt,npc=false,tag=false){
 c.save()
 c.font=(npc?'600 14px':'600 13px')+' "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle'
 const w=c.measureText(txt).width+23
 c.beginPath();c.roundRect(x-w/2,y-12,w,23,11)
 c.fillStyle=npc?'#142c37b5':'#172b3ccc';c.fill();c.strokeStyle=tag?'#ffdb8e':'#ffffff48';c.lineWidth=.85;c.stroke()
 c.fillStyle=tag?'#ffe6a3':npc?'#f8fffa':'#ffefd1';c.fillText(txt,x,y)
 c.restore()
}
function drawObject(c,v,o,t,near,show){
 const {g,w}=v
 let {type,x,y,width:b,pic,k}=o
 if(type==='farm'){
   c.fillStyle='#744830';c.beginPath();c.roundRect(x-41,y-58,83,67,10);c.fill()
   for(let i=0;i<5;i++){
    let sy=y-57+i*13
    c.fillStyle=gradient(c,0,sy,0,sy+13,'#794c30','#c48953','#b57743','#673a27')
    c.beginPath();c.roundRect(x-39,sy,79,13,5);c.fill()
    for(let j=0;j<23;j++)ellipse(c,x+sin((i+1)*13+j*5)*36,sy+6+sin(j*13+x)*4,1.5,.95,j%3?'#efc48883':'#5c371f99')
   }
   const q=g.plot[o.index]
   if(q){let ready=q.when<=g.day
    if(ready){
     if([12,13,14].includes(q.i))sprite(c,'garden',q.i-4,x,y,68,69)
     else sprite(c,q.i<20?'items':'food',q.i%20,x,y,61,58)
     star(c,x+21,y-57,6+sin(t*4),'#ffef91')
    }else sprite(c,'garden',11,x,y-7,31)
   }
   return
 }
 if(type==='guardian'){
   if(w.foes.some(e=>e.k===12+k))return
   const lit=g.sky.rites[k]>=0
   animal(c,'monsters',k+12,x,y,b,t,-1)
   label(c,x,y+15,(lit?'✦ ':'')+o.label,false,lit||near)
   if(lit)glow(c,x,y-89,90,lightColor[k]+'4a')
   return
 }
 if(type==='wild'){
  animal(c,'pets',k,x,y,b,t)
  if(near||show)label(c,x,y-b-16,o.label)
  else star(c,x,y-b-8,6,'#fff5ad')
  return
 }
 let h=b*cells[pic][k][3]/cells[pic][k][2]
 if(type==='pick'||type==='chest'||type==='event'||type==='fish'){
  ellipse(c,x,y,b*.4,b*.103,'#24373a5b')
  sprite(c,pic,k,x,y,b,min(b*1.15,h))
  let q=(t*2+x+y)%4
  if(type!=='pick'||q<2)star(c,x+b*.26,y-min(b*1.15,h),5+3*cos(q*3.14),'#ffffb9')
  if(type==='chest'||type==='event')glow(c,x,y-26,41,'#ffd8714d')
  if(near||show)label(c,x,y-min(b*1.2,h)-17,o.label)
  return
 }
 if(pic==='trees'||pic==='garden')h*=1+.005*sin(t*2+x)
 c.save()
 if(type==='prop'&&b>90&&x-b*.5<g.x&&x+b*.5>g.x&&y>g.y&&g.y>y-h-65)c.globalAlpha=.38
 if(type==='building'&&abs(x-g.x)<b*.55&&g.y>y-h-60&&g.y<y-19)c.globalAlpha=.41
 sprite(c,pic,k,x,y,b,h)
 c.restore()
 if(type==='carnival'){
   star(c,x,y-h-13+sin(t*3)*4,11,'#ffdb7c')
   glow(c,x,y-h*.55,68,'#ffe4a142')
   label(c,x,y-2,o.label,false,true)
 }
 if(type==='story'){
  glow(c,x,y-h*.7,62,'#ffff9b9a')
  const float=sin(t*3)*4
  if(!g.ending){star(c,x,y-h-13+float,15,'#ffc147');star(c,x,y-h-13+float,10,'#fffbe6')}
 }
 if((k===6&&pic==='relics'||type==='wish')&&(g.time>=1080||g.time<400)){
  c.save();c.globalCompositeOperation='lighter';glow(c,x-b*.2,y-h*.75,124,'#ffc462a3');c.restore()
 }
 if(type==='beacon'||type==='gate'||type==='building'||type==='wish'||type==='story'||type==='jobs'||type==='sell'||type==='floor'||near)
   label(c,x,y-4,o.label,false,near||type==='story')
}

function effect(c,f){
 if(f.type==='impact'){
   c.save();c.globalAlpha=f.left/f.time
   drawIntent(c,f.warn,true);c.restore();return
 }
 let {x,y,r,tone}=f,progress=1-f.left/f.time,size=r*(.28+.72*progress)
 c.save();c.globalAlpha=1-progress;c.translate(x,y-26);c.rotate(f.angle)
 c.lineWidth=6;c.strokeStyle=tone
 if(f.type==='slash'){
  c.beginPath();c.arc(0,0,size,-1.58,1.58);c.stroke()
  c.fillStyle=tone+'58';c.fill()
  c.beginPath();c.arc(0,0,size-5,-1.3,1.3);c.strokeStyle='#fff';c.lineWidth=3;c.stroke()
 }else{
  if(f.type==='meteor'){
   stroke(c,[0,0,38,-435],tone,15);stroke(c,[0,0,39,-435],'#fff3cc',6)
  }
  c.scale(1,.72)
  if(f.type!=='burst'){
   ellipse(c,0,0,size,size,tone+'43');c.stroke()
   star(c,0,0,size*.88,'#ffffff61',.35,6,progress*3)
  }
  for(let i=0;i<12;i++)star(c,cos(i*2.4)*size,sin(i*2.4)*size,5+(i%4)*1.6,tone)
 }
 c.restore()
}
export function layoutCamera(cv,v,settings){
 const width=cv.clientWidth,height=cv.clientHeight
 const scale=max(width/W,height/H,clamp(min(height/845,width/900),.72,1.42)*(settings.zoom||1))
 let vw=width/scale,vh=height/scale
 let left=clamp(v.camera.x-vw/2,0,W-vw),top=clamp(v.camera.y-vh*.56,0,H-vh)
 return {left,top,scale,width,height,vw,vh}
}
function bunting(c,k,t,night){
 const colors=[
   ['#e9849b','#fff5d2','#58ac8a'],
   ['#68bbc3','#f3c667','#d6523e'],
   ['#c5592e','#dba644','#a0ad65'],
   ['#84c9eb','#b9a5ee','#faedff']
 ][k]
 c.save()
 for(let [l,r,top] of [[1194,1455,692],[1455,1705,692],[1340,1550,1181]]){
   const n=top>900?10:12,point=i=>[l+(r-l)*i/n,top+Math.sin(i*Math.PI/n)*(top>900?17:36)+sin(i+t)*.6]
   const cord=range(n+1,point).flat()
   if(l===1455){
     stroke(c,[l,top,l,top+111],'#754a2d',6)
     stroke(c,[l-1,top,l-1,top+111],'#f0bf6c',2)
     ellipse(c,l,top,7,7,'#d79439');star(c,l,top,13,'#ffed9d')
   }
   stroke(c,cord,'#5c3826c9',2.8)
   stroke(c,cord,'#ffedbc',1.05)
   for(let i=0;i<n;i++){
    const [x,y]=point(i),[j,h]=point(i+1)
    c.fillStyle=colors[i%3]
    c.beginPath();c.moveTo(x+1,y+1);c.lineTo(j-1,h+1)
    c.lineTo((x+j)/2+sin(i+t*2)*3,(h+y)/2+18);c.closePath()
    c.strokeStyle='#6642298c';c.lineWidth=2;c.stroke();c.fill()
    if(night)glow(c,x,y,18,'#ffe7877a')
    ellipse(c,x,y,2.4,2.4,'#fff3c3')
   }
 }
 c.restore()
}
// The guide animal leaves a trace on the ground. The spacing follows the
// route, while the glyph distinguishes paws, cloven hooves and flying animals.
function trace(c,id,x,y,angle,side,scale=1){
 c.save()
 c.translate(x,y);c.rotate(angle+PI/2);c.scale(scale,scale)
 const col='#fff7d8'
 if([0,4,5,8,11].includes(id)){
   star(c,0,0,7,col,.35)
   star(c,6,4,3,'#ffe0a6')
 }else if(id===6||id===7){
   for(let q of [-1,1])ellipse(c,q*2.6,0,2.1,4.8,col,q*.23)
 }else{
   c.translate(side*4,0)
   ellipse(c,0,1.8,4.5,3.5,col)
   for(let q of [-1,0,1])ellipse(c,q*4,-4+abs(q)*1.6,1.55,2.07,col,q*.39)
 }
 c.restore()
}
function trailLight(c,e,t){
 const {x,y}=e
 const up=y-41-4*sin(t*3)
 c.save()
 glow(c,x,y-6,72,'#ffe292bc')
 ellipse(c,x,y,37+sin(t*3)*4,13,'#fff2bb63')
 c.strokeStyle='#8d5117';c.lineWidth=2;c.stroke()
 ellipse(c,x,up,22,22,'#104950ed')
 c.strokeStyle='#ffcd70';c.lineWidth=3;c.stroke()
 trace(c,e.pet,x,up,-PI/2,0,1.89)
 for(let q=0;q<5;q++)star(c,x+cos(q*2.5+t)*34,up+28*sin(q*2.5+t),3+sin(q+t*3),'#fff7b8')
 c.restore()
 label(c,x,up-43,e.label,false,true)
}
export function paint(cv,v,settings){
 const view=layoutCamera(cv,v,settings),{left,top,scale,width,height,vw,vh}=view
 const dpr=min(settings.low?1:1.6,devicePixelRatio||1)
 if(cv.width!==round(width*dpr)||cv.height!==round(height*dpr)){cv.width=round(width*dpr);cv.height=round(height*dpr)}
 const c=cv.getContext('2d',{alpha:false}),{g,w,hero:p}=v
 if(!w.base)w.base=terrain(w,g)
 let t=settings.still?0:v.t
 let shake=settings.still?0:v.trauma*21
 c.setTransform(dpr*scale,0,0,dpr*scale,dpr*(-left*scale+shake*sin(t*125)),dpr*(-top*scale+shake*cos(t*111)))
 c.drawImage(w.base,left,top,vw,vh,left,top,vw,vh)
 if(w.area<3&&top+vh>1280){
  for(let i=0;i<300;i++){
   let x=(i*236.7+sin(t*.4+i*13)*27+W)%W
   if(x<left||x>left+vw||abs(x-w.bridge)<83)continue
   let y=waterline(w,x)+43+(i*91%580)+sin(i+t)*6
   ellipse(c,x,y,2+i%15,1,'#e3ffff77')
   if(sin(i+t*2)>.96)star(c,x,y,5,'#feffffbb')
  }
 }
 if(v.destination){
   const d=v.destination
   c.beginPath();c.ellipse(d.x,d.y,18+sin(t*7)*4,10,0,0,TAU);c.lineWidth=2.6;c.strokeStyle='#fffee4';c.stroke()
   if(w.track&&v.aim===w.track){
     c.save()
     c.shadowBlur=3;c.shadowColor='#6b4324'
     for(let n=0;n<v.path.length;n++){
       let q=v.path[n],next=v.path[n+1]||d
       if(q.x<left-14||q.x>left+vw+14||q.y<top-14||q.y>top+vh+14)continue
       trace(c,w.track.pet,q.x,q.y,Math.atan2(next.y-q.y,next.x-q.x),(v.path.length-n)%2?1:-1)
     }
     c.restore()
   }else for(let n=0;n<v.path.length;n+=2)ellipse(c,v.path[n].x,v.path[n].y,3,2,'#fff5b9de')
 }
 const entities=[...w.sorted,...w.foes,...w.actors,...v.friends,p]
 const visible=entities.filter(e=>e.x>left-205&&e.x<left+vw+205&&e.y>top-70&&e.y<top+vh+423)
 for(let e of w.foes)if(e.warn)drawWarning(c,e)
 visible.sort((a,b)=>a.y-b.y)
 for(let e of visible){
   if(e===p){
     actor(c,p,g.look,115,t,true,settings.still)
     if(v.ward>0){ellipse(c,p.x,p.y-53,58,72,'#a6efeb26');c.lineWidth=2;c.strokeStyle='#fff1afbd';c.stroke()}
     continue
   }
   switch(e.type){
    case 'npc':case 'ally':{
     actor(c,e,e.n.look,102,t,false)
     if(e.type==='npc'&&settings.names)label(c,e.x,e.y-120,e.n.name,true,e===v.near||g.orders.some(q=>q.id===e.k))
     break
    }
    case 'pet':{
     animal(c,'pets',e.id,e.x,e.y,68,t,e.dir||1,0,settings.still?null:e)
     if(g.animals[e.id].heart&&v.petWait>8.3)glow(c,e.x,e.y-28,43,'#ffd6748c')
     break
    }
    case 'enemy':{
     animal(c,'monsters',e.k,e.x,e.y,e.width,t,e.dir||1,settings.still?0:e.flash,settings.still?null:e)
     if(e===v.boss)break
     const wide=e.k>=8?114:61
     const y=e.y-e.width-16
     c.fillStyle='#312331ba';c.fillRect(e.x-wide/2-2,y-2,wide+4,8)
     c.fillStyle='#ff7465';c.fillRect(e.x-wide/2,y,wide*e.hp/e.max,4)
     if(e.k>=8||v.hunt===e.id)label(c,e.x,y-17,e.label+' · '+e.lv)
     break
    }
    default:drawObject(c,v,e,t,v.near===e,settings.labels)
   }
 }
 if(w.track)trailLight(c,w.track,t)
 if(w.area===4)skyLights(c,v,t)
 if(w.area===0&&fair(g))bunting(c,season(g),t,g.time>=1080)
 for(let f of v.effects)effect(c,f)
 for(let b of v.bullets){
  glow(c,b.x,b.y-36,22,b.color+'cc');ellipse(c,b.x,b.y-36,7,5,'#fff',b.angle)
  stroke(c,[b.x,b.y-36,b.x-21*cos(b.angle),b.y-36-21*sin(b.angle)],b.color+'b9',4)
 }
 for(let f of v.floats){
   let y=f.y-49*(1.25-f.life)
   c.save();c.globalAlpha=min(1,f.life*3);c.fillStyle=f.color;c.font='bold '+(f.large?28:18)+'px Georgia, sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#231c2bba'
   c.strokeText(f.text,f.x,y);c.fillText(f.text,f.x,y);c.restore()
 }
 c.setTransform(dpr,0,0,dpr,0,0)
 const night=clamp((g.time-1020)/220,0,1),wet=weather(g)
 if(night||w.area===3||wet===1){
   c.fillStyle=w.area===3?'#21125338':wet===1?'rgba(14,52,92,'+(.15+night*.22)+')':'rgba(11,20,87,'+night*.39+')'
   c.fillRect(0,0,width,height)
 }
 if(!settings.low&&!settings.still){
   c.save();c.globalCompositeOperation='lighter'
   if(wet!==1&&w.area!==3&&!night){
     for(let i=0;i<4;i++){
       const x=width*i/3-left*.12+sin(t*.15+i)*32
       c.fillStyle=gradient(c,x,0,x+210,height,'#fff0b918','#fffbc500')
       c.beginPath();c.moveTo(x-164,0);c.lineTo(x+126,0);c.lineTo(x+height*.53,height);c.lineTo(x+height*.32-160,height);c.fill()
     }
   }
   const snowfall=wet===4, rain=wet===1&&w.area!==3
   for(let i=0;i<(rain?156:snowfall?94:48);i++){
     let x=(i*611.81+sin(t*.64+i*25)*43-left*.24+3*width+1024)%width,y=(i*97.7+t*(rain?750:night?-12:22)-top*.15+height*50)%height
     if(rain)stroke(c,[x,y,x-4,y+17],'#d7efff67',1)
     else if(night||w.area===3){glow(c,x,y,8,'#ffe5835a');ellipse(c,x,y,1.5,1.5,'#faef8ead')}
     else ellipse(c,x,y,wet===2?4.6:2.2,1.6,wet===2?'#ff9bb08a':'#ffffe5aa',sin(t+i))
   }
   c.restore()
 }
 const shadow=radial(c,width*.5,height*.45,max(width,height)*.71,'#0a1b2e00','#0a1b2e00','#0819306a')
 c.fillStyle=shadow;c.fillRect(0,0,width,height)
 if(g.hp<maxHP(g)*.23){
   c.fillStyle=radial(c,width*.5,height*.45,max(width,height)*.64,'#bb142100','#bb142100','#da1e2459');c.fillRect(0,0,width,height)
 }
 if(v.destination&&(v.destination.x<left||v.destination.y<top||v.destination.x>left+vw||v.destination.y>top+vh)){
   c.save();const a=Math.atan2(v.destination.y-p.y,v.destination.x-p.x)
   c.translate((p.x-left)*scale+cos(a)*92,(p.y-top)*scale+sin(a)*92);c.rotate(a)
   c.beginPath();c.moveTo(9,0);c.lineTo(-7,-8);c.lineTo(-4,0);c.lineTo(-7,8);c.fillStyle='#fff4ae';c.fill();c.strokeStyle='#583820';c.lineWidth=1;c.stroke();c.restore()
 }
}
export function drawMap(cv,v,small=false){
 const c=cv.getContext('2d'),w=v.w
 if(!w.base)w.base=terrain(w,v.g)
 const width=cv.width,height=cv.height
 const ww=small?1150:W,hh=small?1150:H,ox=small?v.g.x-575:0,oy=small?v.g.y-575:0
 c.fillStyle='#1b3646';c.fillRect(0,0,width,height)
 c.drawImage(w.base,-ox*width/ww,-oy*height/hh,W*width/ww,H*height/hh)
 const s=width/ww
 c.save()
 for(let e of w.objects){
   let x=(e.x-ox)*s,y=(e.y-oy)*s
   if(e.type==='guardian'||e.type==='beacon'||e.type==='prop'||e.type==='building'||e.type==='wish'||e.type==='gate'||e.type==='story'){
    if(e.type==='prop'&&e.width<125)continue
    sprite(c,e.pic,e.k,x,y,e.width*s)
   }
   if(e.type==='chest'||e.type==='event')star(c,x,y,small?5:7,'#fff4a5')
 }
 if(w.track){
   const tx=(w.track.x-ox)*s,ty=(w.track.y-oy)*s
   ellipse(c,tx,ty,small?7:13,small?7:13,'#155750')
   star(c,tx,ty,small?6:11,'#ffd988',.46,5)
 }
 for(let e of [...w.foes,...w.actors]){
   ellipse(c,(e.x-ox)*s,(e.y-oy)*s,small?3:6,small?3:6,e.type==='npc'?'#8fffdf':'#ed574e')
   c.strokeStyle='#503923';c.lineWidth=1;c.stroke()
 }
 const x=(v.g.x-ox)*s,y=(v.g.y-oy)*s
 ellipse(c,x,y,small?8:11,small?8:11,'#1d6ee6');c.lineWidth=3;c.strokeStyle='white';c.stroke()
 c.restore()
}
