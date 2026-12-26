import {random,range} from './random.js'
import {tick,train,getRewards,record} from './model.js'
// Each port has one bit. Every puzzle starts from a seeded spanning tree,
// guaranteeing at least one connected arrangement with no dangling ports.
export const ports=[1,2,4,8]
const dir=[[0,-1],[1,0],[0,1],[-1,0]]
export function turn(v,count=1){
 let n=count%4
 return ((v<<n)|(v>>(4-n)))&15
}
export function neighbor(i,k,width){
 const x=i%width+dir[k][0],y=Math.floor(i/width)+dir[k][1]
 return x<0||y<0||x>=width||y>=width?-1:x+y*width
}
export function circuit(seed,width=4){
 let rng=random(seed+'clockwork'),n=width*width
 let origin=rng.n(n),faces=range(n,()=>0),stack=[origin],seen=new Set(stack)
 while(stack.length){
  let i=stack.at(-1)
  const moves=range(4).filter(k=>{let j=neighbor(i,k,width);return j>=0&&!seen.has(j)})
  if(!moves.length){stack.pop();continue}
  let k=rng.of(moves),j=neighbor(i,k,width)
  faces[i]|=ports[k];faces[j]|=ports[(k+2)%4];seen.add(j);stack.push(j)
 }
 let grid=faces.map(f=>turn(f,rng.n(4)))
 if(grid.every((p,i)=>p===faces[i]))grid[faces.findIndex(f=>f!==15)]=turn(faces.find(f=>f!==15))
 return {width,origin,faces,grid,start:grid.slice(),steps:0}
}
export function light(state){
 const {width:w,origin,grid}=state
 const on=new Set([origin])
 for(const i of on)for(let k=0;k<4;k++){
   const j=neighbor(i,k,w)
   if(j>=0&&(grid[i]&ports[k])&&(grid[j]&ports[(k+2)%4]))on.add(j)
 }
 return on
}
export function assist(state){
 let lit=light(state)
 for(let n of [true,false])for(let i=0;i<state.grid.length;i++){
  if(lit.has(i)===n&&state.grid[i]!==state.faces[i]){
   state.grid[i]=state.faces[i];state.steps++
   return i
  }
 }
}
export function circuitReward(g,s,station){
 if(![2,4,6,10].includes(station)||light(s).size!==s.grid.length)return
 if(g.flags['circuit'+station]===g.day)return
 g.flags['circuit'+station]=g.day
 tick(g,'circuit');train(g,station===6?4:5,4)
 const prize={2:{1:80,18:3},4:{1:100,6:4,7:2},6:{1:160,2:1},10:{1:90,8:4,25:1}}
 const m=getRewards(g,prize[station])
 record(g,'接通了星盘上的 '+s.grid.length+' 颗星，获得 '+m)
 return m
}
