import test from 'node:test'
import assert from 'node:assert/strict'
import {create,draw,nextDay,reap,give,talk,complete,request,storyDecision,plant,win,forage,claim,catchFish,make,adopt,feed,forge,trade,weather} from '../src/model.js'
import {buildWorld,walkable,route} from '../src/terrain.js'
import {appearance,citizens} from '../src/people.js'
import {dist,range} from '../src/random.js'
function newGame(key='OCEAN'){return create(key,'青岚',appearance(key))}
test('deterministic worlds, separated streams and residents',()=>{
 let a=newGame(),b=newGame()
 assert.deepEqual(a,b)
 draw(a,0,10)
 for(let i=0;i<10;i++){assert.equal(weather(a),weather(b));nextDay(a);nextDay(b)}
 assert.notDeepEqual(a.npcs,newGame('SAND').npcs)
 for(let i=0;i<500;i++){
   const w=newGame('C'+i)
   assert.equal(new Set(w.npcs.map(n=>n.name)).size,w.npcs.length)
   assert.equal(new Set([w.look,...w.npcs.map(n=>n.look)].map(o=>o.face)).size,w.npcs.length+1)
 }
})
test('pity thresholds and currency conservation',()=>{
 let g=newGame()
 assert.equal(draw(g,0,10).length,10)
 assert.equal(g.bag[2],0)
 assert.equal(g.bag[1],320)
 assert.equal(draw(g,0,10),undefined)
 give(g,{2:5000})
 for(let pool of [1,0]){
  for(let i=0;i<250;i++){
    for(let item of draw(g,pool,10))assert([0,1,2,3].includes(item.grade))
    g.pity[pool].forEach((v,j)=>assert(v<[10,50,100][j]))
  }
 }
 assert.equal(g.bag[2],0)
 assert.equal(g.wishes.length,150)
 assert(g.bag[3]>0)
})
test('all generated landmarks have a reachable interaction position',()=>{
 const count=+(process.env.WORLDS||24)
 let seen=new Set()
 for(let i=0;i<count;i++){
  let g=newGame('R'+i)
  for(let a=0;a<4;a++){
    let w=buildWorld(g,a)
    assert(walkable(w,w.start.x,w.start.y))
    for(let e of [...w.objects.filter(o=>o.label),...w.actors,...w.foes]){
      const p=e.at||e
      assert(walkable(w,p.x,p.y)&&dist(p,e)<140,[g.seed,a,e.type,e.label,e.x,e.y,p.x,p.y].join(' '))
    }
    let spot=w.objects.find(o=>o.type==='gate')
    let plan=route(w,w.start,spot.at)
    assert(plan.every(p=>walkable(w,p.x,p.y))&&dist(plan.at(-1),spot.at)<50)
    seen.add(w.objects.find(o=>o.type==='chest').x)
  }
 }
 assert.equal(seen.size,count*4)
})
test('six arcs, repeatable life, inventory, quests and crafting',()=>{
 for(let n=0;n<3;n++){
   let g=newGame('STORY'+n)
   let npc=g.npcs[1]
   talk(g,npc);const health=npc.affinity
   talk(g,npc);assert.equal(npc.affinity,health)
   let o=request(g,npc.id);give(g,{[o.k]:o.num})
   assert(complete(g,o.id));assert(!complete(g,o.id))
   assert(reap(g,0));assert(plant(g,0,12));assert(!reap(g,0));nextDay(g);assert(reap(g,0))
   assert(make(g,15));assert(forge(g,4))
   assert(trade(g,15,1,false))
   let w=buildWorld(g,1);assert(win(g,w.foes[0]));assert(!win(g,w.foes[0]))
   let e=w.objects.find(o=>o.type==='chest');assert(forage(g,e));assert(!forage(g,e))
   for(let i=0;i<7;i++)assert(catchFish(g,true))
   assert(claim(g,0));assert(!claim(g,0))
   for(let i=0;i<40;i++)g.bag[i]=999
   for(let k of ['kill','harvest','meet','fish','boss','quest','friend','chest','craft'])g.stats[k]=60
   for(let i=0;i<6;i++)assert(storyDecision(g,n))
   assert(g.ending&&g.story===6)
   assert(!storyDecision(g,n));assert.deepEqual(JSON.parse(JSON.stringify(g)),g)
 }
})
