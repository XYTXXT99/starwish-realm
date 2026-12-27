import {clamp,dist,lerp,random,range} from './random.js'
import {cells,sheet} from './art.js'
import {creatures,petGrade,itemNames} from './catalog.js'
import {adopt,newGarden,record,pay,give,tick,petName,train} from './model.js'
import {bestFood,routeFor} from './bonds.js'

export const seasonsArt=['petmeadow','petmidsummer','petautumn','petwinter']
export const absent=(g,id)=>!g.animals[id]
export const attention=id=>[1,2,3,5][petGrade[id]]
export const visits=(g,id)=>g.garden?.visits[id]||0
export const available=(g,id)=>!!g.animals[id]&&!routeFor(g,id)
export function guest(g){
 if(g.garden?.guest>=0&&absent(g,g.garden.guest))return g.garden.guest
 if(g.flags.gardenTea===g.day)return -1
 const possible=range(12).filter(id=>absent(g,id))
 if(!possible.length)return -1
 // A different guest is suggested each day. Once invited it will keep returning
 // until a player welcomes someone new, and previous progress is retained.
 return random(g.seed+'guest'+g.day).of(possible)
}
export function invite(g,id){
 if(!Number.isInteger(id)||id<0||id>=12||!absent(g,id))return false
 g.garden??=newGarden()
 g.garden.guest=id
 return true
}
export function tea(g,id){
 const food=bestFood[id]
 if(guest(g)!==id||!absent(g,id)||g.flags.gardenTea===g.day||!food||!pay(g,{[food]:1}))return
 invite(g,id)
 g.flags.gardenTea=g.day
 const amount=g.garden.visits[id]=visits(g,id)+1
 const text=creatures[id]+'吃掉了'+itemNames[food]+'。'
 train(g,6,2)
 if(amount>=attention(id)){
   adopt(g,id);g.garden.guest=-1
   g.animals[id].love=4
   tick(g,'guest')
   const part=['翅尖','前爪','前爪','前爪','翅尖','胸鳍','蹄子','鼻尖','翅尖','爪子','前爪','龙须'][id]
   record(g,'庭院的第 '+amount+' 次见面，'+creatures[id]+'把'+part+'轻轻搭在你的手上。')
   return text+'它决定和你一起生活了！'
 }
 return text+'下次还会来。信任 '+amount+' / '+attention(id)
}
export function rewardCatch(g,id){
 if(!available(g,id))return
 const pet=g.animals[id]
 if(pet.fetchDay===g.day)return petName(g,id)+'把球送回来了。'
 pet.fetchDay=g.day;pet.love+=3
 tick(g,'fetch');train(g,6,1)
 const first=g.flags.chaseDay!==g.day
 if(first){give(g,{1:40});g.flags.chaseDay=g.day}
 return petName(g,id)+'把球送回来了，亲密度 +3'+(first?'，星钻 +40':'')+'。'
}
export function present(g){
 const ids=range(12).filter(i=>available(g,i))
 const other=guest(g)
 if(other>=0)ids.push(other)
 return ids
}
const {sin,PI,abs,min,max,ceil}=Math
const flying=id=>[0,4,5,8,11].includes(id)
export const profileHeight=id=>{
 const [pack,i]=sheet('pets',id),[,,w,h]=cells[pack][i]
 return h/max(h,w)+(flying(id)?18/68:0)
}
export const nominal=(id)=>[1,.76,.9,.81,.91,1.13,.84,.96,1.08,.89,1,1.09][id]
// A staggered formation with a free front row for the chosen pet. Sizes follow
// distance from the camera. A planted paw or flight shadow is the position.
export function arrange(g,width=1280,height=800,focus=null){
 let ids=present(g)
 if(!ids.includes(focus))focus=ids.includes(g.pet)?g.pet:ids[0]
 const scene={width,height,actors:[],night:g.time>=1080,focus,t:0,ball:null,tosses:0,hearts:[],seed:g.seed}
 if(!ids.length)return scene
 const r=random(g.seed+'playpen'+g.day)
 const others=ids.filter(i=>i!==focus).sort((a,b)=>profileHeight(b)*nominal(b)-profileHeight(a)*nominal(a))
 const columns=width/height>1.4?4:3
 const n=ids.length
 const rowCount=n<=2?1:Math.max(2,ceil(n/columns))
 const bottom=height*(n===1?.735:n===2?.72:.855)
 const top=height*(rowCount===4?.353:rowCount===3?.39:.485)
 const verticalStep=rowCount===1?height*.475:(bottom-top)/(rowCount-1)
 const layout=[]
 let left=n
 for(let row=0;row<rowCount;row++){
   const near=row===rowCount-1
   const take=near?left:ceil(left/(rowCount-row))
   const y=rowCount===1?bottom:lerp(top,bottom,row/(rowCount-1))
   const slots=range(take)
   if(near)slots.sort((a,b)=>abs(a-(take-1)/2)-abs(b-(take-1)/2))
   for(const col of slots){
     const center=near&&col===slots[0],id=center?focus:others.shift()
     const fraction=(col+.5)/take
     const x=width*(.075+.85*fraction)
     const home={x,y:y+(take===1?0:sin(fraction*PI)*height*.036)}
     const fit=min(width*.76/take,height*(rowCount===1?.445:rowCount===2?.306:rowCount===3?.245:.201))
     const heightLimit=(row===0?min(height*.49,y-height*.118):verticalStep*.873)/profileHeight(id)
     const size=min(width*.237,heightLimit,fit*nominal(id)*(1-.068*(rowCount-row-1))*(n===1?1.08:1))
     const dir=x>width*.5?-1:1
     const lane=min(width*.054,width/(take*6),max(10,Math.min(x,width-x)-size*.79))
     layout.push({id,...home,home,dir,step:0,strideTime:0,air:flying(id),size,lane,
       next:r.span(1,6),roam:0,amplitude:r.span(.64,1),stage:'idle',hop:0})
   }
   left-=take
 }
 scene.actors=layout
 return scene
}
export const member=(scene,id)=>scene.actors.find(q=>q.id===id)
export function callToPlay(scene,id){
 if(scene.ball||!member(scene,id))return
 scene.focus=id
 const q=member(scene,id);q.hop=.54
 return true
}
export function toss(scene,x,y){
 const actor=member(scene,scene.focus)
 if(!actor||scene.ball)return false
 const {width:w,height:h}=scene
 const r=random(scene.seed+'fetch'+actor.id+'#'+scene.tosses++)
 const start={x:actor.x,y:actor.y}
 const inset=max(w*.13,actor.size*.91)
 const to={
  x:clamp(x??w*(actor.x>w*.5?r.span(.19,.32):r.span(.69,.82)),inset,w-inset),
  y:clamp(y??r.span(.54,.81)*h,max(h*.435,actor.size*(actor.air?1.76:1.15)),h*.899)
 }
 if(dist(start,to)<w*.137)to.x=start.x>w*.5?inset:w-inset
 const duration=.48+dist(start,to)/(w*1.6)
 scene.ball={id:actor.id,from:start,to,x:start.x,y:start.y,t:0,up:39,duration,spin:0,stage:'throw'}
 actor.until=0;actor.stage='fetch'
 return true
}
function steer(q,p,speed,dt){
 const length=dist(q,p)
 if(length<.01){q.moving=false;return true}
 const step=min(length,dt*speed)
 if(abs(p.x-q.x)>.9)q.dir=Math.sign(p.x-q.x)
 q.x=lerp(q.x,p.x,step/length);q.y=lerp(q.y,p.y,step/length)
 q.moving=true;q.strideTime=.12;q.step+=step*68/(q.size*15)
 return step>=length-.001
}
export function hearts(scene,q){
 for(let i=0;i<7;i++)scene.hearts.push({x:q.x,y:q.y-q.size*.7,phase:i,time:i*-.055})
}
export function simulate(s,dt,still=false){
 s.t+=dt
 for(const h of s.hearts)h.time+=dt
 s.hearts=s.hearts.filter(o=>o.time<1)
 const ball=s.ball
 for(let q of s.actors){
   q.strideTime=max(0,q.strideTime-dt);q.hop=max(0,q.hop-dt)
   if(q.id===ball?.id)continue
   q.moving=false
   if((s.night&&q.id!==s.focus)||q.until>s.t){q.strideTime=0;continue}
   if(!still&&s.t>=q.next){
     q.roam++
     const dir=q.roam%2===0?0:q.roam%4===1?1:-1
     const dest=dir===0?q.home:{x:q.home.x+dir*q.lane*q.amplitude,y:q.home.y+dir*q.lane*.22}
     q.goal=dest
     q.next=s.t+4+(q.id*13+q.roam)%7
   }
   if(q.goal&&!still&&steer(q,q.goal,q.size*.78,dt)){
     q.goal=null;q.dir=q.x>s.width*.5?-1:1
   }
 }
 if(!ball)return
 const q=member(s,ball.id),speed=(q.air?1.05:1)*s.width*.43
 const t=ball.t+=dt
 ball.spin+=dt*7
 if(ball.stage==='throw'){
   const u=min(1,t/ball.duration)
   ball.x=lerp(ball.from.x,ball.to.x,u)
   ball.y=lerp(ball.from.y,ball.to.y,u)
   // A parabolic toss followed by a shorter damped bounce.
   ball.up=17+(.82-u>0?sin(PI*u/.82)*134:sin(PI*(u-.82)/.18)*14)
   const arrived=t>.14&&steer(q,ball.to,speed,dt)
   if(u===1&&arrived){
      ball.stage='pick';ball.t=0;q.hop=.54
   }
 }else if(ball.stage==='pick'){
   ball.up=17+sin(min(t/.34,1)*PI*.5)*q.size*.35
   if(t>.34){ball.stage='bring';ball.t=0}
 }else{
   const arrived=steer(q,q.home,speed*.95,dt)
   ball.x=q.x+q.dir*q.size*.255
   ball.y=q.y
   ball.up=q.size*.51+sin(t*12)*6
   if(arrived){
     s.ball=null;q.stage='idle';q.moving=false;q.goal=null;q.strideTime=0;q.hop=.54;q.next=s.t+4
     hearts(s,q)
     return q.id
   }
 }
}
