import test from 'node:test'
import assert from 'node:assert/strict'
import {create,adopt,nextDay} from '../src/model.js'
import {appearance} from '../src/people.js'
import {scene,syncTeam,navigate,update,interactables,clickMap} from '../src/play.js'
import {walkable} from '../src/terrain.js'
import {startWalk,walkFor,stopFor,atStop,chooseWalk,finishWalk,rememberWalk,allWalks} from '../src/strolls.js'
import {excursions} from '../src/stroll-stories.js'
import {dist} from '../src/random.js'
import {mapGroups} from '../src/cartography.js'
import {validate,parse} from '../src/storage.js'
const journey=(i,id)=>create('WALK'+i,'夏风',appearance(i),0,0,id)
const fixture=g=>scene(g,{act(e){this.reached=e},notify(s){this.msg=s},sound(){}})
function follow(v,which){
 const o=v.w.track,{g,w}=v
 const why=[g.seed,g.pet,which,o.site].join('/')
 assert(walkable(w,o.x,o.y),why)
 assert(interactables(v).includes(o))
 assert(mapGroups(v).some(n=>n.e===o))
 v.ctx.reached=null
 navigate(v,o,o)
 let ran=false
 for(let j=0;j<1330&&!v.ctx.reached;j++){
  update(v,.033,{x:0,y:0})
  const pet=v.friends.find(e=>e.type==='pet')
  assert(walkable(w,pet.x,pet.y),why)
  if(pet.moving&&dist(o,pet)+20<dist(o,v.hero))ran=true
 }
 assert.equal(v.ctx.reached?.type,'stroll',why+' '+v.ctx.msg)
 assert(atStop(v))
 return ran
}
test('Each branch across changing towns has a real route; no reward before arrival or on replay',()=>{
 const endings=new Set(),stories=new Set()
 let led=0
 const worlds=Number(process.env.WALK_WORLDS)||96
 for(let i=0;i<worlds;i++){
  const pet=i%12,choice=Math.floor(i/12)%2
  const g=journey(i,pet)
  g.day=1+i%28
  g.animals[pet].nick='栗子'
  g.party=[0,1]
  const pristine=structuredClone(g)
  const path=startWalk(g,pet)
  assert.deepEqual(path,startWalk(pristine,pet))
  assert.deepEqual(g.rolls,{})
  const v=fixture(g)
  const lever=stopFor(pet,path)
  assert.equal(v.w.track.site,lever)
  assert(!finishWalk(v))
  if(follow(v,0))led++
  assert(!chooseWalk(v,5))
  assert(chooseWalk(v,choice))
  assert(!chooseWalk(v,1-choice))
  assert.notEqual(v.w.track.site,lever)
  assert(!finishWalk(v))
  const state=parse(JSON.stringify(g))
  assert(state)
  const resumed=fixture(state)
  assert.equal(resumed.w.track.site,v.w.track.site)
  if(follow(resumed,1))led++
  assert(finishWalk(resumed))
  assert.equal(state.bag[2],11)
  assert.equal(state.animals[pet].love,3)
  assert.equal(state.stats.stroll,1)
  assert.equal(state.npcs[path.friend].affinity,6)
  const done=JSON.stringify(state)
  assert(!finishWalk(resumed))
  assert(!startWalk(state,pet))
  assert.equal(JSON.stringify(state),done)
  assert(validate(state));assert(parse(done))
  assert.equal(resumed.w.track,null)
  const line=rememberWalk(state,state.npcs[path.friend])
  assert(!line.includes('$'))
  assert(line.length>10)
  assert.equal(rememberWalk(state,state.npcs[path.friend],true),line)
  assert.equal(rememberWalk(state,state.npcs[path.friend],true),'')
  assert(parse(JSON.stringify(state)))
  endings.add(line);stories.add(excursions[pet][0])
 }
 assert.equal(stories.size,12)
 assert.equal(endings.size,24)
 assert(led>worlds)
})
test('An unfinished walk follows its own companion through swaps and dawn; revisions validate',()=>{
 const g=journey(84,2)
 const v=fixture(g)
 g.partners=[18,19,20,31,32,33]
 assert(!startWalk(g,0))
 const set=new Set()
 for(let i=0;i<12;i++){
   if(i!==2)adopt(g,i)
   g.pet=i
   const step=startWalk(g,i)
   set.add(step.friend)
   syncTeam(v)
   assert.equal(v.w.track.pet,i)
   assert.equal(clickMap(v,{x:v.w.track.x,y:v.w.track.y-33}).type,'stroll')
   v.hero.x=v.w.track.x;v.hero.y=v.w.track.y
   assert(chooseWalk(v,i%2))
 }
 assert.equal(set.size,12)
 nextDay(g)
 g.pet=-1;syncTeam(v)
 assert(!v.w.track)
 for(let i=11;i>=0;i--){
   g.pet=i;syncTeam(v)
   const path=walkFor(g)
   assert.equal(path.choice,i%2)
   assert.equal(path.day,1)
   Object.assign(v.hero,{x:v.w.track.x,y:v.w.track.y})
   assert(finishWalk(v));assert.equal(path.done,2)
 }
 assert.equal(allWalks(g).length,12)
 assert(validate(g))
 for(const patch of [{start:9},{choice:2},{day:3},{friend:15},{name:'<>'},{done:0},{look:{}}]){
  const other=structuredClone(g)
  Object.assign(other.animals[2].walk,patch)
  assert(!parse(JSON.stringify(other)),JSON.stringify(patch))
 }
})
