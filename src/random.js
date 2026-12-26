// Deterministic streams. Layout, social, weather and loot do not consume each other's RNG.
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const range=(n,fn=i=>i)=>Array.from({length:n},(_,i)=>fn(i))
export const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
export const lerp=(a,b,k)=>a+(b-a)*k
export function hash(value){
 let h=0x811c9dc5
 for(let c of String(value)) h=Math.imul(h^c.codePointAt(0),0x01000193)
 return (h^(h>>>16))>>>0
}
export function random(key){
 let a=hash(key)
 const rng=()=>{let t=a=(a+0x6D2B79F5)>>>0
 t=Math.imul(t^(t>>>15),t|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
 rng.n=n=>Math.floor(rng()*n)
 rng.span=(lo,hi)=>lo+rng()*(hi-lo)
 rng.of=items=>items[rng.n(items.length)]
 rng.shuffle=items=>{const list=items.slice();for(let i=list.length-1;i>0;i--){const j=rng.n(i+1);[list[i],list[j]]=[list[j],list[i]]}return list}
 return rng
}
export function seed(){const b=crypto.getRandomValues(new Uint8Array(10));return Array.from(b,n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')}
export const code=s=>s.replace(/[^a-zA-Z0-9一-龥_-]/g,'').slice(0,24).toUpperCase()
export function title(seed){
 const r=random(seed+'land')
 return r.of(['月鹿','云帆','薄荷','晴岚','蔷薇','白枫','雪松','夏夜','雾笛','飞羽','青藤','流光','琉璃','暖橙','紫荆','风铃','珊瑚','白鲸','桔梗','晨星'])+r.of(['湾','岛','谷','丘','原','港','洲','乡','镇','岭','郡'])
}
