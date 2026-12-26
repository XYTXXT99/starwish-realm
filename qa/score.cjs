const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const serve=require('../tools/serve.cjs'),path=require('node:path'),assert=require('node:assert/strict')
const offline=process.argv.includes('--offline')
const url=offline?require('node:url').pathToFileURL(path.resolve('offline/星愿大陆.html')).href:process.env.URL
async function main(){
 const server=url?null:serve(0)
 const browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.setDefaultTimeout(35000)
 p.on('pageerror',err=>errors.push(err.message))
 await p.addInitScript(()=>{
   const Original=window.Audio
   window.tracks=[]
   window.Audio=class extends Original{
     constructor(src){
      super(src)
      tracks.push(this)
     }
   }
   const originalSource=AudioContext.prototype.createMediaElementSource
   AudioContext.prototype.createMediaElementSource=function(el){
      const tap=this.createAnalyser(),source=originalSource.call(this,el)
      const connect=source.connect.bind(source)
      source.connect=dest=>{
       const result=connect(dest)
       dest.connect(tap);el.tap=tap
       return result
      }
      return source
   }
 })
 const go=name=>p.getByRole('button',{name}).first().click()
 const visit=async name=>{await p.keyboard.press('m');await go(name);await p.locator('#overlay[hidden]').waitFor({state:'attached'})}
 const check=async index=>{
   await p.waitForFunction(k=>tracks.length>0&&tracks.every((track,i)=>i===k?!track.paused&&track.currentTime>.2:track.paused),index)
   if(index<0)return
   const d=await p.evaluate(async k=>{
     const el=tracks[k],f=new Float32Array(1024),time=el.currentTime
     let signal=0
     for(let n=0;n<20;n++){
       await new Promise(done=>setTimeout(done,80))
       el.tap.getFloatTimeDomainData(f)
       if(n>=9)signal=Math.max(signal,Math.max(...f)-Math.min(...f))
     }
     return {duration:el.duration,signal:Math.round(signal*10000),loop:el.loop,advancing:el.currentTime!==time&&!el.paused}
   },index)
   console.log(index,d)
   assert(Math.abs(d.duration-[96,90.667,81.6][index])<.15&&d.signal>0&&d.loop&&d.advancing)
 }
 const visibility=hidden=>p.evaluate(hidden=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
   document.dispatchEvent(new Event('visibilitychange'))
 },hidden)
 try{
   await p.goto(url||'http://127.0.0.1:'+server.address().port+'/')
   await go('开始旅程')
   await go('选择出身');await go('选择旅伴');await go('前往世界');await go('启程')
   await p.locator('#mini').waitFor()
   await check(0)
   await visit('月光森林');await check(1)
   await visit('星沉海岸');await check(1)
   await visit('深星遗迹');await check(2)
   await visibility(true);await check(-1);await visibility(false);await check(2)
   await visit('月光森林');await visit('深星遗迹');await visit('风铃镇');await check(0)
   await p.keyboard.press('Escape');await go('设置')
   await p.getByLabel('音乐').fill('0');await check(-1)
   await p.getByLabel('音乐').fill('30');await check(0)
   assert.deepEqual(errors,[])
   console.log('PASS',offline?'portable music':'area music')
 }finally{await browser.close();server?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
