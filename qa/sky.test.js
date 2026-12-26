import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {buildWorld,walkable,route} from '../src/terrain.js'
import {dist} from '../src/random.js'
import {appearance} from '../src/people.js'
import {scene,navigate,update,interactables} from '../src/play.js'
import {grant,kindle,countLights,flipBoard,flip,challenge} from '../src/sky.js'
import {validate,parse} from '../src/storage.js'

function cleared(seed='SKY17'){
 const g=M.create(seed,'陶陶',appearance(seed))
 g.ending=true;g.story=6;g.choices=Object.fromEntries(g.flavor.event.map(i=>[i,1]))
 return g
}
const input={x:0,y:0,hit:false}
test('All four bridges, their guardians, and the return route work across seeds',()=>{
 const seen=new Set()
 const count=Number(process.env.WORLDS||80)
 for(let i=0;i<count;i++){
  const g=cleared('B'+i)
  const w=buildWorld(g,4)
  const targets=w.objects.filter(o=>o.label)
  const keepers=targets.filter(o=>o.type==='guardian')
  assert.equal(new Set(keepers.map(o=>o.k)).size,4)
  seen.add(keepers.map(o=>o.k).join(''))
  for(const obj of targets){
    const path=route(w,w.start,obj.at,32)
    assert(path.length&&dist(path.at(-1),obj.at)<46,g.seed+' '+obj.label)
    assert(path.every(pt=>walkable(w,pt.x,pt.y)))
    const home=route(w,path.at(-1),w.start)
    assert.deepEqual(home.at(-1),w.start)
  }
  if(i%4===0){
   const reached=[]
   let v=scene(g,{act:o=>reached.push(o.label),notify:m=>assert.fail(m),sound(){}},4)
   for(const obj of v.w.objects.filter(o=>o.type==='guardian'||o.type==='beacon')){
    navigate(v,obj,obj)
    for(let tick=0;tick<500&&v.destination;tick++)update(v,.05,input)
    assert.equal(reached.at(-1),obj.label,g.seed)
   }
  }
 }
 if(count>=60)assert(seen.size>=20)
})
test('Old saves acquire empty islands, completion requires all lights and can pay out only once',()=>{
 const g=cleared()
 delete g.sky
 assert.deepEqual(parse(JSON.stringify(g)).sky,M.newSky())
 g.sky=M.newSky()
 assert.equal(grant(g,1),undefined)
 g.area=4;g.visited.push(4)
 const tickets=g.bag[2]
 assert.equal(grant(g,0),undefined)
 assert.equal(grant(g,2),undefined)
 g.sky.fish=3
 M.give(g,{31:2,32:2,37:2})
 for(let i=0;i<4;i++){
   assert(!kindle(g,0))
   assert(grant(g,i))
   assert(!grant(g,i,true))
   assert(validate(g))
 }
 assert.equal(countLights(g),4)
 assert.equal(g.bag[31],1)
 const power=M.power(g),price=M.price(g,31)
 assert(kindle(g,1))
 assert(M.power(g)>power)
 assert(kindle(g,2))
 assert(M.price(g,31)>price)
 assert.equal(M.power(g),power)
 assert(kindle(g,0))
 assert(!kindle(g,0))
 assert.equal(g.bag[2],tickets+18)
 M.nextDay(g)
 assert.equal(g.bag[2],tickets+19)
 assert(parse(JSON.stringify(g)))
})
test('Twelve cards use six unique illustrations, and matching one with itself never counts',()=>{
 for(let seed=0;seed<150;seed++){
  const g=cleared('P'+seed),b=flipBoard(g)
  assert.deepEqual(b,flipBoard(g))
  const all=Array.from(new Set(b.deck))
  assert.equal(all.length,6)
  for(let [j,c] of all.entries()){
   assert.equal(flip(b,b.deck.indexOf(c)),'open')
   assert.equal(flip(b,b.deck.indexOf(c)),undefined)
   assert.equal(flip(b,b.deck.lastIndexOf(c)),j===5?'done':'pair')
  }
  assert.equal(b.moves,6)
 }
})
test('A guardian switches from a peaceful conversation to one fight; dismissing leaves no reward',()=>{
 const g=cleared()
 const ctx={sound(){},notify(){}}
 let v=scene(g,ctx,4)
 for(let i=0;i<4;i++){
   assert(challenge(v,i));assert(!challenge(v,(i+1)%4))
   assert(!interactables(v).some(o=>o.type==='guardian'&&o.k===i))
   v=scene(g,ctx,4)
   assert.equal(countLights(g),i)
   assert(grant(g,i,true))
   assert(!challenge(v,i))
 }
 assert(validate(g))
})
