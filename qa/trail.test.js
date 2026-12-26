import assert from 'node:assert/strict'
import test from 'node:test'
import {create,forage} from '../src/model.js'
import {appearance} from '../src/people.js'
import {buildWorld,walkable} from '../src/terrain.js'
import {scene,navigate,update} from '../src/play.js'
import {dist} from '../src/random.js'
import {cells} from '../src/cells.js'
test('A change to town decorations never resurrects or relocates a reward',()=>{
 for(let i=0;i<15;i++){
   const g=create('W'+i,'星',appearance(i)), world=buildWorld(g)
   const goods=w=>w.objects.filter(o=>['pick','chest','event'].includes(o.type)).map(o=>[o.id,o.x,o.y,o.goods])
   const first=world.objects.find(o=>o.type==='chest')
   assert(forage(g,first))
   for(let j=0;j<3;j++){
     g.choices={0:j,1:j,2:0,3:2}
     const next=buildWorld(g)
     assert.deepEqual(goods(next),goods(world).filter(row=>row[0]!==first.id))
   }
 }
})
test('Twelve pets have complete, distinct gait frames within sheet bounds',()=>{
 const all=[]
 for(let i=0;i<4;i++){
  let group=cells['gait'+i]
  assert.equal(group.length,12)
  for(let [x,y,w,h] of group){
   assert(x>=0&&y>=0&&w>70&&h>60&&x+w<=768&&y+h<=512)
   all.push([i,x,y].join('.'))
  }
 }
 assert.equal(new Set(all).size,48)
})
test('Two allies and each pet can follow an automatic route around obstacles',()=>{
 for(let i=0;i<12;i++){
   const g=create('FEET'+i,'芽',appearance(i),0,1,i)
   g.party=[0,1]
   const v=scene(g,{notify:()=>{},sound:()=>{}})
   const goal=v.w.objects.find(o=>o.type==='building'&&o.num===6).at
   navigate(v,goal)
   let active=false
   for(let j=0;j<1050;j++){
     update(v,.025,{x:0,y:0})
     for(let person of v.friends){
       assert(walkable(v.w,person.x,person.y))
       assert(dist(person,v.hero)<400)
       if(person.type==='pet'&&person.strideTime>0)active=true
     }
   }
   assert(active)
   assert(dist(v.hero,goal)<60)
   assert(v.friends.every(e=>!e.strideTime))
 }
})
test('Spawning never places a second beast on a boss or on another beast',()=>{
 for(let i=0;i<30;i++){
  const g=create('ZONE'+i,'青',appearance(i))
  for(let area=1;area<4;area++){
    const w=buildWorld(g,area)
    for(let n=1;n<w.foes.length;n++)for(let j=0;j<n;j++)assert(dist(w.foes[n],w.foes[j])>90)
  }
 }
})
