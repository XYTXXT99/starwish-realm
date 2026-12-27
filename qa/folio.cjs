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
   const [{create},{appearance},{stories,storyClues,clueVariant}]=await Promise.all(['model','people','pet-stories'].map(x=>import('../src/'+x+'.js')))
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
     const invalid=await p.evaluate(()=>[...document.querySelectorAll('.content,.window,.storyBoard,.tabs,.actions,.lookList,.folioBar,.storyPainting')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
     assert.deepEqual(invalid,[])
     if(!process.env.FAST)await p.screenshot({path:'qa/results/folio-'+tag+'.png'})
   }

   const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
   let variant=0
   const slide=async (i,k)=>{
     const clues=storyClues(i,variant),[x,y,t]=clues[k]
     const el=q('.storyPainting.painted canvas')
     await el.scrollIntoViewIfNeeded()
     const r=await el.boundingBox()
     if(!r)throw Error('missing art')
     await p.mouse.click(r.x+r.width*x/100,r.y+r.height*y/100)
     await p.waitForFunction(label=>Array.from(document.querySelectorAll('.lookList .found')).some(el=>el.textContent.includes(label)),t)
     assert.equal(await q('.folioWords').textContent(),clues[k][3])
   }
   const saveArt=async tag=>{
     await go('收藏画页');await vis('.printFolio img')
     const [obj]=await Promise.all([p.waitForEvent('download'),go('保存画页')])
     const path='qa/results/page-'+tag+'.png'
     await obj.saveAs(path)
     const file=fs.readFileSync(path)
     assert(file.length>150000)
     assert.equal(file.readUInt32BE(16),1520)
     assert.equal(file.readUInt32BE(20),1300)
     await go('返回故事');await vis('.painted')
   }
   for(let i=0;i<12;i++){
     if(i===0)await p.goto(base+'?gallery=1&story=1',{waitUntil:'domcontentloaded'})
     else{
       await p.locator('.speciesIndex button').nth(i).click()
       await go('故事')
     }
     const [width,height]=[[1366,768],[390,844],[1440,900],[844,390],[320,568],[1280,720]][i%6]
     await p.setViewportSize({width,height})
     await vis('.storyPainting.painted')
     assert.equal(await q('.storyBoard h2').textContent(),stories[i][0])
     assert.equal(await q('.folioURL').inputValue(),'https://xytxxt99.github.io/starwish-realm/?gallery='+(i+1)+'&story=1')
     await snap('scene-'+i)
     if(i===2){await go('提示');await vis('.mark.gleam');await snap('hint')}
     for(let k=0;k<3;k++)await slide(i,k)
     assert.equal(await p.locator('.mark.found').count(),3)
     if(i===1||i===2||i===10)await snap('solved-'+i)
     if(i===5)await saveArt('sea')
     await go('返回');await vis('.fieldImage')
     assert.equal(await data(),null)
   }
   console.log('36 clues found by clicking the painted objects on 6 layouts')
   await go('进入游戏')
   if(process.env.ALL_SETS){
     for(variant=1;variant<=7;variant++){
       const [width,height]=[[390,844],[320,568],[844,390],[1366,768],[390,844],[360,640],[1280,720],[390,844]][variant]
       await p.setViewportSize({width,height})
       for(let i=0;i<12;i++){
         await p.goto(base+'?gallery='+(i+1)+'&story=1&set='+variant,{waitUntil:'domcontentloaded'})
         await vis('.storyPainting.painted')
         await snap('set'+variant+'-'+i)
         assert.equal(Number(new URL(await q('.folioURL').inputValue()).searchParams.get('set')),variant)
         for(let k of [2,0,1])await slide(i,k)
         assert.equal(await p.locator('.mark.found').count(),3)
       }
       console.log('Completed alternate set '+variant)
     }
     await go('进入游戏')
   }
   const g=create('PINE','桔梗',appearance('ART'),1,0,2)
   g.animals[2].nick='松露'
   g.animals[2].love=11
   variant=clueVariant(g,2)
   const draw=g.bag[2],stars=g.bag[1]
   await p.evaluate(save=>localStorage.setItem('starwish-realm.1.0',save),JSON.stringify(g))
   const restart=async()=>{
     await p.goto(base,{waitUntil:'domcontentloaded'})
     await q('#landing').getByRole('button',{name:'继续旅程'}).click();await vis('#nav')
     await p.keyboard.press('t');await p.locator('.menagerie .pet').nth(2).click()
   }
   await p.setViewportSize({width:390,height:844})
   await restart();await go('画中寻物');await vis('.painted');await snap('phone')
   await slide(2,0);await slide(2,2)
   assert.equal((await data()).animals[2].signs,5)
   const shared=await q('.folioURL').inputValue()
   assert.equal(Number(new URL(shared).searchParams.get('set')),variant)
   await restart();await go('画中寻物');await vis('.painted')
   assert.equal(await p.locator('.mark.found').count(),2)
   await go('提示')
   await go('查看'+storyClues(2,variant)[1][2])
   await slide(2,0)
   let state=await data()
   assert.equal(state.animals[2].signs,7)
   assert.equal(state.animals[2].love,16)
   assert.equal(state.bag[2],draw+1)
   await go('读心愿');await snap('decision')
   await go('推开窗');await snap('heart')
   await saveArt('fox')
   await go('确定')
   await go('回顾羁绊')
   assert((await q('.storyBoard').textContent()).includes(stories[2][2]))
   await go('画中寻物')
   assert.equal(await p.locator('.mark.found').count(),3)
   await go('查看'+storyClues(2,variant)[1][2])
   state=await data()
   assert.equal(state.animals[2].love,16)
   assert.equal(state.bag[2],draw+1)
   assert.equal(state.bag[1],stars+160)
   assert.equal(state.stats.storyArt,1)
   console.log('Saved clues, old promises, pet name, single reward and exports verified')
 }catch(e){if(p){console.log((await p.locator('#overlay').innerText().catch(()=>'')).slice(-500));await p.screenshot({path:'qa/results/folio-error.png'}).catch(()=>{})}throw e}
 finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
