import {assetEntry,portableParts,shellFiles} from './standalone.js'
import {actions,icon,note,heading,meter} from './ui.js'
const summarize=bytes=>(bytes/1048576).toFixed(1)+' MB'
const manifestPath='assets/release.json'
function parseManifest(list){
 if(!Array.isArray(list)||list.length<=shellFiles.length||list.length>600)throw Error()
 const paths=new Set()
 let size=0
 for(let i=0;i<list.length;i++){
   const [name,count,sha]=list[i]
   if(typeof name!=='string'||paths.has(name)||!Number.isInteger(count)||count<1||count>32000000||!/^[0-9a-f]{64}$/.test(sha))throw Error()
   if(i<shellFiles.length?name!==shellFiles[i]:!/^assets\/[a-zA-Z0-9-]+\.(?:webp|mp3)$/.test(name))throw Error()
   paths.add(name);size+=count
 }
 if(size>180000000||!paths.has('assets/logo.webp'))throw Error()
 return size
}
async function read(file,signal,reload=false){
 const local=new AbortController()
 const abort=()=>local.abort()
 if(signal.aborted)throw Error()
 signal.addEventListener('abort',abort,{once:true})
 const timer=setTimeout(abort,45000)
 try{
   const res=await fetch(file,{signal:local.signal,cache:reload?'reload':file===manifestPath?'no-cache':'default',redirect:'error',mode:'same-origin'})
   if(!res.ok)throw Error()
   return await res.arrayBuffer()
 }finally{
   signal.removeEventListener('abort',abort)
   clearTimeout(timer)
 }
}
async function verified(row,signal){
 const [file,count,sha]=row
 for(let n=0;n<2;n++){
   try{
     const bytes=await read(file,signal,!!n)
     if(bytes.byteLength!==count)continue
     const digest=await crypto.subtle.digest('SHA-256',bytes)
     const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
     if(hex===sha)return bytes
   }catch{if(signal.aborted)break}
 }
 throw Error()
}
function base64(bytes){
 return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onerror=()=>reject(Error())
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.readAsDataURL(new Blob([bytes]))
 })
}
async function makeFile(signal,onProgress){
 const decoder=new TextDecoder()
 const list=JSON.parse(decoder.decode(await read(manifestPath,signal)))
 const total=parseManifest(list)
 const files=Object.create(null),parts=[]
 let done=0,next=0
 onProgress(0,total)
 async function worker(){
  while(next<list.length&&!signal.aborted){
    const index=next++,[path,length]=list[index]
    const bytes=await verified(list[index],signal)
    if(signal.aborted)return
    if(index<shellFiles.length)files[path]=path==='icon.svg'?await base64(bytes):decoder.decode(bytes)
    else{
     const i=index-shellFiles.length
     parts[i]=new Blob([assetEntry(path,await base64(bytes),i)])
    }
    done+=length
    onProgress(done,total)
  }
 }
 await Promise.all(Array.from({length:4},worker))
 if(done!==total||signal.aborted)throw Error()
 return new Blob(portableParts(files,parts),{type:'text/html;charset=utf-8'})
}
export function portable(a,u,d){
 const {btn}=u
 const start=()=>{d.running=true;a.refresh()}
 const exit=()=>a.back()
 const canVerify=!!globalThis.crypto?.subtle
 const download=()=>{
   const link=document.createElement('a')
   link.href=d.url
   link.download='星愿大陆.html'
   link.click()
 }
 if(!d.running)return heading('把整片大陆装进一个文件')+
  '<p>插画、地图和配乐都在里面，文件约 60 MB。建议在电脑上保存，用浏览器打开「星愿大陆.html」就能离线游玩。</p>'+
  note('离线版与在线版各自保存进度。想带上已有的旅程，请在「存档」中导出 JSON，再从离线版导入。')+
  (!canVerify?note('当前浏览器不支持校验，建议用电脑打开游戏的 HTTPS 链接。'):'')+
  actions(btn('返回设置',exit),btn('开始准备',start,'primary',!canVerify))
 u.mount(root=>{
   const progress=root.querySelector('.packing'),bar=progress.querySelector('i')
   const message=progress.querySelector('p'),save=root.querySelector('.exportFile'),cancel=root.querySelector('.cancelFile')
   const request=new AbortController()
   a.disposePanel=()=>{
    request.abort()
    if(d.url){
     const url=d.url
     delete d.url
     setTimeout(()=>URL.revokeObjectURL(url),3000)
    }
   }
   function ready(text){
     bar.style.transition='none'
     if(d.url){
       bar.style.width='100%'
       root.querySelector('.packHint .note').textContent='下载后用电脑浏览器打开文件。如果要接着玩，请另外导出存档。'
     }
     message.textContent=text
     cancel.textContent='返回设置'
     save.disabled=false
     if(a.gameInput?.active)save.focus()
   }
   makeFile(request.signal,(loaded,total)=>{
     if(request.signal.aborted)return
     bar.style.width=Math.round(loaded/total*100)+'%'
     message.textContent='已校验 '+summarize(loaded)+' / '+summarize(total)
   }).then(file=>{
     if(request.signal.aborted)return
     d.url=URL.createObjectURL(file)
     save.innerHTML=icon('download',17)+'保存离线版'
     ready('已准备好 · '+summarize(file.size))
   }).catch(()=>{
     if(request.signal.aborted)return
     request.abort()
     save.textContent='重新准备'
     ready('有文件未能下载或校验。请检查连接后重试。')
   })
 })
 return heading('星愿大陆.html')+'<div class="packing" role="status">'+meter(0,100)+'<p>正在获取文件清单…</p></div>'+
 '<div class="packHint">'+note('文件不包含存档和设置。关闭此窗口会停止准备。')+'</div>'+
 actions(btn('取消',exit,'cancelFile'),btn('准备中…',()=>d.url?download():start(),'primary exportFile',true))
}
