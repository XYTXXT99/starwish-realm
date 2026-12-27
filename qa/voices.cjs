const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),serve=require('../tools/serve.cjs')
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
const mode=process.env.BROWSER||'chromium'
const offline=process.argv.includes('--offline')
const remote=offline?require('node:url').pathToFileURL(path.resolve('offline/星愿大陆.html')).href:process.env.URL
;(async()=>{
 let browser,p
 const srv=remote?null:serve(0)
 if(srv&&!srv.listening)await require('node:events').once(srv,'listening')
 const base=remote||'http://127.0.0.1:'+srv.address().port+'/starwish-realm/'
 try{
   fs.mkdirSync('qa/results',{recursive:true})
   const errors=[],requests=[]
   browser=await ({chromium,webkit})[mode].launch({channel:mode==='chromium'?'chrome':undefined,headless:true})
   p=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN'})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(/call\d+\.mp3/.test(r.url())||offline&&r.url().startsWith('http'))requests.push(r.url())})
   await p.addInitScript(()=>{
     const settings={se:.66,music:0}
     localStorage.setItem('starwish-realm.1.settings',JSON.stringify(settings))
     window.calls=[]
     window.fallback=!window.AudioContext&&!window.webkitAudioContext
     if(window.fallback){
       const play=HTMLMediaElement.prototype.play
       HTMLMediaElement.prototype.play=function(){
         const source=this
         if(source.loop)return play.call(this)
         const call={rate:source.playbackRate,finished:false,time:0,src:source.src}
         window.calls.push(call)
         source.addEventListener('error',()=>call.error=source.error?.code)
         source.addEventListener('playing',()=>call.played=true)
         source.addEventListener('timeupdate',()=>call.time=Math.max(call.time,source.currentTime))
         source.addEventListener('pause',()=>call.finished=true)
         return play.call(this)
       }
       return
     }
     const start=AudioBufferSourceNode.prototype.start
     AudioBufferSourceNode.prototype.start=function(t,from,length){
       const sr=this.buffer.sampleRate
       const wave=this.buffer.getChannelData(0).slice(Math.round(sr*from),Math.round(sr*(from+length)))
       let peak=0,rms=0,early=0
       for(let j=0;j<wave.length;j++){
        const v=Math.abs(wave[j])
        peak=Math.max(peak,v)
        if(j<sr*.32)early=Math.max(early,v)
        rms+=v*v
       }
       const call={from,peak,early,power:Math.sqrt(rms/wave.length),rate:this.playbackRate.value,finished:false}
       this.addEventListener('ended',()=>call.finished=true)
       window.calls.push(call)
       return start.call(this,t,from,length)
     }
   })
   p.setDefaultTimeout(remote?60000:15500)
   const go=k=>p.getByRole('button',{name:k,exact:true}).first().click()
   const read=()=>p.evaluate(()=>window.calls)
   const vis=s=>p.locator(s).first().waitFor({state:'visible'})
   await p.goto(base+'?gallery=3&pose=frolic',{waitUntil:'domcontentloaded'})
   const fallback=await p.evaluate(()=>window.fallback)
   await vis('.fieldImage')
   assert.equal(requests.length,0)
   await go('听声音');await p.waitForFunction(()=>calls.length>0)
   if(fallback&&offline){
    await p.waitForFunction(()=>calls[0].played||calls[0].error)
    if((await read())[0].error===4){
      await p.getByText('浏览器不支持离线声音。',{exact:false}).first().waitFor()
      await go('进入游戏');await go('开始旅程');await go('选择出身');await go('选择旅伴');await go('前往世界');await go('启程');await vis('#nav')
      assert.deepEqual(errors,[])
      assert.deepEqual(requests,[])
      console.log('SKIP offline audio: native media refused the source, no Web Audio available. Fallback guidance and gameplay verified.')
      return
    }
   }
   await p.locator('.petSound').evaluate(el=>{el.click();el.click();el.click()})
   await p.waitForTimeout(40)
   assert.equal((await read()).length,1)
   for(let i=0;i<12;i++){
     await p.locator('.speciesIndex button').nth(i).click()
     await go('听声音')
     await p.waitForFunction(n=>calls.length===n,i+2)
     await p.waitForTimeout(fallback?565:260)
   }
   await p.waitForFunction(()=>calls.slice(0,-1).every(x=>x.finished))
   const all=(await read()).slice(1)
   for(const [i,sound] of all.entries()){
      if(fallback){assert(sound.played&&sound.time>0,'unplayed '+i+JSON.stringify(sound));continue}
      assert.equal(sound.from,0)
      assert(sound.peak>.025&&sound.peak<.95&&sound.power>.003&&sound.early>.006,JSON.stringify({i,...sound}))
   }
   if(fallback)assert.equal(new Set(all.map(x=>x.src)).size,12)
   if(!fallback||offline)assert.equal(new Set(requests).size,offline?0:12)
   console.log('12 distinct recordings, playback, response and interruption verified',fallback?'HTML media':all.map(x=>x.peak.toFixed(2)).join(' '))
   await go('进入游戏'); await vis('#landing')
   await go('设置')
   await p.locator('[data-range=se]').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input'))})
   await go('完成')
   await go('画册');await go('听声音')
   await p.getByText('音效已关闭。',{exact:false}).first().waitFor()
   assert.equal((await read()).length,13)
   await go('关闭');await go('设置')
   await p.locator('[data-range=se]').evaluate(el=>{el.value='70';el.dispatchEvent(new Event('input'))})
   await go('完成')
   await go('开始旅程');await go('选择出身');await go('选择旅伴');await go('前往世界');await go('启程')
   await vis('#nav')
   await p.keyboard.press('t');await p.locator('.menagerie .pet.selected').click()
   await p.locator('.scratch').click()
   await p.waitForFunction(()=>calls.length===14)
   await p.waitForTimeout(760)
   await go('追一片叶子')
   await p.waitForFunction(()=>calls.length===15)
   const last=(await read()).slice(-2)
   if(!fallback)assert.equal(last[0].from,0)
   assert(last[1].rate>last[0].rate)
   if(fallback)assert.equal(new Set(all.map(x=>x.src)).size,12)
   if(!fallback||offline)assert.equal(new Set(requests).size,offline?0:12)
   assert.deepEqual(errors,[])
   console.log('Mute, restore, caress and play',mode,offline?'offline':'online')
 }catch(e){
   if(p){console.log((await p.locator('body').innerText().catch(()=>'' )).slice(-350));await p.screenshot({path:'qa/results/voices-error.png'}).catch(()=>{})}
   throw e
 }finally{await browser?.close();srv?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
