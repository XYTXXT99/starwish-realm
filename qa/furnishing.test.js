import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create} from '../src/model.js'
import {appearance} from '../src/people.js'
import {parse,validate} from '../src/storage.js'
import {history,chooseSpace,switchRoom,putAway,occupants,restAtHome,stock,space} from '../src/furnishing.js'
const make=()=>create('ROSEROOM','玫瑰',appearance('IVY'),2,0,2)
test('furniture movement is atomic, undo and redo do not change ownership',()=>{
 const g=make(),d={hold:13}
 const decor=JSON.stringify(g.decor)
 assert.equal(chooseSpace(g,d,0,0),false)
 assert.equal(chooseSpace(g,d,-1,0),false)
 assert.equal(chooseSpace(g,d,1,0),'placed')
 assert.equal(stock(g,13),0)
 d.hold=13
 assert.equal(chooseSpace(g,d,2,0),false)
 d.move={x:1,y:0}
 assert.equal(chooseSpace(g,d,0,0),'placed')
 assert.equal(space(g,0,0).i,13)
 assert.equal(space(g,1,0).i,0)
 assert(putAway(g,d));assert.equal(stock(g,13),1)
 switchRoom(g,d)
 assert.equal(g.floor,1)
 for(let j=0;j<4;j++)assert(history(g,d))
 assert.deepEqual(g.room,make().room)
 assert.equal(g.floor,0)
 assert.equal(history(g,d),false)
 for(let j=0;j<4;j++)assert(history(g,d,true))
 assert.equal(g.floor,1)
 assert.equal(space(g,1,0).i,0)
 assert.equal(stock(g,13),1)
 history(g,d);switchRoom(g,d)
 assert.equal(history(g,d,true),false)
 assert.equal(JSON.stringify(g.decor),decor)
 assert.deepEqual(parse(JSON.stringify(g)),g)
})
test('residents respect furniture, expedition, capacity and tea limit across reloads',()=>{
 const g=make()
 g.spouse=0
 assert.equal(Object.keys(occupants(g)).length,3)
 g.pet=-1;g.away=[{id:2,where:1,start:1,end:3}]
 assert.equal(Object.keys(occupants(g)).length,2)
 assert.equal(restAtHome(g),undefined)
 g.room=Array.from({length:24},(_,j)=>({i:j,x:j%6,y:Math.floor(j/6)}))
 for(let j=0;j<24;j++)g.decor[j]=1
 assert.equal(Object.keys(occupants(g)).length,0)
 const vouchers=g.bag[2]
 assert.ok(restAtHome(g))
 assert.equal(g.bag[2],vouchers+1)
 assert(validate(g))
 const saved=parse(JSON.stringify(g))
 assert.equal(restAtHome(saved),undefined)
 saved.day++
 assert.ok(restAtHome(saved))
 assert.equal(saved.bag[2],vouchers+2)
 assert(validate(saved))
})
