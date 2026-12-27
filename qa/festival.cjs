const assert=require('node:assert/strict')
const fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL,mode=process.env.BROWSER||'chromium'
;(async()=>{
 let browser
 const srv=remote?null:serve(0)
 if(srv&&!srv.listening)await require('node:events').once(srv,'listening')
 const base=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
 try{
   const [{create},{appearance},{seasonsFair,festivals,furnitureNames}]=await Promise.all(['model','people','catalog'].map(x=>import('../src/'+x+'.js')))
   fs.mkdirSync('qa/results',{recursive:true})
   browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
   const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
   p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
   p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
   p.setDefaultTimeout(remote?60000:16000)
   const q=s=>p.locator(s).first(),vis=s=>q(s).waitFor({state:'visible'})
   const target=k=>p.getByRole('button',{name:k,exact:true}).first(),go=k=>target(k).click()
   const snap=async tag=>{
    await p.waitForTimeout(230)
    const errors=await p.evaluate(()=>[...document.querySelectorAll('.fairWrap,.window,.content,.grid,.fairGifts,.donation,.fairFoot,.fetePainting,.fairWrap .row,.tabs')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
    assert.deepEqual(errors,[])
    if(!process.env.FAST)await p.screenshot({path:'qa/results/fair-'+tag+'.png'})
   }
   const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
   const play=async k=>{
     if(k===3)await go('记住了')
     let left=50
     while(await q('.screen-fete').isVisible()&&await target('给我提示').isVisible()){
       assert(left-->0)
       await go('给我提示')
       await q('.answerGlow').click()
     }
   }
   await p.goto(base,{waitUntil:'domcontentloaded'})
   const args=process.argv.slice(2).map(Number)
   for(let k of args.length?args:[0,1,2,3]){
     const g=create('FAIR'+k,'小满',appearance('STAR'+k),2,0,[2,1,7,10][k])
     g.flavor.season=k;g.day=k===1||k===2?7:3
     delete g.fetes
     const reward=40+2*k+Number(g.day===7)
     Object.assign(g.bag,festivals[k][2])
     await p.evaluate(save=>localStorage.setItem('starwish-realm.1.0',save),JSON.stringify(g))
     await p.reload({waitUntil:'domcontentloaded'})
     await go('继续旅程');await vis('#nav')
     await snap('town'+k)
     if(k===0){
       await p.keyboard.press('m')
       await p.locator('.waypoints button').filter({hasText:'花朝节'}).first().click()
     }else{await q('.clockPill').click();await go(seasonsFair[k]+' · 今日开放')}
     await vis('.fetePainting')
     assert(!(await q('.fairGifts').innerText()).includes('已收藏'))
     await snap('calendar'+k)
     if(k===0){
       await go('飞鱼祭');await go('练习一次')
       await play(1)
       await go('回到日历')
       assert.equal((await save()).fetes.length,0)
       await go('花朝节')
     }
     await go('送去材料');await go('确定')
     assert(await target('已奉上').isDisabled())
     await go('更换同伴')
     await p.locator('.screen-inviteGuest button.choice').filter({hasText:g.npcs[3].name}).first().click()
     await go('一起参加');await vis('.screen-fete')
     await snap('game'+k)
     const [width,height]=[[360,640],[390,844],[844,390],[320,568]][k]
     await p.setViewportSize({width,height});await snap('touch'+k)
     await play(k);await vis('.screen-festivalMemory')
     const game=await save()
     assert.equal(game.decor[reward],1)
     assert.equal(game.fetes[0].id,3)
     assert.equal(game.npcs[3].affinity,7)
     assert.equal(game.animals[g.pet].love,4)
     assert.equal(game.bag[2],g.bag[2]+3)
     await snap('win'+k)
     if(k===0||k===3){
       await go('节日合影')
       await vis('.travelPrint img')
       const [dl]=await Promise.all([p.waitForEvent('download'),go('保存纪念画')])
       const file='qa/results/fair-print'+k+'.png'
       await dl.saveAs(file);assert(fs.statSync(file).size>400000)
     }
     await go('关闭')
     await p.reload({waitUntil:'domcontentloaded'})
     await go('继续旅程');await vis('#nav')
     await q('.clockPill').click();await go(seasonsFair[k]+' · 今日开放')
     await snap('done'+k)
     assert.equal((await q('.fairGifts').innerText()).match(/已收藏/g)?.length,1)
     await go('今日合影');await go('关闭')
     await p.keyboard.press('h')
     await p.locator('.cabinStock button').filter({hasText:furnitureNames[reward]}).first().click()
     await go('空位置 4')
     assert((await save()).room.some(f=>f.i===reward))
     await go('关闭')
     await p.setViewportSize({width:1366,height:768})
     console.log('PASS',seasonsFair[k],furnitureNames[reward],width,height)
   }
 }catch(e){
   const p=browser?.contexts()[0]?.pages()[0]
   if(p){await p.screenshot({path:'qa/results/fair-error.png'});console.log((await p.locator('#overlay').textContent()).slice(0,330))}
   throw e
 }finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
