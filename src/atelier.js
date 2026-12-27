// Each identity is a complete pair of original character plates.
// Change presentation colors independently, including in the walking preview.
import {species,eyes} from './people.js'
import {race,toneName} from './portrait.js'
import {actor,figureKey} from './figures.js'
import {fetchArt,art,ellipse,radial,glow} from './art.js'
import {actions,heading,grid,icon,note,row} from './ui.js'
import {range} from './random.js'

export const irisNames='青绿 蔚蓝 靛蓝 紫罗兰 晶紫 玫瑰 朱红 棕红 琥珀 蜂蜜 橄榄 祖母绿'.split(' ')
const silkNames='本色 浅秋 晨光 林雾 晚霞 榴花 松烟 朱砂 蜜糖 潮汐 庭灯 星夜'.split(' ')
const glints=['#b3aca5','#ccd9ee','#cb8298','#d9a35e','#88b59c','#629bc4','#9d84c9','#b98668']
const label=i=>String(Math.floor(i/2)+1).padStart(2,'0')
const groups=['容貌','发色光泽','瞳色','衣装染色']
const starts={1:glints,2:eyes.map(angle=>'hsl('+angle+' 63% 42%)')}
export function mirror(a,u,d){
 const {tabs,btn,mount,face,ico}=u
 const creating=!!d.target
 const origin=d.target||a.g.look
 const o=d.look??={...origin}
 const tab=d.tab??=(creating?0:3)
 const fields=creating?[0,1,2,3]:[1,2,3]
 const full=d.full??false
 const pageSize=18
 const refresh=()=>a.refresh()
 const classes=range(54,i=>({...o,face:2*i+o.male}))
 const selectTab=k=>{d.tab=k;d.page=null;refresh()}
 const gallery=()=>{
   let special=d.kind||0
   const rows=special?classes.filter(q=>race(q)>0):classes
   const pages=Math.ceil(rows.length/pageSize)
   const page=d.page??=Math.max(0,Math.floor(rows.findIndex(q=>q.face===o.face)/pageSize))
   const move=x=>{d.page=(page+x+pages)%pages;refresh()}
   const filters=tabs(['全部','异族'],special,n=>{d.kind=n;d.page=null;refresh()})
   const pagesRow=pages===1?'':`<div class="counter">${ico('prev',()=>move(-1),'上一页容貌')}<b>${page+1} / ${pages}</b>${ico('arrow',()=>move(1),'下一页容貌')}</div>`
   return row(filters,pagesRow,'mirrorBar')+
    grid(rows.slice(pageSize*page,pageSize*(page+1)),q=>btn(face(q,'miniFace')+`<small>${label(q.face)}</small>`,()=>{o.face=q.face;refresh()},'identity '+(q.face===o.face?'picked':''),false,species[race(q)]+'容貌 '+label(q.face)),'identities')
 }
 const colors=()=>{
   const hair=tab===1,iris=tab===2
   const active=hair?o.shade%8:iris?o.eyes:Math.floor(o.coat/12)
   const names=hair?toneName:iris?irisNames:silkNames
   const set=i=>{
    if(hair)o.shade=Math.floor(o.shade/8)*8+i
    else if(iris)o.eyes=i
    else o.coat=i*12+o.coat%12
    refresh()
   }
   const choose=i=>{
     const swatch=tab===3?`<canvas class="fabric" width="146" height="136" data-cloth="${i}"></canvas>`:`<span class="dye" style="--dye:${starts[tab][i]}"></span>`
     return btn(swatch+'<span>'+names[i]+'</span>',()=>set(i),'pigment '+(i===active?'selected':''),false,names[i])
   }
   if(tab===3)mount(root=>{
     const first=root.querySelector('.fabric')
     const draw=()=>{
       if(!first?.isConnected)return
       for(const cv of root.querySelectorAll('.fabric')){
         const temp={...o,coat:Number(cv.dataset.cloth)*12+o.coat%12}
         actor(cv.getContext('2d'),{x:64,y:130,dir:-1},temp,124,0,false,true)
       }
     }
     if(art[figureKey(o)])draw()
     else fetchArt(figureKey(o)).then(draw).catch(()=>{})
   })
   const levels=hair?16:12
   const depth=hair?Math.floor(o.shade/8):o.coat%12
   const adjust=k=>{
     const n=(depth+k+levels)%levels
     if(hair)o.shade=8*n+active
     else o.coat=12*active+n
     refresh()
   }
   const desc=hair?'发梢和额发会保留原有的明暗，光泽随底色而变。':iris?'虹膜内圈着色，保留瞳孔和眼中的高光。':'每种染料在不同的织物上会呈现出不同的色泽。'
   const tuning=iris?'':row('<span>微调色调</span>',`<div class="counter">${ico('prev',()=>adjust(-1),'上一色阶')}<b>${depth+1} / ${levels}</b>${ico('arrow',()=>adjust(1),'下一色阶')}</div>`,'toneSteps')
   return heading(groups[tab],'<small>'+names[active]+'</small>')+
     grid(names,(_,i)=>choose(i),'pigments '+(hair?'shine':iris?'iris':'cloth'))+tuning+note(desc)
 }
 const apply=()=>{
   if(creating)Object.assign(d.target,o)
   else a.g.look={...o}
   a.audio('good');a.back()
 }
 const reset=()=>{d.look={...origin};d.kind=d.page=null;refresh()}
 const portrait=full?'<canvas class="costume" width="552" height="632"></canvas>':face(o,'big',true)
 if(full)mount(root=>{
    const cv=root.querySelector('.costume'),c=cv.getContext('2d')
    let last=-1
    const draw=now=>{
      if(now-last<35&&last>=0)return
      last=now
      const t=a.config.still?0:now/1000
      c.clearRect(0,0,cv.width,cv.height)
      c.save()
      glow(c,276,310,304,'#fff9ee8c')
      c.translate(274,568);c.scale(1,.23)
      ellipse(c,0,0,241,241,radial(c,0,0,241,'#181e4198','#17366056','#10152d00'))
      c.restore()
      actor(c,{x:250,y:567,dir:-1,moving:d.walk&&!a.config.still,step:t*7.2},o,497,t,false,true)
    }
    const run=()=>{if(!cv.isConnected)return;draw(0);if(!a.config.still)a.onFrame=draw}
    if(art[figureKey(o)])run()
    else fetchArt(figureKey(o)).then(run).catch(()=>{if(cv.isConnected)a.notify('暂时无法加载全身像')})
 })
 const preview=full?'看肖像':'看全身'
 return `<div class="atelier">
 <div class="heroPlate fitting">${portrait}<div class="heroCaption">${species[race(o)]}　·　${label(o.face)}</div>
 <div class="changePose">${btn(preview,()=>{d.full=!full;refresh()},'ghost')}${full&&!a.config.still?btn(d.walk?'停下':'走几步',()=>{d.walk=!d.walk;refresh()},'ghost'):''}</div></div>
 <section>${tabs(fields.map(j=>groups[j]),fields.indexOf(tab),j=>selectTab(fields[j]))}
 <div class="atelierOptions">${tab===0?gallery():colors()}</div>
 ${actions(btn('还原',reset,'light'),btn('取消',()=>a.back()),btn(icon('check',16)+(creating?'选好啦':'确定换装'),apply,'primary'))}
 </section></div>`
}
export const dress=mirror
