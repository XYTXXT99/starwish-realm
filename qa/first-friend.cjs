const assert=require('node:assert/strict'),fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const mode=process.env.BROWSER||'chromium',remote=process.env.URL
async function main(){
 const {creatures,petValues}=await import('../src/catalog.js')
 const srv=remote?null:serve(0),browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
 try{
  const base=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
  fs.mkdirSync('qa/results',{recursive:true})
  const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(remote?50000:14000)
  const go=name=>p.getByRole('button',{name,exact:true}).first().click()
  const snap=async tag=>{
   await p.waitForTimeout(250)
   const over=await p.evaluate(()=>[...document.querySelectorAll('#overlay .content,#overlay .window,.creation,.creator,.firstScene,.heading,.steps,.creator button')].filter(e=>e.scrollWidth>e.clientWidth+3&&e.clientHeight>0).map(e=>e.className+' '+(e.scrollWidth-e.clientWidth)))
   assert.deepEqual(over,[])
   if(/(wild|pair)$/.test(tag)){
     const panel=await p.evaluate(()=>{
       const c=document.querySelector('.content'),nav=c.querySelector('.creator .actions')
       return {scroll:c.scrollTop,excess:c.scrollHeight-c.clientHeight,hidden:Math.round(nav.getBoundingClientRect().bottom-c.getBoundingClientRect().bottom)}
     })
     console.log(tag,panel)
     if(!process.env.REVIEW)assert(panel.hidden<=0&&panel.scroll===0,'cropped controls or stale scroll at '+tag)
   }
   if(!process.env.FAST)await p.screenshot({path:'qa/results/first-'+tag+'.png'})
  }
  await p.goto(base+'?world=IRIS17',{waitUntil:'domcontentloaded'})
  await go('开始旅程');await p.locator('#playerName').fill('若安')
  await go('选择出身');await go('选择旅伴')
  for(const [j,[width,height]] of [[1366,768],[390,844],[320,568],[844,390],[768,1024],[360,640]].entries()){
   const id=[1,2,3,7,2,7][j]
   await p.setViewportSize({width,height})
   await go(creatures[id])
   await p.locator('.firstScene .petPortrait[data-pose="wild"]').waitFor()
   await p.locator('#firstNick').fill('麦芽'+id)
   const bonus=await p.locator('.starterBonus').innerText()
   assert(bonus.includes(String(petValues[id])))
   await snap(j+'-wild')
   for(const [name,key] of [['摸摸'+creatures[id],'nuzzle'],['一起玩','frolic']]){
     await go(name)
     await p.locator('.firstScene .petPortrait[data-pose="'+key+'"]').waitFor()
     assert(await p.locator('.firstScene .petPortrait').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(x=>x>155)))
     assert.equal(await p.locator('#firstNick').inputValue(),'麦芽'+id)
     await snap(j+'-'+key)
   }
   await go('前往世界');await p.locator('.journeyPair').waitFor()
   assert((await p.locator('.heroCaption').innerText()).includes('麦芽'+id))
   await snap(j+'-pair');await go('上一步')
  }
  await go('灯火狐')
  assert.equal(await p.locator('#firstNick').inputValue(),'麦芽2')
  await p.locator('#firstNick').fill('松露')
  await go('前往世界');await go('启程');await p.locator('#nav').waitFor()
  await p.reload();await go('继续旅程');await p.locator('#nav').waitFor()
  const g=await p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
  assert.equal(g.name,'若安');assert.equal(g.animals[2].nick,'松露');assert.equal(g.animals[2].love,0)
  assert.deepEqual(Object.keys(g.animals),['2'])
  assert.deepEqual(errors,[])
  console.log(mode,'4 starters, real poses on 6 viewports, bonuses, preserved nicknames and single ownership verified')
 }finally{srv?.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
