import {random} from './random.js'
import {areas} from './catalog.js'
import * as M from './model.js'
export const bestFood=[17,12,30,11,15,36,21,14,24,12,11,29]
export const skyRef=[2,0,1,1,3,2,0,0,2,1,3,2]
export const journeys=[
 ['苔径采集',1,1,[5,8,9,10,12],['衣角沾满了金色的草籽。','篮子里有一片心形的叶子。','松树下的蘑菇挨挨挤挤，像在开会。']],
 ['寻潮之旅',2,2,[11,7,14,25],['带回来一个装着潮声的海螺。','脚印从潮线一直延伸到小屋门口。','守灯人点起灯，海边才涨潮。']],
 ['星井探险',3,3,[6,7,18,25,19],['石壁上的银纹被擦得闪闪发亮。','幽蓝的萤火照亮了回家的路。','一张没画完的星图裹住了沉甸甸的包裹。']]
]
export const spirits=[
 // game, petting, play, ability, effect, resonance type, story, choices
 ['学它摇铃','它把脖子上的小铃铛贴住你的耳朵。','你敲了三下杯壁。它答了两声，停一停，补上了第三声。','银铃','唤出一道龙息',0,'旧铃铛裂了一道细缝。从前它母亲也会这样，把铃声分成高低两道。','用金线修好它','保留两种音色'],
 ['追一片叶子','它把两只耳朵乖乖放平，像合上了一本小书。','叶片落到它鼻子上。小兔一动不动，直到忍不住打了个喷嚏。','新芽','为你恢复生命',1,'它领你找到门廊下的一窝种子。软绵绵的毛把每一粒都裹得严严实实。','种在窗台','送给花房'],
 ['接住灯火','铜灯晃了一下，它用尾巴尖勾住你的手腕。','灯里飞出来三只萤火虫。你们追到天边泛出了鱼肚白。','狐火','向敌人投出狐火',0,'狐狸的灯里有一把陌生的钥匙。你们循着松脂香，找到了锁住整片星光的窗。','推开窗','把钥匙挂回灯上'],
 ['滚动毛线球','它眯起眼睛。宝石贴在掌心，也跟着喉咙轻轻振动。','毛线滚下台阶。它假装不在意，爪子却早等在最下面一级了。','晶壁','生成减伤护盾',2,'镜子里映出另一个家。窗前坐着同样的猫，睁着同样的绿眼睛，等你朝它招手。','向镜中伸手','与身边的猫并坐'],
 ['捉迷藏','它把头偏向你的指尖，眼睛慢慢闭了起来。','你躲在书架后。它故意找错三次，才从头顶垂下翅膀。','月翎','眩光令敌人减速',3,'阁楼里出现了第十三本书。纸页上没有墨迹，只有被爪尖压出的一排排小孔。','对着月光读','用它记下新故事'],
 ['吹泡泡','掌心浮起一颗小水珠，里面装着一整片晴空。','它吐出一个比你还大的泡泡，带着檐下的风铃飘了半圈。','潮汐','为你恢复生命',1,'云鲸听到海底传来一声悠长的呼唤。它要回去一趟，想在岸上留一个记号。','点亮灯塔','垒起白色石堆'],
 ['捉云团','手指陷进暖烘烘的卷毛里，它舒服地哼了一声。','你从它身上梳下了一团云。云慢悠悠地飘上去，给院里下了一场小雨。','绒毯','生成减伤护盾',2,'连日的寒潮冻坏了镇上的纺车。它把一大团云绒放在门口，轻轻碰了碰你的手肘。','织成给邻居的围巾','缝一床暖和的被子'],
 ['编花环','新芽从鹿角的分岔处钻出来，刚好抵住你的手心。','花环没有戴正。它低下头，把最小的那朵别到了你耳边。','鹿鸣','为你恢复生命',1,'你顺着它留下的脚印走。草径尽头是一片失落的果园，老树只开了一朵花。','为老树引来山泉','在树下等到天明'],
 ['追逐晚霞','尾羽划过手背，留下一线渐渐隐去的暖光。','长长的霞光在林间追着你跑。原来它正衔着一小片夕阳。','涅火','灼烧最近的敌人',0,'长羽落下的时候，旧火熄灭了。灰里还藏着一点橘色，随着你的呼吸一明一灭。','捧在掌心里','把余火交给晨风'],
 ['搭竹塔','它把下巴搁在你的臂弯，怀里的竹子滚了一地。','竹塔歪歪扭扭。快要倒时，它伸出一只爪子，稳稳扶住了底层。','竹阵','生成减伤护盾',2,'它在竹林里坐了很久。最后一点夕阳从竹筒间照过，地上浮现出一幅地图。','沿着地图出发','在原地搭个凉棚'],
 ['在雪地赛跑','它先闻了闻你的袖口，才把额头靠了过来。','明明它早该跑到终点，却在每一个拐弯处回头等你。','霜牙','霜冻令敌人减速',3,'雪线那边传来狼群的长嗥。它认真望着远山，又看一眼你，然后把前爪搭在你的膝上。','一起回应狼群','陪它在这儿等'],
 ['寻找晨星','鳞片泛起微光。它收好长角，把下颌轻轻放在你手里。','第一缕晨光从云层下透出来。它绕了个圈，把自己的影子变成了一只小小的鸟。','曙光','向目标降下星火',0,'最高那片云上藏着日出的源头。它用长尾圈出一道门，示意你在门后留下一件记得住今天的东西。','留下彼此的名字','留下故乡的风声']
]
export const routeFor=(g,i)=>g.away.find(t=>t.id===i)
export const bondThreshold=16
export function send(g,i,j){
 const p=g.animals[i],q=journeys[j]
 if(!q||!p||i===g.pet||g.away.length>=2||routeFor(g,i)||!g.visited.includes(q[1]))return
 const away={id:i,where:j,end:g.day+q[2],start:g.day}
 g.away.push(away)
 M.record(g,M.petName(g,i)+'前往'+areas[q[1]][0]+'，约好第 '+away.end+' 日回来。')
 return away
}
export function pickUp(g,i){
 const trip=routeFor(g,i)
 if(!trip||g.day<trip.end)return
 const [name,area,days,pool,stories]=journeys[trip.where]
 const r=random(g.seed+'path'+i+'-'+trip.start+'-'+trip.where)
 const incoming={1:days*52,0:80*days}
 for(let k=0;k<days+1;k++){
  let j=r.of(pool)
  incoming[j]=(incoming[j]||0)+(j===19?1:1+r.n(2))
 }
 if(r()<.14*days||g.animals[i].heart)incoming[2]=1
 const text=M.petName(g,i)+'从'+areas[area][0]+'回来了。'+r.of(stories)+' 获得 '+M.getRewards(g,incoming)
 g.animals[i].love+=4+days*2
 g.away.splice(g.away.indexOf(trip),1)
 M.tick(g,'outing');M.train(g,6,2);M.record(g,text)
 return text
}
export function caress(g,i,play){
 const pet=g.animals[i],type=play?'playDay':'patDay'
 if(!pet||routeFor(g,i))return
 const reward=pet[type]!==g.day
 if(reward){
  pet[type]=g.day;pet.love+=play?3:2
  M.tick(g,'care');M.train(g,6)
 }
 return spirits[i][play?2:1]+(reward?' 亲密度 +'+(play?3:2):'')
}
export function promise(g,i,choice){
 const p=g.animals[i]
 if(!p||p.heart||p.love<bondThreshold||![0,1].includes(choice)||routeFor(g,i))return
 p.heart=1+choice
 M.tick(g,'heart')
 const s=spirits[i]
 const msg='你和'+M.petName(g,i)+'决定'+s[7+choice]+'。它从此会用「'+s[3]+'」守护你。'
 M.record(g,msg);M.give(g,{1:160});return msg
}
