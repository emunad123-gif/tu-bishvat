// חדרים, שעון ותוצאות. הטלפון של המדריכה קובע מתי מתחילים ונגמרים, ובודק שהניקוד אפשרי.
import {drops,best,PLAY,GOOD} from './drops.js';import {FACES,FACE_PTS,FACE_TIME} from './faces.js';import {ROUNDS,DUEL,MAX_PTS} from './duel.js';import {STATEMENTS,QUIZ,ASK,Q_PTS,speed,pick,shuffle} from './statements.js';import {WALK,STEPS,BONUS} from './walk.js';
const INTRO=9,SETTLE=2.5,FINTRO=10,AWAY=8000,QINTRO=11,QTIME=QUIZ*(ASK+2),SHOW=12,WINTRO=12,DPICK=16,DRES=7;
const total=p=>(p.carry||0)+p.score+p.faces*FACE_PTS+p.qpts+p.walk+p.bonus+p.duel;
export const makeRoom=(code,now)=>({code,touched:now,players:new Map(),host:null,phase:'lobby',end:Infinity,game:0});
export function join(room,pid,{name,fruit,tok},now){
  let p=room.players.get(pid);
  if(!p){if(room.players.size>=80)throw Error('המשחק מלא');p={pid,id:room.players.size+1,score:0,hits:0,faces:0,right:0,qpts:0,walk:0,bonus:0,duel:0,ups:0,qat:now,log:[]};room.players.set(pid,p);}
  Object.assign(p,{name,fruit,seen:now});if(tok!==undefined)p.tok=tok;return p}
const ZERO={score:0,hits:0,faces:0,right:0,qpts:0,walk:0,bonus:0,duel:0,ups:0,fat:0,gat:0};
// המשחקים שהמפעילה יכולה להפעיל, ברצף או כל אחד לבד. הניקוד מצטבר ממשחק למשחק, עד שהיא מאפסת
const BLOCKS={quiz:[['qintro',QINTRO],['quiz',QTIME],['qshow',SHOW]],faces:[['fintro',FINTRO],['faces',FACE_TIME]],fruit:[['intro',INTRO],['play',PLAY],['settle',SETTLE]],walk:[['wintro',WINTRO],['walk',WALK],['wsettle',SETTLE+2]]};
export const GAMES=['quiz','faces','fruit','walk','duel'];
const mine=(room,pid)=>{if(room.host!==pid)throw Error('רק המפעילה יכולה לנהל את המשחק')};
export function start(room,pid,now,plan=GAMES.slice(0,4)){
  mine(room,pid);tick(room,now);if(room.phase!=='lobby'&&room.phase!=='final')return;plan=GAMES.filter(g=>Array.isArray(plan)&&plan.includes(g));if(!plan.length||!room.players.size)return;
  for(const p of room.players.values()){const c=total(p);Object.assign(p,ZERO,{carry:c,log:[],qat:now})}
  room.seed=crypto.getRandomValues(new Uint32Array(1))[0]>>>1;room.list=drops(room.seed);room.max=best(room.list);room.game++;room.deck??=shuffle(STATEMENTS);if(plan.includes('quiz'))room.quizzes=(room.quizzes||0)+1;room.qs=pick(room.deck,room.quizzes||1);room.there=[];room.round=0;room.duel=null;
  room.seq=plan.flatMap(g=>BLOCKS[g]||[]);room.duels=plan.includes('duel');room.phase='go';room.end=now;tick(room,now)}
// עצירה והצגת לוח הניקוד, מעבר לשלב הבא, חזרה לחדר ההמתנה ואיפוס הניקוד
export function stop(room,pid,now){mine(room,pid);tick(room,now);room.phase='final';room.start=now;room.end=Infinity}
export function skip(room,pid,now){mine(room,pid);tick(room,now);if(room.end!==Infinity)room.end=now;tick(room,now)}
export function wait(room,pid,now){mine(room,pid);tick(room,now);if(room.phase==='final'){room.phase='lobby';room.end=Infinity}}
export function reset(room,pid,now){mine(room,pid);tick(room,now);if(!['lobby','final'].includes(room.phase))return;for(const p of room.players.values())Object.assign(p,ZERO,{carry:0,log:[]});room.round=0}
// המפעילה מנהלת את המשחק ולא משתתפת בו
export function screen(room,pid){room.host=room.screen=pid}
export function duel(room,pid,{game,round,pts,end},now){
  tick(room,now);if(pid!==room.screen||game!==room.game||round!==room.round||room.phase!=='duel'||!Array.isArray(pts)||pts.length!==2||!pts.every(x=>Number.isInteger(x)&&x>=0&&x<=MAX_PTS))return;
  pts.forEach((x,i)=>{const p=room.players.get(room.duel.ids[i]);if(p)p.duel+=x-room.duel.pts[i]});room.duel.pts=[...pts];if(end)room.end=Math.min(room.end,now+2500)}
function pickDuel(room,now){
  const here=[...room.players.values()].filter(p=>now-p.seen<30000);if(here.length<2)return null;
  // סבב 1 הגרלה, סבב 2 שתי המובילות, סבבים 3 ו-4 הגרלות. בהגרלה קודם מי שעוד לא עלתה
  const kind=room.round===2?'top':'raffle',o=kind==='top'?here.sort((a,b)=>total(b)-total(a)||a.id-b.id):shuffle(here).sort((a,b)=>a.ups-b.ups),two=o.slice(0,2);
  for(const p of two)p.ups++;return{kind,ids:two.map(p=>p.pid),pts:[0,0]}}
function next(room,t,now){
  const q=room.seq||[],i=q.findIndex(s=>s[0]===room.phase);if((i>=0||room.phase==='go')&&i<q.length-1)return q[i+1];
  if(room.phase==='dpick')return['duel',DUEL];if(room.phase==='duel')return['dres',DRES];
  if(room.duels&&room.round<ROUNDS){room.round++;room.duel=pickDuel(room,now);if(room.duel)return['dpick',DPICK]}
  return['final',Infinity]}
export function tick(room,now){
  const done={faces:p=>p.faces>=FACES.length,quiz:p=>p.log.length>=QUIZ,walk:p=>p.walk>=STEPS}[room.phase];
  if(done){const on=[...room.players.values()].filter(p=>now-p.seen<AWAY);if(on.length&&on.every(done))room.end=Math.min(room.end,now+2500)}
  while(now>=room.end){const t=room.end,[p,s]=next(room,t,now);room.start=t;room.phase=p;room.end=t+s*1000;if(p==='quiz')for(const x of room.players.values())x.qat=t}}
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
// לייק (true), לייק הפוך (false) או שנגמר הזמן (null). כל אחת מתקדמת בקצב שלה, ותשובה שנרשמה לא משתנה
export function answer(room,pid,{game,i,a},now){
  tick(room,now);const p=room.players.get(pid);if(!p||game!==room.game||room.phase!=='quiz'||i!==p.log.length||i>=QUIZ||!(a===null||typeof a==='boolean')||now-p.qat<500)return;
  // הזמן לתשובה נספר מהרגע שהמשפט הופיע: אחרי התוצאה של המשפט הקודם
  const ms=now-p.qat-(i?1100:0);p.last=hit(room.qs[i],a)?Q_PTS+speed(ms):0;p.qat=now;p.log.push(a);if(p.last){p.right++;p.qpts+=p.last}}
const hit=(q,a)=>a!==null&&(!!q.any||a===q.ok);
// עלייה לירושלים: מספר הצעדים, שיכול גם לרדת אחרי תזוזה בעצירה. שלוש הראשונות שמגיעות מקבלות תוספת
export function walk(room,pid,{game,n},now){
  tick(room,now);const p=room.players.get(pid);if(!p||game!==room.game||!['walk','wsettle'].includes(room.phase)||p.walk>=STEPS||!Number.isInteger(n)||n<0||n>STEPS)return;
  // לא יותר צעדים ממה שאפשר לעשות בזמן שעבר
  p.walk=Math.min(n,room.phase==='walk'?Math.floor((now-room.start+1500)*.0055):STEPS);if(p.walk===STEPS){p.bonus=BONUS[room.there.length]||0;room.there.push(pid)}}
export function view(room,pid,now){
  tick(room,now);const me=room.players.get(pid);if(me)me.seen=now;
  const all=[...room.players.values()].sort((a,b)=>total(b)-total(a)||a.id-b.id),pub=p=>({id:p.id,name:p.name,fruit:p.fruit,pic:p.tok||null,score:total(p),rank:1+all.filter(q=>total(q)>total(p)).length,me:p.pid===pid,duel:p.duel,ups:p.ups,walk:p.walk});
  const o={code:room.code,host:room.host===pid,phase:room.phase,game:room.game,count:all.length,left:room.end===Infinity?null:Math.max(0,room.end-now),you:me?{...pub(me),hits:me.hits,fruits:me.score,faces:me.faces,right:me.right,walk:me.walk,asked:me.log.length}:null};
  if(room.phase==='quiz'&&me){const i=me.log.length,b=room.qs[i-1];if(i<QUIZ)o.q={i,n:QUIZ,text:room.qs[i].text};if(b)o.last={i:i-1,pts:me.last||0,hit:hit(b,me.log[i-1]),a:me.log[i-1],ok:b.ok,any:!!b.any,why:b.why}}
  if(['walk','wsettle'].includes(room.phase)){const l=[...room.players.values()].sort((a,b)=>b.walk-a.walk)[0],w=room.players.get(room.there[0]);if(w)o.first={name:w.name,me:w.pid===pid};else if(l?.walk)o.lead={name:l.name,me:l.pid===pid}}
  if(room.phase==='qshow'&&me)o.miss=room.qs.filter((q,i)=>!hit(q,me.log[i]??null)&&!q.any).map(({text,ok,why})=>({text,ok,why}));
  if(room.screen===pid){o.screen=true;o.board=(room.phase==='lobby'?[...room.players.values()].slice(-24):['walk','wsettle'].includes(room.phase)?[...room.players.values()].sort((a,b)=>b.walk-a.walk||a.id-b.id).slice(0,16):all.slice(0,10)).map(pub)}
  if(room.duel&&['dpick','duel','dres'].includes(room.phase))o.duel={round:room.round,of:ROUNDS,kind:room.duel.kind,pts:room.duel.pts,two:room.duel.ids.map(id=>pub(room.players.get(id)))};
  if(room.phase==='final'&&room.round)o.duelists=all.filter(p=>p.ups).sort((a,b)=>b.duel-a.duel).map(pub);
  if(room.phase==='lobby')o.board=[...room.players.values()].slice(-24).map(pub);
  else if(room.phase==='final')o.board=all.slice(0,10).map(pub);
  if(['intro','play','wintro','walk','dpick','duel'].includes(room.phase))o.seed=room.seed;
  return o}
