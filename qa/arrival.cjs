const assert=require('node:assert/strict')
const fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL,mode=process.env.BROWSER||'chromium'
;(async()=>{
 let browser,p
 const srv=remote?null:serve(0)
 if(srv&&!srv.listening)await require('node:events').once(srv,'listening')
 const base=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
 try{
   const [{create},{appearance},{highlight}]=await Promise.all(['model','people','arrival'].map(x=>import('../src/'+x+'.js')))
   fs.mkdirSync('qa/results',{recursive:true})
   browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
   p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN',acceptDownloads:true})
   p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
   p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
   p.setDefaultTimeout(remote?60000:14000)
   const q=s=>p.locator(s).first(),vis=s=>q(s).waitFor({state:'visible'})
   const go=k=>q('#overlay').getByRole('button',{name:k,exact:true}).first().click()
   const snap=async tag=>{
     await p.waitForTimeout(230)
     const invalid=await p.evaluate(()=>[...document.querySelectorAll('.content,.window,.arrival,.tabs,.actions,.arrivalText,.reveal,.grid')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
     assert.deepEqual(invalid,[])
     if(!process.env.FAST)await p.screenshot({path:'qa/results/arrival-'+tag+'.png'})
   }

   const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))


   const {creatures}=await import('../src/catalog.js')
   const g=create('ASTRA','桔梗',appearance('ASTRA'),1,0,2)
   g.bag[2]=40
   g.pity=[[9,49,99],[9,49,99]]
   await p.addInitScript(game=>{if(!localStorage.getItem('starwish-realm.1.0'))localStorage.setItem('starwish-realm.1.0',game)},JSON.stringify(g))
   const track=async()=>{
     const {bag,wishes,stats,partners,animals,pity,rolls}=await data()
     return {bag,wishes,stats,partners,animals,pity,rolls}
   }
   await p.goto(base,{waitUntil:'domcontentloaded'})
   await q('#landing').getByRole('button',{name:'继续旅程'}).click();await vis('#nav')
   await p.keyboard.press('r')
   for(const pet of [true,false]){
     const label=pet?'pet':'npc'
     await p.setViewportSize({width:1366,height:768})
     await go(pet?'幻兽之森':'星辰契约')
     const before=await track()
     await q('.roll.primary').click()
     await vis('.reveal.arrived .arrival')
     const now=await track()
     assert.equal(now.bag[2],before.bag[2]-10)
     assert.equal(now.stats.draw,(before.stats.draw||0)+10)
     assert.equal(now.wishes.length,before.wishes.length+10)
     const best=highlight(now.wishes.slice(0,10).reverse())
     assert.equal(best.grade,3)
     const name=pet?creatures[best.id]:g.npcs[best.id].name
     assert.equal(await q('.arrivalText h2').innerText(),name)
     await snap('summon-'+label)
     await vis('.screen-results')
     assert.equal(await p.locator('.cards .pull').count(),10)
     await go('回看登场')
     await vis('.screen-encounter')
     if(pet)await vis('.illustrated')
     for(const [w,h,tag] of [[1366,768,'wide'],[390,844,'phone'],[844,390,'landscape'],[320,568,'small']]){
       await p.setViewportSize({width:w,height:h})
       await snap(label+'-'+tag)
       const dims=await q('.arrivalText').evaluate(el=>{
         const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect()
         return [a.top-b.top,b.bottom-a.bottom]
       })
       assert(dims.every(n=>n>=-1),tag+' cropped '+dims)
     }
     if(pet){
       await go('画中寻物');await vis('.storyPainting.painted')
       await q('.screen-kindred header button').click()
     }
     await q('.screen-encounter header button').click()
     await go('收下')
     await go('祈愿记录')
     await p.locator('.replayCard').nth(9).click()
     assert.equal(await q('.arrivalText h2').innerText(),name)
     await go('查看档案')
     await vis(pet?'.screen-pet':'.screen-profile')
     assert.deepEqual(await track(),now)
     await go('关闭')
     await p.keyboard.press('r')
   }
   await q('.roll').click()
   await go('跳过')
   await vis('.screen-results')
   await p.waitForTimeout(3800)
   assert.equal(await p.locator('.cards .pull').count(),1)
   assert.equal((await track()).stats.draw,21)
   assert.equal((await track()).bag[2],19)
   await go('关闭')
   await p.reload({waitUntil:'domcontentloaded'})
   assert.equal((await track()).stats.draw,21)
   console.log('Featured UR draws, live animation, skip, card replay on four layouts, no additional rewards or costs')
 }catch(e){if(p){console.log((await p.locator('#overlay').innerText().catch(()=>'')).slice(-400));await p.screenshot({path:'qa/results/arrival-error.png'}).catch(()=>{})}throw e}
 finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
