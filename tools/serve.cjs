const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',webp:'image/webp',mp3:'audio/mpeg',png:'image/png',json:'application/json',webmanifest:'application/manifest+json',svg:'image/svg+xml'}
function serve(port=4321){
 const root=path.resolve(__dirname,'..')
 return http.createServer((req,res)=>{
   let file
   try{file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/starwish-realm\//,'/')}catch{res.writeHead(400);return res.end()}
   if(file==='/')file='/index.html'
   const p=path.resolve(root,'.'+file), ext=path.extname(p).slice(1)
   if(!p.startsWith(root+path.sep)||!mime[ext]||file.includes('..')||file.includes('\\')||!/^\/(src\/|assets\/|qa\/|index\.html|style\.css|game\.js|sw\.js|manifest\.webmanifest|icon\.svg)/.test(file)){res.writeHead(403);return res.end()}
   fs.readFile(p,(e,b)=>{
    if(e){res.writeHead(404);return res.end('Not found')}
    res.writeHead(200,{'Content-Type':mime[ext],'Cache-Control':'no-cache','Content-Length':b.byteLength})
    res.end(b)
   })
 }).listen(port,'127.0.0.1')
}
module.exports=serve
if(require.main===module)serve().on('listening',()=>console.log('http://127.0.0.1:4321/'))
