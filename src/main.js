import {stroll,strollBook} from './stroll-view.js'
import {InputMode,remember,refocus} from './controls.js'
import {loadArt,path as backdrop} from './art.js'
import {create,forage,fair,maxHP,nextDay,pay,weather,season,needXP,record} from './model.js'
import {appearance} from './people.js'
import {seed,code,clamp,range,random} from './random.js'
import {loadConfig,saveConfig,save,slots,parse,revision,recovered} from './storage.js'
import {icon,scope,$,$$,safe,timeText,animatePortraits} from './ui.js'
import {tales} from './tales.js'
import {chime,soundInit,harp,callPet,audioBlocked} from './sound.js'
import {paint,layoutCamera,drawMap,prepareTown,releaseTown} from './paint.js'
import {tracked,progress,guide} from './guide.js'
import {asPose,beastPrint} from './pet-art.js'
import {fieldbook} from './fieldbook.js'
import {meadow,meadowPrint} from './garden-view.js'
import * as Sky from './sky.js'
import * as O from './outings.js'
import {postcard} from './postcard.js'
import {unread} from './letters.js'
import * as S from './screens.js'
import * as L from './life.js'
import * as R from './social.js'
import * as E from './events.js'
import * as P from './play.js'
import * as C from './catalog.js'
import * as V from './sanctuary.js'
import * as I from './interiors.js'

const screens={stroll,strollBook,fieldbook,beastPrint,meadow,meadowPrint,keeper:Sky.keeper,pairs:Sky.pairs,beacon:Sky.beacon,...S,...L,...R,...E,...V,...I,...O,guide,postcard,slots:S.archive}
const titles={stroll:'沿途相遇',strollBook:'散步相册',encounter:'祈愿回响',folioPrint:'故事画页',portable:'保存离线版',beastPrint:'幻兽小像',ribbons:'节日回忆',festivalMemory:'节日纪念',fete:'相约过节',inviteGuest:'邀请同行',fieldbook:'生灵画册',meadow:'幻兽庭院',meadowPrint:'庭院合影',keeper:'守护者',pairs:'归巢 · 寻找倒影',beacon:'归航灯塔',
 guide:'行动指南',postcard:'旅行纪念画',invitations:'选择去处',album:'信件与回忆',outing:'一起出游',keepsake:'共同回忆',share:'分享世界',kitchen:'今日订单',garden:'玻璃花房',inside:'风铃镇',starmill:'星阵',away:'外出寻宝',kindred:'幻兽心愿',menu:'旅行菜单',creation:'新的旅程',settings:'游戏设置',slots:'旅行存档',bag:'行囊',help:'旅行指南',journal:'星愿手记',map:'世界地图',house:'星落小屋',housePrint:'小屋全家福',character:'旅人档案',craft:'工坊',shop:'风铃集市',farm:'晨露农田',rest:'休息',clock:'节庆日历',wish:'星辉祈愿',summon:'',results:'祈愿结果',records:'祈愿记录',pool:'心愿与兑换',odds:'祈愿规则',pets:'幻兽',pet:'幻兽图鉴',nickname:'为幻兽取名',gift:'心意',talk:'相遇',profile:'居民档案',people:'结伴同行',job:'委托',message:'旅途',trade:'交易',fBuy:'购买家具',decide:'星图抉择',fish:'垂钓',mystery:'未寄出的信',wild:'林间相遇',gateway:'旅行',ending:'归处',awards:'星辉成就',harp:'竖琴',promise:'星光誓言',mirror:'星辉试衣镜',dress:'换装'
}
const wide='stroll strollBook encounter kindred folioPrint clock fete festivalMemory fieldbook meadow meadowPrint housePrint keeper mirror dress postcard outing inside map wish house creation people pets pool profile pet talk results menu'.split(' ')
const compact='portable beastPrint guide keepsake share garden starmill settings rest slots message decide odds job gateway mystery trade fBuy wild nickname fish harp promise'.split(' ')
const keys={b:'bag',p:'character',l:'journal',m:'map',c:'people',t:'pets',r:'wish',h:'house',k:'craft'}
const canvas=$('#game'),overlay=$('#overlay'),hud=$('#hud')
function isField(e){return e.target.matches('input,select,textarea')}
export class Game{
 constructor(){
  this.config=loadConfig()
  this.stack=[]
  this.pointer={x:0,y:0}
  this.input={x:0,y:0,hit:false,run:false}
  this.keys=new Set()
  this.vector={x:0,y:0}
  this.slot=0;this.lastHud=0;this.lastSave=0
  this.ready=false;this.progress=0;this.errorSave=false
  this.speaking=0
 }
 get panel(){return this.stack.at(-1)}
 audio(k){chime(k,this.config.se)}
 async hear(i,play=false,explicit=false){
   const state=await callPet(i,play,explicit)
   if(!explicit)return
   if(state==='quiet')this.notify('音效已关闭。可以在设置中调高音效。')
   if(state==='unavailable')this.notify(audioBlocked()?'浏览器不支持离线声音。请用 Chrome 打开文件，或游玩网页版。':'暂时没听见它，请稍后再试。')
 }
 harp(i){harp(i,this.config.se)}
 speak(){this.speaking=performance.now()+1900}
 notify(s,transient=false){
  if(!s)return
  const toast=$('#toast')
  if(toast.lastElementChild?.textContent===s)return
  const el=document.createElement('div')
  el.textContent=s
  if(transient)el.classList.add('transient')
  if(toast.children.length>2)toast.firstChild.remove()
  toast.append(el);setTimeout(()=>el.remove(),2900)
 }
 updateSettings(){
   saveConfig(this.config);soundInit(this.config,this.g?.area)
   document.body.classList.toggle('still',this.config.still)
   document.body.classList.toggle('lefty',this.config.lefty)
   if(this.v)paint(canvas,this.v,this.config)
 }
 toggleSound(){
  const c=this.config
  if(c.music||c.se){this.lastSound=[c.music,c.se];c.music=c.se=0}
  else [c.music,c.se]=this.lastSound||[.38,.55]
  this.updateSettings();this.title()
 }
 async full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else this.notify('本浏览器可通过添加到主屏幕获得全屏体验。')
  }catch{this.notify('当前浏览器未允许全屏')}
 }
 last(){
  return range(3,id=>({id,g:slots(id)})).filter(s=>s.g).sort((a,b)=>b.g.edited-a.g.edited)[0]
 }
 async init(){
  this.gameInput=new InputMode(this)
  this.controls()
  document.body.classList.toggle('lefty',this.config.lefty)
  document.body.classList.toggle('still',this.config.still||matchMedia('(prefers-reduced-motion: reduce)').matches)
  $('#stars').innerHTML=range(38,i=>'<i style="left:'+((i*29.3)%100)+'%;top:'+((i*7.5)%80+15)+'%;animation-delay:-'+(i%11)*.83+'s"></i>').join('')
  this.title()
  const gallery=new URLSearchParams(location.search).get('gallery')
  if(gallery!==null){
    // A shared illustration can open without downloading the whole game.
    this.deferred=true
    const id=clamp(Math.trunc(Number(gallery))||3,1,28)-1
    this.open('fieldbook',{id,pose:asPose(new URLSearchParams(location.search).get('pose'))})
    if(id<12&&new URLSearchParams(location.search).get('story')==='1')this.open('kindred',{id,seek:true,title:'画中寻物',set:Number(new URLSearchParams(location.search).get('set'))})
  }else this.prepare()
  this.lastAt=performance.now();requestAnimationFrame(n=>this.loop(n))
 }
 prepare(){
  this.loadError=false
  this.deferred=false
  const loading=this.loadArt=loadArt(p=>{
    this.progress=p
    const bar=$('#loadbar')
    if(bar)bar.style.width=Math.floor(p*100)+'%'
  },()=>{
    this.creatorReady=true
    if(this.startPending){
       const action=this.startPending;this.startPending=null
       this.title();action()
    }
  })
  loading.then(()=>{
    if(loading!==this.loadArt)return
    this.ready=true
    if(!this.pending){
      const draft=this.stack.find(s=>s.key==='creation')
      if(draft)this.previewTown(draft.data)
      else if(!this.panel&&!this.g){
        const save=this.last()?.g
        if(save?.area===0)prepareTown(save)
      }
    }
    if(this.pending){
      const action=this.pending;this.pending=null;this.title();action()
    }
  }).catch(()=>{
    if(loading!==this.loadArt)return
    this.loadError=true
    this.titleError()
    if(this.panel)this.notify('部分素材没有加载。当前选择会保留，进入时将重试。')
  })
 }
 titleError(){
  let el=$('#landing');el.innerHTML='<p>有素材未能加载，请检查网络后重试。</p><button class="begin">重新加载</button>'
  el.querySelector('button').onclick=()=>{
    this.title();this.prepare()
    if(this.pending||this.startPending)this.showLoading(!!this.startPending)
  }
 }
 showLoading(early){
    $('#landing').innerHTML='<div class="wait">'+(early?'正在准备立绘':'正在铺开星图')+'<div class="meter"><i id="loadbar" style="width:'+this.progress*100+'%"></i></div></div>'
 }
 waitForAssets(fn,early=false){
   if(!this.ready&&!(early&&this.creatorReady)){
    if(this.loadError||!this.loadArt)this.prepare()
    if(early)this.startPending=fn;else this.pending=fn
    this.showLoading(early)
   }else fn()
 }
 title(){
  const ui=scope()
  ui.install($('#landing'),S.landing(this,ui),this)
  $('#title').hidden=false
 }
 leaveSafely(action){
  if(!this.g||this.store())return action()
  this.open('message',{title:'当前旅程还没有保存',message:this.saveIssue+' 继续会丢失当前页面尚未保存的进度。',button:'放弃未保存的进度',cancel:true,done:action})
 }
 home(){
  this.leaveSafely(()=>this.returnTitle())
 }
 returnTitle(){
  this.v=null;this.g=null;this.preview=null;releaseTown();this.saveIssue='';soundInit(this.config);this.close()
  hud.hidden=true;hud.onclick=null;hud.innerHTML='';this.title()
 }
 newStart(at,checked=false){
   if(this.g&&!checked)return this.leaveSafely(()=>this.newStart(at,true))
   this.waitForAssets(()=>{
    let idx=at??[0,1,2].find(i=>!slots(i))
    if(idx===undefined){this.open('slots',{newGame:true});return}
    const existed=revision(idx)
    const createPage=()=>{this.close();this.open('creation',{slot:idx,prior:existed,step:0,name:'星野',look:appearance(seed()),talent:0,mode:1,pet:1,seed:code(new URLSearchParams(location.search).get('world')||'')||seed()})}
    if(slots(idx))this.open('message',{title:'使用已占用的存档位置',message:'只有完成创建并启程时，才会覆盖位置 0'+(idx+1)+' 中的旅程。建议先导出旧进度。',button:'选择这个位置',cancel:true,done:createPage})
    else createPage()
   },true)
 }
 previewTown(d){
   if(!this.ready||this.preview===d.seed)return
   this.preview=d.seed
   prepareTown(create(d.seed,'旅人',{...d.look},d.talent,d.mode,d.pet))
 }
 start(d){
   if(!d.name){this.notify('请先给旅人起个名字');d.step=0;this.refresh();return}
   if(!this.ready){this.close();this.waitForAssets(()=>this.start(d));return}
   const g=create(code(d.seed)||seed(),safe(d.name),{...d.look},d.talent,d.mode,d.pet)
   g.animals[d.pet].nick=safe(d.petNames?.[d.pet]||'').trim().slice(0,8)
   this.enter(g,d.slot,d.prior)
   this.notify('欢迎来到'+g.world+' · 点击地面行走，点击人物交谈',true)
 }
 enter(g,i,prior=revision(i)){
   this.preview=null
   if(g.area!==0)releaseTown()
   this.slot=i;this.g=g;this.expected=prior;this.errorSave=false;this.saveIssue='';soundInit(this.config,g.area)
   if(g.hp<=0)g.hp=maxHP(g)
   this.v=P.scene(g,this.context(),g.area,g.x&&g.y?{x:g.x,y:g.y}:null)
   $('#title').hidden=true;hud.hidden=false
   this.close();paint(canvas,this.v,this.config)
 }
 load(id){
   this.leaveSafely(()=>this.waitForAssets(()=>{
    const s=slots(id)
    if(!s){this.notify('无法读取该存档');return}
    const restored=recovered(id)
    this.enter(s,id)
    this.notify(restored?'已恢复上一次完整保存的进度':'欢迎回来，'+s.name,!restored)
   }))
 }
 confirmWrite(id){
  const prev=slots(id),seen=revision(id)
  const write=()=>{
    if(this.store(true,id,seen)){
       if(this.panel?.key==='message')this.back()
       this.refresh()
    }
  }
  if(prev&&(this.slot!==id||this.expected!==seen)){
   this.open('message',{title:'确认覆盖存档',message:'位置 0'+(id+1)+' 中已有 '+prev.name+' 第 '+prev.day+' 日的旅程。确定替换这份进度吗？',cancel:true,done:write})
  }else write()
 }
 store(alert=false,id=this.slot,seen=this.expected){
   if(!this.g)return false
   const status=save(this.g,id,seen)
   this.lastSave=performance.now()
   if(status!==true){
     const conflict=status==='changed'
     const message=conflict?'这个位置已在其他页面更新。请另存到空位或导出当前进度。':'无法写入本机存档，请从存档菜单导出当前进度。'
     if(alert||!this.errorSave)this.notify(message)
     if(id===this.slot){this.errorSave=true;this.saveIssue=message}
     return false
   }
   this.slot=id;this.expected=revision(id);this.errorSave=false;this.saveIssue=''
   if(alert)this.notify('已保存至位置 0'+(this.slot+1))
   let f=$('#saving')
   if(f){f.textContent='已保存';f.classList.remove('show');requestAnimationFrame(()=>f.classList.add('show'))}
   return true
 }
 clearFrame(){
   this.disposePanel?.();this.disposePanel=null
   this.onFrame=null;this.space=null
   if(this.cancelAnim)clearTimeout(this.cancelAnim);this.cancelAnim=null
   this.keys.clear();this.input.hit=false;this.held=false;this.drag=null;this.vector={x:0,y:0}
 }
 open(key,data={}){
   if(!this.ready&&!(['creation','mirror'].includes(key)&&this.creatorReady)&&!['slots','settings','portable','help','message','fieldbook','beastPrint','kindred','folioPrint'].includes(key))return this.waitForAssets(()=>this.open(key,data))
   if(this.panel)remember(this)
   if(this.panel)this.panel.scroll=$('.content')?.scrollTop||0
   if(this.v){P.clearPath(this.v);this.v.hunt=0}
   for(const tip of $$('#toast .transient'))tip.remove()
   this.stack.push({key,data})
   this.render()
 }
 jump(key,data={}){
  this.stack.pop();this.open(key,data)
 }
 refresh(){
  if(!this.panel)return
  remember(this)
  this.panel.scroll=$('.content')?.scrollTop||0
  this.render(true)
 }
 back(){
  this.stack.pop()
  if(this.panel)this.render()
  else this.close()
 }
 close(){
   this.clearFrame();this.stack=[]
   overlay.hidden=true;overlay.onclick=null;overlay.innerHTML='';hud.inert=false;hud.removeAttribute('aria-hidden');$('#title').inert=false;$('#title').removeAttribute('aria-hidden')
   if(this.v){this.hud();this.store()}else if(this.gameInput?.active)refocus(this)
   if(this.deferred)this.prepare()
 }
 render(silent=false){
  this.clearFrame()
  const {key,data,scroll}=this.panel,u=scope()
  const content=screens[key](this,u,data),name=data.title??titles[key]

  const hidden=['summon'].includes(key)
  const head=hidden?'':`<header>${this.stack.length>1?u.ico('prev',()=>this.back(),'返回','light'):icon('star',19)}<h2>${name}</h2><div class="rule"></div>${u.ico('cross',()=>key==='mirror'?this.back():this.close(),'关闭','close')}</header>`
  overlay.hidden=false;document.activeElement?.blur();hud.inert=true;hud.setAttribute('aria-hidden','true');$('#title').inert=true;$('#title').setAttribute('aria-hidden','true')
  overlay.className='screen-'+key
  if(['talk','profile','character','dress','mirror','creation','outing'].includes(key)){
    const room=this.stack.findLast(p=>p.key==='inside')
    const bg=data.background||room&&I.roomScene(room.data.id)||(this.g?.time>=1080&&this.g.area!==3?'night':['village','forest','beach','vault','clouds'][this.g?.area??0])
    overlay.style.setProperty('--view','url("'+backdrop(bg)+'")')
  }else overlay.style.removeProperty('--view')
  u.install(overlay,`<article class="window ${wide.includes(key)?'wide':compact.includes(key)?'compact':''} ${silent?'flat':''}" role="dialog" aria-modal="true" aria-label="${name}">${head}<div class="content">${content}</div></article>`,this)
  if(scroll)$('.content').scrollTop=scroll
  refocus(this)
  if(this.g&&key!=='summon')this.store()
 }
 hud(){
  const ui=scope()
  ui.install(hud,S.hud(this,ui),this)
 }
 syncHud(force=false){
  let {v,g}=this;if(!v||this.panel)return
  const now=performance.now()
  if(force||now-this.lastHud>110){
    this.lastHud=now
    $('#lv').textContent='Lv.'+g.level
    $('#status .hp i').style.width=100*g.hp/maxHP(g)+'%'
    $('#status .xp i').style.width=100*g.xp/needXP(g)+'%'
    $('.profile').title=g.hp+' / '+maxHP(g)+' · 角色信息'
    $('#sky').innerHTML=icon(weather(g)===1?'rain':g.time>=1080?'moon':'sun',23)
    $('#when').textContent=(fair(g)?C.seasonsFair[season(g)]:C.seasons[season(g)]+' · 第'+g.day+'日')+'　'+timeText(g.time)
    const goal=tracked(g),epilogue=g.ending&&!g.sky.lit
    $('#outlineTitle').textContent=goal?'跟踪 · '+progress(g,goal.need):g.story<6?'星图　'+(g.story+1)+' / 6':epilogue?'灯火　'+Sky.countLights(g)+' / 4':g.orders.length+' 份委托'
    $('#outline').textContent=goal?.title||tales[g.flavor.event[g.story]]?.title||(epilogue?'风栖群岛':'自由旅程')
    const boss=v.boss,bar=$('#duel')
    bar.hidden=!boss
    if(boss){
      bar.querySelector('b').textContent=boss.label+'　·　'+(boss.hp*2<=boss.max?'二阶段':'Lv.'+boss.lv)
      bar.querySelector('span').textContent=boss.hp+' / '+boss.max
      bar.querySelector('.bossMeter i').style.width=(100*boss.hp/boss.max)+'%'
      bar.querySelector('small').textContent=boss.warn?boss.warn.name+'　·　'+boss.warn.hint:'观察对手，准备闪避'
      bar.classList.toggle('danger',!!boss.warn)
    }
    $('#potion').textContent=g.bag[18]||0
    $('#fight').classList.toggle('hide',g.area===0||g.area===4&&!v.w.foes.length)
    $('#context').hidden=!v.near
    if(v.near)$('#context span').textContent=v.near.label
    for(let [i,k] of ['attack','one','two','dodge'].entries()){
     const el=$('#fight .'+k+' i')
     if(el)el.textContent=v.cd[i]>.1?v.cd[i].toFixed(1):''
    }
  }
  const warning=v.boss?.warn
  if(warning)$('#duel .windup i').style.width=(100*(1-warning.left/warning.time))+'%'
  if(force||!this.lastMap||now-this.lastMap>550){this.lastMap=now;drawMap($('#mini'),v,true)}
 }
 context(){return {notify:m=>this.notify(m),act:e=>this.act(e),sound:k=>this.audio(k),dawn:()=>this.dawn(),fainted:()=>{this.g.hp=maxHP(this.g);this.travel(0);this.open('message',{title:'在风铃镇醒来',message:'巡林人把你送回了镇上，行囊里的东西完好无损。可以在设置里调低战斗难度。'})}}}
 reloadArea(){
  this.v=P.scene(this.g,this.context(),this.g.area,{x:this.g.x,y:this.g.y})
  paint(canvas,this.v,this.config)
 }
 travel(i){
  const {g}=this
  if(i===4&&!g.ending){this.notify('点亮六章星图后，云海航路就会开放');return}
  let fresh=!g.visited.includes(i)
  this.v=P.scene(g,this.context(),i)
  soundInit(this.config,i)
  this.close();this.audio('open')
  this.notify(C.areas[i][0]+(i===3?' · 第 '+(g.dungeon+1)+' 层':'')+(fresh?'　初访 +100 星钻':''),!fresh)
  paint(canvas,this.v,this.config)
 }
 dawn(){
   nextDay(this.g);const g=this.g
   if(g.spouse!=null){g.dayMail.push(g.npcs[g.spouse].name+'留下了热面包');g.bag[15]=(g.bag[15]||0)+1}
   if(unread(g))g.dayMail.push('同行信箱 · '+unread(g)+' 封信待收')
   let mail=g.dayMail.splice(0).join('　·　')
   this.travel(0)
   this.open('message',{title:'第 '+g.day+' 日 · '+C.weatherNames[weather(g)],message:mail||'新的一天开始了。小镇的摊位重新开张，野外也长出了新材料。',button:'出门'})
 }
 interact(){if(this.v&&!P.tryInteract(this.v,e=>this.act(e)))this.notify('靠近人物或物品互动，也可直接点击目标')}
 forage(e){return forage(this.g,e)}
 act(e){E.act(this,e)}
 remove(e){
   let {w}=this.v
   this.g.pickups[e.id]=this.g.day;w.objects=w.objects.filter(o=>o!==e);if(w.sorted)w.sorted=w.sorted.filter(o=>o!==e)
   this.v.near=null
   P.fx(this.v,e,'#ffd886',55,.5,'burst')
   this.store()
 }
 consume(i){
   const g=this.g
   if(g.hp>=maxHP(g))return this.notify('生命值已满')
   if(!pay(g,{[i]:1}))return this.notify('物品不足')
   let old=g.hp;g.hp=Math.min(maxHP(g),g.hp+C.restore(i));this.audio('good');this.notify('生命 +'+(g.hp-old));this.refresh()
 }
 loop(now){
   let dt=clamp((now-this.lastAt)/1000,0,.05)
   this.lastAt=now
   if(!document.hidden){
    const pad=this.gameInput.poll(now)
    if(this.panel){
     if(!this.lastFace||now-this.lastFace>33){
       this.lastFace=now;animatePortraits(this,now/1000)
     }
     this.onFrame?.(now)
    }else if(this.v){
     let {input,keys,vector}=this,has=k=>keys.has(k)
     input.x=Number(has('d')||has('arrowright'))-Number(has('a')||has('arrowleft'))+vector.x+pad.x
     input.y=Number(has('s')||has('arrowdown'))-Number(has('w')||has('arrowup'))+vector.y+pad.y
     input.hit=has('j')||this.held||pad.hit;input.run=has('shift')||pad.run
     input.effort=pad.x||pad.y?clamp(Math.hypot(input.x,input.y),.23,1):1
     if(this.config.assist&&P.nearestEnemy(this.v,P.rangeOf(this.v)))input.hit=true
     P.update(this.v,dt,input)
     if(this.v?.victory!=null&&this.g.area===4){
       const i=this.v.victory;this.v.victory=null
       Sky.afterTrial(this,i,Sky.grant(this.g,i,true))
     }
     if(!this.panel&&this.v){
      if(!this.config.low||!this.lastDraw||now-this.lastDraw>=32){paint(canvas,this.v,this.config);this.lastDraw=now}
      this.syncHud()
      if(this.g.notices.length)this.notify(this.g.notices.shift())
      if(now-this.lastSave>12000)this.store()
     }
    }
   }
   requestAnimationFrame(t=>this.loop(t))
 }
 controls(){
  const useAudio=()=>soundInit(this.config,this.g?.area)
  window.addEventListener('pointerdown',useAudio,{once:true})
  window.addEventListener('keydown',useAudio,{once:true})
  const reset=()=>{this.keys.clear();this.held=false;this.drag=null;this.vector={x:0,y:0}}
  window.addEventListener('blur',reset)
  window.addEventListener('storage',e=>{
   if(this.g&&(e.key===null||e.key==='starwish-realm.1.'+this.slot)&&this.expected!==revision(this.slot)){
     const fresh=!this.errorSave
     this.store()
     if(fresh&&this.errorSave)this.open('message',{title:'暂停自动保存',message:this.saveIssue+' 另一页的进度会保留。',button:'管理存档',cancel:true,done:()=>this.jump('slots')})
   }
  })
  window.addEventListener('beforeunload',e=>{
   if(this.g&&!this.store()){
    e.preventDefault();e.returnValue=''
   }
  })
  window.addEventListener('pagehide',()=>this.store())
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){this.store();reset()}
   soundInit(this.config,this.g?.area)
  })
  window.addEventListener('resize',()=>{if(this.v)paint(canvas,this.v,this.config)})
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase()
    if(this.gameInput.keyboard(e)){e.preventDefault();return}
    if(isField(e)||e.altKey||e.ctrlKey||e.metaKey)return
    if(this.panel)return
    if(!this.v)return
    if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()
    this.keys.add(k)
    if(e.repeat)return
    if(k==='e')this.interact()
    else if(k==='f'||k==='q'||k===' ')P.skillMove(this.v,k==='q'?1:k==='f'?2:3,this.input)
    else if(k==='1')this.consume(18)
    else if(keys[k])this.open(keys[k])
  })
  window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()))
  canvas.addEventListener('wheel',e=>{if(!this.v||this.panel)return;e.preventDefault();this.config.zoom=clamp(this.config.zoom-Math.sign(e.deltaY)*.075,.75,1.5);saveConfig(this.config)},{passive:false})
  canvas.addEventListener('pointerdown',e=>{
   if(!this.v||this.panel||e.button!==0)return
   const {left,top,scale}=layoutCamera(canvas,this.v,this.config)
   P.clickMap(this.v,{x:e.clientX/scale+left,y:e.clientY/scale+top})
  })
  const moveStick=e=>{
   let el=$('.stick'),r=el.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
   let length=Math.max(30,Math.hypot(x,y))
   this.vector={x:x/length,y:y/length};el.firstElementChild.style.transform='translate('+30*x/length+'px,'+30*y/length+'px)'
  }
  hud.addEventListener('pointerdown',e=>{
   if(this.panel)return
   const target=e.target.closest('[data-input]'),joy=e.target.closest('#movement')
   if(joy){e.preventDefault();this.drag=e.pointerId;joy.setPointerCapture(e.pointerId);moveStick(e)}
   if(!target)return
   const k=target.dataset.input
   if(k==='hit'){this.held=true;this.hitId=e.pointerId;P.strike(this.v)}
   else P.skillMove(this.v,{dash:3,one:1,two:2}[k],this.input)
  })
  window.addEventListener('pointermove',e=>{
    this.pointer={x:e.clientX,y:e.clientY}
    if(this.drag===e.pointerId&&$('.stick'))moveStick(e)
  })
  for(let k of ['pointerup','pointercancel'])window.addEventListener(k,e=>{
   if(this.hitId===e.pointerId)this.held=false
   if(this.drag!==e.pointerId)return
   this.drag=null;this.vector={x:0,y:0}
   if($('.stick i'))$('.stick i').style.transform=''
  })
  $('#import').onchange=async e=>{
   let f=e.target.files[0];if(!f)return
   let g
   try{g=f.size<=1000000&&parse(await f.text())}catch{g=null}
   e.target.value=''
   if(!g)return this.notify('存档不完整或版本不兼容，原进度没有改动')
   let idx=[0,1,2].find(i=>!slots(i))??this.slot
   this.leaveSafely(()=>{
   const prior=revision(idx)
   this.open('message',{title:'导入到位置 0'+(idx+1),message:'读取 '+g.name+' · '+g.world+' 的第 '+g.day+' 日。'+(slots(idx)?'此操作将覆盖原存档。':''),cancel:true,done:()=>this.waitForAssets(()=>this.enter(g,idx,prior))})
   })
  }
 }
}
const game=new Game()
game.init()
