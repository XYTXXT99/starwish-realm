import {cells} from './cells.js'
export const art={}
export {cells}
export const sheet=(id,i)=>id==='monsters'&&i>=12?['sentinels',i-12]:id==='pets'||id==='monsters'?['wild'+((id==='pets'?0:2)+Math.floor(i/6)),i%6]:[id,i]
export const url=f=>globalThis.STAR_EMBED?.[f]||f
export const path=n=>url('assets/'+n+'.webp')
const pending=new Map(),failed=new Map(),largeCache=[]
// The face atlas keeps menus light. Only the most recent full-size portraits stay decoded.
export function fetchArt(k){
 if(art[k])return Promise.resolve(art[k])
 if(pending.has(k))return pending.get(k)
 const src=path(k)
 const promise=(async()=>{
   let img=new Image()
   img.src=src
   try{await img.decode()}catch{
     img=new Image()
     img.src=src+(src.startsWith('blob:')?'':'?retry=1')
     await img.decode()
   }
   if(k.startsWith('cast')){
     largeCache.push(k)
     if(largeCache.length>5)delete art[largeCache.shift()]
   }
   art[k]=img
   return img
 })().finally(()=>pending.delete(k))
 pending.set(k,promise)
 return promise
}
export function highDetail(k){
 if(!art[k]&&!pending.has(k)&&(!failed.has(k)||Date.now()-failed.get(k)>45000)){
   fetchArt(k).catch(()=>failed.set(k,Date.now()))
 }
}
export async function loadArt(progress,creatorReady){
 const first=['faces','items','wild0','wild1','garden','tools','relics']
 const later=[...Object.keys(cells),'field','paving','earth','skies','mesa','skybridge'].filter(k=>!first.includes(k)&&!/^(walk|roam|frolic|snooze|nuzzle|treat)/.test(k))
 let n=0
 const count=first.length+later.length
 async function group(list){
  const queue=list.slice()
  await Promise.all(Array.from({length:5},async()=>{
    while(queue.length){
     const key=queue.shift()
     await fetchArt(key)
     if(key==='faces')creatorReady?.()
     progress?.(++n/count)
    }
  }))
 }
 await group([...first,...later])
}
export function sprite(c,id,i,x,y,w,h=0,ax=.5,ay=1) {
 ;[id,i]=sheet(id,i)
 if(!art[id])return
 const [l,t,sw,sh]=cells[id][i]
 if(!h)h=w*sh/sw
 c.drawImage(art[id],l,t,sw,sh,x-ax*w,y-h*ay,w,h)
}
export function surface(w,h=w){
 const cv=document.createElement('canvas')
 cv.width=w;cv.height=h;return cv
}
export function ellipse(c,x,y,rx,ry,col,a=0){
 c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fillStyle=col;c.fill()
}
export function star(c,x,y,r,cl,inner=.25,n=4,a=0){
 c.beginPath()
 for(let i=0;i<2*n;i++){
  let s=i*Math.PI/n+a,rad=(i%2?inner:1)*r
  c.lineTo(x+rad*Math.sin(s),y-rad*Math.cos(s))
 }
 c.closePath();c.fillStyle=cl;c.fill()
}
export function radial(c,x,y,r,...colors){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
}
export function glow(c,x,y,r,col){ellipse(c,x,y,r,r,radial(c,x,y,r,col,col.slice(0,7)+'00'))}
export function gradient(c,x,y,a,b,...colors){
 const g=c.createLinearGradient(x,y,a,b)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
}
export function stroke(c,pts,color,width=1){
 c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
