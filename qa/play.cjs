const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium,webkit,firefox}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const serve=require('../tools/serve.cjs')
const pages={pc:[1440,900],phone:[390,844],wide:[844,390],small:[360,640],laptop:[1280,720],tablet:[768,1024]}
const output='qa/results/'
fs.mkdirSync(output,{recursive:true})
const engine=process.env.BROWSER||'chromium'
const args=process.argv.slice(2)
const offline=args[0]==='--offline'||process.env.URL?.startsWith('file:')
if(args[0]==='--offline')args.shift()
const live=offline?require('node:url').pathToFileURL(path.resolve('offline/星愿大陆.html')).href:process.env.URL
const run=async(browser,mode,url)=>{
 let [width,height]=pages[mode]
 const touch=!['pc','laptop'].includes(mode)
 const ctx=await browser.newContext({viewport:{width,height},isMobile:touch&&engine!=='firefox',hasTouch:touch,deviceScaleFactor:1,locale:'zh-CN'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(live?45000:8000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(mode,e.stack)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,145))})
 p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push('Failed '+r.url().slice(0,100))})
 if(offline)p.on('request',r=>{if(r.url().startsWith('http'))errors.push('Remote access from portable file')})
 const $=q=>p.locator(q).first()
 const btn=(name,exact=false)=>p.getByRole('button',{name,exact}).first().click()
 const click=q=>$(q).click()
 const key=k=>p.keyboard.press(k)
 const snap=async tag=>{
  if(process.env.FAST)return
  await p.waitForTimeout(320)
  const over=await p.evaluate(()=>[...document.querySelectorAll('.content,.window,.tabs,button:not([hidden]),.row,.col,.actions,.creator')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(el=>el.className+' '+el.textContent.slice(0,23)+' '+(el.scrollWidth-el.clientWidth)))
  if(over.length)console.log(mode+' '+tag+' overflow',over.slice(0,4))
  await p.screenshot({path:output+mode+'-'+tag+'.png',timeout:14000})
 }
 const wait=s=>$(s).waitFor({state:'visible'})
 const game=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
 const close=()=>click('#overlay header .close')
 try{
  const start=Date.now()
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await wait('.begin')
  await p.waitForTimeout(1000);await snap(offline?'offline-title':'title');await btn('存档',true);await wait('.screen-slots');await close()
  await btn('开始旅程')
  await wait('#playerName')
  console.log(mode,'ready in',Date.now()-start)
  await p.locator('#playerName').fill('明月')
  await btn('女性',true)
  await btn('下一项容貌')
  await snap('create')
  await btn('选择出身');await snap('birth');await btn('选择旅伴')
  await snap('starter');await btn('前往世界');await p.locator('#worldCode').fill('IRIS17')
  await p.locator('#worldCode').blur();await snap('world');await btn('启程',true)
  await wait('#mini');await snap('town');let g=await game()
  assert(g&&g.seed==='IRIS17'&&g.name==='明月','new save missing or inconsistent')
  await key('t');await snap('pets')
  await click('.pet.selected');await snap('pet');await close()
  await click('.side .wish');await snap('wish');await btn('幻兽之森');await snap('wishpet')
  await btn('十连祈愿');await wait('.screen-summon');await snap('reveal')
  if(await p.locator('.reveal button').count())await click('.reveal button')
  await wait('.screen-results');await snap('result');await click('.pull');await snap('pull');await close()
  g=await game();assert.equal(g.wishes.length,10);assert.equal(g.bag[2],0)
  await click('.side .people');await snap('people');await click('.screen-people .choice');await snap('profile')
  await btn('寻访');await p.locator('.screen-talk').waitFor({timeout:24000});await snap('talk')
  await btn('聊聊',true);await btn('居民委托');await snap('job');await btn('接下委托');await close()
  await key('m');await wait('.screen-map');await snap('map');await close()
  await click('#nav .menu');await snap('menu')
  for(let [n,id] of Object.entries({行囊:'bag',角色:'character',手记:'journal',家园:'house',集市:'shop',制作:'craft',农田:'farm',成就:'awards',存档:'slots',设置:'settings',玩法:'help',休息:'rest'})){
    await p.locator('.menuGrid').getByRole('button',{name:n}).click()
    await wait('.screen-'+id);await snap(id);await key('Escape')
  }
  await btn('返回标题');await snap('continue')
  await p.reload({waitUntil:'domcontentloaded'})
  await btn('继续旅程');await wait('#mini')
  const reloaded=await game();assert.equal(reloaded.seed,g.seed);assert.equal(reloaded.wishes.length,10)
  assert.equal(reloaded.orders.length,1)
  assert.deepEqual(errors,[])
  console.log(mode,'PASS',Date.now()-start,'ms')
 }catch(e){
  await p.screenshot({path:output+mode+'-error.png',timeout:5000}).catch(()=>{})
  console.log('FAILED',mode,e.message,errors.slice(0,8),await p.locator('body').innerText({timeout:1300}).catch(()=>'').then(s=>s.slice(-400)))
  process.exitCode=1
 }finally{await ctx.close()}
}
async function main(){
 const server=live?null:serve(0)
 let browser
 try{
  if(server)await new Promise(r=>server.once('listening',r))
  browser=await ({chromium,webkit,firefox})[engine].launch({channel:engine==='chromium'?process.env.CHANNEL||'chrome':undefined,headless:true})
  const modes=args.length?args:['pc','phone','wide']
  const url=live||'http://127.0.0.1:'+server.address().port+'/starwish-realm/'
  while(modes.length)await Promise.all(modes.splice(0,2).map(k=>run(browser,k,url)))
 }finally{await browser?.close();server?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
