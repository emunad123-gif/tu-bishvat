// תחרות מול מסך ההקרנה: המסך מחולק לשניים, ולכל משתתפת עץ משלה שגדל מהתנועות שלה. מי שמשלימה אותו ראשונה מנצחת.
import {rng} from './drops.js';import {MOVES,tracker} from './tree.js';
export const ROUNDS=4,STEPS=6,READY_MS=4000,DUEL=56,DO_PTS=10,WIN_PTS=20,MAX_PTS=STEPS*DO_PTS+WIN_PTS;
const M=(id,tip,o={})=>({...MOVES.find(m=>m.id===id),tip,...o});
// לחצות קו אנכי שמופיע לצד המשתתפת
const LINE={id:'line',act:'לעבור את הקו!',tip:'צעד לצד, אל מעבר לקו האדום',kf:t=>({side:t%2400<900?0:Math.min(1,(t%2400-900)/500)*1.3,h:[[.6,1.35],[-.6,1.35]]})};
// אותן משימות לשתיהן: מתחילות בזרע ובנבט, ומסיימות בקטיף
export function tasks(seed,round){const r=rng((seed^round*7919)>>>0),pool=[M('jump','פעמיים. הגזע גובה'),LINE,M('squat','פעמיים. משקות את העץ'),M('spin','הרוח נושבת בעלים'),M('arms','הענפים נפתחים')],out=[M('sit','כמו זרע באדמה'),M('up','הנבט יוצא')];
  while(out.length<STEPS-1)out.push(pool.splice(Math.floor(r()*pool.length),1)[0]);out.push({...MOVES.at(-1),n:2,tip:'פעמיים, מעל הקו'});return out}
// הקו מופיע לצד שבו יש לה יותר מקום בחצי שלה. lo,hi: גבולות החצי, ביחידות של גובה התמונה
export function lineFor(q,w,lo,hi){const dir=hi-q.x>q.x-lo?1:-1,room=dir>0?hi-q.x:q.x-lo;return{dir,x:q.x+dir*Math.min(w*.7,room*.45)}}
export function follow(m,c,lo,hi){if(m.id!=='line')return tracker(m,c);let L=null;const f=q=>{L??=lineFor(q,c.w||Math.abs(q.sw),lo,hi);f.line=L;return(q.x-L.x)*L.dir>(c.w||.1)*.2?1:0};return f}
