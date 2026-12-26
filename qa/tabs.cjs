const assert=require('node:assert/strict')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const serve=require('../tools/serve.cjs')
async function main(){
 const {create}=await import('../src/model.js'),{appearance}=await import('../src/people.js')
 const initial=create('TALE','星河',appearance('wind'))
 const server=serve(0)
 const b=await chromium.launch({channel:'chrome'})
 const context=await b.newContext({locale:'zh-CN'})
 const errors=[]
 try{
  const url='http://127.0.0.1:'+server.address().port+'/starwish-realm/'
  const [a,p]=await Promise.all([context.newPage(),context.newPage()])
  for(const page of [a,p]){
   page.setDefaultTimeout(16000)
   page.on('pageerror',e=>errors.push(e.message))
  }
  await a.addInitScript(g=>localStorage.setItem('starwish-realm.1.0',JSON.stringify(g)),initial)
  async function play(page){
   await page.goto(url)
   await page.getByRole('button',{name:'继续旅程'}).click()
   await page.locator('#nav').waitFor()
  }
  const button=(page,name)=>page.locator('#overlay').getByRole('button',{name,exact:true}).first().click()
  const snapshot=(page,id)=>page.evaluate(i=>JSON.parse(localStorage.getItem('starwish-realm.1.'+i)),id)
  await play(a)
  await a.keyboard.press('Escape')
  await play(p)
  await p.locator('.clockPill').click()
  await button(p,'睡到明早')
  await a.getByText('暂停自动保存',{exact:true}).waitFor()
  await button(a,'管理存档')
  const changed=await snapshot(a,0)
  assert.equal(changed.day,2)
  await a.locator('.screen-slots .slot').nth(1).getByRole('button',{name:'保存',exact:true}).click()
  const old=await snapshot(p,1)
  assert.equal(old.day,1)
  assert.equal(old.seed,changed.seed)
  assert.deepEqual(await snapshot(a,0),changed)
  await a.locator('#overlay header .close').click()
  await a.keyboard.press('t')
  await a.locator('.screen-pets').waitFor()
  assert.deepEqual(errors,[])
  assert.equal(await p.locator('.screen-message').getByText('暂停自动保存').count(),0)
  console.log('PASS: newer day 2 preserved in slot 1, older tab copied to slot 2')
 }finally{await b.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
