// Shared by the local build and the optional in-browser export. Only released files
// are embedded. Save slots, preferences and the current page are never serialized.
export const shellFiles=['index.html','icon.svg','style.css','game.js']
export function assetEntry(path,data,index){
 if(!/^assets\/[a-zA-Z0-9-]+\.(?:webp|mp3)$/.test(path))throw Error('Unknown game asset')
 return (index?',':'')+JSON.stringify(path)+':"'+data+'"'
}
export function portableParts(files,assets){
 const html=files['index.html']
  .replace(/<link rel="(preload|stylesheet|manifest)"[^>]+>/g,'')
  .replace('href="./icon.svg"','href="data:image/svg+xml;base64,'+files['icon.svg']+'"')
  .replace('src="assets/logo.webp"','')
 const split=html.split(/<script src="game.js"[^>]*><\/script>/)
 if(split.length!==2)throw Error('Missing game entry point')
 const js=files['game.js'].replace(/<\/script/gi,'<\\/script')
 const setup=`(function(){
 const bag=globalThis.STAR_EMBED=Object.create(null)
 const node=document.getElementById('assets')
 const media=JSON.parse(node.textContent)
 node.remove()
 for(const key in media){
   const value=atob(media[key]),bytes=new Uint8Array(value.length)
   for(let i=0;i<value.length;i++)bytes[i]=value.charCodeAt(i)
   const mime=key.endsWith('.mp3')?'audio/mpeg':'image/webp'
   bag[key]=URL.createObjectURL(new Blob([bytes],{type:mime}))
   delete media[key]
 }
 const css=${JSON.stringify(files['style.css'])}
 const style=document.createElement('style')
 style.textContent=css.replace(/url\\((?:\\.\\/)?(assets\\/[a-zA-Z0-9-]+\\.webp)\\)/g,(_,file)=>'url('+bag[file]+')')
 document.head.appendChild(style)
 document.querySelector('.titleLogo').src=bag['assets/logo.webp']
})();`
 return [split[0],'<script type="application/json" id="assets">{',...assets,'}</script>\n<script>',setup,'\n',js,'</script>',split[1]]
}
