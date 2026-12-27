import {buildWorld,walkable,locateResidents,nearest,route,W,H} from './terrain.js'
import {clamp,lerp,dist,random} from './random.js'
import * as M from './model.js'
import * as C from './catalog.js'
import {intent,threatened,phase} from './duel.js'
import {spirits} from './bonds.js'
import {syncWalk} from './strolls.js'

const stepAngle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const byDistance=p=>(a,b)=>dist(a,p)-dist(b,p)
export function scene(g,context,area=g.area,point=null){
 const world=buildWorld(g,area)
 g.area=area
 if(!g.visited.includes(area)){g.visited.push(area);M.tick(g,'trip');M.give(g,{1:100});M.record(g,'足迹 · '+C.areas[area][0])}
 let at=point?nearest(world,point):world.start
 g.x=at.x;g.y=at.y
 const v={
  g,w:world,ctx:context,hero:{...at,step:0,moving:false,dir:1,angle:0,slash:0,iframes:0,hurt:0},
  friends:[],effects:[],bullets:[],floats:[],near:null,aim:null,destination:null,path:[],cd:[0,0,0,0],
  camera:{...at},running:true,t:0,hover:null,paused:false,hunt:0,combat:0,fade:0,trauma:0
 }
 v.trail=[{...at}]
 syncTeam(v)
 return v
}
export function syncTeam(v){
 const {g,w,hero:p}=v
 const old=v.friends
 const changed=g.party.length!==old.filter(e=>e.type==='ally').length||g.party.some(i=>!old.some(e=>e.type==='ally'&&e.id===i))
 if(changed||!w.actors.length||v.roster!==g.partners.length)locateResidents(w,g)
 v.roster=g.partners.length
 syncWalk(v)
 v.friends=[...g.party.map((i,j)=>({type:'ally',id:i,n:g.npcs[i],x:p.x-39-j*40,y:p.y+15,dir:1,wait:1.25+j})),
 ...(g.pet<0?[]:[{type:'pet',id:g.pet,x:p.x+45,y:p.y+22,dir:-1}])].map(k=>{
   const current=old.find(o=>o.type===k.type&&o.id===k.id)
   return current||{...k,step:0,strideTime:0,...nearest(w,k)}
 })
}
export function interactables(v){
 return [...(v.w.track?[v.w.track]:[]),...v.w.actors,...v.w.objects.filter(o=>o.label&&(o.type!=='guardian'||!v.w.foes.some(e=>e.k===12+o.k)))]
}
export function nearestObject(v){
 const p=v.hero
 if(v.w.track&&dist(v.w.track,p)<78)return v.w.track
 let match=null,best=Infinity
 for(let o of interactables(v)){
  let d=dist(o.at||o,p)
  if(d<best&&d<=(o.type==='building'?110:91)){match=o;best=d}
 }
 return match
}
export function clearPath(v){v.path=[];v.destination=null;v.aim=null}
export function navigate(v,to,obj=null){
 if(obj?.type==='enemy')v.hunt=obj.id
 let p=obj?.type==='enemy'?obj:obj?.at||to
 v.destination=nearest(v.w,p)
 v.path=route(v.w,v.hero,v.destination,obj?32:9)
 v.aim=obj;v.repath=0
 if(!v.path.length&&!obj)v.destination=null
}
export function tryInteract(v,action){
 const e=nearestObject(v)
 if(e){clearPath(v);action(e);return true}
 return false
}
export function clickMap(v,p){
 const candidates=[...interactables(v),...v.w.foes]
 let hit=null,best=Infinity
 for(let e of candidates){
   let w=e.width,h=w
   if(e.type==='building')h=w*([0,2,6].includes(e.num)?1.48:1.04)
   if(e.type==='npc'){w=61;h=109}
   if(e.type==='stroll'&&dist({x:e.x,y:e.y-35},p)<34){hit=e;break}
   if(e.type==='farm')h=60
   if(e.type==='fish'){w=68;h=83}
   let dx=Math.abs(e.x-p.x),dy=p.y-e.y
   if(dx>w*.52+6||dy>14||dy<-h-14)continue
   let order=dx/w+Math.abs(dy/h+.4)*.7-(e.type==='npc'?.38:0)
   if(order<best){hit=e;best=order}
 }
 if(!hit){
   const pet=v.friends.find(e=>e.type==='pet')
   if(pet&&dist({x:pet.x,y:pet.y-33},p)<33){v.ctx.act(pet);return pet}
 }
 if(hit?.type==='enemy'){
  clearPath(v);v.hunt=hit.id
  if(dist(hit,v.hero)<rangeOf(v))strike(v)
  else navigate(v,hit,hit)
 }else{v.hunt=0;navigate(v,p,hit)}
 return hit
}
const moved=(w,a,x,y)=>{
 const fx=a.x+x,fy=a.y+y
 const oldX=a.x,oldY=a.y
 if(walkable(w,fx,a.y))a.x=fx
 if(walkable(w,a.x,fy))a.y=fy
 if(a.type==='enemy'){
   const step=Math.hypot(a.x-oldX,a.y-oldY)
   if(step>.001){
     a.motion=.12;a.stride=(a.stride||0)+step
     if(Math.abs(a.x-oldX)>.09)a.dir=oldX>a.x?-1:1
   }
 }
}
function stride(w,p,dx,dy,ds){
 const len=Math.hypot(dx,dy)
 if(len<.01)return
 if(Math.abs(dx)>.02)p.dir=dx>0?1:-1
 p.angle=Math.atan2(dy,dx);p.moving=true
 p.step=(p.step||0)+ds/14
 moved(w,p,ds*dx/len,ds*dy/len)
}
export function display(v,p,msg,color='#fff2be',dy=100,large=false){
 v.floats.push({x:p.x,y:p.y-dy,life:1.25,text:msg,color,large})
}
export function fx(v,p,tone,r=80,time=.45,type='ring',angle=0){
 v.effects.push({type,x:p.x,y:p.y,tone,r,time,left:time,angle})
}
function kill(v,e){
 const {g,w}=v
 w.foes=w.foes.filter(k=>k!==e)
 if(v.boss===e){v.boss=null;v.ctx.sound('rare')}
 let prize
 if(e.k>=12){
   v.victory=e.k-12
   v.bullets=v.bullets.filter(b=>!b.enemy)
   v.hero.iframes=1
 }else prize=M.win(g,e)
 if(v.hunt===e.id){v.hunt=0;clearPath(v)}
 if(prize)v.ctx.notify(prize)
 fx(v,e,'#f7cc79',e.width,.75,'burst')
 v.ctx.sound('spark')
}
function damage(v,e,amount,color,slow=0){
 if(e.hp<=0)return
 const higher=e.hp*2>e.max
 e.hp=Math.max(0,e.hp-amount);e.flash=.16;e.slow=Math.max(slow,e.slow)
 e.aggro=5;v.combat=5
 display(v,e,String(amount),color,e.width,true)
 if(!e.hp)kill(v,e)
 else if(e.k>=8&&higher&&e.hp*2<=e.max){
   display(v,e,'二阶段','#ffda8a',e.width+42,true)
   fx(v,e,'#f9c573',129,.47,'burst')
 }
}
function hurt(v,amt,from){
 const p=v.hero,g=v.g
 if(p.iframes>0||g.hp<=0)return
 p.iframes=.48;p.hurt=.38
 let shield=g.party.filter(i=>g.npcs[i].role===3).length
 amt=Math.ceil(amt*(g.sky?.leader===1?.88:1)*[.34,1,1.6][g.mode]*(1-shield*.18)*(1-.08*g.party.filter(i=>g.npcs[i].pages?.[2]?.choice===1).length)*(v.ward>0?.45:1))
 g.hp=Math.max(0,g.hp-amt)
 v.trauma=.2
 display(v,p,'−'+amt,'#ffb4a3',117,true);v.ctx.sound('hurt')
 v.combat=4
}
function shot(v,p,dest,amount,color,speed,enemy=false,slow=0,angle=0){
 const a=stepAngle(p,dest)+angle
 v.bullets.push({x:p.x,y:p.y,angle:a,speed,amount,color,life:enemy?1.8:1.3,enemy,slow})
}
export function nearestEnemy(v,d,p=v.hero){
 return v.w.foes.filter(e=>e.hp>0&&dist(p,e)<d).sort(byDistance(p))[0]
}
export const style=v=>C.equipment[v.g.equip[0]].style
export const rangeOf=v=>[120,424,352][style(v)]
export function strike(v){
 if(v.cd[0]>0||v.hero.roll>0)return
 const p=v.hero,w=v.w,g=v.g
 const type=style(v),range=rangeOf(v)
 let e=w.foes.find(e=>v.hunt===e.id&&dist(e,p)<=range)||nearestEnemy(v,range)
 let a=e?stepAngle(p,e):p.angle
 p.dir=cos(a)>0?1:-1;p.slash=.24;p.angle=a
 v.cd[0]=[.41,.59,.72][type]
 v.ctx.sound('attack')
 let pow=M.power(g)
 if(type===0){
   fx(v,p,'#ffdb85',118,.24,'slash',a)
   for(let k of [...w.foes]){
    if(dist(k,p)<range+k.width*.18&&cos(stepAngle(p,k)-a)>-.32)damage(v,k,pow,'#fff2ce')
   }
 }else{
  let to=e||{x:p.x+cos(a)*100,y:p.y+sin(a)*100}
  shot(v,p,to,Math.round(pow*(type===1?1.03:1.32)),type===1?'#e5ffb0':'#ce9cff',type===1?645:490)
 }
}
const {cos,sin}=Math
export function skillMove(v,index,vector){
 const p=v.hero,g=v.g,w=v.w
 if(v.cd[index]>0)return
 if(index===3){
   v.cd[3]=1.7;p.iframes=.4;p.roll=.16
   p.rollDir=vector&&Math.hypot(vector.x,vector.y)>.1?Math.atan2(vector.y,vector.x):p.angle
   fx(v,p,'#c3f9fa',58,.36,'burst');v.ctx.sound('dash')
   return
 }
 let k=g.spells[index-1],def=C.combatSpells[k],col=def[3],pow=M.power(g)
 v.ctx.sound('spell');v.cd[index]=def[2];p.slash=.35
 let target=nearestEnemy(v,450)
 if(target)p.angle=stepAngle(p,target)
 let center=k===3&&target?target:p
 let radius=[180,190,100,143,350,0][k]
 if(k===2){
  let old=g.hp;g.hp=Math.min(M.maxHP(g),g.hp+Math.ceil(M.maxHP(g)*.3))
  p.iframes=1.05;display(v,p,'+'+(g.hp-old),'#b6ffc9')
 }else if(k===5){
  for(let a of [-.23,0,.23])shot(v,p,target||{x:p.x+cos(p.angle),y:p.y+sin(p.angle)},pow,col,536,false,0,a)
 }else{
   for(let en of w.foes.filter(e=>dist(e,center)<radius&&(!k?cos(stepAngle(p,e)-p.angle)>.07:true)).sort(byDistance(center)).slice(0,k===4?4:15)){
    damage(v,en,Math.round(pow*[2,1.55,0,3.3,1.65,1][k]),col,k===1?4:0)
    if(k===4)fx(v,en,col,74,.38,'meteor')
   }
 }
 fx(v,center,col,radius||65,.55,k===0?'slash':k===3?'meteor':'ring',p.angle)
}
// Once a telegraph is visible it cannot turn or follow the player.
function bossMove(v,e,dt,distance){
 const {hero:p,g,w}=v
 v.boss=e
 if(e.warn){
   const w=e.warn
   w.left-=dt
   if(w.left>0)return
   const amount=15+2*e.lv
   if(w.shots.length){
     for(let a of w.shots)shot(v,e,{x:e.x+1,y:e.y},amount,'#fe6344',w.speed,true,0,a)
   }else{
     if(threatened(w,p))hurt(v,amount,e)
     v.effects.push({type:'impact',warn:w,time:.28,left:.28})
   }
   v.ctx.sound('impact')
   e.warn=null;e.sequence=(e.sequence||0)+1
   e.timer=(phase(e)===2?.91:1.24)*(g.mode===0?1.2:1)
   return
 }
 if(e.timer<=0&&distance<=397){
   e.warn=intent(e,p,g.mode)
   v.ctx.sound('warning')
   return
 }
 if(distance>118){
   const pace=(e.k===15?127:96)*(e.slow>0?.28:1)*dt
   let a=stepAngle(e,p)
   const prev={x:e.x,y:e.y}
   if(e.detour?.length){
     let at=e.detour[0]
     a=stepAngle(e,at)
     if(dist(e,at)<6)e.detour.shift()
   }
   moved(w,e,cos(a)*pace,sin(a)*pace)
   if(dist(prev,e)<pace*.3&&!e.detour?.length)e.detour=route(w,e,p,100).slice(0,6)
 }
}
function updateFoes(v,dt){
 v.boss=null

 const {hero:p,w,g}=v
 for(let e of w.foes){
  e.motion=Math.max(0,(e.motion||0)-dt)
  e.timer-=dt;e.aggro=Math.max(0,(e.aggro||0)-dt);e.slow=Math.max(0,e.slow-dt);e.flash=Math.max(0,e.flash-dt)
  const boss=e.k>=8,d=dist(p,e),ranged=[2,3,6].includes(e.k)
  if(d<=379)M.noteSighting(g,e.k)
  if(d<(boss?390:285)||e.aggro>0||e.warn){
    e.dir=p.x>e.x?1:-1
    v.combat=1.6
    if(boss){bossMove(v,e,dt,d);continue}
    const danger=80
    if(e.warn){
      e.warn.left-=dt
      if(e.warn.left<=0){
       let dmg=8+e.lv*2
       if(e.warn.shots)shot(v,e,e.warn,dmg,'#ff785d',196,true)
       else{
        if(dist(e.warn,p)<=danger)hurt(v,dmg,e)
        fx(v,e.warn,'#ff785d',danger,.33,'burst')
       }
       e.warn=null;e.timer=1.62
      }
    }else if(d>(ranged?221:danger*.73)){
      const s=Math.min(145,54+e.lv*4)*dt*(e.slow>0?.28:1)
      let a=stepAngle(e,p)
      moved(w,e,cos(a)*s,sin(a)*s)
    }else if(e.timer<=0){
      const delay=.64
      e.warn={x:ranged?p.x:e.x,y:ranged?p.y:e.y,shots:ranged,left:delay,time:delay,r:danger}
    }
  }else{
    e.warn=null
    if(dist(e,e.origin)>7){
     let a=stepAngle(e,e.origin);moved(w,e,cos(a)*34*dt,sin(a)*34*dt)
    }
  }
 }
 for(let b of v.bullets){
  b.x+=cos(b.angle)*b.speed*dt;b.y+=sin(b.angle)*b.speed*dt;b.life-=dt
  if(b.enemy){
    if(dist(b,p)<23){hurt(v,b.amount,b);b.life=0}
  }else{
    const e=nearestEnemy(v,46,b)
    if(e){damage(v,e,b.amount,b.color,b.slow);fx(v,e,b.color,52,.33);b.life=0}
  }
 }
 v.bullets=v.bullets.filter(b=>b.life>0)
}
function follow(v,dt){
 const {g,w,hero:p}=v
 // Follow actual footprints around doors and tree trunks. Space the party by
 // distance travelled, so stopping or changing frame rate cannot reorder it.
 const trail=v.trail
 if(dist(trail[0],p)>=8)trail.unshift({x:p.x,y:p.y})
 if(trail.length>40)trail.length=40
 v.friends.forEach((a,i)=>{
  const d=dist(a,p)
  a.moving=false
  a.strideTime=Math.max(0,(a.strideTime||0)-dt)
  const gap=62+i*59
  let target=trail[0],length=dist(p,target)
  for(let j=1;j<trail.length&&length<gap;j++){
    const size=dist(trail[j-1],trail[j]),amount=Math.min(1,(gap-length)/Math.max(.01,size))
    target={x:lerp(trail[j-1].x,trail[j].x,amount),y:lerp(trail[j-1].y,trail[j].y,amount)}
    length+=size
  }
  // On a walk, the animal runs to the next bend instead of following behind.
  const leading=a.type==='pet'&&v.aim===w.track&&w.track&&v.destination
  if(leading)target=v.path[Math.min(2,v.path.length-1)]||w.track
  if(leading||length>=gap-3){
    if(!leading&&(dist(target,p)<42||v.friends.slice(0,i).some(b=>dist(b,target)<35))){
      const angle=stepAngle(p,target)+(i%2?-1:1)*1.48
      target=nearest(w,{x:p.x+cos(angle)*gap,y:p.y+sin(angle)*gap})
    }
    let distance=dist(a,target)
    if(distance>365){Object.assign(a,nearest(w,target))}
    else if(distance>3.5){
      const before={x:a.x,y:a.y},an=stepAngle(a,target),step=Math.min(distance,dt*(224+distance*2))
      if(Math.abs(cos(an))>.145)a.dir=cos(an)>0?1:-1
      moved(w,a,cos(an)*step,sin(an)*step)
      const covered=dist(a,before)
      if(covered>.01){
        a.moving=true;a.strideTime=.14;a.step+=covered/15
        a.stuck=0
      }else if((a.stuck=(a.stuck||0)+dt)>.22){Object.assign(a,nearest(w,target));a.stuck=0}
    }else if(Math.abs(p.x-a.x)>8)a.dir=p.x>a.x?1:-1
  }
  if(a.type==='pet'&&g.animals[a.id].heart&&v.combat>0&&!(v.petWait>0)){
    let foe=nearestEnemy(v,362),s=spirits[a.id],ability=s[5]
    if(!foe||ability===1&&g.hp>=M.maxHP(g))return
    const level=Math.min(16,M.petLevel(g,a.id)),pow=M.power(g)
    let color=['#ffd488','#a9ffd4','#fff3b7','#b4eaff'][ability]
    v.petWait=9
    if(ability===1){
     let old=g.hp;g.hp=Math.min(M.maxHP(g),g.hp+Math.floor(M.maxHP(g)*.13)+level)
     display(v,p,'+'+(g.hp-old),color)
     fx(v,p,color,100)
    }else if(ability===2){
     v.ward=4.1;fx(v,p,color,98)
    }else if(ability===3){
     for(let e of w.foes.filter(e=>dist(e,p)<246))damage(v,e,Math.ceil(pow*.46),color,4)
     fx(v,p,color,246)
    }else shot(v,a,foe,Math.ceil(pow*(1.08+level*.021)),color,480)
    display(v,a,s[3],color,79);v.ctx.sound('good')
  }
  if(a.type==='ally'){
    a.wait-=dt
    const e=nearestEnemy(v,292)
    if(e&&a.wait<=0){
      const n=a.n
      if(n.role===1&&g.hp<M.maxHP(g)){
        const old=g.hp;g.hp=Math.min(M.maxHP(g),g.hp+9+n.grade*4)
        fx(v,p,'#a1ffd9',68);display(v,p,'+'+(g.hp-old),'#b9ffcc');a.wait=4
      }else{
        shot(v,a,e,Math.ceil(M.power(g)*(.26+.08*n.grade+(n.role===0?.17:0)+n.affinity*.0015)),['#ffb071','#75f5c3','#b2dcff','#ffe69f'][n.role],485,false,n.role===2?2:0)
        a.wait=1.65
      }
    }
  }
 })
 for(let n of w.actors){
   let t=v.t+n.offset
   let x=n.base.x+sin(t*.36)*36,y=n.base.y+cos(t*.31)*15
   n.moving=false
   if(dist(n,p)>110&&sin(t*.87)>.04&&Math.hypot(n.x-x,n.y-y)>1)stride(w,n,x-n.x,y-n.y,dt*19)
   if(dist(n,p)<100)n.dir=p.x>n.x?1:-1
   n.at={x:n.x,y:n.y}
 }
}
export function update(v,dt,input){
 const {w,g,hero:p}=v
 if(!v.running)return
 v.t+=dt;v.petWait=Math.max(0,(v.petWait||0)-dt);v.ward=Math.max(0,(v.ward||0)-dt);v.combat=Math.max(0,v.combat-dt);v.trauma=Math.max(0,v.trauma-dt)
 p.hurt=Math.max(0,p.hurt-dt);p.iframes=Math.max(0,p.iframes-dt);p.slash=Math.max(0,p.slash-dt)
 v.cd=v.cd.map(t=>Math.max(0,t-dt))
 g.play+=dt;g.time+=dt*2
 if(g.time>=1440){v.ctx.dawn();return}
 if(Math.floor(g.time/240)!==w.bucket)locateResidents(w,g)
 p.moving=false
 const manual=Math.hypot(input.x,input.y)>.08,ds=(181+(g.equip[2]>=0?12+C.equipment[g.equip[2]].tier*5:0))*dt
 if(v.hunt&&!manual&&!p.roll){
   const prey=w.foes.find(o=>o.id===v.hunt)
   if(!prey)v.hunt=0
   else if(dist(p,prey)>rangeOf(v)&&(!v.destination||dist(prey,v.destination)>51))navigate(v,prey,prey)
 }
 if(p.roll>0){
  p.roll=Math.max(0,p.roll-dt);stride(w,p,cos(p.rollDir),sin(p.rollDir),dt*607)
 }else if(manual){
  v.hunt=0;clearPath(v);stride(w,p,input.x,input.y,ds*(input.run?1.37:1)*(input.effort??1))
 }else if(v.destination){
   const obj=v.aim
   if(obj&&dist(obj.type==='enemy'?obj:obj.at||obj,p)<(obj.type==='enemy'?rangeOf(v)-3:64)){
    clearPath(v)
    if(obj.type==='enemy')strike(v)
    else {v.ctx.act(obj);return}
   }else if(obj?.type==='npc'&&dist(obj,v.destination)>53){navigate(v,obj,obj)}else if(v.path.length){
    let q=v.path[0],d=dist(p,q),ox=p.x,oy=p.y
    stride(w,p,q.x-p.x,q.y-p.y,Math.min(d,ds))
    if(d<ds+1)v.path.shift()
    else if(ox===p.x&&oy===p.y){v.path=route(w,p,v.destination);if(++v.repath>3){clearPath(v);v.hunt=0;v.ctx.notify('请绕开障碍再靠近一点')}}
   }else{
    clearPath(v)
    if(obj&&obj.type!=='enemy'&&dist(obj.at||obj,p)<115){v.ctx.act(obj);return}
   }
 }
 if(input.hit||(v.hunt&&w.foes.some(e=>e.id===v.hunt&&dist(p,e)<rangeOf(v))))strike(v)
 g.x=p.x;g.y=p.y
 if(w.foes.length||v.bullets.length)updateFoes(v,dt)
 follow(v,dt)
 v.near=nearestObject(v)
 if(w.area===4)for(let o of w.objects)if(o.type==='guardian'&&dist(o,p)<=265)M.noteSighting(g,12+o.k)
 v.effects=v.effects.filter(f=>(f.left-=dt)>0)
 v.floats=v.floats.filter(f=>(f.life-=dt)>0)
 v.camera.x=lerp(v.camera.x,p.x,1-Math.exp(-dt*12));v.camera.y=lerp(v.camera.y,p.y,1-Math.exp(-dt*12))
 if(g.hp<=0){v.running=false;v.ctx.fainted()}
}
