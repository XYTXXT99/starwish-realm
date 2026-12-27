const assert=require('node:assert/strict'),fs=require('node:fs')
const serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const mode=process.env.BROWSER||'chromium',remote=process.env.URL
async function main(){
 const server=remote?null:serve(0),browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
 try{
  const [{create},{appearance}]=await Promise.all(['model','people'].map(x=>import('../src/'+x+'.js')))
  fs.mkdirSync('qa/results',{recursive:true})
  const g=create('IRIS17','故乡吹来的晚风',appearance('BY'),1,0,2)
  const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},isMobile:true,locale:'zh-CN'})
  p.setDefaultTimeout(remote?55000:14000)
  const issues=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const wait=s=>p.locator(s).first().waitFor({state:'visible'})
  const go=(name,exact=true)=>p.getByRole('button',{name,exact}).first().tap()
  await p.addInitScript(data=>localStorage.setItem('starwish-realm.1.0',data),JSON.stringify(g))
  await p.goto(remote||'http://127.0.0.1:'+server.address().port+'/starwish-realm/')
  await go('继续旅程');await wait('#nav');await p.locator('.quick.pets').tap()
  await wait('.screen-pets')
  assert.equal(await p.locator('#toast .transient').count(),0)
  await go('关闭')
  await p.locator('#nav .menu').tap();await p.locator('.menuGrid').getByRole('button',{name:'玩法'}).tap()
  await p.setViewportSize({width:320,height:568})
  await go('幻兽')
  assert(await p.locator('.screen-help .content').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await go('散步相册');await wait('.walkLead');await go('关闭')
  await p.keyboard.press('m');await go('月光森林',false)
  const sizes=[[320,568],[340,596],[360,640],[390,844],[430,932],[568,320],[667,375],[740,360],[844,390],[896,414],[960,540],[960,561],[1024,600],[1280,720],[768,1024],[1366,768]]
  const frames=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  for(const lefty of [false,true]){
   if(lefty){
    await p.locator('#nav .menu').tap();await p.locator('.menuGrid').getByRole('button',{name:'设置'}).tap()
    await go('左手操作');await go('完成');await go('关闭')
   }
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await frames()
    const bad=await p.evaluate(()=>{
      const issues=[]
      const buttons=[...document.querySelectorAll('#hud button,.stick')].filter(el=>el.getClientRects().length&&!el.closest('[hidden],.hide'))
      const name=b=>b.getAttribute('aria-label')||b.className||b.title
      const profile=document.querySelector('#status .profile').getBoundingClientRect()
      const mini=document.querySelector('#nav .miniature').getBoundingClientRect()
      if(profile.right+3>mini.left)issues.push('portrait overlaps map')
      for(const el of buttons){
        const {x,y,width,height,right,bottom}=el.getBoundingClientRect()
        if(x<-1||y<-1||right>innerWidth+1||bottom>innerHeight+1)issues.push('clipped '+name(el))
        const tests=[[.5,.5],[.21,.5],[.79,.5],[.5,.24],[.5,.76]]
        for(const [u,v] of tests){
          const hit=document.elementFromPoint(x+width*u,y+height*v)
          if(hit&&!el.contains(hit)){
             issues.push(name(el)+' covered by '+name(hit.closest('button')||hit));break
          }
        }
      }
      return issues
    })
    const tag=width+'x'+height+(lefty?'-left':'')
    if(bad.length)issues.push([tag,...bad])
    if(!process.env.FAST&&(bad.length||[320,390,568,844,1024,1366].includes(width)))await p.screenshot({path:'qa/results/hud-'+tag+'.png'})
   }
  }
  assert.deepEqual(errors,[])
  console.log('touch checks',JSON.stringify(issues))
  assert.deepEqual(issues,[])
  console.log(mode,sizes.length*2,'HUD layouts pass in both handedness modes')
 }finally{server?.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
