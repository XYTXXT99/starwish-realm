import {grid,heading,picture,icon,safe} from './ui.js'
import {creatures,quirks,petPower,petValues} from './catalog.js'
import {skyRef,spirits} from './bonds.js'
import {path} from './art.js'
import {habitats,mountPet} from './pet-art.js'

// This screen only edits the draft. Trial interactions cannot spend an in-game
// action, unlock a companion or change a world's random sequence.
export function firstFriend(a,u,d){
 const {btn,mount}=u,i=d.pet,name=creatures[i],pose=d.tryPose||'wild'
 const names=d.petNames??={}
 const act=play=>{
   d.tryPose=play?'frolic':'nuzzle'
   a.hear(i,play)
   a.refresh()
   const stage=document.querySelector('.firstScene')
   stage.classList.add(play?'romp':'purr')
 }
 const pick=k=>{
   d.pet=k
   d.tryPose='wild'
   a.refresh()
 }
 mount(root=>{
   mountPet(a,root,i,pose)
   root.querySelector('#firstNick').oninput=e=>names[i]=safe(e.target.value).trim()
 })
 const reaction=pose==='wild'?quirks[i]:spirits[i][pose==='nuzzle'?1:2]
 const art=`<div class="petScene firstScene" style="--scene:url('${path(habitats[skyRef[i]])}')">
   ${btn('<canvas class="petPortrait" width="840" height="840"></canvas>',()=>act(false),'scratch natural',false,'摸摸'+name)}
   <div class="wisps">${Array.from({length:6},(_,k)=>'<i style="--n:'+k+'">'+icon('heart',16)+'</i>').join('')}</div>
   <div class="meetCaption"><b>${name}</b><span aria-live="polite">${reaction}</span></div>
   <div class="firstActions">${btn(icon('heart',15)+'摸摸',()=>act(false),'natural')}${btn(icon('pet',15)+'一起玩',()=>act(true),'natural')}</div>
 </div>`
 const options=heading('选择初始幻兽','<small>以后还能结识其他伙伴</small>')+
 grid([1,2,3,7],k=>btn(picture('pets',k,78)+'<b>'+creatures[k]+'</b>',()=>pick(k),'choice stack '+(i===k?'selected':'')),'four starters')+
 `<div class="starterBonus">${icon('star',15)}${petPower[i]}${petValues[i]}${[1,3].includes(i)?'%':''}<small>羁绊技 · ${spirits[i][3]}</small></div>
 <label class="field">给它取名<input id="firstNick" maxlength="8" value="${names[i]||''}" autocomplete="off" placeholder="${name}"></label>`
 return {art,options}
}
