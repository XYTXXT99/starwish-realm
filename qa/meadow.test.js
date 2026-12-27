import test from 'node:test'
import assert from 'node:assert/strict'
import {give,create,nextDay,adopt} from '../src/model.js'
import {validate,parse} from '../src/storage.js'
import {appearance} from '../src/people.js'
import {bestFood,send} from '../src/bonds.js'
import {guest,invite,tea,visits,attention,arrange,toss,simulate,callToPlay,rewardCatch,member,present} from '../src/meadow.js'
function game(j=0){return create('GARDEN','风',appearance('PET'),0,1,j)}
test('Any missing pet can be befriended without wishing. Guest trust survives changes and archive round trips',()=>{
 for(let id=0;id<12;id++){
   let g=game((id+1)%12)
   const food=bestFood[id]
   assert(invite(g,id));g.bag[food]=0
   assert(!tea(g,id))
   assert(!visits(g,id))
   give(g,{[food]:attention(id)})
   for(let i=0;i<attention(id);i++){
     if(i)nextDay(g)
     assert.equal(guest(g),id)
     assert(tea(g,id));assert(!tea(g,id))
     assert.equal(visits(g,id),i+1)
     assert.equal(g.bag[food],attention(id)-i-1)
     if(!g.animals[id]){
       assert(invite(g,(id+2)%12));assert(!tea(g,(id+2)%12))
       assert(invite(g,id))
     }
     g=parse(JSON.stringify(g))
     assert(g)
   }
   assert.equal(g.animals[id].love,4)
   assert.equal(g.stats.guest,1);assert(!g.stats.draw)
 }
})
test('Each species returns every ball on both aspect ratios, even on a slow device, with daily reward limits',()=>{
 const g=game()
 for(let i=1;i<12;i++)adopt(g,i)
 for(const width of [880,1280]){
   const scene=arrange(g,width,800)
   for(let id=0;id<12;id++){
     assert(callToPlay(scene,id))
     for(let x of [0,width,width/2]){
       assert(toss(scene,x,-5));assert(!toss(scene))
       assert(!callToPlay(scene,1))
       let caught
       for(let i=0;i<400&&caught===undefined;i++)caught=simulate(scene,.05,i%2===0)
       assert.equal(caught,id)
       const q=member(scene,id)
       assert.equal(q.x,q.home.x)
       assert.equal(q.y,q.home.y)
       assert(rewardCatch(g,caught))
       assert.equal(g.animals[id].love,3)
     }
   }
 }
 assert.equal(g.bag[1],360);assert.equal(g.stats.fetch,12);assert(validate(g))
 nextDay(g);rewardCatch(g,6);assert.equal(g.bag[1],400)
 assert.equal(g.animals[6].love,6)
 g.visited.push(1);send(g,6,0)
 assert(!present(g).includes(6));assert(!rewardCatch(g,6))
})
test('Invalid garden data is rejected and old saves migrate',()=>{
 const g=game();delete g.garden
 let saved=parse(JSON.stringify(g))
 assert.deepEqual(saved.garden,{guest:-1,visits:{}})
 for(let state of [{guest:12,visits:{}},{guest:1,visits:{1:7}},{guest:-2},null]){
    saved.garden=state;assert(!validate(saved))
 }
})

test('Sleeping companions stay in place until woken and still play fetch at night',()=>{
 const g=game()
 for(let i=1;i<12;i++)adopt(g,i)
 g.time=1190
 const s=arrange(g)
 for(let n=0;n<300;n++)simulate(s,.05)
 for(let q of s.actors)if(q.id!==s.focus){
   assert.equal(q.roam,0);assert.equal(q.x,q.home.x)
 }
 assert(callToPlay(s,5));assert(toss(s,690,720))
 let caught
 for(let n=0;n<300&&caught==null;n++)caught=simulate(s,.05)
 assert.equal(caught,5)
})
