import {random,range} from './random.js'
export const jobs='药草师 木匠 守灯人 珠宝匠 吟游诗人 园艺师 龙骑士 见习魔女 制图师 渔人 巡林人 占星师 裁缝 面包师 钟表匠 骑士长 机械师 邮差 学者 航海家 画师 考古学家 驯兽师 猎人 魔剑士 酿酒师 巫师 铁匠 魔导士 花艺师 守桥人 旅店主 佣兵 香料商'.split(' ')
export const natures='外向 慢热 浪漫 直率 沉静 好奇 淘气 温柔'.split(' ')
export const species='人族 精灵 星裔 龙裔 狐族'.split(' ')
export const craftNames='星海旅人 红莲近卫 雪绒礼裙 大地行商 群星术士 叶语祭衣 风铃礼服 燧石骑甲 港口乐师 雾中行者 银枝贤者 星轨长袍'.split(' ')
export const styleNames='星屑披肩 海盐短发 晚风长卷 初雪直发 双生花 苜蓿辫 发带高束 蝶翼翘尾 月桂低束 云间双髻 细雨齐肩 碎羽狼尾'.split(' ')
export const hairNames='银月 夜蓝 栗棕 焦糖 亚麻 红茶 珊瑚 樱花 藤紫 蓝莓 薄荷 松绿 乌木 灰紫 白金 蜜桃'.split(' ')
// HSL base swatches with controlled lightness and hue shifts.
export const shades=[[217,24,84],[221,43,22],[14,34,36],[29,58,49],[39,54,71],[354,65,38],[4,66,61],[343,68,76],[259,39,65],[215,53,53],[174,39,68],[182,48,30],[245,15,20],[264,19,48],[45,75,79],[22,72,72]]
export const eyes=[178,206,224,254,281,332,355,20,32,42,96,155]
export const origins='月光林地 星沉海岸 白港 风铃镇 高塔学院 秋叶原野 灰岩山脊 银沙群岛 白鹿谷 云端王都 雾中灯塔 琥珀雪原'.split(' ')
export const joys='吹陶笛 看云 做甜点 写诗 修旧钟 弹琴 听雨 收集邮票 看星星 养小动物 画日出 寻找化石 种蔷薇 潜水'.split(' ')
export const profileLimits={face:108,feature:144,hair:144,shade:128,coat:144,eyes:12,kind:5,skin:6,pin:12}
export function appearance(key,male){
 const r=random(key+':look')
 male=male??r.n(2)
 const a={male}
 for(let [k,n] of Object.entries(profileLimits))a[k]=r.n(n)
 a.face=r.n(54)*2+male
 a.hair=r.of(male?[1,1,1,7,7,8,10,11,11,3,6,5]:[0,2,3,4,4,5,6,7,8,9,10,11,1])*12+r.n(12)
 a.coat=(male?6:0)+r.n(6)+r.n(12)*12
 a.kind=r.of([0,0,0,1,1,2,3,4])
 if(a.kind===3&&[4,9].includes(Math.floor(a.hair/12)))a.kind=1
 return a
}
const namesA=['芙 薇 洛 芮 伊 索 柚 凛 赫 露 安 艾 塔 诺 琪 格 温 茉 菲 海 瑟 瑞 贝 芬 珂 夏 朵 弥 莉 绮 黛 祈 凝 琳 弗 芙 莉雅 莎 米 娜 希 兰 爱 卡 尤'.split(' '),'亚 凯 赛 弗 安 莱 伊 艾 亚 修 奥 罗 萨 赫 瑞 凛 塞 格 阿 雷 诺 洛 奈 维 林 科 卡 埃 克 查 里 卢 西 罗 菲 乔 梅 路 迪 米 乌 斐 斯'].map(x=>typeof x==='string'?x.split(' '):x)
const namesB=['娜 莉 兰 莎 西 塔 艾拉 薇拉 依 菲 琪 雅 铃 茜 塔 夏 芙 米 拉 洛 露 茵 尔 叶 宁 缇 卡 希 兰朵 贝尔 蕾娅 蘅 瑶 琳 蒂娅 黎 莓 琉 玛 隼 诗 娅 里丝 桐 莉丝 妮'.split(' '),'恩 斯 奥 亚 安 文 伦 希 诺 萨尔 维 里克 尔 森 帕德 伊 尼尔 谢 雷 凯 治 索 亚斯 利 特 叶 德 林 零 朗 多 兰 斯特 蒙 修 萨 克斯 亚德 翎 托 斯汀 恩佐 罗 德里'.split(' ')]
export function citizens(seed,count=34){
 const r=random(seed+'citizens'), jobsInTown=r.shuffle(jobs)
 const used=new Set(),looks=new Set()
 return range(count,i=>{
  const id=seed+'N'+i
  let look=appearance(id),name='',t=1
  while(looks.has(look.face))look=appearance(id+'.'+t++)
  looks.add(look.face)
  do{name=r.of(namesA[look.male])+r.of(namesB[look.male])}while(used.has(name)||name[0]===name[1])
  used.add(name)
  const job=jobsInTown[i%jobs.length]
  return {id:i,name,look,job:look.male&&job==='见习魔女'?'见习巫师':job,nature:r.n(8),from:r.of(origins),hobby:r.of(joys),gift:7+r.n(12),bday:r.n(28)+1,
    role:r.n(4),secret:r.n(12),affinity:0,grade:i<18?0:i<25?0:i<30?1:i<33?2:3,
    home:r.n(10),route:r.n(60),friend:(i+1+r.n(17))%18,quest:0}
 })
}
export function worldFlavor(seed){
 const r=random(seed+'theme')
 return {season:r.n(4),festival:r.n(4),price:r.n(4),event:r.shuffle([0,1,2,3,4,5]),crop:r.n(5),sky:r.n(3),
   rule:r.n(5),animal:r.n(4),weather:r.of([0,0,0,1,2,3]),first:r.n(5)}
}
