import {random,range,dist} from './random.js'
import {buildings} from './catalog.js'
import {like,tick,record,getRewards,petName} from './model.js'
import {nearest,walkable} from './terrain.js'
import {excursions,spoken} from './stroll-stories.js'
export const stops=[...buildings,'祈福井','星愿喷泉','木桥','晨露农田']
export const walkFor=(g,id=g.pet)=>g.animals[id]?.walk
export const stopFor=(id,w)=>w.choice<0?w.start:excursions[id][2][w.choice][0]
export const allWalks=g=>Object.entries(g.animals).filter(([,p])=>p.walk?.done).map(([key,p])=>({id:+key,...p.walk})).sort((a,b)=>b.done-a.done)
export function startWalk(g,id){
 const pet=g.animals[id]
 if(!pet||g.pet!==id||g.away.some(x=>x.id===id)||pet.walk?.done)return
 if(pet.walk)return pet.walk
 const rng=random(g.seed+'.stroll.'+id+'.'+g.day)
 const used=new Set(Object.values(g.animals).flatMap(p=>p.walk?[p.walk.friend]:[]))
 const people=[...range(11),...g.partners]
 const newFaces=people.filter(i=>!used.has(i))
 const prefer=newFaces.filter(i=>g.party.includes(i)||i===g.spouse||g.npcs[i].affinity>0)
 const friend=rng.of(prefer.length&&rng()<.58?prefer:newFaces.length?newFaces:people)
 const branches=excursions[id][2]
 const start=rng.of([...range(9),10,11].filter(k=>!branches.some(b=>b[0]===k)))
 return pet.walk={start,friend,day:g.day,choice:-1}
}
function landmark(w,k){
 if(k===12)return w.objects.find(e=>e.type==='well')
 if(k===13)return w.objects.find(e=>e.type==='story')
 if(k===14)return w.objects.find(e=>e.type==='fish'&&e.x===w.bridge)
 if(k===15)return w.objects.find(e=>e.type==='farm'&&e.index===5)
 return w.objects.find(e=>e.type==='building'&&e.num===k)
}
// Pick a reachable place on the approach to the landmark, beyond the
// interaction radius of the door, farm, fishing spot or nearby reward.
function spot(w,o){
 const anchor=o.at||o
 const candidates=w.objects.filter(x=>x.label&&dist(anchor,x)<460)
 let best=nearest(w,anchor),cost=Infinity
 for(let radius=112;radius<=256;radius+=24){
   for(let j=0;j<18;j++){
     const x=anchor.x+Math.cos(Math.PI*j/9)*radius
     const y=anchor.y+Math.sin(Math.PI*j/9)*radius
     if(!walkable(w,x,y))continue
     const p={x,y}
     const clearance=Math.min(...candidates.map(e=>dist(e.at||e,p)))
     const score=radius+Math.max(0,107-clearance)*8+(y<anchor.y-40?90:0)
     if(score<cost){cost=score;best=p}
   }
 }
 return best
}
export function syncWalk(v){
 const {w,g}=v,id=g.pet,walk=walkFor(g)
 if(w.area!==0||!walk||walk.done){w.track=null;return}
 const site=stopFor(id,walk)
 if(w.track?.pet===id&&w.track.site===site)return w.track
 const point=spot(w,landmark(w,site))
 return w.track={...point,type:'stroll',width:74,site,pet:id,label:'散步 · '+stops[site]}
}
export function atStop(v){
 const {g,w}=v,track=w.track,walk=walkFor(g)
 return w.area===0&&!!track&&track.pet===g.pet&&!!walk&&!walk.done&&track.site===stopFor(g.pet,walk)&&dist(track,v.hero)<118
}
export function chooseWalk(v,j){
 if(!atStop(v)||![0,1].includes(j))return false
 const walk=walkFor(v.g)
 if(walk.choice!==-1)return false
 walk.choice=j
 syncWalk(v)
 return true
}
export function finishWalk(v){
 if(!atStop(v))return
 const {g}=v,id=g.pet,pet=g.animals[id],w=pet.walk
 if(w.choice<0)return
 const [title,,paths]=excursions[id],path=paths[w.choice],n=g.npcs[w.friend]
 w.done=g.day
 w.look={...g.look}
 w.name=petName(g,id)
 if(!n.last){n.last=g.day;n.spoke=0;tick(g,'meet')}
 const grew=like(g,n,6)
 pet.love+=3
 tick(g,'stroll')
 const gifts=getRewards(g,{2:1,[path[2]]:1})
 record(g,'与'+n.name+'、'+w.name+'散步 · '+title+'。'+path[1]+'。')
 syncWalk(v)
 return [grew?n.name+'好感 +'+grew:'',w.name+'亲密度 +3',gifts].filter(Boolean).join('　')
}
export function rememberWalk(g,n,greeting=false){
 const own=allWalks(g).filter(w=>w.friend===n.id)
 if(!own.length)return ''
 const w=greeting?own.find(e=>!e.mentioned):own[Math.floor((n.spoke||0)/5)%own.length]
 if(w&&greeting)g.animals[w.id].walk.mentioned=true
 return w?spoken(excursions[w.id][2][w.choice][4],w.name):''
}
