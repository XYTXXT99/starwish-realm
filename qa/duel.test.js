import test from 'node:test'
import assert from 'node:assert/strict'
import {intent,patterns,threatened,inside} from '../src/duel.js'
import {appearance} from '../src/people.js'
import {scene,update,skillMove} from '../src/play.js'
import {create,maxHP} from '../src/model.js'
import {challenge,grant} from '../src/sky.js'
import {walkable} from '../src/terrain.js'
import {validate} from '../src/storage.js'

const idle={x:0,y:0,hit:false,run:false}
const ctx={sound(){},notify(){},fainted(){assert.fail('party fainted')},dawn(){assert.fail('too slow')}}
function setup(seed='DUEL',mode=1){
 const g=create(seed,'明',appearance(seed),0,mode)
 g.level=12;g.story=6;g.ending=true;g.choices=Object.fromEntries(g.flavor.event.map(i=>[i,0]))
 g.hp=maxHP(g)
 return g
}
test('All eight leaders have a signature, a faster second stage and a grounded hit area',()=>{
 const seq=patterns.map(a=>a.map(b=>b[0]).join(','))
 assert.equal(new Set(seq).size,8)
 for(let k=8;k<16;k++)for(let i=0;i<3;i++){
   let e={k,x:5,y:15,hp:100,max:100,sequence:i}
   const hero={x:5,y:141}
   const attack=intent(e,hero)
   const old=structuredClone(attack)
   const late=intent({...e,hp:50},hero)
   assert(late.time<attack.time)
   assert.equal(attack.name,late.name)
   assert(intent(e,hero,0).time>attack.time)
   if(attack.shots.length){
     assert(late.shots.length>attack.shots.length)
     assert(!threatened(attack,hero))
     assert(attack.shots.every(Number.isFinite))
   }else{
     assert(threatened(attack,hero))
     assert(!threatened(attack,{x:700,y:760}))
   }
   if(attack.key==='nova'){
     assert(!threatened(attack,e))
     assert(threatened(attack,{x:5,y:277}))
     assert(!threatened(attack,{x:5,y:278}))
   }
   if(attack.key==='lance'){
     assert(inside(attack.zones[0],{x:58,y:140}))
     assert(!inside(attack.zones[0],{x:60,y:140}))
     assert(!inside(attack.zones[0],{x:5,y:-36}))
   }
   hero.x=400;e.hp=0;e.x=416
   assert.deepEqual(attack,old,'A locked telegraph never changes with target or health')
 }
})
test('Player receives one hit across intersecting zones, a well-timed dodge prevents all damage',()=>{
 for(let dodge of [false,true]){
   const g=setup()
   const v=scene(g,ctx,4)
   const o=v.w.objects.find(o=>o.type==='guardian'&&o.k===3)
   Object.assign(v.hero,o.at)
   assert(challenge(v,3))
   const e=v.w.foes[0],hp=g.hp
   e.timer=0;v.hero.iframes=0
   update(v,.02,idle)
   assert.equal(e.warn.key,'cross')
   assert(threatened(e.warn,v.hero))
   while(e.warn.left>.08)update(v,.02,idle)
   if(dodge)skillMove(v,3,{x:0,y:1})
   while(e.warn)update(v,.02,idle)
   assert.equal(g.hp,dodge?hp:hp-15-e.lv*2)
 }
})
test('Every sky duel can be finished on story difficulty with starting weapons and grants a single light',()=>{
 for(let id=0;id<4;id++){
   let g=setup('STORY'+id,0)
   const v=scene(g,ctx,4)
   const o=v.w.objects.find(o=>o.type==='guardian'&&o.k===id)
   Object.assign(v.hero,o.at)
   assert(challenge(v,id))
   for(let tick=0;tick<900&&v.victory==null;tick++){
     if(tick%90===0)skillMove(v,1,idle)
     update(v,.025,{...idle,hit:true})
     assert(walkable(v.w,v.hero.x,v.hero.y))
   }
   assert.equal(v.victory,id)
   assert(grant(g,id,true))
   assert(!grant(g,id,true))
   assert.equal(g.stats.runes,1)
   assert(!g.stats.kill)
   assert(validate(g))
 }
})
