// רשימת הפירות הנופלים. אותו זרע נותן אותה רשימה בכל הטלפונים, ולכן המשחק שווה לכולן.
export const SPECIES=['wheat','barley','grape','fig','pomegranate','olive','date'];
export const OTHERS=['apple','orange','carob','banana','lemon','strawberry','pear','watermelon','pineapple','cherry','kiwi'];
export const PLAY=60,GOOD=10,BAD=5,LANES=4;
export function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// בגרסת הידיים יש פחות פירות, גדולים ואיטיים יותר, כי תנועה באוויר איטית מלחיצה
export const HAND_LANES=3;
export function drops(seed,mode){const air=mode==='hands',lanes=air?HAND_LANES:LANES;
  const r=rng(seed),out=[];let t=300,lane=-1,last='';
  while(true){const k=t/(PLAY*1000),dur=air?5600-1700*k:4300-1900*k;if(t+dur>PLAY*1000)break;
    let l;do l=Math.floor(r()*lanes);while(l===lane);lane=l;
    let item;do{const a=r()<.55?SPECIES:OTHERS;item=a[Math.floor(r()*a.length)]}while(item===last);last=item;
    out.push({t:Math.round(t),dur:Math.round(dur),lane:l,item,tilt:Math.round(r()*40-20),good:SPECIES.includes(item)});
    t+=air?1000-350*k:520-250*k}
  return out}
export const best=d=>d.filter(x=>x.good).length*GOOD;
