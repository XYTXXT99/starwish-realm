const assert=require('node:assert/strict')
const fs=require('node:fs'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const out='qa/results/',env=process.env
const engine=env.BROWSER||'chromium'
async function main(){
 const [{create},{appearance}]=await Promise.all(['model','people'].map(k=>import('../src/'+k+'.js')))
 const g=create('LEGEND-IRIS17','星野',appearance('R',0),0,1,0)
 if(env.LONG_NAMES){g.name='山川湖海风雪长夜月明';g.animals[0].nick='这是一只铃羽龙哦';g.npcs[0].name='向日葵盛开的方向'}
 g.look.face=0;g.npcs[0].look=appearance('Sea',1);g.npcs[0].look.face=1
 g.npcs[0].affinity=64;g.npcs[0].secret=9;g.npcs[0].job='画师'
 g.party=[0]
 const server=env.URL?null:serve(0)
 const b=await ({chromium,webkit})[engine].launch({channel:engine==='chromium'?'chrome':undefined})
 const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 p.setDefaultTimeout(25000)
 await p.addInitScript(s=>{if(!localStorage.getItem('starwish-realm.1.0'))localStorage.setItem('starwish-realm.1.0',s)},JSON.stringify(g))
 const key=k=>p.keyboard.press(k)
 const q=s=>p.locator(s).first()
 const go=(name,exact=true)=>p.getByRole('button',{name,exact}).first().click()
 const snap=async name=>{
   await p.waitForTimeout(250)
   const wider=await p.evaluate(()=>[...document.querySelectorAll('.content,.speech,.window,.choice,.inviteScene,.actions,.col,.letterHead')].filter(e=>e.scrollWidth>e.clientWidth+2).map(el=>el.className))
   assert.deepEqual(wider,[])
   await p.screenshot({path:out+'album-'+name+'.png'})
 }
 const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starwish-realm.1.0')))
 const close=()=>q('#overlay header .close').click()
 const visit=async()=>{
   await key('c');await q('.screen-people .choice').click()
   await go('对话');await go('一起出游')
 }
 const photo=async label=>{
   await q('.travelPrint img').waitFor({state:'visible'})
   await snap(label)
   const [f]=await Promise.all([p.waitForEvent('download'),go('保存纪念画')])
   const data=fs.readFileSync(await f.path())
   assert.equal(data.readUInt32BE(16),1560);assert.equal(data.readUInt32BE(20),1010)
   fs.writeFileSync(out+'print-'+label+'.png',data)
 }
 try{
   fs.mkdirSync(out,{recursive:true})
   await p.goto(env.URL||'http://127.0.0.1:'+server.address().port+'/starwish-realm/')
   await go('继续旅程');await q('#mini').waitFor()
   for(let i=0;i<3;i++){
    if(i===1)await p.setViewportSize({width:360,height:670})
    if(i===2)await p.setViewportSize({width:854,height:390})
    await visit()
    await snap('dest'+i)
    await q('.inviteScene').click()
    await snap('outing'+i)
    await q('.stroll .choice').click()
    await snap('thanks'+i)
    await go('纪念画')
    await photo('duo'+i);await close()
    await q('.clockPill').click();await go('睡到明早');await go('出门')
    await key('c');await go('信件与回忆',false)
    await snap('mail'+i)
    await q('.screen-album .choice').click()
    await snap('letter'+i)
    await go('收下随信礼物')
    await close()
    const save=await load()
    assert.equal(save.npcs[0].pages[i].opened,true)
   }
   await p.setViewportSize({width:1280,height:720})
   await key('Escape')
   await q('.shareWorld').click();await go('旅行纪念画')
   await photo('solo')
   assert.deepEqual(errors,[])
   assert.equal((await load()).stats.oath,1)
   console.log(engine,'PASS 3 personal chapters, 3 letters, 4 keepsakes at desktop/portrait/landscape')
 }catch(e){
   await p.screenshot({path:out+'album-error.png'}).catch(()=>{})
   console.log('last scene',(await p.locator('body').innerText()).slice(-550))
   throw e
 }finally{await b.close();server?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
