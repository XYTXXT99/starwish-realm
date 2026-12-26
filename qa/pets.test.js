import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/model.js'
import {appearance} from '../src/people.js'
import {parse,save,slots} from '../src/storage.js'
import {circuit,light,assist,turn,circuitReward} from '../src/clockwork.js'
import {bestFood,send,caress,pickUp,promise} from '../src/bonds.js'
import {edible} from '../src/catalog.js'
function setup(pet){return M.create('LETTERS','木棉',appearance('Hi'),0,1,pet)}
test('Every favourite can be fed, twelve bonds, no duplicate rewards, round trips',()=>{
 for(let i=0;i<12;i++){
  let g=setup(i),p=g.animals[i]
  assert(edible.includes(bestFood[i]))
  M.give(g,{[bestFood[i]]:2})
  for(let n=0;n<2;n++)assert(M.feed(g,i,bestFood[i]))
  assert.equal(p.love,14)
  for(let n=0;n<3;n++)caress(g,i,0)
  assert.equal(p.love,16)
  assert(promise(g,i,i%2))
  assert.equal(promise(g,i,0),undefined)
  assert.equal(g.bag[1],480)
  assert(!send(g,i,2));g.pet=-1
  assert(!send(g,i,2));g.visited=[0,1,2,3]
  assert(send(g,i,2));assert(!send(g,i,0))
  for(let k=0;k<3;k++){assert(!pickUp(g,i));M.nextDay(g)}
  g=parse(JSON.stringify(g));assert(g)
  assert(pickUp(g,i));assert(!pickUp(g,i));assert.equal(g.away.length,0)
  assert.equal(g.bag[2],11)
 }
})
test('Daily puzzles are connected after solving, hints finish in bounded turns',()=>{
 const g=setup(2)
 for(let i=0;i<1000;i++){
  const w=3+i%2
  const s=circuit('mill'+i,w)
  assert.notDeepEqual(s.grid,s.faces)
  s.grid.forEach((f,i)=>s.grid[i]=turn(f,i))
  while(light(s).size<w*w&&s.steps<w*w+1)assist(s)
  assert.equal(light(s).size,w*w)
  if(!i){assert(circuitReward(g,s,6));assert(!circuitReward(g,s,6))}
 }
})
test('Automatic local storage and fallback keep a playable save after a truncated write',()=>{
 const values=new Map()
 globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,s)=>values.set(k,s)}
 let g=setup(1)
 assert(save(g,2));assert(slots(2));M.nextDay(g);assert(save(g,2))
 assert.equal(slots(2).day,2)
 values.set('starwish-realm.1.2','{"broken":')
 assert.equal(slots(2).day,1)
 g.name='<img>';assert(!save(g,2))
 delete globalThis.localStorage
})
