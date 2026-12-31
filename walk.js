// המשחק הרביעי, בטלפון: עולות לירושלים עם סל הביכורים. רצות במקום כשהדרך פתוחה, וקופאות כשמופיע "עצירה".
import {rng} from './drops.js';
export const WALK=60,STEPS=80,BONUS=[30,20,10],SLIP=5,GRACE=900;
// לוח הזמנים זהה אצל כולן: [{t, go}] במילישניות. מתחילים תמיד בריצה
export function lights(seed){const r=rng((seed^0x5bd1e995)>>>0),o=[];let t=0,go=true;while(t<WALK*1000){o.push({t,go});t+=go?4500+r()*3500:2600+r()*1000;go=!go}return o}
export const lightAt=(l,t)=>l.findLast(x=>x.t<=t)||l[0];
// סופרת צעדי ריצה במקום לפי נקודות השלד, גם לפי הברכיים וגם לפי הקפיצה הקלה של הכתפיים (כשהחצאית מסתירה או כשלא רואים רגליים).
// move: כמה הגוף זז בשליש השנייה האחרון, ביחס לאורך הגו
export function walker(){let side=0,up=null,lo=0,hi=0,last=-1e9,hist=[];
  return(p,ar,t)=>{const m=(i,j)=>[(p[i].x+p[j].x)/2*ar,(p[i].y+p[j].y)/2],[x,y]=m(11,12),[hx,hy]=m(23,24),len=Math.max(.05,Math.hypot(x-hx,y-hy),Math.abs(p[11].x-p[12].x)*ar*1.1);let step=0;
    if([25,26].every(i=>(p[i].visibility??1)>.5&&p[i].y<1)){const k=(p[25].y-p[26].y)/len;if(k>.13&&side!==1){step=side?1:0;side=1}else if(k<-.13&&side!==-1){step=side?1:0;side=-1}}
    if(up===null){up=true;lo=hi=y}if(up){lo=Math.min(lo,y);if(y-lo>.045*len){up=false;hi=y;step=1}}else{hi=Math.max(hi,y);if(hi-y>.045*len){up=true;lo=y}}
    if(step&&t-last<170)step=0;if(step)last=t;
    const pts=[11,12,15,16,23,24].map(i=>[p[i].x*ar,p[i].y,(p[i].visibility??1)>.5]);hist.push([t,pts]);hist=hist.filter(h=>t-h[0]<360);
    let move=0,n=0;pts.forEach(([a,b,v],i)=>{const h=hist.filter(h=>h[1][i][2]);if(!v||h.length<3)return;const X=h.map(h=>h[1][i][0]),Y=h.map(h=>h[1][i][1]);move+=Math.hypot(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y));n++});
    return{step,move:n?move/n/len:0}}}
