const fs=require('node:fs')
const assert=require('node:assert/strict')
const serve=require('../tools/serve.cjs')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/.local']}))
;(async()=>{
 const srv=serve(0)
 fs.mkdirSync('qa/results',{recursive:true})
 let browser
 try{
   browser=await chromium.launch({headless:true,channel:'chrome'})
   let p=await browser.newPage({viewport:{width:1130,height:980}})
   p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1})
   for(let kind of ['pets','wild'])for(let tone of ['dark','pale']){
     await p.goto('http://127.0.0.1:'+srv.address().port+'/starwish-realm/qa/menagerie.html?freeze&'+tone+'&'+kind)
     await p.waitForFunction(()=>window.ready)
     const bytes=await p.locator('#atlas').evaluate(cv=>cv.toDataURL())
     const buffer=Buffer.from(bytes.split(',')[1],'base64')
     fs.writeFileSync('qa/results/atlas-'+kind+'-'+tone+'.png',buffer)
     assert(buffer.length>360000)
     console.log(kind,tone,buffer.length)
   }
 }finally{await browser?.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
