// ניהול הקבוצה במכשיר של המפעילה. המצב נשמר במכשיר, כדי שרענון או סגירה בטעות לא יעצרו את המשחק.
import * as G from './game.js';
const clean=(v,n)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n),KEY='room',LIFE=72e5;
const read=(st,code)=>{try{const s=JSON.parse(st.getItem(KEY));return s?.of===code&&Date.now()-s.at<LIFE?s.room:null}catch{return null}};
// אותו שם קבוצה באותו מכשיר, תוך שעתיים: ממשיכים מאותו מקום, עם אותו ניקוד
export function restore(code){try{const r=read(sessionStorage,code)||read(localStorage,code);if(!r)return null;r.end??=Infinity;r.players=new Map(r.players);return r}catch{return null}}
export const forget=()=>{try{sessionStorage.removeItem(KEY);localStorage.removeItem(KEY)}catch{}};
const OPS={start:(r,p,b,t)=>G.start(r,p,t,b.plan),stop:G.stop,skip:G.skip,lobby:G.wait,reset:G.reset,duel:(r,p,b,t)=>G.duel(r,p,b,t),screen:(r,p)=>G.screen(r,p)};
export function hosting(room=G.makeRoom('',Date.now()),code=''){
  let saved=0;const save=()=>{if(Date.now()-saved<400)return;saved=Date.now();const s=JSON.stringify({of:code,at:saved,room:{...room,end:room.end===Infinity?null:room.end,players:[...room.players]}});try{sessionStorage.setItem(KEY,s);localStorage.setItem(KEY,s)}catch{}};
  // far: הבקשה הגיעה מטלפון אחר. ניהול המשחק אפשרי רק מהמכשיר של המפעילה
  return(b,far)=>{
    if(b?.do==='who')return{here:true};
    const now=Date.now(),pid=String(b?.pid||'');if(!/^[\w-]{16,64}$/.test(pid))throw Error('בקשה לא תקינה');
    if(Object.hasOwn(OPS,b.do)){if(far)throw Error('רק המפעילה יכולה לנהל את המשחק');OPS[b.do](room,pid,...(['start','duel'].includes(b.do)?[b,now]:[now]));saved=0}
    else if(b.do==='join'){const name=clean(b.name,18);if(!name)throw Error('צריך לכתוב שם');const tok=b.tok===undefined?undefined:/^[\w-]{16}$/.test(b.tok||'')?b.tok:null;G.join(room,pid,{name,fruit:clean(b.fruit,20),tok},now);saved=0}
    if(!room.players.has(pid)&&room.screen!==pid)throw Object.assign(Error('צריך להצטרף למשחק'),{gone:true});
    if(b.do==='score')G.score(room,pid,b,now);if(b.do==='answer')G.answer(room,pid,b,now);if(b.do==='face')G.face(room,pid,b,now);if(b.do==='walk')G.walk(room,pid,b,now);
    const v=G.view(room,pid,now);save();return v}}
