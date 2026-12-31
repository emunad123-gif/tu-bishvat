// תחרות מול מסך ההקרנה: שתי משתתפות זו לצד זו, והמסך נותן לשתיהן אותה משימה.
import {rng} from './drops.js';
export const ROUNDS=4,TASKS=6,TASK_MS=6000,READY_MS=4000,DUEL=Math.ceil((READY_MS+TASKS*TASK_MS)/1000)+4,DO_PTS=10,FIRST_PTS=5;
export const ACT={jump:'לקפוץ!',sit:'לשבת!',up:'לקום!',hands:'ידיים למעלה!',line:'לעבור את הקו!'};
// אחרי "לשבת" תמיד בא "לקום", ואין פעמיים ברצף אותה משימה
export function tasks(seed,round){const r=rng((seed^round*7919)>>>0),out=[];while(out.length<TASKS){const last=out.at(-1);if(last==='sit'){out.push('up');continue}
  const o=['jump','hands','line',...(out.length<TASKS-1?['sit']:[])].filter(x=>x!==last);out.push(o[Math.floor(r()*o.length)])}return out}
// גוף אחד לפי נקודות השלד. ar = רוחב התמונה חלקי הגובה, וכל המידות ביחידות של גובה התמונה
export function body(p,ar){const sx=(p[11].x+p[12].x)/2*ar,sy=(p[11].y+p[12].y)/2,hx=(p[23].x+p[24].x)/2*ar,hy=(p[23].y+p[24].y)/2,w=Math.hypot((p[11].x-p[12].x)*ar,p[11].y-p[12].y);
  return{x:sx,y:sy,w,len:Math.max(Math.hypot(sx-hx,sy-hy),w*1.1),hands:[15,16].every(i=>p[i].y<p[0].y&&(p[i].visibility??1)>.4)}}
// base: העמידה הרגילה {y,len,w}. line: מקום הקו ולאיזה צד עוברים {x,dir}
export function did(task,b,base,line){switch(task){
  case'jump':return base.y-b.y>base.len*.2;
  case'sit':return b.y-base.y>base.len*.4;
  case'up':return b.y-base.y<base.len*.15;
  case'hands':return b.hands;
  case'line':return(b.x-line.x)*line.dir>base.w*.25}return false}
// הקו מופיע לצד המשתתפת, לכיוון שבו יש לה יותר מקום בחצי שלה
export function lineFor(b,base,lo,hi){const dir=hi-b.x>b.x-lo?1:-1,room=dir>0?hi-b.x:b.x-lo;return{dir,x:b.x+dir*Math.min(base.w*.9,room*.55)}}
