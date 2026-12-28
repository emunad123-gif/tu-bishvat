// חדרים, שעון ותוצאות. הטלפון של המדריכה קובע מתי מתחילים ונגמרים, ובודק שהניקוד אפשרי.
import {drops,best,PLAY,GOOD} from './drops.js';import {FACES,FACE_PTS,FACE_TIME} from './faces.js';import {STATEMENTS,QUIZ,pick,shuffle} from './statements.js';
const INTRO=9,SETTLE=2.5,FINTRO=10,AWAY=8000,QINTRO=8,ASK=9,SHOW=4.5,Q_PTS=20;
const total=p=>p.score+p.faces*FACE_PTS+p.right*Q_PTS;
export const makeRoom=(code,now)=>({code,touched:now,players:new Map(),host:null,phase:'lobby',end:Infinity,game:0});
export function join(room,pid,{name,fruit,tok},now){
  let p=room.players.get(pid);
  if(!p){if(room.players.size>=80)throw Error('המשחק מלא');p={pid,id:room.players.size+1,score:0,hits:0,faces:0,right:0,ans:null};room.players.set(pid,p);room.host??=pid}
  Object.assign(p,{name,fruit,seen:now});if(tok!==undefined)p.tok=tok;return p}
export function start(room,pid,now,mode){
  if(room.host!==pid)throw Error('רק מי שפתחה את המשחק יכולה להתחיל');
  tick(room,now);if(room.phase!=='lobby'&&room.phase!=='final')return;
  for(const p of room.players.values()){p.score=p.hits=p.faces=p.right=0;p.fat=0;p.ans=null}
  room.seed=crypto.getRandomValues(new Uint32Array(1))[0]>>>1;room.mode=mode==='hands'?'hands':'tap';room.list=drops(room.seed,room.mode);room.max=best(room.list);room.game++;room.deck??=shuffle(STATEMENTS);room.qs=pick(room.deck,room.game);room.qi=0;room.phase='intro';room.start=now;room.end=now+INTRO*1000}
export function tick(room,now){
  if(room.phase==='faces'){const on=[...room.players.values()].filter(p=>now-p.seen<AWAY);if(on.length&&on.every(p=>p.faces>=FACES.length))room.end=Math.min(room.end,now+1500)}
  while(now>=room.end){const t=room.end;room.start=t;
    if(room.phase==='intro'){room.phase='play';room.end=t+PLAY*1000}
    else if(room.phase==='play'){room.phase='settle';room.end=t+SETTLE*1000}
    else if(room.phase==='settle'){room.phase='fintro';room.end=t+FINTRO*1000}
    else if(room.phase==='fintro'){room.phase='faces';room.end=t+FACE_TIME*1000}
    else if(room.phase==='faces'){room.phase='qintro';room.end=t+QINTRO*1000}
    else if(room.phase==='qintro'){room.phase='quiz';room.end=t+ASK*1000}
    else if(room.phase==='quiz'){for(const p of room.players.values())if(p.ans===room.qs[room.qi].ok)p.right++;room.phase='qshow';room.end=t+SHOW*1000}
    else if(room.phase==='qshow'&&room.qi<QUIZ-1){room.qi++;for(const p of room.players.values())p.ans=null;room.phase='quiz';room.end=t+ASK*1000}
    else{room.phase='final';room.end=Infinity}}}
export function score(room,pid,{game,score,hits},now){
  tick(room,now);const p=room.players.get(pid);if(!p||game!==room.game||!['play','settle'].includes(room.phase))return;
  if(!Number.isInteger(score)||!Number.isInteger(hits)||score<0||hits<0)return;
  // אי אפשר לצבור יותר ממה שכבר ירד על המסך
  const el=room.phase==='play'?now-room.start+1500:Infinity,cap=room.list.filter(d=>d.good&&d.t<=el).length;
  p.hits=Math.min(hits,cap);p.score=Math.min(score,p.hits*GOOD)}
// פרצוף שהושלם: תמיד הבא בתור, ולא מהר מכפי שאפשר
export function face(room,pid,{game,n},now){
  tick(room,now);const p=room.players.get(pid);if(!p||game!==room.game||room.phase!=='faces'||n!==p.faces+1||n>FACES.length||now-(p.fat||0)<500)return;
  p.faces=n;p.fat=now}
// לייק (true) או לייק הפוך (false). אפשר לשנות עד שנגמר הזמן
export function answer(room,pid,{game,i,a},now){
  tick(room,now);const p=room.players.get(pid);if(!p||game!==room.game||room.phase!=='quiz'||i!==room.qi||typeof a!=='boolean')return;p.ans=a}
export function view(room,pid,now){
  tick(room,now);const me=room.players.get(pid);if(me)me.seen=now;
  const all=[...room.players.values()].sort((a,b)=>total(b)-total(a)||a.id-b.id),pub=p=>({id:p.id,name:p.name,fruit:p.fruit,pic:p.tok||null,score:total(p),rank:1+all.filter(q=>total(q)>total(p)).length,me:p.pid===pid});
  const o={code:room.code,host:room.host===pid,phase:room.phase,game:room.game,mode:room.mode||'tap',count:all.length,left:room.end===Infinity?null:Math.max(0,room.end-now),you:me?{...pub(me),hits:me.hits,fruits:me.score,faces:me.faces,right:me.right}:null};
  if(room.phase==='quiz'||room.phase==='qshow'){const q=room.qs[room.qi];o.q={i:room.qi,n:QUIZ,text:q.text,mine:me?.ans??null,...(room.phase==='qshow'&&{ok:q.ok,why:q.why})}}
  if(room.phase==='lobby')o.board=[...room.players.values()].slice(-24).map(pub);
  else if(room.phase==='final')o.board=all.slice(0,10).map(pub);
  if(['intro','play'].includes(room.phase))o.seed=room.seed;
  return o}
