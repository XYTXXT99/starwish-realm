import {newSky,newGarden} from './model.js'
import {equipment,crops,edible,petGrade} from './catalog.js'
import {badges} from './tales.js'
import {profileLimits} from './people.js'
const prefix='starwish-realm.1.'
const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
const integer=(n,a,b)=>Number.isInteger(n)&&between(n,a,b)
const str=(s,len=128)=>typeof s==='string'&&s.length<=len&&!/[<>&"'`]/.test(s)
const arr=(a,n,test)=>Array.isArray(a)&&a.length<=n&&a.every(test)
const dict=(o,n=2000)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length<=n
const look=o=>dict(o)&&Object.entries(profileLimits).every(([key,n])=>integer(o[key],0,n-1))&&integer(o.male,0,1)&&o.face%2===o.male
const idx=(a,hi,n=hi+1)=>arr(a,n,v=>integer(v,0,hi))
const unique=a=>new Set(a).size===a.length
const day=(d,g)=>integer(d,1,g.day)
const keys=(obj,hi)=>Object.keys(obj).every(k=>String(+k)===k&&integer(+k,0,hi))
function consistent(g){
 if(g.sightings!==undefined&&(!idx(g.sightings,15)||!unique(g.sightings)))return false
 if(g.garden!==undefined){
   const z=g.garden
   if(!dict(z)||!integer(z.guest,-1,11)||!dict(z.visits,12)||!keys(z.visits,11)||!Object.values(z.visits).every(n=>integer(n,1,5)))return false
 }
 const f=g.flavor
 if(g.sky!==undefined){
   const s=g.sky
   if(!dict(s)||!arr(s.rites,4,r=>integer(r,-1,1))||s.rites.length!==4||!integer(s.fish,0,3)||!integer(s.leader,-1,2)||typeof s.lit!=='boolean')return false
   if(s.lit!==(s.leader>=0)||s.lit&&s.rites.includes(-1)||(!g.ending||!g.visited.includes(4))&&(s.fish||s.rites.some(r=>r>=0)))return false
 }else if(g.area===4)return false
 if((g.area===4||g.visited.includes(4))&&!g.ending)return false
 if(!g.name.trim()||!g.world.trim()||typeof g.seed!=='string'||!integer(g.edited,0,1e15))return false
 if(!integer(f.season,0,3)||!integer(f.weather,0,4)||!integer(f.rule,0,4)||!unique(f.event)||f.event[5]!==5)return false
 if(g.tracking!=null&&!integer(g.tracking,0,2))return false
 if(g.story!==Object.keys(g.choices).length||!f.event.slice(0,g.story).every(k=>integer(g.choices[k],0,2))||g.ending!==(g.story===6))return false
 if(!keys(g.bag,39)||!keys(g.decor,47)||![0,1,2,3].every(k=>Number.isInteger(g.bag[k])))return false
 if(!g.npcs.every(n=>integer(n.bday,1,28)&&integer(n.secret,0,11)&&integer(n.quest,0,1e7)&&n.grade===(n.id<25?0:n.id<30?1:n.id<33?2:3)&&['last','outing','gave','completed'].every(k=>n[k]===undefined||day(n[k],g))&&(n.spoke==null||integer(n.spoke,0,1e9))))return false
 const memory=(e,j)=>dict(e)&&integer(e.choice,0,1)&&integer(e.pet,-1,11)&&day(e.day,g)&&look(e.look)&&typeof e.opened==='boolean'&&e.chapter===j&&(j<0?integer(e.k,0,7):e.k===-1)
 if(!g.npcs.every(n=>(n.pages===undefined||arr(n.pages,3,memory))&&(n.walks===undefined||arr(n.walks,5,e=>memory(e,-1)))))return false
 if(g.fetes!==undefined){
   const eligible=z=>integer(z.k,0,7)&&day(z.day,g)&&integer(z.id,0,33)&&
     (z.id<18||g.partners.includes(z.id))&&look(z.look)&&integer(z.pet,-1,11)&&(z.pet===-1||g.animals[z.pet])&&
     z.day%7===(z.k%2?0:3)&&Math.floor(z.k/2)===(f.season+Math.floor((z.day-1)/7))%4&&g.decor[z.k+40]>0
   if(!arr(g.fetes,8,eligible)||!unique(g.fetes.map(z=>z.k)))return false
 }
 if(!g.equip.every((k,j)=>k===-1?j>0:g.gear.includes(k)&&equipment[k].slot===j))return false
 if(![g.gear,g.spells,g.party,g.partners,g.stamps,g.visited,g.orders.map(o=>o.id),g.away.map(o=>o.id)].every(unique))return false
 if(!g.partners.every(n=>n>=18)||!g.party.every(n=>n<18||g.partners.includes(n))||!g.stamps.every(i=>i<badges.length))return false
 if(!keys(g.animals,11)||!Object.values(g.animals).every(q=>(q.heart==null||integer(q.heart,1,2))&&(q.signs===undefined||integer(q.signs,0,7))&&['patDay','playDay','fetchDay'].every(k=>q[k]==null||day(q[k],g))))return false
 for(const pet of Object.values(g.animals)){
  const w=pet.walk
  if(w===undefined)continue
  if(!dict(w)||!integer(w.start,0,11)||w.start===9||!integer(w.friend,0,33)||(w.friend>=11&&!g.partners.includes(w.friend))||!integer(w.choice,-1,1)||!day(w.day,g))return false
  if(w.mentioned!==undefined&&(w.mentioned!==true||!w.done))return false
  if(w.done!==undefined&&(!day(w.done,g)||w.done<w.day||w.choice<0||!look(w.look)||!str(w.name,16)||!w.name.trim()))return false
 }
 if(!g.away.every(t=>t.end===t.start+t.where+1))return false
 if(!g.plot.every(p=>p===null||crops.includes(p.i)&&p.when<=g.day+3))return false
 if(!unique(g.room.map(p=>p.x+':'+p.y))||!g.room.every(p=>p.x<6&&p.y<4&&g.decor[p.i]>=g.room.filter(o=>o.i===p.i).length))return false
 if(!g.orders.every(o=>o.accepted===true&&integer(o.reason,0,5)&&keys(o.prize,39)&&Object.values(o.prize).every(n=>integer(n,1,1e6))))return false
 if(g.store!=null&&(!edible.includes(g.store.i)||!integer(g.store.n,1,1e9)||!integer(g.store.income,1,1e11)))return false
 if(!Object.values(g.pickups).every(d=>day(d,g))||!Object.values(g.enemies).every(v=>v===true))return false
 if(!g.wishes.every(w=>day(w.day,g)&&typeof w.fresh==='boolean'&&integer(w.rebate,0,30)&&(w.pool||w.id>=18)&&w.grade===(w.pool?petGrade[w.id]:g.npcs[w.id].grade)))return false
 if(!g.pity.every(p=>p.every((n,i)=>n<[10,50,100][i])))return false
 if(g.wishTarget.length!==2||g.wishTarget[0]!==-1&&g.wishTarget[0]<18||g.wishTarget[1]>11)return false
 if(!g.log.every(e=>day(e.day,g))||!Object.values(g.flags).every(v=>typeof v==='boolean'||integer(v,0,g.day)))return false
 return true
}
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
 if(!integer(g.area,0,4)||!integer(g.talent,0,4)||!integer(g.story,0,6)||!integer(g.mode,0,2)||!integer(g.day,1,1e6)||!integer(g.level,1,1e6)||!between(g.hp,0,1e9)||!between(g.time,0,1442)||!between(g.x,0,2880)||!between(g.y,0,2160)||!between(g.play,0,1e11))return false
 if(!['bag','animals','rolls','choices','pickups','enemies','gifted','stats','decor','flavor','flags','side'].every(k=>dict(g[k],6000)))return false
 if(!['bag','decor','rolls','stats'].every(key=>Object.values(g[key]).every(n=>integer(n,0,1e11))))return false
 if(!arr(g.npcs,34,(n,i)=>n.id===i&&look(n.look)&&str(n.name,12)&&str(n.job,20)&&str(n.from)&&str(n.hobby)&&integer(n.route,0,60)&&integer(n.affinity,0,100)&&integer(n.nature,0,7)&&integer(n.gift,5,39)&&integer(n.grade,0,3)&&integer(n.role,0,3)&&integer(n.friend,0,17))||g.npcs.length!==34)return false
 if(!idx(g.gear,29)||!integer(g.equip[0],0,29)||!arr(g.equip,3,id=>integer(id,-1,29))||g.equip.length!==3||!idx(g.spells,5,2)||g.spells.length!==2)return false
 if(!idx(g.party,33,2)||!idx(g.partners,33,34)||!idx(g.visited,4)||!idx(g.stamps,badges.length-1)||!idx(g.fair,1e6)||!integer(g.pet,-1,11)||g.pet>=0&&!g.animals[g.pet])return false
 if(!Object.entries(g.animals).every(([k,q])=>integer(+k,0,11)&&str(q.nick,16)&&integer(q.love,0,1e8)))return false
 if(!arr(g.plot,6,p=>!p||integer(p.i,0,39)&&integer(p.when,0,1e6))||g.plot.length!==6||!arr(g.room,24,p=>integer(p.i,0,47)&&integer(p.x,0,7)&&integer(p.y,0,5)))return false
 if(!arr(g.orders,34,e=>integer(e.id,0,33)&&integer(e.k,5,39)&&integer(e.num,1,15)&&dict(e.prize))||!idx(g.flavor.event,5,6)||g.flavor.event.length!==6||!idx(g.skills,1e11,7)||g.skills.length!==7)return false
 if(!arr(g.away,2,p=>integer(p.id,0,11)&&g.animals[p.id]&&p.id!==g.pet&&integer(p.where,0,2)&&integer(p.end,1,1e6+3)&&integer(p.start,1,g.day)))return false
 if(g.chick&&(!integer(g.chick.id,0,11)||!integer(g.chick.left,1,2)))return false
 if(g.spouse!=null&&!integer(g.spouse,0,33))return false
 if(!arr(g.log,75,l=>str(l.text,800))||!arr(g.dayMail,100,l=>str(l,500))||!arr(g.notices,100,l=>str(l,500))||!arr(g.wishes,150,k=>integer(k.pool,0,1)&&integer(k.id,0,k.pool?11:33)))return false
 if(!arr(g.pity,2,p=>idx(p,100,3)&&p.length===3)||g.pity.length!==2||!arr(g.wishTarget,2,n=>integer(n,-1,33)))return false
 if(!integer(g.dungeon,0,1e6)||!integer(g.floor,0,3)||!integer(g.furthest,0,1e6)||!between(g.xp,0,1e9))return false
 return consistent(g)
 }catch{return false}
}
export function parse(s){
 if(!s||s.length>1000000)return null
 try{const g=JSON.parse(s);if(!validate(g))return null;g.fetes??=[];g.sky??=newSky();g.sightings??=g.sky.rites.flatMap((r,i)=>r>=0?[12+i]:[]);g.stats.observe=g.sightings.length;g.garden??=newGarden();return g}catch{return null}
}
function read(key){try{return localStorage.getItem(prefix+key)}catch{return null}}
export const revision=i=>read(i)
export const recovered=i=>!parse(read(i))&&!!parse(read(i+'.backup'))
export function slots(i){return parse(read(i))||parse(read(i+'.backup'))}
// Each tab remembers the exact version that it read. Refuse a stale write
// before touching either copy, including when the browser sends pagehide.
export function save(g,i,expected){
 try{
  if(!integer(i,0,2))return false
  const old=read(i)
  if(expected!==undefined&&old!==expected)return 'changed'
  if(JSON.stringify(g)===old)return true
  const edited=Date.now(),text=JSON.stringify({...g,edited})
  if(!parse(text))return false
  if(read(i)!==old)return 'changed'
  if(old&&parse(old)){
   try{localStorage.setItem(prefix+i+'.backup',old)}catch{}
  }
  if(read(i)!==old)return 'changed'
  localStorage.setItem(prefix+i,text)
  g.edited=edited
  return true
 }catch{return false}
}
export const defaultConfig={music:.38,se:.55,low:false,still:false,zoom:1,names:true,labels:false,assist:false,lefty:false}
export function loadConfig(){
 let c={...defaultConfig}
 try{
  let d=JSON.parse(read('settings'))
  for(let k of Object.keys(c))if(typeof d?.[k]===typeof c[k]&&(typeof c[k]!=='number'||(k==='zoom'?between(d[k],.75,1.5):between(d[k],0,1))))c[k]=d[k]
 }catch{}
 return c
}
export function saveConfig(cfg){try{localStorage.setItem(prefix+'settings',JSON.stringify(cfg))}catch{}}
export function download(g){
 const a=document.createElement('a')
 a.download='星愿大陆-'+g.name+'-第'+g.day+'日.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(g)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
