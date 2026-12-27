const assert=require('node:assert/strict')
const serve=require('../tools/serve.cjs')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
async function main(){
 const [{create},{appearance},{poseNames,poseKeys}]=await Promise.all(['model','people','pet-art'].map(x=>import('../src/'+x+'.js')))
 const world=create('ASTRA','桔梗',appearance('ASTRA'),1,0,2)
 world.partners=world.npcs.slice(18).map(x=>x.id)
 for(let i=0;i<12;i++)world.animals[i]={love:30,nick:''}
 const server=serve(0),browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await browser.newPage({viewport:{width:1366,height:768}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(15000)
   const cdp=await p.context().newCDPSession(p)
   await p.addInitScript(data=>{
    localStorage.setItem('starwish-realm.1.0',data)
    // Weak references avoid keeping the very resources that are being tested alive.
    const seen=new WeakSet(),refs=[]
    function track(obj,kind){
     if(obj&&!seen.has(obj)){
       refs.push([kind,new WeakRef(obj)]);seen.add(obj)
     }
    }
    const canvas=HTMLCanvasElement.prototype.getContext,image=Image.prototype.decode,bitmap=window.createImageBitmap
    HTMLCanvasElement.prototype.getContext=function(...args){track(this,'canvas');return canvas.apply(this,args)}
    Image.prototype.decode=function(...args){track(this,'images');return image.apply(this,args)}
    if(bitmap)window.createImageBitmap=async function(...args){const b=await bitmap(...args);track(b,'bitmaps');return b}
    window.census=()=>{
      const sizes={canvas:0,images:0,bitmaps:0}
      for(const [k,ref] of refs){
        const x=ref.deref()
        if(x)sizes[k]+=(x.naturalWidth||x.width)*(x.naturalHeight||x.height)
      }
      const pixels=Object.values(sizes).reduce((x,y)=>x+y,0)
      return {...Object.fromEntries(Object.entries(sizes).map(([k,v])=>[k,Math.round(v*4/1048576)])),surfaceMiB:Math.round(pixels*4/1048576)}
    }
   },JSON.stringify(world))
   const tick=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const census=async label=>{
    await tick()
    await cdp.send('HeapProfiler.collectGarbage')
    const {nodes}=await cdp.send('Memory.getDOMCounters'),{usedSize}=await cdp.send('Runtime.getHeapUsage')
    const data={...await p.evaluate(()=>census()),nodes,jsMiB:Math.round(usedSize/1048576)}
    console.log(label,JSON.stringify(data))
    return data
   }
   const go=(name,exact=true)=>p.getByRole('button',{name,exact}).first().click()
   const visible=s=>p.locator(s).first().waitFor({state:'visible'})
   await p.goto('http://127.0.0.1:'+server.address().port+'/starwish-realm/')
   await go('继续旅程');await visible('#nav');await p.waitForTimeout(500)
   await census('town')
   let warmed
   for(let pass=0;pass<(+process.env.LAPS||2);pass++){
    await p.keyboard.press('c')
    for(let j=0;j<2;j++){
     if(j)await go('契约伙伴')
     const list=p.locator('#overlay button.choice')
     const n=await list.count()
     assert.equal(n,j?world.partners.length:18)
     for(let i=0;i<n;i++){
       await list.nth(i).click()
       await visible('.bio canvas.big')
       await tick()
       await go('返回')
     }
    }
    await go('关闭')
    if(!pass)await census('people')
    await p.keyboard.press('l');await go('生灵画册')
    for(let i=0;i<12;i++){
     await p.locator('.speciesIndex button').nth(i).click()
     for(let k=1;k<poseNames.length;k++){
       await go(poseNames[k])
       await visible(`.fieldImage[data-art="${i}"][data-pose="${poseKeys[k]}"]`)
     }
     await go('故事');await visible('.storyPainting.painted');await go('返回')
    }
    await go('关闭')
    if(!pass)await census('artbook')
    for(const name of ['月光森林','星沉海岸','深星遗迹','风铃镇']){
      await p.keyboard.press('m');await go(name,false)
      await p.waitForSelector('#overlay[hidden]',{state:'attached'})
      await tick()
    }
    await p.waitForTimeout(700)
    const data=await census('round '+(pass+1))
    if(warmed){
      assert(data.surfaceMiB<=warmed.surfaceMiB+12,'growing retained drawing surfaces')
      assert(data.nodes<warmed.nodes+350,'detached menus retained')
      assert(data.jsMiB<=warmed.jsMiB+4,'growing JS heap')
    }else warmed=data
    assert.deepEqual(errors,[])
   }
   console.log('Reported surface sizes use RGBA pixel equivalents, not process memory.')
 }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
