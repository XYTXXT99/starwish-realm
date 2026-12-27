import {firstFriend} from './first-friend.js'
import {audioBlocked} from './sound.js'
import {tracked} from './guide.js'
import {unread} from './letters.js'
import * as C from './catalog.js'
import * as M from './model.js'
import {random,title,range,seed,code} from './random.js'
import {appearance,species,worldFlavor} from './people.js'
import {irisNames} from './atelier.js'
import {race,toneName} from './portrait.js'
import {areas} from './catalog.js'
import {tales,badges,goals} from './tales.js'
import {slots,download,recovered} from './storage.js'
import {$,$$,icon,picture,item,actions,keyCap,col,row,grid,heading,note,coins,meter,duration,num,timeText,text,safe} from './ui.js'

export const shortcuts=[
 ['bag','行囊','bag','B'],['person','角色','character','P'],['book','手记','journal','L'],['map','地图','map','M'],
 ['people','同行','people','C'],['pet','幻兽','pets','T'],['wish','祈愿','wish','R'],['home','家园','house','H'],
 ['shop','集市','shop',''],['recipe','制作','craft','K'],['flower','农田','farm',''],['clock','休息','rest',''],
 ['award','成就','awards',''],['folder','存档','slots',''],['settings','设置','settings',''],['info','玩法','help','']
]
export function landing(a,u){
 const {btn,ico}=u
 const last=a.last(),link=code(new URLSearchParams(location.search).get('world')||'')
 let choices=last?btn(icon('play',19)+'继续旅程',()=>a.load(last.id),'begin')+btn(icon('plus',18)+'新的旅程',()=>a.newStart(),'begin alt'):btn(icon('star',23)+'开始旅程',()=>a.newStart(),'begin')
 return `<div class="titleBtns">${choices}${link?'<span class="last shared">新旅程 · '+title(link)+' · '+link+'</span>':''}${last&&!link?'<span class="last">'+last.g.name+'　·　'+last.g.world+'　第 '+last.g.day+' 日</span>':''}</div>
 <div class="titleLinks">${btn(icon('folder',19)+'存档',()=>a.open('slots'))}${btn(icon('settings',19)+'设置',()=>a.open('settings'))}${btn(icon('book',19)+'玩法',()=>a.open('help'))}${btn(icon('pet',19)+'画册',()=>a.open('fieldbook'))}</div>
 <div class="sound">${ico(a.config.music||a.config.se?'volume':'mute',()=>a.toggleSound(),'声音')+ico('full',()=>a.full(),'全屏')}</div>`
}
export function creation(a,u,d){
 const {btn,ico,mount,face,tabs}=u
 const {look:o}=d
 const pretty=(i,n)=>String(i+1).padStart(String(n).length,'0')
 const step=d.step
 const repaint=()=>{
  if(d.step===step)return a.refresh()
  a.panel.scroll=0
  delete a.panel.cursor
  a.render(true)
 }
 const randCharacter=()=>{d.look=appearance(seed(),o.male);repaint()}
 const choose=tab=>()=>a.open('mirror',{tab,target:o})
 const cycle=(label,show,fn,tab)=>row(btn(label+icon('next',13),choose(tab),'choiceHeading',false,'挑选'+label),`<div class="counter">${ico('prev',()=>{fn(-1);repaint()},'上一项'+label)}${btn(show,choose(tab),'currentTone',false,'展开'+label)}${ico('next',()=>{fn(1);repaint()},'下一项'+label)}</div>`,'cycle')
 const character=()=>{
   let nr=Math.floor(o.face/2)
   return `<label class="field">旅人姓名<input id="playerName" maxlength="10" autocomplete="off" value="${safe(d.name)}" placeholder="请输入名字">${ico('shuffle',()=>{d.name=random(seed()).of('星野 遥 夏川 望舒 晴舟 莉娅 长歌 雾羽 眠月 霁 安珀 芙蕾 宁 川 白榆 云汐'.split(' '));repaint()},'随机起名')}</label>
    ${tabs(['女性','男性'],o.male,k=>{o.male=k;o.face=nr*2+k;repaint()})}
    ${cycle('容貌',pretty(nr,54)+' / 54',i=>o.face=(o.face+108+i*2)%108,0)}
    ${cycle('发色光泽',toneName[o.shade%8],i=>o.shade=(o.shade+i+128)%128,1)}
    ${cycle('瞳色',irisNames[o.eyes],i=>o.eyes=(o.eyes+i+12)%12,2)}
    ${cycle('衣装染色',pretty(Math.floor(o.coat/12),12)+' / 12',i=>o.coat=(o.coat+144+i*12)%144,3)}
    ${row(btn(icon('shuffle',17)+'随机外观',randCharacter,'light'),btn('选择出身'+icon('arrow',16),()=>{d.step=1;repaint()},'primary'))}`
 }
 const choices=(names,j,on)=>grid(names,([t,s,id,k],i)=>btn(picture(id,k,43)+col(t,s),()=>{on(i);repaint()},'choice '+(j===i?'selected':'')),'single')
 const companion=d.step===2?firstFriend(a,u,d):null
 const summary=d.step===3
 const caption=summary?(safe(d.name)+'　·　'+(d.petNames?.[d.pet]||C.creatures[d.pet])):(species[race(o)]+'　·　'+C.talents[d.talent][0])
 const plate=companion?.art||`<div class="heroPlate ${summary?'journeyPair':''}">${face(o,'big',true)}${summary?picture('pets',d.pet,240,'journeyPet'):''}<div class="heroCaption">${caption}</div></div>`
 const flavor=worldFlavor(d.seed)
 const stages=[
  character,
  ()=>heading('选择出身', '<small>所有技能均可学习</small>')+choices(C.talents,d.talent,i=>d.talent=i)+actions(btn('上一步',()=>{d.step--;repaint()}),btn('选择旅伴'+icon('arrow',17),()=>{d.step++;repaint()},'primary')),
  ()=>companion.options+heading('冒险难度')+tabs(C.modes,d.mode,i=>{d.mode=i;repaint()})+note(['受到的伤害大幅降低。','推荐难度。可随时调整。','受到的伤害提高 60%。'][d.mode])+actions(btn('上一步',()=>{d.step--;repaint()}),btn('前往世界'+icon('arrow',17),()=>{d.step++;repaint()},'primary')),
  ()=>heading('自己的世界')+`<div class="newWorld"><small>${C.seasons[flavor.season]}之月 · ${C.weatherNames[flavor.weather]}</small><h2>${title(d.seed)}</h2><strong>${C.modifiers[flavor.rule][0]}</strong><p>${C.modifiers[flavor.rule][1]}</p></div>
    <label class="field">世界码<input id="worldCode" maxlength="24" value="${d.seed}" autocomplete="off">${ico('shuffle',()=>{d.seed=seed();repaint()},'生成新世界')}</label>${note('同码可重现世界，进度各自保存。')}
    ${actions(btn('上一步',()=>{d.step--;repaint()}),btn('启程'+icon('arrow',17),()=>a.start(d),'primary'))}`
 ]
 mount(()=>{
  a.previewTown(d)
  if($('#playerName'))$('#playerName').oninput=e=>d.name=safe(e.target.value).trim()
  let input=$('#worldCode')
  if(input)input.onchange=e=>{d.seed=code(e.target.value)||d.seed;let body=$('.newWorld');let f=worldFlavor(d.seed);body.innerHTML='<small>'+C.seasons[f.season]+'之月 · '+C.weatherNames[f.weather]+'</small><h2>'+title(d.seed)+'</h2><strong>'+C.modifiers[f.rule][0]+'</strong><p>'+C.modifiers[f.rule][1]+'</p>';input.value=d.seed;a.previewTown(d)}
 })
 return `<div class="creation step${d.step}">${plate}
 <div class="creator"><div class="steps">${['容貌','出身','旅伴','世界'].map((k,i)=>'<span class="'+(d.step===i?'current':'')+'">'+k+'</span>').join('')}</div>${stages[d.step]()}</div></div>`
}
export function hud(a,u){
 const {btn,ico,face,mount}=u,{g,v}=a
 const go=k=>()=>a.open(k)
 const touch=(name,id,label,cls,key)=>`<button class="round ${cls||''}" data-input="${id}" aria-label="${label}" title="${label}">${icon(name,26)}<i></i>${key?keyCap(key):''}</button>`
 mount(()=>{
   a.syncHud(true)
 })
 return `<div id="status">
 ${btn(face(g.look,'avatar')+'<div class="runner"><b><span class="travelerName">'+g.name+'</span><span id="lv"></span></b>'+meter(100,100,'hp')+meter(100,100,'xp')+'</div>',go('character'),'profile','', '角色信息')}
 ${btn('<span id="sky"></span><div><b>'+g.world+' · '+areas[g.area][0]+'</b><span id="when"></span></div>',go('rest'),'clockPill')}
 </div>
 <div id="hint">${btn(icon('book',18)+'<div><small id="outlineTitle"></small><b id="outline"></b></div>'+icon('next',15),tracked(g)?()=>a.open('guide',{pick:g.tracking}):go('journal'),'trail')}</div>
 <div id="duel" hidden><div><b></b><span></span></div><div class="bossMeter"><i></i></div><small></small><div class="windup"><i></i></div></div>
 <div id="nav">${btn('<canvas id="mini" width="216" height="216"></canvas><span>北</span>',go('map'),'miniature',false,'世界地图 M')+ico('menu',go('menu'),'菜单','menu')}</div>
 <div class="side">${[shortcuts[0],shortcuts[4],shortcuts[5],shortcuts[6]].map(([i,n,k,b])=>btn((k==='pets'&&g.pet>=0?picture('pets',g.pet,32):icon(i,23))+'<small>'+n+'</small>',go(k),'quick '+k+(k==='people'&&unread(g)?' mailReady':''),false,n+' '+b)).join('')}</div>
 <div id="movement"><div class="stick"><i></i></div></div>
 <div id="context">${btn(icon('chat',18)+'<span></span>'+keyCap('E'),()=>a.interact(),'primary use')}</div>
 <div id="fight">${touch('fight','hit','普攻','attack','J')+touch('dash','dash','闪避','dodge','Space')+touch(['sun','star','heart','wish','sun','flower'][g.spells[0]],'one',C.combatSpells[g.spells[0]][0],'one','Q')+touch(['sun','star','heart','wish','sun','flower'][g.spells[1]],'two',C.combatSpells[g.spells[1]][0],'two','F')+btn(item(18,27)+'<small id="potion"></small>',()=>a.consume(18),'round heal',false,'治愈药剂 1')}</div>
 <div class="keyGuide">${keyCap('WASD')} 移动　${keyCap('E')} 互动　${keyCap('M')} 地图　${keyCap('Esc')} 菜单</div>
 <div class="padGuide">${keyCap('A')} 互动　${keyCap('X')} 攻击　${keyCap('B')} 闪避　${keyCap('LB / RB')} 法术　${keyCap('☰')} 菜单</div>
 <div id="saving"></div>`
}
export function menu(a,u){
 const {btn}=u,{g}=a
 return (a.saveIssue?note(a.saveIssue):'')+row(btn(icon('copy',18)+col(g.world,'世界码 '+g.seed),()=>a.open('share'),'light shareWorld'),coins(g))+grid(shortcuts,([svg,name,key,k])=>btn(icon(svg,24)+'<b>'+name+'</b>'+(k?keyCap(k):''),()=>a.open(key),'shortcut'),'four menuGrid')
 +actions(btn('返回标题',()=>a.home(),'light'),btn(icon('save',17)+'立即保存',()=>a.store(true)),btn('继续游戏',()=>a.close(),'primary'))
}
export function archive(a,u,d){
 const {btn,ico}=u
 return (a.saveIssue?note(a.saveIssue):'')+(d.newGame?note('选择新旅程的存档位置。已用位置需要再次确认。'):note('进度保存在这台设备的浏览器中。更换设备前请导出存档。'))+
 grid(range(3),i=>{
  let s=slots(i)
  let details=s?col(s.name+' · '+s.world+(recovered(i)?' · 备份':a.g&&i===a.slot&&!a.errorSave?' · 当前':''),'第 '+s.day+' 日　Lv.'+s.level+'　'+duration(s.play)):col('空白存档','尚未启程')
  return row('<b class="slotNo">0'+(i+1)+'</b>'+details,actions(
   s&&!d.newGame?ico('download',()=>download(s),'导出存档'):'',
   !d.newGame&&a.g?btn('保存',()=>a.confirmWrite(i),'light'):'',
   btn(d.newGame?'选择':s?'读取':'新旅程',()=>d.newGame?a.newStart(i):s?a.load(i):a.newStart(i),'primary')
  ),'slot')
 },'single')+(!d.newGame?actions(btn('导入存档',()=>$('#import').click()),a.g?btn('导出当前进度',()=>download(a.g)):''):'')
}
export {portable} from './portable.js'
export function settings(a,u,d){
 let {btn,tabs,mount}=u,c=a.config
 const toggles=[['names','居民姓名'],['labels','材料名称'],['assist','自动迎击'],['still','减弱动效'],['low','省电模式'],['lefty','左手操作']]
 mount(()=>$$('[data-range]').forEach(e=>e.oninput=()=>{
  c[e.dataset.range]=+e.value/100;e.nextElementSibling.textContent=e.value+'%';a.updateSettings()
 }))
 return (audioBlocked()?note('此浏览器不支持离线声音。可以用 Chrome 打开此文件，或游玩网页版。'):'')+grid([['music','音乐',0,100],['se','音效',0,100],['zoom','镜头',75,150]],([k,t,l,h])=>row('<b>'+t+'</b><input type="range" data-range="'+k+'" aria-label="'+t+'" min="'+l+'" max="'+h+'" value="'+Math.round(c[k]*100)+'"><small>'+Math.round(c[k]*100)+'%</small>','','setting'),'single')+
 grid(toggles,([k,t])=>btn(t+'<i class="toggle '+(c[k]?'on':'')+'"></i>',()=>{c[k]=!c[k];a.updateSettings();a.refresh()},'switch'),'two')+
 (a.g?heading('战斗难度')+tabs(C.modes,a.g.mode,i=>{a.g.mode=i;a.refresh()}):'')+actions(btn(icon('full',17)+'切换全屏',()=>a.full()),globalThis.STAR_EMBED?'':btn(icon('download',17)+'离线版',()=>a.open('portable')),btn('完成',()=>a.back(),'primary'))
}
export function help(a,u,d){
 const {tabs}=u
 const i=d.tab||0
 const tips=[
 [['第一次抵达','点地面行走，点人物或建筑自动靠近并互动。迷路时打开地图，可以直接传送。去广场喷泉读第一封信，或点右边的祈愿，使用初始十张券。'],['自由生活','每天大约 8 分钟。打开菜单时世界暂停。农田和摊位在第二天结算，点时间就能休息。每 7 天换季，第 3、7 天为节日。点左上角的时间查看节庆日历，邀人同行或随时练习。'],['存档与分享','自动保存，三个独立位置。分享世界码可以重现大陆和居民，存档文件则能带走当前进度。']],
 [['电脑','WASD 或方向键移动，Shift 奔跑，E 互动，J 攻击，空格闪避，Q / F 施法，1 使用药剂。滚轮缩放。'],['键盘菜单','方向键或 Tab 选择按钮，Enter 确认，Esc 返回。'],['标准手柄','左摇杆移动，按住 RT 奔跑。A 互动，B 闪避，X 普攻，Y 行囊，LB / RB 施法。方向键上用药、左地图、下手记、右幻兽。菜单键暂停。菜单中用方向键或摇杆选择，A 确认，B 返回，LB / RB 翻页签，LT / RT 依次选择，X 收竿或抛球。'],['手机','左下方拖动摇杆，右下方攻击和施法。也可以点目标自动寻路。设置中可切换左右手和开启自动迎击。'],['快捷操作','M 地图 · B 行囊 · P 角色 · C 同行 · T 幻兽 · R 祈愿 · K 制作 · L 手记。按 Esc 返回。']],
 [['在野外交战','点选敌人后会持续攻击，移动可取消。留意首领血条下的招式提示，金线充满时攻击落下。红圈和红色长条表示危险区域，空心圆内是安全区。弓和法杖能远程攻击。战败后在镇上醒来，不损失背包。'],['职业与装备','角色页可以切换武器、装备饰品、改变主动法术。战斗、烹饪、经营等会提升各自熟练度。'],['同行与契约','小镇居民好感达到 20 可同行，祈愿伙伴可直接入队，最多两人和一只幻兽。出战幻兽提供被动加成。']],
 [['随心建造','按 H 回家。挑选家具，再点空位摆放。移动时可与另一件家具交换位置。摆满 6 种即可每天喝茶，收集 15 种后茶会还会赠送祈愿券。'],['星图与委托','每个地区事件只能选择一种结局。可以慢慢积累条件，已获得的成就不会因换日丢失。普通委托每天刷新，接下的会保留。'],['信件与回忆','与朋友达到 15 好感后可以在对话中出游。35、60 好感会开启后续章节。次日去同行页的「信件与回忆」收信，回顾往事或保存合影。'],['免费祈愿','只使用游戏内获得的资源，祈愿页可以查看概率、保底和记录。连续抽取按每一抽独立结算。']],
 [['第一位旅伴','点右侧「幻兽」或按 T。选择已经结识的伙伴，轻触大图摸摸它，或逗它玩。每天两种互动各有一次亲密奖励。点击「喂食」可以看到它喜欢的食物。'],
 ['一起散步','从幻兽档案出发，跟着它走到镇上的发光标记。任选一条路线，会遇见不同的故事。中途可以停下，点地图中的「散步」或回到它的档案继续。合影保存在「手记 → 旅行日志 → 散步相册」。'],
 ['找线索与心愿','画中寻物需要找出三件东西。找不到可以点提示。结识后完成能得到 1 张祈愿券和 5 点亲密。亲密达到 16 后能聆听心愿，选择故事结局并开启战斗支援。'],
 ['庭院和做客','没有抽到喜欢的幻兽也可以去它的档案邀请。每天款待一只，信任足够就会留下。在庭院里点伙伴可以切换，点草地就能抛出绣球。']]
 ]
 return tabs(['入门','操作','战斗','生活','幻兽'],i,k=>{d.tab=k;a.refresh()})+tips[i].map(p=>text(...p)).join('')+
  (i===4?actions(u.btn('生灵画册',()=>a.open('fieldbook')),a.g?u.btn('散步相册',()=>a.open('strollBook')):'',a.g?u.btn('查看幻兽',()=>a.open('pets'),'primary'):''):'')
}

export function share(a,u){
 const {g}=a
 const link='https://xytxxt99.github.io/starwish-realm/?world='+encodeURIComponent(g.seed)
 const copy=async str=>{
   try{await navigator.clipboard.writeText(str);a.notify('已复制到剪贴板')}
   catch{const el=$('#worldLink');el.value=str;el.select();a.notify('已选中，长按或使用 Ctrl + C 复制')}
 }
 return heading(g.world+' · 第 '+g.day+' 日')+
   text('分享世界码','朋友打开链接，选择新旅程，就会带入你的世界码。他们可以从头探索同一片大陆。进度保存在各自的浏览器里。')+
   '<label class="field">链接<input readonly id="worldLink" value="'+link+'"></label>'+
   actions(u.btn('旅行纪念画',()=>a.open('postcard')),u.btn('复制世界码',()=>copy(g.seed)),u.btn(icon('copy',17)+'复制游戏链接',()=>copy(link),'primary'))
}
