const assert=require('node:assert/strict'),fs=require('node:fs')
const serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL
async function test(b,url,season,number,viewport){
 const [M,P,S]=await Promise.all(['model','people','storage'].map(n=>import('../src/'+n+'.js')))
 const g=M.create('MARCH','云朵',P.appearance('MARCH'),1,1,2)
 const lineup=[2,7,0,9,4,1,6,5,8,10,3,11]
 for(let k of lineup.slice(1,number))M.adopt(g,k)
 g.flavor.season=season
 M.give(g,{12:3,29:1})
 if(season===3)g.time=1160
 const [width,height]=viewport
 assert(S.validate(g))
 const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'zh-CN',acceptDownloads:true,isMobile:width<=844,hasTouch:width<=844})
 const p=await ctx.newPage(),q=s=>p.locator(s).first(),wait=selector=>q(selector).waitFor({state:'visible'})
 p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
 p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
 p.setDefaultTimeout(remote?52000:15000)
 await p.addInitScript(s=>{if(!localStorage.getItem('starwish-realm.1.0'))localStorage.setItem('starwish-realm.1.0',s)},JSON.stringify(g))
 const go=async(name,exact=false)=>(await q('#overlay').isVisible()?q('#overlay'):p).getByRole('button',{name,exact}).first().click()
 const key=k=>p.keyboard.press(k)
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
 const snap=async(name,ms=280)=>{
    await p.waitForTimeout(ms)
    const invalid=await p.evaluate(()=>[...document.querySelectorAll('.content,.yard,.window,button:not([hidden]),.actions,.col')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
    if(invalid.length)throw new Error('Overflow '+name+' '+invalid.join(','))
    if(!process.env.FAST)await p.screenshot({path:'qa/results/yard'+season+'-'+name+'.png'})
 }
 try{
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await go('继续旅程');await wait('#nav')
   await key('t');await go('幻兽庭院')
   await wait('.meadowCanvas')
   await snap('garden',900)
   await go('抛绣球')
   await snap('throw',410)
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')).stats.fetch===1)
   const data=await state()
   assert.equal(data.animals[2].love,3)
   assert.equal(data.bag[1],360)
   assert(S.validate(data))
   await snap('back',100)
   await go('摸摸')
   assert.equal((await state()).animals[2].love,5)
   await go('合影',true)
   await wait('.gardenPrint img')
   await snap('photo')
   const [download]=await Promise.all([p.waitForEvent('download'),go('保存合影')])
   const img=fs.readFileSync(await download.path())
   assert.equal(img.readUint32BE(16),1920)
   assert.equal(img.readUint32BE(20),1200)
   fs.writeFileSync('qa/results/yard'+season+'-print.png',img)
   if(number<5){
      await q('.close').click()
      await key('t');await go('奶糖兔');await go('邀请到庭院')
      await snap('guest')
      await go('款待它');await snap('welcome')
      const saved=await state()
      assert.equal(saved.stats.guest,1)
      assert.equal(saved.animals[1].love,4)
      assert(S.validate(saved))
      await p.reload()
      await go('继续旅程');await wait('#nav')
      await key('h');await go('幻兽庭院')
      assert.equal((await state()).animals[1].love,4)
   }
   console.log('PASS season '+season+' '+width+'x'+height+', '+number+' pets, play, tea and photo')
 }catch(err){
   console.log((await p.locator('body').innerText()).slice(-700))
   await p.screenshot({path:'qa/results/yard'+season+'-error.png'}).catch(()=>{})
   throw err
 }finally{await ctx.close()}
}
;(async()=>{
 const server=remote?null:serve(0)
 const mode=process.env.BROWSER||'chromium'
 let b
 try{
  fs.mkdirSync('qa/results',{recursive:true})
  b=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
  const url=remote||'http://127.0.0.1:'+server.address().port+'/starwish-realm/'
  const list=[[0,1,[1366,768]],[1,4,[360,640]],[2,12,[844,390]],[3,12,[1440,900]],[3,12,[390,844]]]
  const chosen=process.argv.length>2?process.argv.slice(2).map(k=>list[k]):list
  for(let x of chosen)await test(b,url,...x)
 }finally{await b?.close();server?.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
