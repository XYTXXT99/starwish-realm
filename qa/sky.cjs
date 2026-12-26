const assert=require('node:assert/strict')
const fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL
const out='qa/results/'
const mode=process.env.BROWSER||'chromium'
async function run(b,url,battle=false){
 const [M,P,S]=await Promise.all(['model','people','storage'].map(x=>import('../src/'+x+'.js')))
 const g=M.create('IRIS17','小桐',P.appearance('Q',1),0,battle?0:1,2)
 g.visited=[0,1,2,3]
 g.level=12;g.stats.level=12;g.hp=M.maxHP(g)
 M.give(g,{31:2,32:2,37:2})
 g.ending=true;g.story=6;g.choices=Object.fromEntries(g.flavor.event.map(i=>[i,1]))
 if(battle)g.party=[0,2]
 assert(S.validate(g))
 const ctx=await b.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,locale:'zh-CN'})
 const p=await ctx.newPage(),q=s=>p.locator(s).first()
 p.on('pageerror',e=>{console.log(e.stack);process.exitCode=1})
 p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
 p.setDefaultTimeout(remote?65000:22000)
 await p.addInitScript(s=>{if(!localStorage.getItem('starwish-realm.1.0'))localStorage.setItem('starwish-realm.1.0',s)},JSON.stringify(g))
 const go=async(name,exact=false)=>(await q('#overlay').isVisible()?q('#overlay'):p).getByRole('button',{name,exact}).first().click()
 const key=k=>p.keyboard.press(k)
 const visible=selector=>q(selector).waitFor({state:'visible'})
 const close=async()=>{await q('#overlay .close').click();await p.waitForTimeout(50)}
 const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
 const snap=async(name,ms=300)=>{
  await p.waitForTimeout(ms)
  const excess=await p.locator('#overlay .content').evaluateAll(es=>es.map(e=>e.scrollWidth-e.clientWidth))
  if(excess[0]>3)console.log('OVERFLOW',name,excess[0])
  if(!process.env.FAST)await p.screenshot({path:out+'sky-'+name+'.png',timeout:30000})
 }
 const keep=async name=>{
   await key('m')
   await go(name,true)
   await visible('.screen-keeper')
 }
 const phone=()=>p.setViewportSize({width:360,height:720})
 const pc=()=>p.setViewportSize({width:1366,height:768})
 try{
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await go('继续旅程')
   await visible('#nav')
   await key('m');await go('风栖群岛')
   await visible('#nav')
   assert.equal((await load()).area,4)
   if(battle){
      await keep('千穗鹿')
      await go('以战斗接受试炼');await go('开始试炼')
      await visible('#duel.danger')
      await snap('duel')
      await phone()
      await p.waitForTimeout(1550)
      await visible('#duel.danger')
      await snap('duel-phone',100)
      await p.setViewportSize({width:844,height:390})
      await snap('duel-wide',180)
      await pc()
      await p.keyboard.down('j');await key('q')
      await visible('.screen-message')
      await p.keyboard.up('j')
      const after=await load()
      assert.equal(after.sky.rites[0],1)
      assert.equal(after.stats.runes,1)
      assert(S.validate(after))
      console.log('Duel settled',after.hp,after.sky)
      return
   }
   await snap('port',1600)
   await key('m');await snap('map')
   await go('千穗鹿',true)
   await snap('cross',2750)
   await visible('.screen-keeper');await snap('deer')
   await go('摆好餐桌');await go('继续探索')
   await phone()
   await keep('丹霞鹤')
   await snap('crane')
   await go('寻找倒影')
   const known=new Map()
   const card=i=>p.locator('button.mirage').nth(i)
   for(let i=0;i<12;i++){
      await card(i).click()
      const pic=await card(i).locator('.picture').getAttribute('data-pic')
      if(!known.has(pic))known.set(pic,[])
      known.get(pic).push(i)
      if(i===3)await snap('pairs')
   }
   for(const [a,b] of known.values()){
     if(!(await q('.screen-pairs').isVisible()))break
     if(await card(a).isDisabled())continue
     await card(a).click()
     await card(b).click()
   }
   await go('继续探索')
   await keep('流光锦')
   await snap('fish')
   await go('垂钓星光')
   await go('抛竿')
   for(let c=0;c<8;c++){
     await p.waitForFunction(()=>{
      const a=document.querySelector('.fishing i'),b=document.getElementById('float')
      return a&&b&&Math.abs(parseFloat(a.style.left)+parseFloat(a.style.width)/2-parseFloat(b.style.left))<2
     })
     await key('Space');await p.waitForTimeout(235)
     if((await load()).sky.fish>=3)break
     await go('再钓一次')
   }
   await go('归还三点星光');await go('继续探索')
   await pc()
   await keep('雪棱豹')
   await snap('cat')
   await go('修复古星盘')
   await phone()
   assert.equal(await p.locator('.circuitBoard button').count(),25)
   await snap('starboard')
   for(let i=0;i<26&&await q('.screen-starmill').isVisible();i++)await go('提示下一步')
   await go('回到灯塔')
   await visible('.screen-beacon')
   await snap('tower')
   await pc()
   await snap('gifts')
   await go('星邮');await go('确定')
   let end=await load()
   assert.equal(end.stats.runes,4)
   assert.equal(end.stats.beacon,1)
   assert.deepEqual(end.sky,{fish:3,rites:[0,0,0,0],lit:true,leader:0})
   assert(S.validate(end));await close()
   await p.reload({waitUntil:'domcontentloaded'})
   await go('继续旅程');await visible('#nav')
   await snap('lit')
   await key('e');await visible('.screen-beacon')
   await go('长风');await go('确定')
   const data=await load()
   assert.equal(data.bag[2],end.bag[2])
   assert.equal(data.sky.leader,1)
   console.log('All islands, peaceful heart quests, lighthouse, and reload passed',data.sky)
 }catch(e){
   console.log('Last page',await p.locator('body').innerText({timeout:1200}).catch(()=>null))
   await p.screenshot({path:out+'sky-error.png'}).catch(()=>{})
   throw e
 }finally{await ctx.close()}
}
;(async()=>{
 const server=remote?null:serve(0)
 let b
 try{
  fs.mkdirSync(out,{recursive:true})
  b=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
  const url=remote||'http://127.0.0.1:'+server.address().port+'/starwish-realm/'
  if(!process.argv.includes('--peace'))await run(b,url,true)
  if(!process.argv.includes('--battle'))await run(b,url)
 }finally{await b?.close();server?.close()}
})().catch(e=>{process.exitCode=1;console.error(e)})
