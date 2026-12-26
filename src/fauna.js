import {art,sheet,cells,ellipse,sprite,radial,highDetail} from './art.js'
const {abs,sin,cos,PI,floor,max}=Math

// Frame positions are registered at the shoulder for fliers and at paw contact for
// ground animals. The sprite rectangle can change dramatically as the limbs fold.
const flight={
  0:[92,52,39,37],4:[94,71,33,24],5:[43,45,55,44],8:[80,60,36,36],11:[42,35,24,37]
}
const span=[100,87,91,88,83,94,80,85,104,82,97,106]
const left=[2,5,10]
const steps=[91,93,87,76,90,97,94,116,96,85,108,123]
// Nose or beak positions in the registered run frames. The ball is painted
// in front, sharing exactly the frame, facing, leap and bob with the runner.
const muzzle=[
 [.988,.58,.44,.39,.16],[.89,.47,.41,.48,.43],[.972,.28,.26,.28,.28],
 [.964,.3,.32,.32,.31],[.865,.68,.64,.38,.18],[.993,.39,.37,.32,.38],
 [.987,.28,.26,.29,.25],[.974,.333,.338,.325,.316],[.982,.382,.359,.334,.233],
 [.994,.423,.419,.42,.4],[.989,.265,.27,.27,.26],[.984,.36,.36,.35,.34]
]
export function gaitPose(i,w,t,step){
 const airborne=flight[i],pack='gait'+floor(i/3)
 const u=airborne?t*(i===5||i===11?1.19:1.98):step*15/steps[i]
 const k=airborne?[0,1,2,3,2,1][floor(u*6)%6]:floor(u*4)%4
 const j=i%3*4+k
 const [, ,a,b]=cells[pack][j],s=w*span[i]/(68*184)
 const sx=a*s,sy=b*s
 let ax,ay,y
 if(airborne){
   ax=.57;ay=flight[i][k]/b
   y=-41-13-sin(t*2.4+i)*5+cos(u*PI*2)*2
 }else{
   const leap=[1,6,7].includes(i)
   const jump=leap?max(0,cos(u*PI*2+.3))*(i===1?11:7):abs(sin(u*PI*2))*2
   ax=[2,3,10].includes(i)?.60:.50;ay=1;y=1-jump
 }
 return {pack,j,y,sx,sy,ax,ay,mouthX:sx*(muzzle[i][0]-ax),mouthY:y+sy*(muzzle[i][k+1]-ay)}
}
function shadow(c,width,airborne){
 c.save()
 c.translate(width*.082,-1.3);c.scale(1,.255)
 const r=width*1.23
 ellipse(c,0,0,r,r,radial(c,0,0,r,airborne?'#13253e4a':'#16132076',airborne?'#1d25453c':'#1818324c','#211a3f1e','#27355900'))
 if(!airborne){
   c.scale(.82,.44)
   ellipse(c,0,0,r,r,radial(c,0,0,r,'#17112656','#1a112e42','#1b123500'))
 }
 c.restore()
}
export function animal(c,id,i,x,y,w,t,dir=1,flash=0,moving=null){
 const pet=id==='pets'
 const airborne=pet?flight[i]:[2,3,9,11,13,14].includes(i)
 const cycle=pet&&moving&&moving.strideTime>0&&art['gait'+floor(i/3)]
 c.save()
 c.translate(x,y)
 const phase=t*2.4+i
 const pulse=sin(phase)
 const float=airborne?13+pulse*5:0
 const width=w*(airborne?.37:.41)
 shadow(c,width,airborne)
 if(flash>.085)c.filter='brightness(1.29) saturate(.89)'
 if(!pet&&moving&&monsterFrame(c,moving,w,dir,t)){c.restore();return}
 if(cycle){
   c.scale(dir,1)
   const pose=gaitPose(i,w,t,moving.step)
   sprite(c,pose.pack,pose.j,0,pose.y,pose.sx,pose.sy,pose.ax,pose.ay)
 }else{
   c.scale(dir*(pet?left.includes(i)?-1:1:[0,6,7,11,12,13,14,15].includes(i)?-1:1),1)
   const [pic,k]=sheet(id,i),[, ,a,b]=cells[pic][k]
   const s=w/max(a,b)
   sprite(c,pic,k,0,1-float,a*s,b*s*(1+.009*sin(t*2.2+i)))
 }
 c.restore()
}

export const packForEnemy=i=>'roam'+Math.min(4,floor(i/3))
// Every row is registered against a physical contact point. The airborne
// rows keep the sternum steady as wings pass above and below the body.
const beats={
 2:[.69,.74,.5,.29],3:[.38,.38,.36,.34],9:[.65,.58,.46,.32],
 11:[.47,.47,.45,.44],13:[.68,.64,.5,.3],14:[.62,.56,.57,.5]
}
const scaleOf=[1,.96,1.23,1,1.06,1.24,1.02,1.33,1.02,1.35,1.04,1.28,1.08,1.19,1.18,1.33]
const strideOf=[.65,.73,.96,.85,.78,1.23,.67,1.35,.7,.88,.84,.94,1.09,.88,.83,1.21]
const clipWidths=new Map()
export function beastPose(e,w,t){
 const i=e.k,pack=packForEnemy(i),row=i>=12?i-12:i%3
 const air=beats[i],n=air?t*([9,11,13,14].includes(i)?1.02:1.81)+i*.13:(e.stride||0)/(w*strideOf[i])
 const k=air?[0,1,2,3,2,1][floor(n*6)%6]:floor(n*4)%4
 const j=row*4+k
 const [,,a,b]=cells[pack][j]
 if(!clipWidths.has(i)){
   clipWidths.set(i,max(...cells[pack].slice(row*4,row*4+4).map(o=>max(o[2],o[3]))))
 }
 const scale=w*scaleOf[i]/clipWidths.get(i)
 const ay=air?air[k]:1
 const ax=[.48,.52,.57,.56,.5,.55,.5,.56,.52,.6,.606,.61,.5,.49,.48,.48][i]
 const y=air?-w*(i===3?.73:.56)+sin(n*PI*2)*4-8:1-(i===0?max(0,-cos(n*PI*2))*8:[5,7,12,15].includes(i)?abs(sin(n*PI*2))*4:0)
 return {pack,j,ax,ay,sx:a*scale,sy:b*scale,y,reflected:i>=12}
}
function monsterFrame(c,e,w,dir,t){
 const pack=packForEnemy(e.k)
 if(!art[pack]){highDetail(pack);return false}
 if(!e.motion)return false
 const p=beastPose(e,w,t)
 c.scale(dir*(p.reflected?-1:1),1)
 if(e.k===11&&p.j>=9){
   // The ice spirit's whiskers and its neighbour's tail extend into the
   // same vertical strip of the atlas. Change the cut at the clear gutter.
   const [x,y,a,b]=cells[p.pack][p.j]
   const cut=555
   const dx=p.sx/a,dy=p.sy/b,lo=-p.ax*p.sx,top=p.y-p.ay*p.sy
   const [a0,a1,b0,b1]=[[252,507,252,490],[507,774,490,760],[774,1030,760,1030]][p.j-9]
   c.beginPath();c.rect(lo+(a0-x)*dx,top,(a1-a0)*dx,(cut-y)*dy)
   c.rect(lo+(b0-x)*dx,top+(cut-y)*dy,(b1-b0)*dx,(y+b-cut)*dy);c.clip()
 }
 sprite(c,p.pack,p.j,0,p.y,p.sx,p.sy,p.ax,p.ay)
 return true
}
