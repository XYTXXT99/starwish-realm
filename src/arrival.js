import {fetchArt,art} from './art.js'
import {badge,icon,picture,actions} from './ui.js'
import {creatures,rarities,quirks,assist} from './catalog.js'
import {storySheet} from './pet-stories.js'
import {drawStory} from './pet-folio.js'

// A featured card is always one of the actual draws. Replaying it never calls
// the draw function or touches either pool's random stream.
export function highlight(records){
 return records.reduce((best,q)=>q.grade>best.grade||q.grade===best.grade&&q.fresh&&!best.fresh?q:best)
}
function stamp(k){
 if(k.fresh)return k.pool?'初次相遇':'契约缔结'
 return '再次相逢　·　碎片 +'+k.rebate
}
export function arrival(a,u,k,replay=false){
 const n=k.pool?null:a.g.npcs[k.id],title=n?.name||creatures[k.id],rank=rarities[k.grade]
 const line=n?'来自'+n.from+'的'+n.job+'。'+assist[n.role]+'。':quirks[k.id]
 const fallback=k.pool?picture('pets',k.id,405):u.face(n.look,'heroPortrait',true,true)
 const pictureLayer=k.pool?'<canvas class="wishStory" width="760" height="504"></canvas>':''
 u.mount(async root=>{
   const wrap=root.querySelector('.arrival')
   if(!wrap)return
   if(replay&&k.pool&&!a.config.still)a.hear(k.id)
   if(!k.pool)return
   const sheet=storySheet(k.id)
   try{
     const image=art[sheet]||await fetchArt(sheet)
     if(!wrap.isConnected)return
     const cv=wrap.querySelector('.wishStory')
     drawStory(cv.getContext('2d'),image,k.id,cv.width,cv.height)
     wrap.classList.add('illustrated')
   }catch{/* The transparent portrait is already visible. */}
 })
 return `<section class="arrival ${k.pool?'spiritArrival':'friendArrival'}" style="--rank:${rank}">
   <div class="arrivalImage">${fallback}${pictureLayer}</div>
   <div class="arrivalShade"></div>
   <div class="arrivalText"><div class="arrivalRank">${badge(k.grade)}<span>${k.pool?'幻兽之森':'星辰契约'}</span></div>
   <h2>${title}</h2>
   <div class="arrivalRule"><i></i>${icon('star',18)}<i></i></div><p>${line}</p>
   <span class="arrivalStamp">${stamp(k)}</span></div>
   <div class="arrivingLights" aria-hidden="true">${Array.from({length:13},(_,i)=>'<i style="left:'+(11+i*37%83)+'%;bottom:'+(i*19%72)+'%;animation-delay:-'+i*.61+'s"></i>').join('')}</div>
 </section>`
}
export function encounter(a,u,d){
 const {card}=d
 return arrival(a,u,card,true)+actions(u.btn('返回',()=>a.back()),card.pool?u.btn('画中寻物',()=>a.open('kindred',{id:card.id,seek:true,title:'幻兽故事'})):'',
  u.btn('查看档案',()=>a.open(card.pool?'pet':'profile',{id:card.id}),'primary'))
}
