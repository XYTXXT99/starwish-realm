const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const {pathToFileURL}=require('node:url')
const serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL,mode=process.env.BROWSER||'chromium'
function sha(file){return createHash('sha256').update(fs.readFileSync(file)).digest('hex')}
;(async()=>{
 let browser,p
 const srv=remote?null:serve(0)
 if(srv&&!srv.listening)await require('node:events').once(srv,'listening')
 const url=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
 try{
   fs.mkdirSync('qa/results',{recursive:true})
   browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
   p=await browser.newPage({viewport:{width:360,height:640},locale:'zh-CN',acceptDownloads:true})
   const errors=[],requests=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
   p.setDefaultTimeout(remote?150000:30000)
   const q=s=>p.locator(s).first(),vis=s=>q(s).waitFor({state:'visible'})
   const go=k=>p.getByRole('button',{name:k,exact:true}).first().click()
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await go('设置')
   await go('离线版')
   await p.waitForTimeout(250)
   assert(!requests.some(x=>x.endsWith('release.json')))
   if(!process.env.FAST)await p.screenshot({path:'qa/results/export-about.png'})
   await p.evaluate(()=>localStorage.setItem('starwish-realm.1.2','USER_DATA_MUST_NOT_LEAK_203023'))
   if(!remote){
     let release
     const block=new Promise(r=>release=r)
     await p.route('**/assets/release.json',async r=>{await block;await r.continue().catch(()=>{})})
     await go('开始准备');await go('取消');await vis('.screen-settings')
     release()
     await p.unroute('**/assets/release.json')
     let faults=0
     const name='assets/bakery.webp'
     const bad=fs.readFileSync(name)
     bad[1500]^=1
     await p.route('**/'+name,route=>{
       faults++
       return route.fulfill({status:200,body:bad,contentType:'image/webp'})
     })
     await go('离线版');await go('开始准备')
     await p.getByRole('button',{name:'重新准备'}).waitFor()
     assert.equal(faults,2)
     assert.equal(await p.locator('.exportFile').textContent(),'重新准备')
     await p.unroute('**/'+name)
     let interrupted=0
     await p.route('**/'+name,route=>++interrupted===1?route.abort():route.continue())
     await go('重新准备')
     await vis('.exportFile:enabled')
     assert.equal(interrupted,2)
     console.log('Cancellation, invalid files and retry handled')
   }else await go('开始准备')
   await vis('.exportFile:enabled')
   assert.equal((await q('.exportFile').textContent()).trim(),'保存离线版')
   if(!process.env.FAST)await p.screenshot({path:'qa/results/export-save.png'})
   const [obj]=await Promise.all([p.waitForEvent('download'),go('保存离线版')])
   assert.equal(obj.suggestedFilename(),'星愿大陆.html')
   const html=path.resolve('qa/results/portable-'+mode+'.html')
   await obj.saveAs(html)
   assert.equal(sha(html),sha('offline/星愿大陆.html'))
   console.log('Downloaded file is byte-identical to offline build')
   await go('关闭')
   await p.context().setOffline(true)
   requests.length=0
   await p.goto(pathToFileURL(html).href,{waitUntil:'domcontentloaded'})
   await go('设置')
   assert.equal(await p.getByRole('button',{name:'离线版',exact:true}).count(),0)
   await go('完成')
   await go('画册');await go('小憩')
   await vis('.fieldImage[data-pose="snooze"]')
   await go('幻兽小像');await vis('.artCard img')
   await go('关闭')
   await go('开始旅程');await go('选择出身');await go('选择旅伴');await go('前往世界');await go('启程')
   await vis('#nav')
   assert.deepEqual(requests,[])
   assert.deepEqual(errors,[])
   console.log('Offline launch, portraits, gallery and new game pass without network requests')
 }catch(e){
   if(p){console.error((await p.locator('body').innerText().catch(()=>'' )).slice(-450))
     await p.screenshot({path:'qa/results/export-error.png'}).catch(()=>{})}
   throw e
 }finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
