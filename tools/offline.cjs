const fs=require('node:fs')
const path=require('node:path')
process.chdir(path.resolve(__dirname,'..'))
require('./build.cjs')
async function generate(){
 const {assetEntry,portableParts,shellFiles}=await import('../src/standalone.js')
 const files=Object.fromEntries(shellFiles.map(file=>[file,fs.readFileSync(file,file==='icon.svg'?'base64':'utf8')]))
 const media=JSON.parse(fs.readFileSync('assets/release.json','utf8')).filter(([file])=>file.startsWith('assets/'))
 const assets=media.map(([file],i)=>assetEntry(file,fs.readFileSync(file).toString('base64'),i))
 const output='offline/星愿大陆.html'
 fs.mkdirSync('offline',{recursive:true})
 const fd=fs.openSync(output,'w')
 try{for(const data of portableParts(files,assets))fs.writeFileSync(fd,data)}
 finally{fs.closeSync(fd)}
 console.log(output,media.length+' embedded files',(fs.statSync(output).size/1048576).toFixed(2)+' MiB')
}
generate().catch(err=>{console.error(err);process.exitCode=1})
