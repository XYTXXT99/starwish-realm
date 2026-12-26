// Black box journey from an empty browser. Only read saved progress for assertions.
const fs=require('node:fs'),assert=require('node:assert/strict'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const engine=process.env.BROWSER||'chromium',url=process.env.URL
async function main(){
 const server=url?null:serve(0)
 const b=await ({chromium,webkit})[engine].launch({channel:engine==='chromium'?'chrome':undefined})
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(24000)
 const $=s=>p.locator(s).first(),click=s=>$(s).click()
 const go=(name,exact=true)=>p.getByRole('button',{name,exact}).first().click()
 const wait=s=>$(s).waitFor({state:'visible'})
 const key=k=>p.keyboard.press(k)
 const close=()=>click('#overlay header .close')
 const snap=async name=>{await p.waitForTimeout(290);await p.screenshot({path:'qa/results/arc-'+name+'.png'})}
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
 const errors=[]
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 try{
  fs.mkdirSync('qa/results',{recursive:true})
  await p.goto(url||'http://127.0.0.1:'+server.address().port+'/starwish-realm/',{waitUntil:'domcontentloaded'})
  await go('开始旅程');await go('选择出身');await go('行商学徒',false);await go('选择旅伴')
  await go('灯火狐');await go('漫游');await go('前往世界')
  await $('#worldCode').fill('IRIS17');await $('#worldCode').blur();await go('启程')
  await wait('#mini')
  assert.equal((await state()).pet,2)
  const path=async title=>{
    await wait('.screen-journal')
    await p.locator('.screen-journal .slot').filter({hasText:title}).first().getByRole('button').first().click()
  }
  const decide=async k=>{
    await go('确定选择')
    await wait('.screen-message')
    assert.equal((await state()).story,k)
    console.log('Chapter '+k,'complete')
    await go('确定')
  }
  await key('l');await snap('journal')
  await path('录下一阵风');await snap('guide')
  await go('跟踪目标')
  for(let i=1;i<=4;i++){
    if(i===4){
      await click('.clockPill');await go('睡到明早');await go('出门')
    }
    await click('#hint .trail');await go('寻找宝箱')
    await p.waitForFunction(i=>JSON.parse(localStorage.getItem('starwish-realm.1.0')).stats.chest===i,i)
  }
  await click('#hint .trail');await go('选择这条路');await decide(1)
  const buy=async n=>{
    await go('购买 ·',false)
    for(let i=1;i<n;i++)await go('增加')
    await p.locator('.screen-trade button.primary').click()
    await wait('.screen-guide')
  }
  await path('让渡船从这里出发')
  if(await $('.screen-guide').isVisible()){await buy(1);await go('选择这条路')}
  await decide(2)
  await path('点起一盏孵化灯')
  if(await $('.screen-guide').isVisible()){await buy(6-((await state()).bag[6]||0));await go('选择这条路')}
  await decide(3)
  await path('邀云朵吃早餐');await decide(4)
  await path('交给占星师')
  if(await $('.screen-guide').isVisible()){await buy(3-((await state()).bag[7]||0));await go('选择这条路')}
  await decide(5)
  await path('画下热气腾腾的家')
  await go('去制作')
  const bread=p.locator('.screen-craft .slot').filter({hasText:'乡村面包'}).first()
  for(let i=0;i<8;i++){
    if(((await state()).bag[13]||0)<2){
     await bread.getByRole('button',{name:'找材料'}).click()
     await buy(16-(await state()).bag[13])
     await key('Escape')
    }
    await bread.getByRole('button',{name:'制作',exact:true}).click()
  }
  await key('Escape');await go('选择这条路');await decide(6)
  await wait('.screen-ending');await snap('ending')
  await go('继续自由生活')
  const complete=await state()
  assert.equal(complete.ending,true);assert.equal(complete.stats.craft,8)
  assert.equal(complete.stats.kill,undefined);assert.equal(complete.tracking,null)
  await p.reload();await go('继续旅程');await wait('#mini')
  assert.equal((await state()).story,6);assert.deepEqual(errors,[])
  console.log('PASS 6 chapters, 0 battles, 4 chests, 8 recipes, persistent ending')
 }catch(e){
  await snap('error').catch(()=>{})
  console.log('Last screen',(await p.locator('body').innerText()).slice(-560))
  throw e
 }finally{await b.close();server?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
