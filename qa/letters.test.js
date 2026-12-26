import test from 'node:test'
import assert from 'node:assert/strict'
import {careers,secrets,rambles} from '../src/vignettes.js'
import {create,adopt,draw,give,nextDay,power} from '../src/model.js'
import {appearance,jobs} from '../src/people.js'
import {travelWith,optionsFor,occasion,readLetter,past,unread} from '../src/letters.js'
import {validate,parse} from '../src/storage.js'
function home(){return create('MARINA','维港',appearance('sample'))}
test('All 34 professions, 12 secrets and eight walks have two written choices',()=>{
 for(const job of jobs)assert.equal(careers[job].length,7)
 const g=home()
 for(const n of g.npcs){
    const scene=occasion(n,{chapter:0,k:-1,choice:1})
    assert(scene.story.length&&scene.answers.length===2&&scene.letter)
    for(let k=0;k<rambles.length;k++)for(let choice of [0,1])assert(occasion(n,{chapter:-1,k,choice}).letter)
 }
 for(let secret=0;secret<secrets.length;secret++){
  for(let mask=0;mask<8;mask++){
    const g=home(),n=g.npcs[0]
    n.secret=secret;g.party=[0]
    assert(!travelWith(g,n,optionsFor(g,n)[0],0))
    n.affinity=80
    const initial=power(g)
    for(let chapter=0;chapter<3;chapter++){
      const event=optionsFor(g,n)[0],choice=mask>>chapter&1
      assert.equal(event.chapter,chapter)
      const m=occasion(n,event)
      if(chapter===2)assert(m.story.startsWith(occasion(n,n.pages[1]).letter))
      const result=travelWith(g,n,event,choice)
      assert(result)
      assert(!travelWith(g,n,event,choice))
      assert(!readLetter(g,n,chapter))
      assert(!unread(g))
      assert.equal(n.pages.length,chapter+1)
      assert.equal(n.pages[chapter].look.face,g.look.face)
      assert(occasion(n,result.entry).letter.length)
      nextDay(g);assert.equal(unread(g),1)
      assert(readLetter(g,n,chapter));assert(!readLetter(g,n,chapter))
    }
    assert.equal(n.pages[2].choice===0,power(g)>initial)
    assert.equal(optionsFor(g,n).length,2)
    assert(parse(JSON.stringify(g)))
  }
 }
})
test('The full cast keeps every letter and five recent outings, including after export',()=>{
 const g=home()
 for(let i=18;i<34;i++)g.partners.push(i)
 for(const n of g.npcs)n.affinity=80
 for(let day=0;day<10;day++){
  for(const n of g.npcs){
    const entry=optionsFor(g,n)[0]
    assert(travelWith(g,n,entry,n.id%2))
  }
  g.notices=[];g.dayMail=[];nextDay(g)
 }
 assert.equal(unread(g),102)
 for(let n of g.npcs)assert.equal(past(g,n).length,8)
 assert(validate(g))
 const text=JSON.stringify(g)
 assert(text.length<180000)
 assert.deepEqual(parse(text),g)
})
