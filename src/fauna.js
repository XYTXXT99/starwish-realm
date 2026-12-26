import {art,sheet,cells,ellipse,sprite} from './art.js'
const {abs,sin,cos,PI,floor,max}=Math

// Frame positions are registered at the shoulder for fliers and at paw contact for
// ground animals. The sprite rectangle can change dramatically as the limbs fold.
const flight={
  0:[92,52,39,37],4:[94,71,33,24],5:[43,45,55,44],8:[80,60,36,36],11:[42,35,24,37]
}
const span=[100,87,91,88,83,94,80,85,104,82,97,106]
const left=[2,5,10]
const steps=[91,93,87,76,90,97,94,116,96,85,108,123]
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
 ellipse(c,1,-2,width,width*.24,'#1421343e')
 ellipse(c,0,-2,width*.68,width*.16,airborne?'#09213524':'#201b3539')
 if(flash>.085)c.filter='brightness(1.29) saturate(.89)'
 if(cycle){
   c.scale(dir,1)
   const pack='gait'+floor(i/3)
   const u=airborne?t*(i===5||i===11?1.19:1.98):moving.step*15/steps[i]
   const k=airborne?[0,1,2,3,2,1][floor(u*6)%6]:floor(u*4)%4
   const j=i%3*4+k
   const [, ,a,b]=cells[pack][j],s=w*span[i]/(68*184)
   if(airborne){
     const shoulder=flight[i][k]
     sprite(c,pack,j,0,-41-float+cos(u*PI*2)*2,a*s,b*s,.57,shoulder/b)
   }else{
     const leap=[1,6,7].includes(i)
     const jump=leap?max(0,cos(u*PI*2+.3))*(i===1?11:7):abs(sin(u*PI*2))*2
     sprite(c,pack,j,0,1-jump,a*s,b*s,[2,3,10].includes(i)?.60:.50)
   }
 }else{
   c.scale(dir*(pet?left.includes(i)?-1:1:[6,7,11,12,13,14,15].includes(i)?-1:1),1)
   const [pic,k]=sheet(id,i),[, ,a,b]=cells[pic][k]
   const s=w/max(a,b)
   sprite(c,pic,k,0,1-float,a*s,b*s*(1+.009*sin(t*2.2+i)))
 }
 c.restore()
}
