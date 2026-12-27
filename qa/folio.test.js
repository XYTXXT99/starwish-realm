import test from 'node:test'
import assert from 'node:assert/strict'
import {create,adopt} from '../src/model.js'
import {appearance} from '../src/people.js'
import {parse,validate} from '../src/storage.js'
import {promise} from '../src/bonds.js'
import {stories,storyClues,clueVariant,findClue,fullStory} from '../src/pet-stories.js'
test('Each pet has eight shareable clue sets with three distinct tap targets',()=>{
 assert.equal(stories.length,12)
 for(let i=0;i<12;i++){
   const seen=new Set()
   for(let k=0;k<8;k++){
     const set=storyClues(i,clueVariant(null,i,k))
     assert.equal(set.length,3)
     seen.add(set.map(c=>c[2]).join(' '))
     for(const [x,y,t,tip] of set){
       assert(t&&tip)
       assert(x>=6&&x<=95&&y>=5&&y<=93)
       for(let other of set)if(other[2]!==t)assert(Math.hypot(x-other[0],(y-other[1])*.663)>12)
     }
   }
   assert.equal(seen.size,8)
   assert.equal(clueVariant(null,i,45),0)
   assert.equal(clueVariant(null,i,1.5),0)
 }
})
test('Every clue and both existing promise branches survive reload. No duplicate rewards.',()=>{
 for(let branch=0;branch<2;branch++){
   let g=create('GLADE'+branch,'风',appearance('CT'),0,0,0)
   const tickets=g.bag[2]
   for(let id=0;id<12;id++){
     if(id)adopt(g,id)
     g.animals[id].love=16
     const choice=promise(g,id,branch)
     assert(choice)
     g=parse(JSON.stringify(g))
     const v=clueVariant(g,id)
     assert(!findClue(g,id,7))
     assert(!findClue(g,id,1.5))
     for(let j of [1,2,0]){
        assert(findClue(g,id,j))
        assert(!findClue(g,id,j))
        g=parse(JSON.stringify(g))
        assert.equal(clueVariant(g,id),v)
        assert.equal(g.animals[id].heart,branch+1)
     }
     assert(!!stories[id][g.animals[id].heart+1])
     assert(fullStory(g.animals[id].signs))
     assert.equal(g.animals[id].love,21)
     assert.equal(g.bag[2],tickets+id+1)
     assert.equal(g.stats.storyArt,id+1)
   }
   for(let bad of [-1,1.1,8,'2',true,null]){g.animals[0].signs=bad;assert(!validate(g))}
 }
})
