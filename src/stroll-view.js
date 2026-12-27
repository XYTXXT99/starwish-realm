import {icon,picture,grid,col,actions,note,item} from './ui.js'
import {syncTeam,navigate} from './play.js'
import {startWalk,walkFor,syncWalk,atStop,stops,stopFor,chooseWalk,finishWalk,allWalks} from './strolls.js'
import {excursions,spoken,greetings} from './stroll-stories.js'
import {roomScene} from './interiors.js'
import {petName,maxHP} from './model.js'
import {itemNames} from './catalog.js'
import {path} from './art.js'

const view=stop=>roomScene(stop)||['pond','village','beach','wildflower'][stop-12]||'village'
function guide(a){
 const {g}=a
 if(g.area!==0)a.travel(0)
 else{
   syncTeam(a.v)
   a.close()
 }
 const track=syncWalk(a.v)
 if(!track)return
 a.v.near=null
 navigate(a.v,track,track)
 a.notify('跟上'+petName(g,g.pet)+'，去'+stops[track.site]+'看看',true)
}
export function walkButton(a,u,id){
 const {g}=a,w=walkFor(g,id)
 if(w?.done)return u.btn(icon('pet',16)+'散步回忆',()=>a.open('stroll',{id}),'light')
 const start=()=>{
   if(!g.animals[id]||g.away.some(t=>t.id===id))return
   g.pet=id;g.hp=Math.min(g.hp,maxHP(g))
   if(startWalk(g,id)){
     a.hear(id,true)
     guide(a)
   }
 }
 const words=g.area!==0?'回镇散步':w?'继续散步':id===g.pet?'一起散步':'带它散步'
 return u.btn(icon('pet',16)+words,start,'glint natural',false,words)
}
export function reachStop(a){
 if(!atStop(a.v))return
 const id=a.g.pet,w=walkFor(a.g,id)
 const thanks=w.choice>=0?finishWalk(a.v):''
 a.v.near=null
 a.speak()
 if(thanks){a.audio('rare');a.hear(id)}
 a.open('stroll',{id,thanks})
}
export function stroll(a,u,d){
 const {g}=a,id=d.id,w=walkFor(g,id)
 if(!w)return note('这段散步还没有开始。')
 const n=g.npcs[w.friend],pet=w.name||petName(g,id)
 const [title,story,branches]=excursions[id]
 const scene=view(stopFor(id,w))
 const frame=`<div class="heroPlate journeyPair" style="--view:url('${path(scene)}')">${u.face(n.look,'big',true,true)}${picture('pets',id,242,'journeyPet')}<div class="heroCaption">${n.name}　·　${pet}</div></div>`
 const badge=`<small>${stops[stopFor(id,w)]}　·　第 ${w.done||w.day} 日</small>`
 const wrap=html=>`<div class="bio strollScene">${frame}<section>${badge}<h2>${title}</h2>${html}</section></div>`
 if(w.done){
  const route=branches[w.choice]
  const photo=()=>a.open('postcard',{id:n.id,entry:{pet:id,day:w.done,look:w.look,name:w.name},stroll:{title,scene}})
  const read=()=>{d.read=!d.read;a.refresh()}
  return wrap(
    '<div class="walkPath">'+stops[w.start]+icon('arrow',16)+stops[route[0]]+'</div>'+
    (d.read?'<p>'+spoken(story,pet)+'</p><b>'+route[1]+'</b>':'')+
    '<div class="speech">'+spoken(route[3],pet)+'</div>'+
    (d.read?'<p>'+n.name+'「'+spoken(route[4],pet)+'」</p>':d.thanks?note(d.thanks):'')+
    actions(u.btn(d.read?'收起':'回读故事',read),u.btn(icon('download',16)+'散步合影',photo,'primary'),u.btn(d.thanks?'继续旅程':'返回',()=>a.back(),'light'))
  )
 }
 const decide=j=>{
    if(!chooseWalk(a.v,j))return
    a.hear(id,true)
    guide(a)
 }
 return wrap(
   '<p>'+n.name+'「'+greetings[n.nature]+'」</p>'+
   '<div class="speech">'+spoken(story,pet)+'</div>'+
   grid(branches,([stop,answer,gift],j)=>u.btn(col(answer,stops[stop]+'　·　'+itemNames[gift])+item(gift,32)+icon('next',16),()=>decide(j),'choice'),'single')+
   note('选一条路线，抵达后获得对应礼物和 1 张祈愿券。决定前可以先离开。'))
}
export function strollBook(a,u){
 const {g}=a
 const items=allWalks(g)
 const unfinished=Object.keys(g.animals).map(Number).filter(id=>!walkFor(g,id)?.done)
 return '<div class="walkLead"><small>风铃镇　·　散步回忆　'+items.length+' / 12</small><h2>街角的脚印</h2><p>每只幻兽会带你遇到一位居民。拿不定主意可以先去做别的，回来再继续。</p></div>'+
 (unfinished.length?grid(unfinished,id=>{
   const w=walkFor(g,id),away=g.away.some(t=>t.id===id)
   const status=away?'外出寻宝':w?'前往'+stops[stopFor(id,w)]:'等待出发'
   return u.btn(picture('pets',id,59)+col(petName(g,id),status)+icon('next',16),()=>a.open('pet',{id}),'choice')
 },'two'):'')+
 (items.length?'<h3>一起走过</h3>'+grid(items,w=>u.btn(u.face(g.npcs[w.friend].look)+col(excursions[w.id][0],w.name+'　·　第 '+w.done+' 日')+picture('pets',w.id,48),()=>a.open('stroll',{id:w.id}),'choice'),'two'):note('结识新的幻兽后，就能在这里找到它。'))+
 actions(u.btn('查看幻兽图鉴',()=>a.open('pets'),'light'))
}
