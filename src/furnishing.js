import {tick,petName,record,getRewards} from './model.js'
import {routeFor} from './bonds.js'
import {range} from './random.js'

export const floorNames=['晨光木屋','蔷薇花房','月下书阁','白雪山居']
export const roomArt=['cottage','veranda','library','frosthome']
export function stock(g,i){
 return (g.decor[i]||0)-g.room.filter(p=>p.i===i).length
}
export const space=(g,x,y)=>g.room.find(f=>f.x===x&&f.y===y)
function snapshot(g){
 return {room:g.room.map(o=>({...o})),floor:g.floor}
}
const state=d=>{
 d.x=d.y=d.hold=d.move=null
}
function push(d,where,value){
 const records=d[where]??=[]
 records.push(value)
 if(records.length>36)records.shift()
}
export function history(g,d,redo=false){
 const old=d[redo?'redo':'undo']?.pop()
 if(!old)return false
 push(d,redo?'undo':'redo',snapshot(g))
 g.room=old.room;g.floor=old.floor
 state(d);return true
}
function commit(g,d){
 push(d,'undo',snapshot(g))
 d.redo=[]
}
export function chooseSpace(g,d,x,y){
 if(!Number.isInteger(x)||x<0||x>=6||!Number.isInteger(y)||y<0||y>=4)return false
 const target=space(g,x,y)
 if(d.hold==null){
   if(d.x===x&&d.y===y)state(d)
   else{d.x=x;d.y=y}
   return 'select'
 }
 if(d.move){
   const moving=space(g,d.move.x,d.move.y)
   if(!moving||moving.i!==d.hold)return false
   if(moving!==target){
     commit(g,d)
     if(target){target.x=moving.x;target.y=moving.y}
     moving.x=x;moving.y=y
   }
 }else{
   if(target||stock(g,d.hold)<=0)return false
   commit(g,d)
   g.room.push({x,y,i:d.hold})
   tick(g,'place')
 }
 state(d)
 d.x=x;d.y=y
 return 'placed'
}
export function putAway(g,d){
 const p=space(g,d.x,d.y)
 if(!p)return false
 commit(g,d)
 g.room.splice(g.room.indexOf(p),1)
 state(d);return true
}
export function switchRoom(g,d){
 commit(g,d)
 g.floor=(g.floor+1)%4
 state(d)
}
export function occupants(g){
 const empty=range(24).filter(i=>!space(g,i%6,Math.floor(i/6)))
 const people={}
 function place(who,near){
   if(!empty.length)return
   const x=near%6,y=Math.floor(near/6)
   const at=p=>Math.hypot(p%6-x,Math.floor(p/6)-y)
   empty.sort((a,b)=>at(a)-at(b))
   people[empty.shift()]=who
 }
 place({type:'hero',name:g.name,look:g.look},14)
 if(g.spouse!=null){
   const n=g.npcs[g.spouse]
   place({type:'spouse',name:n.name,id:n.id,look:n.look},15)
 }
 const id=g.pet>=0?g.pet:Object.keys(g.animals).map(Number).find(i=>!routeFor(g,i))
 if(id!=null)place({type:'pet',name:petName(g,id),id},19)
 return people
}
export function comfort(g){
 return new Set(g.room.map(o=>o.i)).size
}
export function restAtHome(g){
 const n=comfort(g)
 if(n<6||g.flags.homeTea===g.day)return
 const prize={0:25+5*n,1:Math.min(90,4*n)}
 if(n>=15)prize[2]=1
 g.flags.homeTea=g.day
 const who=g.spouse!=null?g.npcs[g.spouse].name+'把最甜的那一块留给了你。':g.pet>=0?petName(g,g.pet)+'趴在脚边，等你掰下一小块点心。':'屋里只听得见茶水落进杯子的声音。'
 const result=who+' 获得 '+getRewards(g,prize)+'。'
 record(g,'小屋茶会 · '+result)
 return result
}
