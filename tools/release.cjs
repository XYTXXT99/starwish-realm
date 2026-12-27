const fs=require('node:fs')
const {createHash}=require('node:crypto')
const omit=new Set(['cloaks','monsters','pets','wardrobe','walkF','walkM'])
function writeManifest(){
 const media=fs.readdirSync('assets').filter(f=>/^[a-zA-Z0-9-]+\.(?:webp|mp3)$/.test(f)&&!omit.has(f.split('.')[0])).sort()
 const files=['index.html','icon.svg','style.css','game.js',...media.map(f=>'assets/'+f)]
 const manifest=files.map(file=>{
    const bytes=fs.readFileSync(file)
    return [file,bytes.length,createHash('sha256').update(bytes).digest('hex')]
 })
 fs.writeFileSync('assets/release.json','[\n'+manifest.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n')
}
module.exports=writeManifest
