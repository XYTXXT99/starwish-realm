import {art,fetchArt,gradient,star,surface} from './art.js'
import {stories,storySheet,findClue,fullStory,storyClues,clueVariant} from './pet-stories.js'
import {creatures} from './catalog.js'
import {spirits,bondThreshold,promise,routeFor} from './bonds.js'
import {petName} from './model.js'
import {pictureLink} from './pet-art.js'
import {icon,actions,note} from './ui.js'

const title=(g,id)=>g?petName(g,id):creatures[id]
const reveal=(mask,k)=>!!(mask&(1<<k))
export function drawStory(c,img,i,width,height){
 const w=img.width/2,h=img.height/2
 c.imageSmoothingQuality='high'
 c.drawImage(img,w*(i%2)+4,h*(Math.floor(i/2)%2)+4,w-8,h-8,0,0,width,height)
}

export function kindred(a,u,d){
 const g=a.g,i=d.id,s=spirits[i],p=g?.animals[i]
 const {btn}=u,[name]=stories[i],key=storySheet(i)
 const variant=clueVariant(g,i,d.set),clues=storyClues(i,variant)
 const link=pictureLink(i)+'&story=1'+(variant?'&set='+variant:'')
 const mask=p?.signs??d.mask??0
 const done=fullStory(mask)
 const canPledge=!!p&&p.love>=bondThreshold&&!routeFor(g,i)
 const get=()=>p?.signs??d.mask??0
 const count=clues.filter((_,k)=>reveal(mask,k)).length
 const seek=()=>{d.seek=!d.seek;d.hint=null;a.refresh()}
 const choose=j=>{
   const msg=promise(g,i,j)
   if(msg){
     a.audio('rare')
     a.jump('kindred',{id:i,finished:true,title:'心意相通'})
   }
 }
 const hit=k=>{
   const old=reveal(get(),k)
   if(!old){
    if(p)findClue(g,i,k)
    else d.mask=get()|(1<<k)
    const win=fullStory(get())
    if(win&&p)a.notify('线索集齐　·　亲密度 +5　祈愿券 +1')
    a.audio(win?'rare':'spark')
   }
   d.hint=null;d.last=k;a.refresh()
 }
 const point=()=>{
   d.hint=clues.findIndex((_,k)=>!reveal(mask,k))
   a.refresh()
 }
 const copy=async()=>{
   const box=document.querySelector('.folioURL')
   try{await navigator.clipboard.writeText(link);a.notify('已复制《'+name+'》的寻物链接')}
   catch{if(box?.isConnected){box.hidden=false;box.select();a.notify('请长按或用 Ctrl + C 复制')}}
 }
 const desc=d.last!=null?clues[d.last][3]:s[6]
 const love=p?routeFor(g,i)?'它正在外出寻宝，回来后可聆听心愿。':'亲密度 '+p.love+' / '+bondThreshold+'，摸摸它、喂食或一起玩吧。':'在游戏里结识它，便能和它一起完成心愿。'
 const ending=p?.heart?stories[i][1+p.heart]:''
 const buttons=d.seek?actions(
  done?btn(icon('heart',16)+'读心愿',seek,'primary'):btn(icon('star',16)+'提示',point,'light'),
  !done?btn(p?.heart?'回顾羁绊':'读心愿',seek,canPledge?'primary':'light'):'',
  !g?btn('进入游戏',()=>a.close(),canPledge?'light':'primary'):''
 ):p?.heart?actions(btn('画中寻物',seek,'light'),btn(d.finished?'确定':'回到身边',()=>a.back(),'primary')):
  canPledge?actions(btn(s[7],()=>choose(0),'primary'),btn(s[8],()=>choose(1),'light')):actions(btn('画中寻物',seek,'primary'),btn(g?'回到身边':'进入游戏',()=>g?a.back():a.close()))
 const passage=d.seek?
  '<div class="lookList">'+clues.map(([x,y,t],k)=>'<span class="'+(reveal(mask,k)?'found':d.hint===k?'next':'')+'">'+(reveal(mask,k)?'✓ ':'')+t+'</span>').join('')+'</div>'+
  '<p class="folioWords" aria-live="polite">'+desc+'</p>'+
  note(done?p?'已集齐 · 亲密度 +5，祈愿券 +1':'三处都找到了！在存档中结识它，可以获得寻物奖励。':p?'找齐三处，亲密度 +5，祈愿券 +1。':'点画里对应的地方找线索。这次试玩不记录进度。'):
  '<p class="folioWords">'+s[6]+'</p>'+
  (p?.heart?'<b class="vowText">「'+s[6+p.heart]+'」</b><p>'+ending+'</p>'+note((d.finished?'星钻 +160 · ':'')+'羁绊技「'+s[3]+'」 · 出战时每 9 秒'+s[4]+'。'):
   note(canPledge?'作出约定，解锁「'+s[3]+'」并获得 160 星钻。':love))
 u.mount(async root=>{
   const cover=root.querySelector('.storyPainting')
   const cv=cover.querySelector('canvas')
   try{
     const img=art[key]||await fetchArt(key)
     if(!cv.isConnected)return
     drawStory(cv.getContext('2d'),img,i,cv.width,cv.height)
     cover.classList.add('painted')
     if(d.seek)cv.addEventListener('click',e=>{
       const bounds=cv.getBoundingClientRect()
       const list=clues.map(([x,y],k)=>[k,Math.hypot(x*.01*bounds.width-e.clientX+bounds.x,y*.01*bounds.height-e.clientY+bounds.y)]).sort((a,b)=>a[1]-b[1])
       if(i===3&&clues[1][2]==='项圈的宝石'&&Math.hypot(bounds.x+bounds.width*.79-e.clientX,bounds.y+bounds.height*.45-e.clientY)<Math.max(26,bounds.width*.062)){hit(1);return}
       if(list[0][1]<Math.max(31,bounds.width*.082)){hit(list[0][0]);return}
       const ring=cover.querySelector('.tapRing')
       ring.style.left=(e.clientX-bounds.x)+'px';ring.style.top=(e.clientY-bounds.y)+'px'
       ring.getAnimations().forEach(anim=>anim.cancel())
       if(!a.config.still)ring.animate([{transform:'scale(.3)',opacity:1},{transform:'scale(1.4)',opacity:0}],{duration:560})
     })
   }catch{
     if(cv.isConnected)cover.querySelector('.folioRetry').hidden=false
   }
 })
 const dots=d.seek?clues.map(([x,y,t],k)=>`<span class="storyHit" style="--x:${x}%;--y:${y}%">${btn(icon('star',18),()=>hit(k),'natural mark'+(reveal(mask,k)?' found':d.hint===k?' gleam':''),false,'查看'+t)}</span>`).join(''):''
 const swap=d.finished||d.seek||!canPledge||p?.heart?'':btn('画中寻物',seek,'light switchPage')
 return `<div class="storyBoard"><div class="storyPainting ${d.seek?'isFinding':''}">
 <canvas width="760" height="504" aria-label="${title(g,i)} · ${name}"></canvas>
 <div class="folioRetry" hidden>${btn('重新载入',()=>a.refresh())}</div>
 ${dots}<i class="tapRing"></i></div>
 <section><div class="folioMeta"><span>${title(g,i)}　·　${d.seek?'画中寻物　'+count+' / 3':'幻兽心愿'}</span>${swap}</div>
 <h2>${name}</h2>${passage}${buttons}</section></div>
 <div class="folioBar"><span>星愿大陆　·　幻兽故事　${String(i+1).padStart(2,'0')} / 12</span><div class="actions">
 ${btn(icon('volume',15)+'听声音',()=>a.hear(i,false,true),'light natural')}
 ${btn(icon('copy',15)+'分享',copy,'light',false,'分享寻物链接')}
 ${btn(icon('download',15)+'画页',()=>a.open('folioPrint',{id:i}),'light',false,'收藏画页')}</div>
 </div><input class="artLink folioURL" value="${link}" aria-label="寻物链接" readonly hidden>`
}

async function printStory(g,i){
 const img=await fetchArt(storySheet(i))
 const cv=surface(1520,1300),c=cv.getContext('2d')
 const [name]=stories[i],p=g?.animals[i],s=spirits[i]
 c.fillStyle='#102734';c.fillRect(0,0,1520,1300)
 drawStory(c,img,i,1520,1008)
 c.fillStyle=gradient(c,0,850,0,1010,'#10273400','#102734')
 c.fillRect(0,850,1520,163)
 c.strokeStyle='#ffe0a8de';c.lineWidth=2;c.strokeRect(27,27,1466,1246)
 for(let x of [27,1493])for(let y of [27,1273])star(c,x,y,12,'#fff3ce')
 const ink=(v,x,y,size,color,align='center',max=1380)=>{
   c.font='bold '+size+'px "Songti SC","STSong","SimSun",serif'
   c.textAlign=align;c.fillStyle=color;c.fillText(v,x,y,max)
 }
 ink(name,760,1032,60,'#ffe7b7')
 const text=p?.heart?stories[i][p.heart+1]:s[6]
 const words=Array.from(text)
 let split=-1
 if(words.length>36){
    const mid=words.length/2
    for(let j=10;j<words.length-10;j++)if('。！？，'.includes(words[j])&&(split===-1||Math.abs(mid-j)<Math.abs(mid-split)))split=j
    if(split===-1)split=Math.floor(mid)
 }
 if(split!==-1){
   ink(words.slice(0,split+1).join(''),760,1094,31,'#fff4e4')
   ink(words.slice(split+1).join(''),760,1142,31,'#fff4e4')
 }else ink(text,760,1118,33,'#fff4e4')
 c.fillStyle='#d9c79980';c.fillRect(82,1178,1356,2)
 star(c,760,1179,12,'#ffe8b9')
 ink('星愿大陆　·　幻兽故事 '+String(i+1).padStart(2,'0')+' / 12',82,1234,29,'#fae6bf','left',654)
 ink((p?.heart?g.name+'　·　':'')+title(g,i)+(p?.heart?'　「'+s[6+p.heart]+'」':''),1438,1234,29,'#f3efde','right',654)
 return cv
}
export function folioPrint(a,u,d){
 u.mount(async root=>{
   const box=root.querySelector('.printFolio')
   try{
     const cv=await printStory(a.g,d.id)
     if(!box.isConnected)return
     const img=new Image()
     img.alt=stories[d.id][0];img.src=cv.toDataURL()
     await img.decode()
     if(!box.isConnected)return
     box.replaceChildren(img);root.querySelector('.saveFolio').disabled=false
   }catch{if(box.isConnected)box.textContent='画稿未能载入，返回后可以重试。'}
 })
 const save=()=>{
   const link=document.createElement('a')
   link.href=document.querySelector('.printFolio img').src
   link.download='星愿大陆-'+stories[d.id][0]+'.png';link.click()
 }
 return '<div class="printFolio travelPrint">正在装裱画页…</div>'+note('手机上可以长按保存。缔结羁绊后，画页会印上你们的名字和故事结局。')+actions(u.btn('返回故事',()=>a.back()),u.btn(icon('download',17)+'保存画页',save,'primary saveFolio',true))
}
