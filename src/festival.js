import {random,range} from './random.js'
import {season,fair,like,tick,getRewards,record} from './model.js'
import {seasonsFair,furnitureNames} from './catalog.js'

export const celebration=['缀花成环','逐帆拾彩','满篮称秋','冰灯回响']
export const fairView=k=>'fair'+k
export const ordinal=(day)=>(day-1)%7+1
export function invitation(g){
 const day=ordinal(g.day)
 const seasonId=season(g),late=day>3
 const k=seasonId*2+Number(late)
 return {k,seasonId,late,days:(late?7:3)-day,open:fair(g),done:g.fetes?.some(z=>z.day===g.day)||false}
}
export function guestList(g){
 const roster=g.npcs.filter(n=>n.id<18||g.partners.includes(n.id))
 const rng=random(g.seed+'.parade.'+g.day)
 const list=rng.shuffle(roster).sort((a,b)=>b.affinity-a.affinity)
 const star=g.spouse??list[0].id
 return [g.npcs[star],...rng.shuffle(list.filter(n=>n.id!==star))]
}
export const memories=[
 '最后一朵花刚好遮住秋千架上那道旧刻痕。原来小时候在这里量身高的，不只我一个人。',
 '花车拐过街角时，大家一下子松了手。风把花瓣送到了钟楼的窗台上。',
 '那艘红帆船从前是我的一个梦。你看，它真的顺着晚风开回来了。',
 '早上我在灯里藏了一张纸条。等鱼尾摇起来，里面那句话就会发光。',
 '小时候我总觉得，是风车转起来，才有了风。刚才看你跑过麦田，我差点又相信了。',
 '篮子深处还有两枚烤栗子。来，一人一枚，小心烫手。',
 '冰里的鹿踏出第一步时，我许了一个很短的愿。希望明年这个时候，你也在。',
 '我们最后才离开广场。走到坡顶再回头看，那棵树还在朝这边眨眼。'
]
export const blooms=[8,14,23,25]
export function newGame(g,k=season(g),late=invitation(g).late,attempt=0){
 const rng=random([g.seed,'carnival',g.day,k,Number(late),attempt].join('|'))
 const s={k,late,steps:[],hint:-1}
 if(k===0){
   const path=[rng.n(4)]
   const count=late?8:6
   for(let j=0;j<count-1;j++)path.push(rng.of(range(4).filter(x=>x!==path.at(-1)&&(j<count-2||x!==path[0]))))
   path.push(path[0])
   const tiles=range(count,i=>rng.shuffle([path[i],path[i+1]]))
   Object.assign(s,{start:path[0],tiles:rng.shuffle(tiles)})
 }else if(k===1){
   for(let attempt=0;attempt<80;attempt++){
     const cells=rng.shuffle(range(20).filter(i=>i!==17))
     s.rocks=cells.slice(0,late?5:4)
     s.flags=cells.slice(6,late?10:9)
     if(course(s)!=null)return s
   }
   s.rocks=[1,5,9,14];s.flags=[2,3,18]
 }else if(k===2){
   const count=late?4:3
   const weights=rng.shuffle([1,2,3,4,5,6,7,8,9]).slice(0,late?9:6)
   const produce=rng.shuffle([13,20,21,22,23,24,26,27,28])
   const target=rng.shuffle(weights).slice(0,count).reduce((a,b)=>a+b,0)
   Object.assign(s,{count,weights,target,produce})
 }else {
   const pattern=[]
   for(let i=0;i<(late?7:5);i++)pattern.push(rng.of(range(5).filter(k=>k!==pattern.at(-1))))
   Object.assign(s,{pattern,show:true})
 }
 return s
}
export function chain(s,steps=s.steps){
 const path=[s.start]
 for(const i of steps){
   const tile=s.tiles[i],v=path.at(-1)
   if(!tile?.includes(v))return []
   path.push(tile[0]===v?tile[1]:tile[0])
 }
 return path
}
export const adjacent=(a,b)=>Number.isInteger(b)&&b>=0&&b<20&&Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1
export const collected=s=>s.flags.filter(f=>s.steps.includes(f)).length
function course(s){
 const port=17
 const marked=s.steps.reduce((m,i)=>m|bit(i),0)
 const end=(1<<s.flags.length)-1
 function bit(i){const j=s.flags.indexOf(i);return j<0?0:1<<j}
 const q=[{pos:s.steps.at(-1)??port,marked,next:null}]
 const seen=new Set()
 for(let j=0;j<q.length;j++){
   const {pos,marked,next}=q[j],key=pos*16+marked
   if(seen.has(key))continue
   seen.add(key)
   if(pos===port&&marked===end)return next
   for(let x of [pos-5,pos+5,pos-1,pos+1])
    if(adjacent(pos,x)&&!s.rocks.includes(x))q.push({pos:x,marked:marked|bit(x),next:next??x})
 }
 return null
}
export const total=(s,steps=s.steps)=>steps.reduce((n,i)=>n+s.weights[i],0)
export function complete(s,steps=s.steps){
 if(s.k===0)return steps.length===s.tiles.length&&chain(s,steps).at(-1)===s.start
 if(s.k===1)return steps.at(-1)===17&&s.flags.every(f=>steps.includes(f))
 if(s.k===2)return steps.length===s.count&&total(s,steps)===s.target
 return steps.length===s.pattern.length&&steps.every((k,i)=>k===s.pattern[i])
}
export function clue(s){
 if(complete(s))return -1
 if(s.k===1)return course(s)??-1
 if(s.k===3)return s.pattern[s.steps.length]??-1
 const n=s.k===0?s.tiles.length:s.weights.length
 const visit=steps=>{
    if(complete(s,steps))return true
    if(s.k===2&&(steps.length>=s.count||total(s,steps)>=s.target))return false
    for(let i=0;i<n;i++){
     if(steps.includes(i))continue
     if(s.k===0&&!s.tiles[i].includes(chain(s,steps).at(-1)))continue
     if(visit([...steps,i]))return true
    }
    return false
 }
 for(let j=0;j<n;j++){
   if(s.steps.includes(j)||s.k===2&&s.steps.length>=s.count)continue
   if(s.k===0&&!s.tiles[j].includes(chain(s).at(-1)))continue
   if(visit([...s.steps,j]))return j
 }
 return -1
}
export function play(s,i){
 if(complete(s)||!Number.isInteger(i)||i<0)return false
 s.hint=-1
 const l=s.steps.length
 if(s.k===0){
   if(!s.tiles[i]?.includes(chain(s).at(-1))||s.steps.includes(i))return false
 }else if(s.k===1){
   if(s.rocks.includes(i)||!adjacent(s.steps.at(-1)??17,i))return false
 }else if(s.k===2){
   if(s.steps.includes(i)){s.steps.splice(s.steps.indexOf(i),1);return true}
   if(i>=s.weights.length||l>=s.count)return false
 }else if(s.show||s.pattern[l]!==i)return false
 s.steps.push(i)
 return true
}
export function finish(g,s,id){
 const info=invitation(g),n=g.npcs[id]
 if(!info.open||info.done||s.k!==info.seasonId||info.late!==s.late||!complete(s)||!n||id>=18&&!g.partners.includes(id))return
 const k=info.k,i=40+k
 const memory={k,day:g.day,id,pet:g.pet,look:{...g.look}}
 g.fetes=[...(g.fetes||[]).filter(z=>z.k!==k),memory]
 g.decor[i]=(g.decor[i]||0)+1
 tick(g,'fete')
 g.stats.seals=g.fetes.length
 const affinity=like(g,n,7)
 if(g.pet>=0)g.animals[g.pet].love+=4
 const prize=getRewards(g,{1:80})
 record(g,'和'+n.name+'一起度过'+seasonsFair[s.k]+'，把「'+furnitureNames[i]+'」带回小屋。')
 return {memory,prize,affinity}
}
