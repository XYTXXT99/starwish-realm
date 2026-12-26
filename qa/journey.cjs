const assert=require('node:assert/strict')
const fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL
const out='qa/results/'
const mode=process.env.BROWSER||'chromium'
async function run(b,url){
 const [M,C,P,T,S]=await Promise.all(['model','catalog','people','terrain','storage'].map(x=>import('../src/'+x+'.js')))
 const g=M.create('IRIS17','小桐',P.appearance('Q',1),3,1,2)
 g.visited=[0,1,2,3]
 g.level=12
 for(let i=0;i<40;i++)g.bag[i]=55
 g.bag[0]=9999
 M.adopt(g,1);M.adopt(g,0)
 g.animals[2].love=16
 g.npcs[0].affinity=80
 g.npcs[0].last=1
 let w=T.buildWorld(g)
 const door=w.objects.find(o=>o.type==='building'&&o.num===6)
 Object.assign(g,door.at)
 assert(S.validate(g))
 const ctx=await b.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,locale:'zh-CN',acceptDownloads:true})
 const p=await ctx.newPage(),q=s=>p.locator(s).first()
 p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
 p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
 p.setDefaultTimeout(remote?55000:13000)
 await p.addInitScript(s=>{if(!localStorage.getItem('starwish-realm.1.0'))localStorage.setItem('starwish-realm.1.0',s)},JSON.stringify(g))
 const go=async(name,exact=false)=>(await q('#overlay').isVisible()?q('#overlay'):p).getByRole('button',{name,exact}).first().click()
 const key=k=>p.keyboard.press(k)
 const visible=selector=>q(selector).waitFor({state:'visible'})
 const close=async()=>{await q('#overlay .close').click();await p.waitForTimeout(50)}
 const back=()=>key('Escape')
 const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
 const snap=async(name,ms=300)=>{
  await p.waitForTimeout(ms)
  await p.screenshot({path:out+'visit-'+name+'.png',timeout:30000})
 }
 const arrive=async name=>{
   await key('m')
   await go(name)
   await visible('.screen-inside')
 }
 try{
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await go('继续旅程')
   await visible('#nav');await key('e')
   await visible('.screen-inside')
   await snap('tower')
   await go('调查发光处');await go('确定');assert.equal((await load()).stats.relic,1)
   await go('校准星盘')
   await snap('puzzle')
   for(let i=0;i<18&&await q('.screen-starmill').isVisible();i++)await go('提示下一步')
   assert.equal((await load()).stats.circuit,1)
   await go('确定')
   await p.setViewportSize({width:360,height:720})
   await snap('tower-mobile')
   await close()
   await key('t');await go('灯火狐')
   await go('摸摸灯火狐')
   await snap('fox')
   await go('聆听心愿')
   await snap('story')
   await go('推开窗')
   await go('确定')
   await back()
   await go('外出寻宝')
   await snap('journey')
   await go('出发')
   assert.equal((await load()).away.length,1)
   await close()
   await q('.clockPill').click();await go('睡到明早');await go('出门')
   await key('t')
   await go('带回了礼物');await go('收下礼物');await close()
   assert.equal((await load()).away.length,0)
   await p.setViewportSize({width:1366,height:768})
   for(let [no,action] of [[0,'家园布置'],[1,'点心订单'],[2,'购买药剂'],[3,'委托板'],[4,'锻造'],[5,'摆摊'],[7,'烘焙'],[8,'培育花种'],[10,'圣堂祝福'],[11,'海钓']]){
     console.log('Visit',C.buildings[no])
     await arrive(C.buildings[no]);await snap('shop'+no);await p.locator('.tableau').getByRole('button',{name:action,exact:true}).click()
     if(no===11){await go('抛竿');await p.waitForTimeout(590);await key('Space');await snap('fish')}
     await close()
   }
   await key('c');await q('.screen-people .choice').click();await go('邀请同行');await go('对话',true)
   await go('缔结星约');await go('在星空下约定');await snap('oath')
   await close()
   assert.equal((await load()).spouse,0)
   await key('r')
   await go('十连祈愿')
   await visible('.screen-results')
   await snap('contract',1300)
   await close()
   await key('m');await go('月光森林');await visible('#nav')
   await key('m');await go('古木之主')
   await p.waitForTimeout(500)
   await p.keyboard.down('j')
   await p.waitForTimeout(4800);await key('q');await snap('battle')
   await p.waitForTimeout(4250);await key('f');await p.waitForTimeout(3000)
   await p.keyboard.up('j')
   await back();await go('立即保存')
   const save=await load()
   assert(save.animals[2].heart)
   console.log('After combat',save.stats,save.x,save.y,save.hp)
   assert(save.stats.kill>0)
   await go('存档')
   const [dl]=await Promise.all([p.waitForEvent('download'),go('导出当前进度')])
   const buf=fs.readFileSync(await dl.path())
   const data=S.parse(buf.toString())
   assert.equal(data.stats.circuit,1)
   await q('input[type=file]').setInputFiles({name:'journey.json',mimeType:'application/json',buffer:buf})
   await go('确定')
   await visible('#nav')
   await back();await go('存档')
   await snap('import')
   const second=await p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.1')))
   assert.equal(second.stats.kill,data.stats.kill)
   console.log('All rooms, pet expedition, combat and transfer passed')
 }catch(e){
   await snap('error',0).catch(()=>{})
   console.log('Last page',await p.locator('body').innerText({timeout:1200}).catch(()=>null))
   throw e
 }finally{await ctx.close()}
}
;(async()=>{
 const server=remote?null:serve(0)
 let b
 try{
  fs.mkdirSync(out,{recursive:true})
  b=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
  await run(b,remote||'http://127.0.0.1:'+server.address().port+'/starwish-realm/')
 }finally{await b?.close();server?.close()}
})().catch(e=>{process.exitCode=1;console.error(e)})
