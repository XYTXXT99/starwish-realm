const assert=require('node:assert/strict')
const serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const mode=process.env.BROWSER||'chromium'
async function main(){
 const server=serve(0),browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/lab.html',r=>r.fulfill({body:'<!doctype html><canvas width="512" height="384"></canvas>',contentType:'text/html'}))
  await p.goto('http://127.0.0.1:'+server.address().port+'/lab.html')
  const stats=await p.evaluate(async()=>{
    const [{create},{appearance},{loadArt},{scene},{drawMap,prepareTown,releaseTown}]=await Promise.all(['model','people','art','play','paint'].map(x=>import('/src/'+x+'.js')))
    await loadArt()
    const map=document.querySelector('canvas')
    const jobs=[]
    window.requestIdleCallback=fn=>jobs.push(fn)
    const step=()=>jobs.shift()({timeRemaining:()=>0})
    const drain=()=>{let n=0;while(jobs.length&&n++<500)step();if(jobs.length)throw Error('unfinished work');return n}
    const build=(g)=>{
      const v=scene(g,{},0)
      drawMap(map,v)
      return v.w
    }
    const pixels=w=>w.base.getContext('2d').getImageData(0,0,w.base.width,w.base.height).data
    function equal(a,b){
      const x=pixels(a),y=pixels(b)
      if(x.length!==y.length)throw Error('surface size')
      for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error('different landscape at byte '+i)
    }
    const newGame=key=>create(key,'旅人',appearance(key),0,0,2)
    const g=newGame('IRIS17')
    prepareTown(newGame('FIRST'))
    step();step()
    prepareTown(g)
    const steps=drain()
    let start=performance.now()
    const warm=build(g)
    const prepared=Math.round(performance.now()-start)
    const box=warm.objects.find(e=>e.type==='chest')
    g.pickups[box.id]=g.day
    const again=build(g)
    if(warm.base!==again.base||again.sorted.some(o=>o.id===box.id)||again.sorted.some(o=>o.type==='frill'))throw Error('stale chest or missing reuse')
    releaseTown()
    start=performance.now()
    const fresh=build(g)
    const cold=Math.round(performance.now()-start)
    equal(warm,fresh)
    let prior=fresh
    const boundaries=[()=>g.day=3,()=>g.day=8,()=>g.choices[0]=0,()=>g.choices[1]=1,()=>g.choices[2]=0,()=>g.choices[3]=2]
    for(const change of boundaries){
      change()
      const current=build(g)
      if(prior.base===current.base)throw Error('incorrectly reused landscape')
      prior=current
    }
    const next=newGame('IRIS18')
    prepareTown(next);step();step();step()
    const partial=build(next)
    drain()
    if(build(next).base!==partial.base)throw Error('raced draft')
    releaseTown()
    equal(partial,build(next))
    return {steps,prepared,cold,boundaries:boundaries.length}
  })
  assert.deepEqual(errors,[])
  assert(stats.steps>10)
  console.log(mode,'warm / interrupted / fresh landscapes identical, pickup removed, boundaries tested',stats)
 }finally{server.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
