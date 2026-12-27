// Directional navigation is resolved from the rendered controls so it also
// follows the phone layout. Only game menus intercept button navigation.
import {skillMove,strike} from './play.js'
import {clamp} from './random.js'
const selector='button:not(:disabled),input:not([type=hidden]):not(:disabled):not([readonly]),[data-focus]'
const arrows={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}
function stage(a){
 return document.querySelector(a.panel?'#overlay':'#landing')
}
function visible(node){
 return !!node?.isConnected&&!node.closest('[hidden],[inert]')&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden'
}
function list(a){return [...(stage(a)?.querySelectorAll(selector)||[])].filter(visible)}
function select(el,reveal=true){
 if(!visible(el))return
 el.focus({preventScroll:true})
 if(reveal)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 return el
}
function focusFirst(a,all=list(a)){
 return all.find(b=>b.matches('.begin,.content .tabs .on'))||all.find(b=>b.closest('.content')&&b.matches('button:not(.round)'))||all[0]
}
const name=e=>e.getAttribute('aria-label')||e.textContent.trim().slice(0,60)
export function remember(a){
 if(!a.panel||!a.gameInput?.active||!stage(a).classList.contains('screen-'+a.panel.key))return
 const el=document.activeElement
 const buttons=list(a),i=buttons.indexOf(el)
 if(i>=0)a.panel.cursor={name:name(el),i,key:el.dataset.a}
}
export function refocus(a){
 const root=stage(a)
 if(!a.gameInput?.active){
   if(a.panel)root.querySelector('button:not(.round):not(:disabled)')?.focus({preventScroll:true,focusVisible:false})
   return
 }
 const all=list(a),c=a.panel?.cursor
 const hit=c&&(all.find(e=>e.dataset.a===c.key&&name(e)===c.name)||all.find(e=>name(e)===c.name)||all.find(e=>c.key&&e.dataset.a===c.key)||all[c.i])
 select(hit||focusFirst(a,all),!!hit)
}
function slide(e,dir){
 const val=e.value
 let step=Number(e.step)||5
 e.value=String(clamp(Number(val)+dir*step,Number(e.min),Number(e.max)))
 e.dispatchEvent(new Event('input',{bubbles:true}))
}
function xy(el){
 const r=el.getBoundingClientRect()
 return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width/2,h:r.height/2}
}
function navigate(a,dx,dy){
 const el=document.activeElement,all=list(a)
 if(!all.includes(el)){select(focusFirst(a,all));return}
 if(el.type==='range'&&dx)return slide(el,dx)
 const {x,y,w,h}=xy(el)
 let best=null,rank=Infinity
 for(const next of all){
   if(next===el)continue
   const box=xy(next)
   const u=box.x-x,v=box.y-y
   const distance=u*dx+v*dy
   if(distance<Math.max(3,(dx?w:h)*.72))continue
   const across=Math.abs(dx?v:u)
   const gap=Math.max(0,across-(dx?box.h+h:box.w+w)+3)
   const forward=Math.max(1,distance-(dx?box.w+w:box.h+h))
   const score=gap*3.3+forward+.21*distance+.42*across+gap*gap/Math.max(distance,24)
   if(score<rank){best=next;rank=score}
 }
 if(best)select(best)
 else if(dy)document.querySelector('#overlay .content')?.scrollBy({top:dy*136,behavior:'instant'})
}
function sequence(a,n){
 const all=list(a),i=all.indexOf(document.activeElement)
 if(all.length)select(all[i<0?0:(i+n+all.length)%all.length])
}
function stepTab(a,n){
 const bar=stage(a).querySelector('.content .tabs')
 if(!bar)return
 const tabs=Array.from(bar.querySelectorAll('button:enabled'))
 if(!tabs.length)return
 const next=tabs[(tabs.findIndex(b=>b.classList.contains('on'))+n+tabs.length)%tabs.length]
 select(next);next.click()
}
function enter(a){
 const all=list(a)
 let b=all.includes(document.activeElement)?document.activeElement:focusFirst(a,all)
 if(!b)return
 select(b)
 if(b.matches('button'))b.click()
}
export function cancel(a){
 if(a.panel){
   if(a.panel.key==='summon')a.jump('results',a.panel.data)
   else a.back()
 }else if(a.v)a.open('menu')
}
const zero={x:0,y:0,hit:false,run:false}
export class InputMode{
 constructor(a){
   this.a=a
   this.prev=new Set()
   this.last=''
   this.active=false
   this.padMode=false
   this.enabled=typeof navigator.getGamepads==='function'
   this.blocked=false
   this.nextProbe=0
   window.addEventListener('pointerdown',()=>this.mode(false,false),{capture:true,passive:true})
   window.addEventListener('gamepadconnected',()=>{this.nextProbe=0})
   window.addEventListener('blur',()=>{this.blocked=true;this.last=''})
   window.addEventListener('focus',()=>{this.blocked=false})
 }
 mode(on,pad){
   if(this.active===on&&this.padMode===pad)return
   this.active=on;this.padMode=pad
   document.body.classList.toggle('focusKeys',on)
   document.body.classList.toggle('usingPad',pad)
 }
 keyboard(e){
   const a=this.a,k=e.key.toLowerCase()
   if(e.altKey||e.metaKey||e.ctrlKey)return false
   const field=e.target.matches('input,select,textarea')
   if(k==='escape'){
     if(!e.repeat)cancel(a)
     return true
   }
   if(e.isComposing||field&&k!=='tab'&&e.target.type!=='range')return false
   if(!a.panel&&a.v){
     this.mode(false,false)
     return false
   }
   if(k==='tab'){
     this.mode(true,false)
     sequence(a,e.shiftKey?-1:1)
     return true
   }
   if(arrows[k]){
     this.mode(true,false);navigate(a,...arrows[k]);return true
   }
   if(k==='enter'&&!field){
     this.mode(true,false);if(!e.repeat)enter(a);return true
   }
   if(e.code==='Space'&&a.space){if(!e.repeat)a.space();return true}
   return false
 }
 poll(now){
   if(!this.enabled||this.blocked||now<this.nextProbe)return zero
   let pad
   try{pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')}
   catch{this.enabled=false;return zero}
   if(!pad){
     this.prev.clear();this.last='';this.nextProbe=now+750
     if(this.padMode)this.mode(false,false)
     return zero
   }
   const a=this.a,buttons=pad.buttons,down=new Set()
   for(let i=0;i<buttons.length;i++)if(buttons[i]?.pressed||buttons[i]?.value>.55)down.add(i)
   const press=i=>down.has(i)&&!this.prev.has(i)
   const x=clamp(pad.axes[0]||0,-1,1),y=clamp(pad.axes[1]||0,-1,1),amount=Math.hypot(x,y)
   const engaged=down.size||amount>.28
   if(!engaged){this.prev=down;this.last='';return zero}
   if(!this.padMode){
     this.mode(true,true)
     if(!a.panel&&a.v)a.notify('手柄 · A 互动　X 攻击　B 闪避　菜单键暂停')
   }
   let result=zero
   if(a.panel||!a.v){
     let dx=Number(down.has(15))-Number(down.has(14)),dy=Number(down.has(13))-Number(down.has(12))
     if(!dx&&!dy&&amount>.54){
       if(Math.abs(x)>Math.abs(y))dx=Math.sign(x)
       else dy=Math.sign(y)
     }
     const direction=dx||dy?dx+','+dy:''
     if(press(1)||press(9))cancel(a)
     else if(press(0))enter(a)
     else if(press(2)&&a.space)a.space()
     else if(press(6)||press(7))sequence(a,press(6)?-1:1)
     else if(press(4)||press(5))stepTab(a,press(4)?-1:1)
     else if(direction&&(this.last!==direction||now>=this.repeatAt)){
       navigate(a,dx,dy)
       this.repeatAt=now+(this.last===direction?130:380)
     }
     this.last=direction
   }else{
     this.last=''
     const scale=amount>.28?Math.min(1,(amount-.22)/.78)/amount:0
     result={x:x*scale,y:y*scale,hit:down.has(2),run:down.has(7)}
     const open=press(9)?'menu':press(8)||press(14)?'map':press(3)?'bag':press(13)?'journal':press(15)?'pets':null
     if(open)a.open(open)
     else if(press(0))a.interact()
     else if(press(1))skillMove(a.v,3,result)
     else if(press(4)||press(5))skillMove(a.v,press(4)?1:2,result)
     else if(press(12))a.consume(18)
     else if(press(2))strike(a.v)
   }
   this.prev=down
   return result
 }
}
