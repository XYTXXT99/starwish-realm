import {random,dist,clamp,range} from './random.js'
import {seasonsFair,buildings,beastNames,areas,itemNames,creatures} from './catalog.js'
import {archipelago} from './islands.js'
import {season,fair} from './model.js'
export const size=30,cols=96,rows=72,W=cols*size,H=rows*size
const cell=(x,y)=>Math.floor(y/size)*cols+Math.floor(x/size)
const center=i=>({x:i%cols*size+size/2,y:Math.floor(i/cols)*size+size/2})
const near=[1,-1,cols,-cols,cols-1,cols+1,-cols-1,-cols+1]
export function waterline(world,x){
 const {area,phase}=world
 if(area>=3)return H+250
 return (area===0?1770:area===1?1740:1440)+Math.sin(x*.005+phase)*53+Math.cos(x*.008-phase)*28
}
export function dry(w,x,y){
 const bridge=Math.abs(x-w.bridge)<(w.area===0?72:53)
 return bridge&&y<1950||y<waterline(w,x)-20
}
export function walkable(w,x,y){
 return x>0&&y>0&&x<W&&y<H&&!w.block[cell(x,y)]
}
function flood(w,from,until=()=>false){
 let prev=new Int32Array(rows*cols).fill(-1),q=new Int32Array(rows*cols),a=0,z=0
 q[z++]=from;prev[from]=from;let end=from,dmin=Infinity
 while(a<z){
  let i=q[a++],v=until(i)
  if(v!==false){if(v<dmin){dmin=v;end=i}if(v<=0)break}
  for(let j=0;j<8;j++){
   const delta=near[j],k=i+delta
   if(k<0||k>=q.length||w.block[k]||prev[k]!==-1)continue
   if(j>3&&(w.block[i+Math.sign(delta)*cols]||w.block[i+delta-Math.sign(delta)*cols]))continue
   q[z++]=k;prev[k]=i
  }
 }
 return {prev,end,n:z}
}
export function route(w,p,target,reach=0){
 const start=cell(p.x,p.y),dest=cell(target.x,target.y)
 const {prev,end}=flood(w,start,i=>i===dest?0:dist(center(i),target)-reach)
 let way=[]
 for(let i=end;i!==start&&i>=0;i=prev[i])way.push(center(i))
 way.reverse()
 if(!reach&&!w.block[dest]&&end===dest)way.push({x:target.x,y:target.y})
 return way
}
export function nearest(w,p,radius=0){
 const f=i=>center(i)
 if(!radius&&walkable(w,p.x,p.y))return {x:p.x,y:p.y}
 const px=Math.floor(p.x/size),py=Math.floor(p.y/size)
 for(let k=0;k<rows;k++){
  let best=null,min=Infinity
  for(let y=py-k;y<=py+k;y++)for(let x=px-k;x<=px+k;x++){
   let i=y*cols+x
   if((x!==px-k&&x!==px+k&&y!==py-k&&y!==py+k)||x<0||x>=cols||y<0||y>=rows||w.block[i]||i<0)continue
   let d=dist(f(i),p)
   if(d>=radius&&d<min){min=d;best=f(i)}
  }
  if(best)return best
 }
 return {...w.start}
}
export function buildWorld(g,area=g.area){
 const town=area===0,cave=area===3,coast=area===2
 const key=g.seed+'zone'+area+(cave?'.'+g.dungeon:'')
 const r=random(key),climate=season(g)
 const w={key,area,objects:[],actors:[],foes:[],roads:[],block:new Uint8Array(rows*cols),
   phase:r()*6.28,bridge:town?1455:r.n(42)*30+720,start:town?{x:1455,y:1095}:{x:450,y:1035}}
 if(area===4)return archipelago(w,g,rows,cols,size)
 const centerPoint=town?{x:1455,y:1095}:{x:1440,y:965}
 let oid=0
 for(let i=0;i<rows*cols;i++){
   let {x,y}=center(i)
   w.block[i]=+(x<145||y<215||x>W-145||y>H-140||!dry(w,x,y))
 }
 function reserve(o,rx,top,bottom=0){
   o.box={rx,top,bottom}
   for(let j=Math.max(0,Math.floor((o.y-top)/size));j<=Math.min(rows-1,Math.floor((o.y+bottom)/size));j++){
    for(let i=Math.max(0,Math.floor((o.x-rx)/size));i<=Math.min(cols-1,Math.floor((o.x+rx)/size));i++)w.block[i+j*cols]=1
   }
 }
 function add(type,x,y,pic,k,width,label='',data={}){
   const o={type,x,y,pic,k,width,label,id:key+'.'+(oid++),...data}
   w.objects.push(o);return o
 }
 function path(a,b,width=90){
   let bend=r.span(-50,50)
   w.roads.push({a,b,width,bend})
 }
 function house(k,x,y,width){
   let h=add('building',x,y,k<6?'houses':'extra',k%6,width,buildings[k],{num:k})
   reserve(h,width*.415,width*.48,-11)
   if(town){
    const end=y<660?615:y>1220?1538:1094
    path({x,y:y-9},{x:x+(k%2?18:-15),y:end},k===0||k===3?89:63)
    w.roads.at(-1).bend*=.21
   }else path({x,y:y+40},centerPoint,74)
 }
 function landmark(index,x,y,width,type,label,data={}){
   const o=add(type,x,y,'relics',index,width,label,data)
   reserve(o,width*.37,width*.32,-6)
   return o
 }
 if(town){
  const slots=[[408,518],[970,507],[1500,477],[1995,505],[2470,521],[665,915],[2215,940],[456,1430],[981,1430],[1910,1460],[2426,1455]]
  const mix=r.shuffle([1,2,4,5,6,7,8,10,11])
  house(0,1080+r.n(50),930,219)
  house(3,1810+r.n(44),914,303)
  for(let j=0;j<mix.length;j++){
   const [x,y]=slots[[0,1,2,3,4,5,6,9,10][j]]
   house(mix[j],x+r.span(-54,54),y+r.span(-33,33),mix[j]===6?188:mix[j]===5?205:[1,8].includes(mix[j])?r.span(276,318):r.span(221,257))
  }
  landmark(0,1455,939,178,'story','星愿喷泉')
  landmark(2,1455,1400,148,'wish','星辉祈愿')
  landmark(4,1645,975,86,'jobs','委托板')
  landmark(11,818,1160,108,'well','祈福井')
  landmark(10,540,1440,176,'sell','我的摊位')
  for(let i=0;i<6;i++)add('farm',879+(i%3)*90,1342+91*Math.floor(i/3),'garden',11,84,'农田',{index:i})
  for(let [x,y] of [[1225,983],[1705,975],[1350,1260],[1560,1260],[362,889],[2250,1210],[680,481],[2060,810],[925,1525],[1964,1500]]){
   let q=add('prop',x,y,'relics',6,58)
   reserve(q,12,20)
  }
  for(let [x,y] of [[1270,799],[1574,799],[1252,1430],[1700,1430],[812,555],[2310,601]]){
   const special=fair(g)&&y===799&&x===1270
   let q=special?add('carnival',x,y,'souvenirs',2*climate+Number(g.day%7===0),105,seasonsFair[climate]):add('seat',x,y,'relics',7,111,'长椅')
   reserve(q,39,19)
  }
  for(let x=775;x<=1140;x+=74)add('prop',x,1270,'garden',0,77)
  add('prop',761,1340,'garden',5,122)
  path({x:215,y:1105},{x:2650,y:1070},115)
  path({x:1455,y:375},{x:1455,y:1775},127)
  w.roads.at(-1).bend*=.23
  path({x:330,y:620},{x:2570,y:618},88)
  path({x:478,y:1540},{x:2480,y:1540},76)
  path({x:360,y:614},{x:328,y:1075},71)
  path({x:2580,y:618},{x:2585,y:1095},72)
  path({x:907,y:615},{x:901,y:1115},73)
  path({x:2010,y:615},{x:2010,y:1102},82)
  path({x:713,y:1103},{x:700,y:1545},77)
  path({x:2167,y:1103},{x:2165,y:1545},75)
  // Story decorations are placed after the stable reward/obstacle pass.
  w.decorate=()=>{
  if(g.choices[1]===0)add('prop',941,935,'trees',3,148)
  if(g.choices[1]===1)add('prop',1455,777,'trees',2,215)
  if(g.choices[2]===0)add('prop',2080,1160,'garden',6,112)
  if(g.choices[3]===2)add('prop',1260,910,'garden',2,125)
  }
 }else{
  const bossKind=area===1?8:area===2?11:g.dungeon%2?9:10
  const points=[w.start,{x:890,y:655+r.n(410)},{x:1430,y:1060-r.n(545)},{x:1900,y:690+r.n(415)},{x:2355,y:813}]
  for(let j=1;j<points.length;j++)path(points[j-1],points[j],90)
  const altar=add('prop',2355,630,area===1?'trees':area===2?'extra':'relics',area===1?3:3,345)
  reserve(altar,100,75)
  w.foes.push({id:key+'boss',x:2340,y:853,k:bossKind,width:167,label:Creep(bossKind),type:'enemy'})
  landmark(7,468,850,137,'seat','歇脚处')
  if(coast)house(11,1190,509,258)
  if(cave)landmark(1,2560,1165,145,'floor','深处阶梯')
  if(area===1)landmark(2,1440,460,151,'story','林间星碑')
 }
 function Creep(k){return beastNames[k]}
 const destinations=town?[[1,2575,1074],[2,1455,1655],[3,252,1105]]:[[0,305,1040],[area%3+1,2570,455]]
 for(let [dest,x,y] of destinations){
   landmark(dest===3?3:dest===1?5:1,x,y,dest===3?152:105,'gate',areas[dest][0],{dest})
 }
 if(!cave){
   for(let x of [524,1120,1810,2290]){
    let y=waterline(w,x)-35
    add('fish',x,y,'tools',17,62,'钓鱼')
    path({x,y:y-15},{x,y:y-195},55)
   }
   add('fish',w.bridge,1904,'tools',17,65,'桥上垂钓')
 }
 const inRoad=(x,y,more=0)=>w.roads.some(p=>{
  let dx=p.b.x-p.a.x,dy=p.b.y-p.a.y
  let t=clamp(((x-p.a.x)*dx+(y-p.a.y)*dy)/(dx*dx+dy*dy),0,1)
  return Math.hypot(x-p.a.x-t*dx,y-p.a.y-t*dy)<p.width*.58+more
 })
 function crowded(p,d){
   return dist(p,w.start)<125||w.foes.some(e=>dist(p,e)<e.width*.62+d+18)||w.objects.some(o=>o.type!=='frill'&&dist(p,o)<o.width*.53+d+18)
 }
 function spot(width,road,minx=190){
  for(let j=0;j<130;j++){
   const p={x:r.span(minx,W-190),y:r.span(300,cave?H-200:coast?1335:1670)}
   if(!walkable(w,p.x,p.y)||(!road&&inRoad(p.x,p.y,width*.25))||crowded(p,width*.48))continue
   return p
  }
 }
 // Props use a separate stream so a change of season doesn't move a chest or a doorway.
 const trees=r.shuffle(area===0?[0,2,3]:area===1?[0,3,13]:area===2?[12,12,0]:[6,7,15])
 function plant(x,y,k,width,solid){
   let o=add('prop',x,y,k<12?'trees':'garden',k,width)
   if(solid)reserve(o,width*.19,width*.18,-4)
   return o
 }
 for(let y=0;y<(coast?1400:cave?2150:1720);y+=120){
   for(let x of [80,2800])plant(x+r.span(-57,57),y,r.of(trees),r.span(162,242),false)
 }
 for(let y of [170,218])for(let x=-5;x<2980;x+=115)plant(x+r.span(-45,45),y+r.span(-40,35),r.of(trees),r.span(157,224),false)
 if(cave)for(let x=0;x<W;x+=128)plant(x,2150+r.span(-50,50),r.of(trees),156,false)
 for(let j=0;j<(town?20:coast?29:57);j++){
   let width=r.span(124,216),p=spot(width,false)
   if(p)plant(p.x,p.y,r.of(trees),width,true)
 }
 // Disconnected walkable pockets are excluded for all navigation and spawning.
 const trace=flood(w,cell(w.start.x,w.start.y))
 w.block.forEach((_,i)=>{if(trace.prev[i]===-1)w.block[i]=1})
 for(let o of w.objects)if(o.label)o.at=nearest(w,{x:o.x,y:o.y+(o.type==='building'?40:24)})
 let pool=town?[5,8,9,10,6,9,8]:area===1?[5,5,10,10,8,8,9,6,7,29]:coast?[6,5,7,8,9,11]:[7,6,6,25,7,10]
 for(let j=0;j<(town?20:40);j++){
   const goods=pool[j%pool.length],type=j<(town?3:6)?'chest':'pick'
   let p=spot(64,true)
   if(!p)continue
   const appearance={5:town?['relics',9]:['forage',j%2?11:0],6:['trees',6],7:['trees',7],8:['forage',10],9:['trees',4],10:cave?['forage',6]:['trees',8],29:['garden',4],11:['forage',3],25:['food',5]}
   const [pic,k]=type==='chest'?(town?['relics',8]:['forage',[8,8,7,9][area]]):appearance[goods]
   add(type,p.x,p.y,pic,k,type==='chest'?68:goods===8||goods===10?58:72,type==='chest'?'宝箱':itemNames[goods],{goods})
 }
 for(let j=0;j<(town?2:3);j++){
  let p=spot(68,true)
  if(p)add('event',p.x,p.y,'items',4,44,'遗落的信',{event:r.n(6)})
 }
 if(!town){
  for(let j=0;j<12;j++){
   let p=spot(79,true,715)
   if(p){
    let k=r.of([[0],[0,1,5,2],[0,6,7,6],[2,3,4,5,7]][area])
    w.foes.push({...p,type:'enemy',k,width:70+r.n(24),label:Creep(k),id:key+'.enemy'+j})
   }
  }
  const q=random(key+g.day+'pets')
  for(let j=0;j<2;j++){
    let p=spot(70,true)
    let k=q.of([1,2,3,4,6,7,9,10])
    if(p)add('wild',p.x,p.y,'pets',k,64,creatures[k],{goods:1})
  }
 }
 w.decorate?.()
 w.objects=w.objects.filter(o=>!g.pickups[o.id])
 w.foes=w.foes.filter(o=>!g.enemies[o.id])
 for(let en of w.foes){
   let boss=en.k>=8
   let lv=(area===3?4+g.dungeon:area)+(boss?2:0)
   Object.assign(en,{at:{x:en.x,y:en.y},origin:{x:en.x,y:en.y},lv,hp:Math.round((boss?234*[.85,1,1.3][g.mode]:29)*(1+.19*lv)),timer:0,calm:0,slow:0,flash:0})
   en.max=en.hp
 }
 const grass=random(key+'petals')
 for(let j=0;j<560;j++){
  let x=grass.n(W),y=grass.n(H)
  if(!walkable(w,x,y)||inRoad(x,y,4)||!dry(w,x,y))continue
  if(town&&x>725&&x<1160&&y>1215&&y<1485)continue
  if(cave||coast||!town&&grass()<.37){
   let k=grass.of(cave?[5,6,6,6,5]:coast?[2,2,4,4,4]:[1,11,10])
   add('frill',x,y,'forage',k,k===5?grass.span(37,95):grass.span(18,46))
  }else{
   let k=grass.of([11,11,5,9,10,11,6])
   add('frill',x,y,k<12?'trees':'garden',k,grass.span(16,53))
  }
 }
 for(let a of w.objects)if(a.type==='prop'&&a.pic==='trees'&&a.k<4&&climate===3&&grass()<.6){a.pic='garden';a.k=14}
 locateResidents(w,g)
 return w
}
export function homeArea(n,g){
 if(n.id>=18)return 0
 if(n.id<11||g.time>=1140||g.time<520)return 0
 return 1+((n.id+g.day)%2)
}
export function locateResidents(w,g){
 const houses=w.objects.filter(o=>o.type==='building'),bucket=Math.floor(g.time/240)
 w.bucket=bucket
 w.actors=[]
 for(let n of g.npcs){
  if(homeArea(n,g)!==w.area||g.party.includes(n.id)||n.id>=18&&!g.partners.includes(n.id))continue
  let rng=random(g.seed+'npc'+n.id+':'+bucket+':'+g.day)
  let b=houses.length?houses[(n.id+bucket+g.day)%houses.length]:null
  let p
  for(let t=0;t<32;t++){
    let q=w.area===0&&b&&t<5?{x:b.x+rng.span(-120,120),y:b.y+rng.span(77,151)}:{x:rng.span(289,2400),y:rng.span(525,1330)}
    if(n.id===0&&w.area===0&&t===0)q={x:1280,y:1100}
    p=nearest(w,q)
    if(!w.actors.some(a=>dist(a,p)<111)&&!w.objects.some(o=>o.label&&dist(o,p)<78)&&dist(p,w.start)>77)break
  }
  w.actors.push({...p,type:'npc',label:n.name,width:78,k:n.id,n,base:{...p},offset:n.route+.1,at:p})
 }
}
