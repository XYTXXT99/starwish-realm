const serve=require('../tools/serve.cjs'),fs=require('node:fs')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const url=process.env.URL
async function main(){
 const server=url?null:serve(0)
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling']})
 const p=await browser.newPage({viewport:{width:1366,height:768}})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 try{
  fs.mkdirSync('qa/results',{recursive:true})
  await p.addInitScript(()=>{
    window.framesMs=[];window.long=[]
    let prev=0
    requestAnimationFrame(function tick(t){if(prev>0)framesMs.push(t-prev);prev=t;requestAnimationFrame(tick)})
    if(window.PerformanceObserver) new PerformanceObserver(a=>a.getEntries().forEach(e=>long.push(Math.round(e.duration)))).observe({entryTypes:['longtask']})
  })
  let now=Date.now()
  const output=label=>{console.log(label,Date.now()-now);now=Date.now()}
  const mark=async()=>{
   console.log(await p.evaluate(()=>{
    const samples=framesMs.splice(0),slow=long.splice(0)
    let total=samples.reduce((a,b)=>a+b,0),fps=Math.round(1000*samples.length/total)
    return {fps,count:samples.length,worst:Math.round(Math.max(...samples)),p95:samples.sort((x,y)=>x-y)[Math.floor(samples.length*.95)],slow:slow.slice(-10)}
   }))
  }
  const go=name=>p.getByRole('button',{name}).first().click()
  const base=url||'http://127.0.0.1:'+server.address().port+'/'
  await p.goto(base+(process.env.PREPARE?'?world=IRIS17':''))
  await go('开始旅程');await p.locator('#playerName').waitFor();output('load')
  await go('选择出身');await go('选择旅伴');await go('前往世界')
  await p.locator('#worldCode').fill(process.env.SEED||'IRIS17');await p.locator('#worldCode').blur()
  if(process.env.PREPARE)await p.waitForTimeout(2100)
  await mark()
  for(let [i,n] of ['启程','月光森林','星沉海岸','深星遗迹','风铃镇'].entries()){
   if(i)await p.keyboard.press('m')
   now=Date.now()
   await go(n)
   await p.waitForSelector('#overlay[hidden]',{state:'attached'})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   output(n+' visible')
   await mark()
   await p.waitForTimeout(3400)
   await mark()
   await p.screenshot({path:'qa/results/scene'+i+'.png',timeout:35000})
   output(n+' captured')
  }
 }finally{await browser.close();server?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
