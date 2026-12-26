import {profileLimits} from './people.js'
const prefix='starwish-realm.1.'
const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
const integer=(n,a,b)=>Number.isInteger(n)&&between(n,a,b)
const str=(s,len=128)=>typeof s==='string'&&s.length<=len&&!/[<>&"'`]/.test(s)
const arr=(a,n,test)=>Array.isArray(a)&&a.length<=n&&a.every(test)
const dict=(o,n=2000)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length<=n
const look=o=>dict(o)&&Object.entries(profileLimits).every(([key,n])=>integer(o[key],0,n-1))&&integer(o.male,0,1)
const idx=(a,hi,n=hi+1)=>arr(a,n,v=>integer(v,0,hi))
function flat(d,depth=0){
 if(depth>12)return false
 if(d===null||typeof d==='boolean')return true
 if(typeof d==='number')return Math.abs(d)<1e15&&isFinite(d)
 if(typeof d==='string')return str(d,800)
 if(typeof d!=='object'||Object.keys(d).length>6000)return false
 return Object.entries(d).every(([k,v])=>!['__proto__','prototype','constructor'].includes(k)&&str(k)&&flat(v,depth+1))
}
export function validate(g){
 try{
 if(!flat(g)||g.version!==1||!str(g.name,20)||!/^[A-Z0-9一-龥_-]{1,24}$/.test(g.seed)||!str(g.world,24)||!look(g.look))return false
 if(!integer(g.area,0,3)||!integer(g.talent,0,4)||!integer(g.story,0,6)||!integer(g.mode,0,2)||!integer(g.day,1,1e6)||!integer(g.level,1,1e6)||!between(g.hp,0,1e9)||!between(g.time,0,1442)||!between(g.x,0,2880)||!between(g.y,0,2160)||!between(g.play,0,1e11))return false
 if(!['bag','animals','rolls','choices','pickups','enemies','gifted','stats','decor','flavor','flags','side'].every(k=>dict(g[k],6000)))return false
 if(!['bag','decor','rolls','stats'].every(key=>Object.values(g[key]).every(n=>integer(n,0,1e11))))return false
 if(!arr(g.npcs,34,(n,i)=>n.id===i&&look(n.look)&&str(n.name,12)&&str(n.job,20)&&str(n.from)&&str(n.hobby)&&integer(n.route,0,60)&&integer(n.affinity,0,100)&&integer(n.nature,0,7)&&integer(n.gift,5,39)&&integer(n.grade,0,3)&&integer(n.role,0,3)&&integer(n.friend,0,17))||g.npcs.length!==34)return false
 if(!idx(g.gear,29)||!integer(g.equip[0],0,29)||!arr(g.equip,3,id=>integer(id,-1,29))||g.equip.length!==3||!idx(g.spells,5,2)||g.spells.length!==2)return false
 if(!idx(g.party,33,2)||!idx(g.partners,33,34)||!idx(g.visited,3)||!idx(g.stamps,40)||!idx(g.fair,1e6)||!integer(g.pet,-1,11)||g.pet>=0&&!g.animals[g.pet])return false
 if(!Object.entries(g.animals).every(([k,q])=>integer(+k,0,11)&&str(q.nick,16)&&integer(q.love,0,1e8)))return false
 if(!arr(g.plot,6,p=>!p||integer(p.i,0,39)&&integer(p.when,0,1e6))||g.plot.length!==6||!arr(g.room,48,p=>integer(p.i,0,39)&&integer(p.x,0,7)&&integer(p.y,0,5)))return false
 if(!arr(g.orders,34,e=>integer(e.id,0,33)&&integer(e.k,5,39)&&integer(e.num,1,15)&&dict(e.prize))||!idx(g.flavor.event,5,6)||g.flavor.event.length!==6||!idx(g.skills,1e11,7)||g.skills.length!==7)return false
 if(!arr(g.away,2,p=>integer(p.id,0,11)&&g.animals[p.id]&&p.id!==g.pet&&integer(p.where,0,2)&&integer(p.end,1,1e6+3)&&integer(p.start,1,g.day)))return false
 if(g.chick&&(!integer(g.chick.id,0,11)||!integer(g.chick.left,1,2)))return false
 if(g.spouse!=null&&!integer(g.spouse,0,33))return false
 if(!arr(g.log,75,l=>str(l.text,800))||!arr(g.dayMail,100,l=>str(l,500))||!arr(g.notices,100,l=>str(l,500))||!arr(g.wishes,150,k=>integer(k.pool,0,1)&&integer(k.id,0,k.pool?11:33)))return false
 if(!arr(g.pity,2,p=>idx(p,100,3)&&p.length===3)||g.pity.length!==2||!arr(g.wishTarget,2,n=>integer(n,-1,33)))return false
 if(!integer(g.dungeon,0,1e6)||!integer(g.floor,0,4)||!integer(g.furthest,0,1e6)||!between(g.xp,0,1e9))return false
 return true
 }catch{return false}
}
export function parse(s){
 if(!s||s.length>1000000)return null
 try{const g=JSON.parse(s);return validate(g)?g:null}catch{return null}
}
function read(key){try{return localStorage.getItem(prefix+key)}catch{return null}}
export function slots(i){return parse(read(i))||parse(read(i+'.backup'))}
export function save(g,i){
 try{
  g.edited=Date.now()
  let text=JSON.stringify(g)
  if(!parse(text))return false
  const old=read(i)
  if(old&&parse(old))localStorage.setItem(prefix+i+'.backup',old)
  localStorage.setItem(prefix+i,text)
  return true
 }catch{return false}
}
export const defaultConfig={music:.38,se:.55,low:false,still:false,zoom:1,names:true,labels:false,assist:false,lefty:false}
export function loadConfig(){
 let c={...defaultConfig}
 try{
  let d=JSON.parse(read('settings'))
  for(let k of Object.keys(c))if(typeof d[k]===typeof c[k])c[k]=d[k]
 }catch{}
 return c
}
export function saveConfig(cfg){try{localStorage.setItem(prefix+'settings',JSON.stringify(cfg))}catch{}}
export function download(g){
 const a=document.createElement('a')
 a.download='星愿大陆-'+g.name+'-第'+g.day+'日.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(g)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
