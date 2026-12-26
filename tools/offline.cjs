const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
process.chdir(root)
require('./build.cjs')
const exclude=new Set(['cloaks','monsters','pets','wardrobe','walkF','walkM'])
const list=fs.readdirSync('assets').filter(f=>/^[a-zA-Z0-9-]+\.(webp|mp3)$/.test(f)&&!exclude.has(f.split('.')[0]))
const assets=Object.fromEntries(list.map(f=>['assets/'+f,fs.readFileSync('assets/'+f).toString('base64')]))
const js=fs.readFileSync('game.js','utf8')
const css=fs.readFileSync('style.css','utf8')
const setup=`(function(){
 const bag=globalThis.STAR_EMBED=Object.create(null)
 const node=document.getElementById('assets')
 let media=JSON.parse(node.textContent)
 node.remove()
 for(const key in media){
   const value=atob(media[key]),bytes=new Uint8Array(value.length)
   for(let i=0;i<value.length;i++)bytes[i]=value.charCodeAt(i)
   let mime=key.endsWith('.mp3')?'audio/mpeg':'image/webp'
   bag[key]=URL.createObjectURL(new Blob([bytes],{type:mime}))
   delete media[key]
 }
 const css=${JSON.stringify(css)}
 const style=document.createElement('style')
 style.textContent=css.replace(/url\\((?:\\.\\/)?(assets\\/[a-zA-Z0-9-]+\\.webp)\\)/g,(_,file)=>'url('+bag[file]+')')
 document.head.appendChild(style)
 document.querySelector('.titleLogo').src=bag['assets/logo.webp']
})();`
const html=fs.readFileSync('index.html','utf8')
 .replace(/<link rel="(preload|stylesheet|manifest)"[^>]+>/g,'')
 .replace('href="./icon.svg"','href="data:image/svg+xml;base64,'+fs.readFileSync('icon.svg').toString('base64')+'"')
 .replace('src="assets/logo.webp"','')
 .replace(/<script src="game.js"[^>]*><\/script>/,()=>'<script type="application/json" id="assets">'+JSON.stringify(assets)+'</script>\n<script>'+setup+'\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
const file='offline/星愿大陆.html'
fs.mkdirSync('offline',{recursive:true})
fs.writeFileSync(file,html)
console.log(file,list.length+' embedded files',Math.round(Buffer.byteLength(html)/10485.76)/100+' MiB')
