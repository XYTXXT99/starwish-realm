const assert=require('node:assert/strict')
const fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL
const mode=process.env.BROWSER||'chromium'
;(async()=>{
 let browser
 const srv=remote?null:serve(0)
 if(srv&&!srv.listening)await require('node:events').once(srv,'listening')
 const base=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
 try{
   const [{create},{appearance}]=await Promise.all(['model','people'].map(x=>import('../src/'+x+'.js')))
   fs.mkdirSync('qa/results',{recursive:true})
   browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
   const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
   p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
   p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
   p.setDefaultTimeout(remote?60000:16000)
   const q=s=>p.locator(s).first(),vis=s=>q(s).waitFor({state:'visible'})
   const target=(s,k)=>q(s).getByRole('button',{name:k,exact:true}).first()
   const go=k=>target('#overlay',k).click()
   const snap=async tag=>{
     await p.waitForTimeout(230)
     const invalid=await p.evaluate(()=>[...document.querySelectorAll('.content,.window,.fieldBook,.tabs,.titleLinks')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
     assert.deepEqual(invalid,[])
     if(!process.env.FAST)await p.screenshot({path:'qa/results/art-'+tag+'.png'})
   }
   await p.goto(base+'?gallery=3',{waitUntil:'domcontentloaded'})
   await vis('.fieldImage')
   await snap('fox')
   assert.equal(await q('.fieldImage').getAttribute('data-art'),'2')
   await go('下一只');assert.equal(await q('.fieldImage').getAttribute('data-art'),'3')
   await go('上一只')
   assert.equal(await q('.artLink').inputValue(),'https://xytxxt99.github.io/starwish-realm/?gallery=3')
   await go('看动作')
   for(let k of ['幻兽','野外','首领','守护者']){
     await go(k)
     const count=await p.locator('.speciesIndex button').count()
     for(let i=0;i<count;i++){
        await p.locator('.speciesIndex button').nth(i).click()
        await vis('.fieldImage');await p.waitForTimeout(135)
        const ink=await q('.fieldImage').evaluate(cv=>{
          const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data
          let n=0,cut=0
          for(let j=3;j<a.length;j+=4)if(a[j]>75){
            n++
            const x=Math.floor(j/4)%cv.width,y=Math.floor(j/(cv.width*4))
            if(x<3||x>=cv.width-3||y<3||y>=cv.height-3)cut++
          }
          return [n,cut]
        })
        assert(ink[0]>8500,k+' '+i+' blank')
        assert(ink[1]<4,k+' '+i+' cut '+ink)
     }
     console.log(k,count,'drawn')
   }
   await snap('panther')
   await p.setViewportSize({width:360,height:640})
   await go('看立绘')
   await snap('panther-phone')
   await go('幻兽')
   await snap('dragon-phone')
   await p.setViewportSize({width:844,height:390})
   await go('首领')
   await snap('tree-wide')
   await go('进入游戏');await vis('#landing')
   assert.equal(await p.evaluate(()=>localStorage.getItem('starwish-realm.1.0')),null)
   await p.setViewportSize({width:360,height:760});await snap('title')
   const g=create('SKY4','云',appearance('IX'),1,0,1)
   await p.evaluate(save=>localStorage.setItem('starwish-realm.1.0',save),JSON.stringify(g))
   await p.goto(base,{waitUntil:'domcontentloaded'})
   await target('#landing','继续旅程').click();await vis('#nav')
   await p.keyboard.press('l');await go('生灵画册');await go('首领');await go('去寻找')
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')).area===1)
   await p.waitForTimeout(350)
   console.log('Direct link, gallery and route pass')
 }finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
