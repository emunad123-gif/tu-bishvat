// ניהול המשחק בטלפון של המדריכה. המצב נשמר בלשונית, כדי שרענון לא יעצור את המשחק.
import * as G from './game.js';
const clean=(v,n)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n),KEY='room';
export function restore(){try{const r=JSON.parse(sessionStorage.getItem(KEY));if(!r)return null;r.end??=Infinity;r.players=new Map(r.players);return r}catch{return null}}
export const forget=()=>{try{sessionStorage.removeItem(KEY)}catch{}};
export function hosting(room=G.makeRoom('',Date.now())){
  let saved=0;const save=()=>{if(Date.now()-saved<400)return;saved=Date.now();try{sessionStorage.setItem(KEY,JSON.stringify({...room,end:room.end===Infinity?null:room.end,players:[...room.players]}))}catch{}};
  return b=>{
    const now=Date.now(),pid=String(b?.pid||'');if(!/^[\w-]{16,64}$/.test(pid))throw Error('בקשה לא תקינה');
    if(b.do==='join'){const name=clean(b.name,18);if(!name)throw Error('צריך לכתוב שם');const tok=b.tok===undefined?undefined:/^[\w-]{16}$/.test(b.tok||'')?b.tok:null;G.join(room,pid,{name,fruit:clean(b.fruit,20),tok},now);saved=0}
    else if(!room.players.has(pid))throw Object.assign(Error('צריך להצטרף למשחק'),{gone:true});
    if(b.do==='start')G.start(room,pid,now,b.mode);if(b.do==='score')G.score(room,pid,b,now);if(b.do==='answer')G.answer(room,pid,b,now);if(b.do==='face')G.face(room,pid,b,now);
    const v=G.view(room,pid,now);save();return v}}
