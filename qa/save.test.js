import assert from 'node:assert/strict'
import test from 'node:test'
import * as M from '../src/model.js'
import {appearance} from '../src/people.js'
import {save,parse,slots,revision,validate,recovered,loadConfig} from '../src/storage.js'
function fresh(){return M.create('PINE','风铃',appearance('pine'))}
function storage(){
 const data=new Map()
 globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
 return data
}
test('Earlier pages and repeated saves cannot replace newer progress or its backup',()=>{
 const map=storage()
 const g=fresh()
 assert(save(g,0,null))
 const prior=revision(0),copy=slots(0)
 M.nextDay(g)
 assert(save(g,0,prior))
 assert(save(g,0,revision(0)))
 assert.equal(save(copy,0,prior),'changed')
 assert.equal(slots(0).day,2)
 assert(save(copy,1,null))
 assert.equal(slots(1).day,1)
 map.set('starwish-realm.1.0','{}')
 assert(recovered(0))
 assert.equal(slots(0).day,1)
 assert(save(slots(0),0,revision(0)))
 assert(!recovered(0))
 delete globalThis.localStorage
})
test('Import rejects malformed snapshots without overwriting good progress',()=>{
 const map=storage(),g=fresh()
 assert(save(g,0))
 const original=revision(0)
 const edits=[
  o=>o.bag[50]=1,o=>o.gear=[3],o=>o.equip[0]=3,o=>o.choices[0]=3,o=>o.plot[3]={i:7,when:2},
  o=>o.flavor.rule='3',o=>o.flavor.event[0]=5,o=>o.wishes=[{id:11,pool:0}],o=>o.pity[1][0]=10,
  o=>o.look.male=1-o.look.male,o=>o.party=[2,2],o=>o.store={i:6,n:-2},o=>o.animals[1].heart='no',
  o=>o.away=[{id:1,where:10,start:1,end:1}],o=>o.orders=[{id:0,k:33,num:1,prize:{1:-5}}],
  o=>o.name='<img>',o=>o.npcs[3].grade=88,o=>o.room.push({x:0,y:0,i:3}),o=>o.flags=[-1],o=>o.ending=true
 ]
 for(let edit of edits){
  const o=structuredClone(g)
  edit(o)
  assert.equal(parse(JSON.stringify(o)),null,edit.toString())
  assert(!save(o,0))
  assert.equal(revision(0),original)
 }
 map.set('starwish-realm.1.settings',JSON.stringify({music:44,zoom:-7,low:true}))
 assert.equal(loadConfig().zoom,1)
 assert.equal(loadConfig().low,true)
 delete globalThis.localStorage
})
test('Ordinary play still round-trips through the archive across a year',()=>{
 let g=fresh()
 for(let i=1;i<=46;i++){
  M.give(g,{2:10,12:8,0:400,7:3})
  M.draw(g,i%2,10)
  if(g.plot[0])M.reap(g,0)
  M.plant(g,0,12);M.talk(g,g.npcs[3]);M.gift(g,g.npcs[3],12)
  assert(M.storeGoods(g,12,2))
  const o=M.request(g,i%17)
  o.accepted=true;g.orders.push(o)
  assert(validate(g),'day '+i)
  M.give(g,{[o.k]:o.num});M.complete(g,o.id)
  M.nextDay(g)
  g.dayMail.length=0;g.notices.length=0
  g=parse(JSON.stringify(g))
  assert(g)
 }
 assert.equal(g.day,47)
})
