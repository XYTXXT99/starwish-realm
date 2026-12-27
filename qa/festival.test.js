import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newGame,play,clue,finish,guestList,complete,invitation,adjacent,chain} from '../src/festival.js'
import {create,nextDay} from '../src/model.js'
import {appearance} from '../src/people.js'
import {validate,parse} from '../src/storage.js'
const world=()=>create('FEST','晴',appearance('IVY'),2,0,2)
const solved=s=>{
 let count=0
 s.show=false
 while(!complete(s)){
   const v=clue(s)
   assert(v>=0)
   assert(play(s,v))
   assert(++count<55)
 }
 assert.equal(clue(s),-1)
 return s
}
test('every seeded festival is completable with reversible moves and consistent hints',()=>{
 for(let id=0;id<130;id++){
   const g={day:id+1,seed:'F'+id}
   for(let k=0;k<4;k++)for(let late of [true,false]){
     const s=newGame(g,k,late)
     assert.deepEqual(newGame(g,k,late),s)
     assert(!play(s,-1));assert(!play(s,81))
     solved(s)
     if(!k)assert.equal(chain(s)[0],chain(s).at(-1))
     if(k===1)assert.equal(s.steps.at(-1),17)
     s.steps.pop()
     solved(s)
   }
 }
 assert(!adjacent(4,5))
})
test('eight unique calendar events retain photos, avoid duplicate prizes and repeat next year',()=>{
 let g=world()
 assert.equal(invitation(g).days,2)
 assert.equal(finish(g,solved(newGame(g)),1),undefined)
 g.spouse=0
 const expected=[3,7,10,14,17,21,24,28,31]
 for(let day of expected){
  while(g.day<day)nextDay(g)
  assert(invitation(g).open)
  const s=solved(newGame(g)),k=invitation(g).k
  assert.equal(guestList(g)[0].id,0)
  const love=g.animals[g.pet].love
  const entry=finish(g,s,0)
  assert.equal(entry.memory.k,k)
  assert.equal(g.animals[g.pet].love,love+4)
  assert.equal(finish(g,s,1),undefined)
  assert.equal(g.decor[40+k],day>28?2:1)
  assert(invitation(g).done);assert(validate(g))
  g=parse(JSON.stringify(g))
 }
 assert.equal(g.fetes.length,8)
 assert.equal(g.stats.fete,9)
 assert.equal(g.stats.seals,8)
 assert.equal(Math.min(...g.fetes.map(e=>e.day)),7)
 assert.equal(g.fetes.at(-1).day,31)
 g.fetes[0].day=1;assert(!validate(g))
})
test('old saves and a pet on expedition can celebrate',()=>{
 let g=world()
 delete g.fetes
 g=parse(JSON.stringify(g))
 assert.deepEqual(g.fetes,[])
 g.day=3;g.pet=-1
 assert.equal(finish(g,solved(newGame(g)),19),undefined)
 assert.equal(finish(g,solved(newGame(g)),3).memory.pet,-1)
 assert(validate(g))
})
