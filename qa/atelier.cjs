const assert=require('node:assert/strict'),fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const remote=process.env.URL,mode=process.env.BROWSER||'chromium'
;(async()=>{
 let browser
 const srv=remote?null:serve(0)
 if(srv&&!srv.listening)await require('node:events').once(srv,'listening')
 const base=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
 try{
  fs.mkdirSync('qa/results',{recursive:true})
  browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
  const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
  p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1})
  p.on('response',r=>{if(r.status()>=400){console.log(r.status(),r.url().slice(0,90));process.exitCode=1}})
  p.setDefaultTimeout(remote?60000:14000)
  const q=s=>p.locator(s).first(),vis=s=>q(s).waitFor({state:'visible'})
  const find=k=>p.getByRole('button',{name:k,exact:true}).first(),go=k=>find(k).click()
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
  async function snap(tag){
    await p.waitForTimeout(270)
    const invalid=await p.evaluate(()=>[...document.querySelectorAll('.content,.window,.atelier,.grid,.counter,.creator,.mirrorBar')].filter(e=>e.clientHeight>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.className))
    assert.deepEqual(invalid,[])
    if(!process.env.FAST)await p.screenshot({path:'qa/results/look-'+tag+'.png'})
  }
  const ink=sel=>p.locator(sel).evaluateAll(nodes=>nodes.map(cv=>{
    const buf=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data
    let n=0;for(let j=3;j<buf.length;j+=4)if(buf[j]>=128)n++
    return n
  }))
  await p.goto(base+'?world=FLAIR',{waitUntil:'domcontentloaded'})
  await go('开始旅程')
  await q('#playerName').fill('月杏')
  for(let sex of ['女性','男性']){
    await go(sex)
    await go('挑选容貌')
    const ids=new Set()
    for(let j=0;j<3;j++){
      assert((await ink('.miniFace')).every(n=>n>7500))
      assert.equal(await p.locator('.identity').count(),18)
      for(let n of await p.locator('.identity small').allTextContents())ids.add(n)
      await go('下一页容貌')
    }
    assert.equal(ids.size,54)
    await snap(sex==='女性'?'women':'men')
    await go('异族')
    assert((await p.locator('.identity').count())>0)
    await q('.identity').click()
    if(sex==='女性')await go('取消')
  }
  await go('发色光泽');await go('鸢尾');await go('下一色阶')
  await go('瞳色');await go('祖母绿')
  await snap('iris')
  await go('衣装染色');await go('潮汐');await go('看全身');await go('走几步')
  await snap('body')
  assert((await ink('.fabric')).every(n=>n>1600))
  assert((await ink('.costume'))[0]>24000)
  await go('选好啦');await vis('#playerName')
  assert.equal(await q('#playerName').inputValue(),'月杏')
  await go('选择出身');await go('选择旅伴');await go('前往世界');await go('启程');await vis('#nav')
  const before=await save()
  assert.equal(before.look.male,1)
  assert.equal(before.look.shade%8,6)
  assert.equal(before.look.eyes,11)
  assert.equal(Math.floor(before.look.coat/12),9)
  assert(!before.npcs.some(n=>n.look.face===before.look.face))
  await p.keyboard.press('p');await go('换装');await go('本色');await go('取消')
  assert.deepEqual((await save()).look,before.look)
  await go('换装');await go('朱砂');await go('确定换装')
  assert.equal(Math.floor((await save()).look.coat/12),7)
  await go('关闭')
  await p.reload({waitUntil:'domcontentloaded'})
  await go('新的旅程');await go('挑选容貌')
  for(let [w,h] of [[390,844],[320,568],[844,390],[768,1024]]){
    await p.setViewportSize({width:w,height:h});await go('容貌');await snap('picker'+w)
    await go('衣装染色');await snap('dye'+w)
  }
  console.log('Atelier passes, including 108 unique face indices, walking outfit, tint and restore')
 }finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
