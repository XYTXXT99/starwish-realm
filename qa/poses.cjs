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
   const [{create},{appearance},{poseNames,poseKeys,pictureLink}]=await Promise.all(['model','people','pet-art'].map(x=>import('../src/'+x+'.js')))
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
     const invalid=await p.evaluate(()=>[...document.querySelectorAll('.content,.window,.fieldBook,.tabs,.titleLinks,.actions,.petScene')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
     assert.deepEqual(invalid,[])
     if(!process.env.FAST)await p.screenshot({path:'qa/results/pose-'+tag+'.png'})
   }
   const saveArt=async tag=>{
     await go('幻兽小像'); await vis('.artCard img')
     await snap('print-'+tag)
     const [obj]=await Promise.all([p.waitForEvent('download'),go('保存小像')])
     assert(obj.suggestedFilename().endsWith('.png'))
     const path='qa/results/print-'+tag+'.png'
     await obj.saveAs(path)
     const file=fs.readFileSync(path)
     assert(file.length>150000)
     assert.equal(file.readUInt32BE(16),1200)
     assert.equal(file.readUInt32BE(20),1500)
     await go('返回画册')
   }
   await p.goto(base+'?gallery=3&pose=frolic',{waitUntil:'domcontentloaded'})
   await vis('.fieldImage[data-art="2"][data-pose="frolic"]')
   await snap('fox')
   assert(!await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/(?:walk|roam|face)[A-Za-z0-9]*\.webp/.test(r.name))))
   await saveArt('fox')
   await p.evaluate(()=>{
    window.panels=document.createElement('canvas')
    panels.width=6*240;panels.height=10*202
    const c=panels.getContext('2d')
    for(let j=0;j<10;j++){
      c.fillStyle=['#192e45','#2c465c'][j%2];c.fillRect(0,j*202,panels.width,202)
    }
    c.imageSmoothingQuality='high'
   })
   let count=0
   for(let i=0;i<12;i++){
     await p.locator('.speciesIndex button').nth(i).click()
     for(let j=0;j<poseNames.length;j++){
       await go(poseNames[j]);await vis(`.fieldImage[data-pose="${poseKeys[j]}"][data-art="${i}"]`)
       const [n,cut]=await q('.fieldImage').evaluate((cv,[i,j])=>{
          const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data
          let n=0,cut=0
          for(let k=3;k<a.length;k+=4)if(a[k]>75){
            n++
            const x=Math.floor(k/4)%cv.width,y=Math.floor(k/(cv.width*4))
            if(x<3||x>=cv.width-3||y<3||y>=cv.height-3)cut++
          }
          window.panels.getContext('2d').drawImage(cv,i%6*240+5,(j+5*Math.floor(i/6))*202,230,200)
          return [n,cut]
       },[i,j])
       assert(n>13000&&cut<5,`${i} ${j} area ${n} cut ${cut}`)
       assert.equal(await q('.artLink').inputValue(),pictureLink(i,poseKeys[j]))
       count++
     }
   }
   console.log(mode,count,'portraits verified')
   if(!process.env.FAST)fs.writeFileSync('qa/results/pose-all.png',Buffer.from(await p.evaluate(()=>panels.toDataURL().split(',')[1]),'base64'))
   await p.setViewportSize({width:320,height:568});await go('小憩');await snap('tiny')
   await p.setViewportSize({width:390,height:844});await p.locator('.speciesIndex button').nth(4).click()
   await snap('phone');await saveArt('owl')
   await p.setViewportSize({width:844,height:390});await go('点心');await snap('wide')
   await go('看动作');await vis('.fieldImage[data-pose="wild"]')
   await go('撒娇');await vis('.fieldImage[data-pose="nuzzle"]')
   await go('进入游戏'); await vis('#landing')
   const g=create('PAW','小满',appearance('XI'),2,0,2)
   g.bag[30]=2
   await p.evaluate(save=>localStorage.setItem('starwish-realm.1.0',save),JSON.stringify(g))
   await p.setViewportSize({width:390,height:844})
   await p.goto(base,{waitUntil:'domcontentloaded'})
   await q('#landing').getByRole('button',{name:'继续旅程'}).click();await vis('#nav')
   const fox=async()=>{await p.keyboard.press('t');await p.locator('.menagerie .pet').nth(2).click()}
   await fox();await go('摸摸灯火狐');await vis('.petPortrait[data-pose="nuzzle"]');await snap('scratch')
   await go('接住灯火');await vis('.petPortrait[data-pose="frolic"]')
   await go('喂食');await p.locator('.choice').filter({hasText:'香煎银鱼'}).click()
   await vis('.petPortrait[data-pose="treat"]');await snap('treat')
   assert((await q('.beast').innerText()).includes('亲密度 12'))
   await go('画册');await vis('.fieldImage[data-pose="treat"]')
   await saveArt('food')
   await go('关闭')
   await q('.clockPill').click();await go('等到傍晚')
   await fox();await vis('.petPortrait[data-pose="snooze"]')
   await snap('bedtime')
   await go('摸摸灯火狐');await vis('.petPortrait[data-pose="nuzzle"]')
   assert((await q('.beast').innerText()).includes('亲密度 12'))
   await go('关闭')
   await p.reload({waitUntil:'domcontentloaded'})
   await q('#landing').getByRole('button',{name:'继续旅程'}).click();await vis('#nav')
   await fox();await vis('.petPortrait[data-pose="snooze"]')
   const check=await p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
   assert.equal(check.bag[30],1)
   assert.equal(check.animals[2].love,12)
   console.log('Pet interaction, reload, pose links and three PNG downloads verified')
 }catch(e){if(p){console.error(await p.locator('#overlay').innerText().catch(()=>''));await p.screenshot({path:'qa/results/pose-error.png'}).catch(()=>{})}throw e}
 finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
