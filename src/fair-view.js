import {path,surface,fetchArt,star,ellipse,glow,gradient,radial} from './art.js'
import {actor} from './figures.js'
import {animal} from './fauna.js'
import {celebration,memories,ordinal,guestList,invitation,fairView,blooms,newGame,chain,adjacent,collected,complete,total,play,clue,finish} from './festival.js'
import {seasonsFair,seasons,festivals,itemNames,furnitureNames} from './catalog.js'
import {can,pay,getRewards,petName,record} from './model.js'
import {icon,actions,row,col,text,grid,heading,picture,item,note} from './ui.js'
import {range} from './random.js'
import {req} from './life.js'

const gifts=k=>furnitureNames[40+k]
const badge=(k,size=58)=>picture('souvenirs',k,size)
const seasonsAt=['街角的花廊','落日港口','麦田长桌','结冰的泉水']
const curtain=['穿好最后一朵花，花环就可以挂上门楣了。','看见海上的彩灯了吗？把它们带回来，今晚的港湾就有光了。','风车转满了三圈，最后一只篮子还空着。','遥远的极光落进冰灯里。记下它经过的顺序，再点亮一次吧。']
const helps=['点选带有末端花朵的花枝，会自动调转方向。用完全部花枝，连回开头。','点相邻水格移动船。收齐鱼灯再回到港口。绕开礁石，可以走回头路。','按标出的重量选食材，放满指定数量，重量刚好等于目标。再点一次可以取出。','看清上方顺序后开始，再从左到右依次点亮下面的灯。不计时，随时可以再看。']
function scene(a,u,k,id,entry=null){
 const g=a.g
 const who=g.npcs[id],pet=entry?.pet??g.pet,look=entry?.look??g.look
 u.mount(async root=>{
  const cv=root.querySelector('.fetePainting canvas')
  try{
   const still=surface(840,480),b=still.getContext('2d')
   const im=await fetchArt(fairView(k))
   if(!cv.isConnected)return
   b.drawImage(im,0,0,840,480)
   b.fillStyle=gradient(b,0,0,0,480,'#0e193436','#17254c00','#1f163836')
   b.fillRect(0,0,840,480)
   const c=cv.getContext('2d')
   let last=0
   const frame=now=>{
    if(now&&now-last<50)return
    last=now
    const t=now*.001
    c.drawImage(still,0,0)
    c.save()
    c.translate(412,393);c.scale(1,.21)
    ellipse(c,0,0,271,271,radial(c,0,0,271,'#17072960','#160e313e','#22143300'))
    c.restore()
    actor(c,{x:309,y:403,dir:1},look,280,t,false,true)
    actor(c,{x:523,y:399,dir:-1},who.look,282,t,false,true)
    if(pet>=0){
     c.save();c.translate(418,450);c.scale(1.44,1.44)
     animal(c,'pets',pet,0,0,92,t,1);c.restore()
    }
    if(k===3)glow(c,665,208,126,'#fece8038')
    const tone=['#ffd7e4','#fff799','#ffcc71','#ebf5ff'][k]
    for(let j=0;j<37;j++){
     const x=19+(j*319)%803+26*Math.sin(j+t*.75),y=(j*73+t*(k===1?-21:32)%510+510)%510
     c.globalAlpha=.59+.25*Math.cos(t*1.64+j)
     if(k%2===0)ellipse(c,x,y,3+j%4,1.8,tone,j+t*.91)
     else star(c,x,y,2+j%4,tone,.48)
    }
    c.globalAlpha=1
   }
   frame(0)
   if(!a.config.still)a.onFrame=frame
  }catch{if(cv.isConnected)cv.hidden=true}
 })
 return `<div class="fetePainting" style="--picture:url('${path(fairView(k))}')">
 <canvas width="840" height="480" aria-label="${seasonsAt[k]}"></canvas>
 <span>${icon('star',14)} ${seasonsFair[k]}</span></div>`
}
export function inviteGuest(a,u,d){
 const {g}=a
 const list=guestList(g).sort((a,b)=>b.affinity-a.affinity)
 return note('邀请镇上居民或已结识的契约伙伴。随行幻兽也会参加。')+
  grid(list,n=>u.btn(u.face(n.look)+col(n.name,n.job+' · 好感 '+n.affinity),()=>{
    d.back.guest=n.id;a.back()
  },'choice '+(d.back.guest===n.id?'selected':'')),'two')
}
export function clock(a,u,d){
 const {g}=a,{btn}=u,info=invitation(g)
 const k=d.view??=info.seasonId
 const same=k===info.seasonId,live=same&&info.open
 const late=same&&info.late,slot=2*k+Number(late)
 const [name,description,needs]=festivals[k]
 const id=d.guest??=guestList(g)[0].id,n=g.npcs[id]
 const talk=()=>a.open('inviteGuest',{back:d})
 const played=live&&info.done,gave=g.fair.includes(g.day)
 const donate=()=>{
  if(!live||g.fair.includes(g.day)||!pay(g,needs))return
  g.fair.push(g.day)
  const prize=getRewards(g,{0:500,2:3})
  record(g,seasonsFair[k]+' · '+prize)
  a.audio('rare');a.open('message',{title:'钟声响彻小镇',message:'摊主敲响了第一声钟，满天金色花瓣从钟楼洒下。获得 '+prize})
 }
 const days=(((k-info.seasonId+4)%4)*7+3-ordinal(g.day)+28)%28
 const date=live?'今天是'+seasonsFair[k]:same?'再过 '+info.days+' 天开幕':days+' 天后开幕'
 const join=practice=>a.open('fete',{id,k,late,practice,title:celebration[k]+(practice?' · 练习':'')})
 const chosen=g.fetes.find(m=>m.day===g.day)
 return u.tabs(seasonsFair,k,j=>{d.view=j;a.refresh()})+
 `<div class="fairWrap">
 <div>${scene(a,u,k,id)}
 ${row(u.face(n.look)+col(n.name,n.job+' · 好感 '+n.affinity),btn('更换同伴',talk,'light'),'fairGuest')}
 ${row('<small>'+seasons[k]+'季第 3、7 天开放</small>',btn('节日回忆 '+g.fetes.length+' / 8',()=>a.open('ribbons'),'light'),'fairFoot')}
 </div><section>
 ${heading(celebration[k],'<small>'+date+'</small>')}
 <p>${curtain[k]}</p>
 ${grid([2*k,2*k+1],j=>row(badge(j,48),col(gifts(j),(g.decor[40+j]?'已收藏':'第 '+(j%2?7:3)+' 天')+(j===slot&&live?' · 今日':'')),'fairGift '+(live&&j===slot?'selected':'')),'two fairGifts')}
 ${note('邀约完成后获得纪念品、80 星钻、同伴好感和随行幻兽亲密度。练习不花材料，不结算奖励。')}
 ${actions(btn('练习一次',()=>join(true),'light'),played?btn('今日合影',()=>a.open('festivalMemory',{entry:chosen}),'primary'):btn('一起参加',()=>join(false),'primary',!live))}
 <div class="donation">
 ${row(col('节日筹备 · '+name,description),btn(live&&gave?'已奉上':'送去材料',donate,'',!live||gave||!can(g,needs)))}
 ${row(req(g,needs),'<small>500 金币 · 3 张祈愿券</small>')}</div>
 </section></div>`
}
function blossom(s,btn,choose){
 const path=chain(s)
 return `<div class="petalLine">${path.map(v=>item(blooms[v],30)).join(icon('next',12))}</div>`+
   grid(s.tiles,([a,b],j)=>btn(item(blooms[a],36)+icon('next',12)+item(blooms[b],36),()=>choose(j),'twig'+hint(s,j),s.steps.includes(j),itemNames[blooms[a]]+'和'+itemNames[blooms[b]]+' '+(j+1)), 'branches')
}
const hint=(s,i)=>s.hint===i?' answerGlow':''
function ocean(s,btn,choose){
 const pos=s.steps.at(-1)??17
 return grid(range(20),j=>{
   const rock=s.rocks.includes(j),lit=s.flags.includes(j)&&!s.steps.includes(j)
   const nearby=adjacent(pos,j)&&!rock
   const body=j===pos?badge(2,53):rock?item(6,39):lit?badge(3,47):j===17?'<b>港</b>':nearby?icon('plus',18):'∼'
   return btn(body,()=>choose(j),'seaCell'+hint(s,j)+(nearby?' openSea':'')+(rock?' shoal':''),!nearby,(j===pos?'船':rock?'礁石':lit?'鱼灯':j===17?'港口':'水面')+' '+(j+1))
 },'harbor')
}
function harvest(s,btn,choose){
 return grid(s.weights,(kg,i)=>btn(item(s.produce[i],45)+'<span>'+kg+' 斤</span>',()=>choose(i),'pumpkin'+hint(s,i)+(s.steps.includes(i)?' selected':''),false,itemNames[s.produce[i]]+' '+kg+' 斤'),'basket')
}
const chants=['月','星','花','叶','雪'],hues=['#9adcee','#ffca63','#ffcbd7','#a7dcb5','#f4f2fd']
function frost(s,btn,choose,redraw){
 const lamp=i=>i==null?'<span>◇</span>':'<span style="--bulb:'+hues[i]+'">'+chants[i]+'</span>'
 return '<div class="lampLine">'+s.pattern.map((n,i)=>lamp(s.show?n:s.steps[i])).join('')+'</div>'+
 grid(chants,(v,i)=>btn(lamp(i),()=>choose(i),'iceLight'+hint(s,i),s.show,'点亮'+v),'lamps')+
 actions(btn(s.show?'记住了':'再看一次',()=>{s.show=!s.show;s.hint=-1;redraw()},s.show?'primary':'light'))
}
function tally(s){
 if(s.k===0)return '花枝 '+s.steps.length+' / '+s.tiles.length+' · 接上'+itemNames[blooms[chain(s).at(-1)]]
 if(s.k===1)return collected(s)===s.flags.length?'回到港口':'鱼灯 '+collected(s)+' / '+s.flags.length
 if(s.k===2)return s.steps.length+' / '+s.count+' 份　'+total(s)+' / '+s.target+' 斤'
 return '冰灯 '+s.steps.length+' / '+s.pattern.length
}
export function fete(a,u,d){
 const {g}=a,{btn}=u
 const {k,id,late,practice}=d,n=g.npcs[id]
 const s=d.play??=newGame(g,k,late,d.attempt??0)
 const helper=g.pet>=0?petName(g,g.pet):n.name
 const refresh=(hint='')=>{d.feedback=hint;a.refresh()}
 const prompt=()=>{
   if(k===3)s.show=false
   s.hint=clue(s)
   refresh(s.hint<0?'前面走岔了，试试撤销一步。':helper+'指向了发亮的地方。')
 }
 const choose=j=>{
   if(!play(s,j)){refresh(['这两朵花接不上，试试另一枝。','只能前往相邻的水格。','先取出一份食材。','灯没亮，试试另一盏。'][k]);return}
   if(complete(s)){
     if(practice){a.audio('spark');refresh();return}
     const result=finish(g,s,id)
     if(result){a.audio('rare');a.jump('festivalMemory',{entry:result.memory,result})}
     else a.back()
     return
   }
   let tip=''
   if(k===2&&s.steps.length===s.count)tip=(total(s)>s.target?'太重了，换轻一点的吧。':'还差一点，换重一点的吧。')
   if(k===0&&!s.tiles.some((t,i)=>!s.steps.includes(i)&&t.includes(chain(s).at(-1))))tip='花枝没接上，撤回一枝再试试。'
   a.audio('good');refresh(tip)
 }
 const again=()=>{d.play=null;d.attempt=(d.attempt||0)+1;refresh()}
 const board=complete(s)?text('练习成功','正式参加可在节日当天获得纪念品和同伴好感。')+actions(btn('再练一次',again),btn('回到日历',()=>a.back(),'primary')):
   heading(celebration[k],'<b>'+tally(s)+'</b>')+
   [blossom,ocean,harvest,frost][k](s,btn,choose,refresh)+
   actions(btn('撤销一步',()=>{s.steps.pop();s.hint=-1;refresh()},'light',!s.steps.length),btn('重来',()=>{d.play=null;refresh()},'light'),btn('给我提示',prompt,'primary'))
 return `<div class="fairWrap playing">
 <div>${scene(a,u,k,id)}
 ${row(u.face(n.look)+col(n.name,'<span aria-live="polite">'+(d.feedback||helps[k])+'</span>'),'','fairGuest')}</div>
 <section>${board}</section></div>`
}
export function ribbons(a,u,d){
 const {g}=a
 return heading('四季纪念品','<small>'+g.fetes.length+' / 8</small>')+
   grid(range(8),k=>{
    const e=g.fetes.find(x=>x.k===k)
    return u.btn(badge(k,56)+col(gifts(k),seasonsFair[k>>1]+' · '+(e?'和'+g.npcs[e.id].name:'第 '+(k%2?7:3)+' 天')),()=>a.open('festivalMemory',{entry:e}),'choice',!e)
   },'two')+note('同一节期每年都可参加，保留最近一次的合影和约定。收藏的纪念品可在小屋里摆放。')
}
export function festivalMemory(a,u,d){
 const {entry:e,result}=d
 const {g}=a,k=e.k>>1,n=g.npcs[e.id]
 const card=()=>a.open('postcard',{entry:e,id:e.id,festival:{scene:fairView(k),title:seasonsFair[k]+' · '+celebration[k]}})
 return `<div class="fairWrap"><div>${scene(a,u,k,e.id,e)}</div><section>
 <small>第 ${e.day} 日　·　${seasonsFair[k]}</small>
 ${heading('与'+n.name+'的约定')}
 <p>“${memories[e.k]}”</p>${row(badge(e.k,62),col(gifts(e.k),result?'已放入家园仓库':'节日纪念品'),'fairGift')}
 ${result?note(result.prize+'　好感 +'+result.affinity+(e.pet>=0?'　'+petName(g,e.pet)+'亲密度 +4':'')):''}
 ${actions(u.btn('回去',()=>a.back()),u.btn('节日合影',card,'primary'))}
 </section></div>`
}
