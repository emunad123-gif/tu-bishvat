// בדיקת החוקים: node test.mjs
import assert from 'node:assert/strict';import * as G from './game.js';import {drops,best,SPECIES,OTHERS,PLAY} from './drops.js';import {FACES,matches} from './faces.js';import {QUIZ,STATEMENTS,LAST,ALWAYS,ASK,speed} from './statements.js';import {MOVES,tracker,pose} from './tree.js';import * as D from './duel.js';
assert.equal(STATEMENTS.filter(s=>s.ok).length,8);assert.equal(STATEMENTS.length,16);assert.equal(QUIZ,10);assert.equal(PLAY,20);assert.deepEqual([speed(0),speed(2000),speed(7000),speed(ASK*1000)],[10,10,5,0]);
for(let s=0;s<300;s++){const d=drops(s);assert.ok(d.length>=20&&d.length<=36,d.length);assert.ok(d.every((x,i)=>x.lane<3&&x.t+x.dur<=PLAY*1000&&(!i||(x.lane!==d[i-1].lane&&x.dur<=d[i-1].dur))));assert.ok(best(d)>=50);assert.ok(d[0].dur/d.at(-1).dur>1.8,'מאיץ')}
assert.deepEqual(drops(7),drops(7));assert.ok(!OTHERS.some(x=>SPECIES.includes(x)));
let now=1e6;const r=G.makeRoom('x',now),P=i=>r.players.get('p'+i),V=(i,t=now)=>G.view(r,'p'+i,t),skip=(ph)=>{let k=0;while(r.phase!==ph){assert.ok(k++<15,ph);now=r.end;V(0)}};
for(let i=0;i<14;i++)G.join(r,'p'+i,{name:'n'+i,fruit:'תאנה',tok:i?undefined:'abcdefghijklmnop'},now);
G.screen(r,'op');assert.throws(()=>G.start(r,'p1',now));G.start(r,'op',now);const g=r.game,order=[];
// סדר: שאלות, פרצופים, פירות, עץ
{const c={...r,players:new Map(r.players)};let t=now;while(c.phase!=='final'){order.push(c.phase);t=c.end;G.tick(c,t)}}
assert.deepEqual(order,['qintro','quiz','qshow','fintro','faces','intro','play','settle','tintro','tree','tsettle']);
now=r.end;assert.equal(V(0).phase,'quiz');assert.equal(r.qs.at(-1),LAST);assert.ok(r.qs.slice(0,9).includes(ALWAYS));const seen=r.qs.filter(q=>q!==LAST&&q!==ALWAYS).map(q=>q.text);assert.equal(seen.length,8);
for(let i=0;i<QUIZ;i++){now+=i?3100:2000;for(let k=0;k<14;k++)V(k);const q=V(4);assert.equal(q.phase,'quiz');assert.equal(q.q.i,i);assert.ok(!('ok'in q.q)&&!('why'in q.q),'התשובה לא נשלחת מראש');const ok=r.qs[i].ok;
  G.answer(r,'p4',{game:g,i,a:i===9?false:ok},now);G.answer(r,'p4',{game:g,i,a:!ok},now+600);G.answer(r,'p5',{game:g,i,a:!ok},now);G.answer(r,'p6',{game:g,i:i+1,a:ok},now);G.answer(r,'p6',{game:g,i,a:'x'},now);G.answer(r,'p7',{game:g,i,a:null},now);
  const w=V(4);assert.equal(w.last.i,i);assert.equal(w.last.hit,true,'תשובה שנרשמה לא משתנה');assert.equal(w.last.pts,20,'מהירות מלאה');assert.equal(w.you.right,i+1);assert.equal(w.you.score,20*(i+1),'הניקוד מתעדכן')}
assert.deepEqual([4,5,6,7].map(i=>P(i).right),[10,1,0,0],'במשפט האחרון כל תשובה מתקבלת, אבל לא תשובה ריקה');
now+=8000;G.answer(r,'p6',{game:g,i:0,a:r.qs[0].ok},now);assert.ok(P(6).qpts>=10&&P(6).qpts<20,'תשובה איטית שווה פחות');P(6).qpts=0;P(6).right=0;
// הצטרפות באמצע המשחק, וחזרה של מי שיצאה
G.join(r,'late',{name:'מאחרת',fruit:'תות'},now);assert.equal(G.view(r,'late',now).phase,'quiz');G.join(r,'p4',{name:'n4',fruit:'תאנה'},now);assert.equal(V(4).you.score,200,'חוזרת עם אותו ניקוד');r.players.delete('late');
now=r.end;assert.equal(V(4).miss.length,0);assert.equal(V(5).miss.length,9);now=r.end;assert.equal(V(0).phase,'fintro');G.face(r,'p3',{game:g,n:1},now);assert.equal(P(3).faces,0);
skip('faces');G.face(r,'p3',{game:g,n:2},now);assert.equal(P(3).faces,0,'אי אפשר לדלג');for(let n=1;n<=8;n++){now+=600;G.face(r,'p3',{game:g,n},now)}assert.equal(P(3).faces,7);G.face(r,'p4',{game:g,n:1},now);G.face(r,'p4',{game:g,n:2},now+100);assert.equal(P(4).faces,1,'לא מהר מדי');
skip('intro');G.score(r,'p0',{game:g,score:50,hits:5},now);assert.equal(P(0).score,0,'אין ניקוד לפני ההתחלה');
skip('play');now+=100;G.score(r,'p0',{game:g,score:9999,hits:999},now);assert.ok(P(0).score<=30,'אי אפשר לקפוץ קדימה');now+=19500;const mx=Math.min(5,r.list.filter(d=>d.good).length);
G.score(r,'p1',{game:g,score:mx*10,hits:mx},now);G.score(r,'p2',{game:g-1,score:0,hits:0},now);G.score(r,'p2',{game:g,score:-5,hits:1},now);assert.equal(P(1).score,mx*10);assert.equal(P(2).score,0);G.score(r,'p0',{game:g,score:0,hits:0},now);
skip('tree');assert.equal(MOVES.length,8);G.grow(r,'p8',{game:g,n:2},now);assert.equal(P(8).grow,0);for(const p of['p8','p9'])for(let n=1;n<=8;n++){now+=600;G.grow(r,p,{game:g,n},now)}G.grow(r,'p10',{game:g,n:1},now);
assert.deepEqual([8,9,10].map(i=>V(i).you.score),[150,140,15],'תוספת למי שמשלימה ראשונה');assert.equal(V(8).first.me,true);assert.equal(V(9).first.name,'n8');
skip('final');let v=V(2);assert.equal(v.board.length,10);assert.deepEqual(v.board.slice(0,2).map(p=>[p.rank,p.score]),[[1,220],[2,150]]);assert.ok(!JSON.stringify(v).includes('pid'));assert.ok(!v.duelists);
const was=V(4).you.score;G.start(r,'op',now);assert.equal(P(3).faces,0);assert.equal(P(8).bonus,0);assert.ok(was>0);assert.equal(V(4).you.score,was,'הניקוד מצטבר ממשחק למשחק');assert.ok(r.qs.every(q=>!seen.includes(q.text))&&r.qs.at(-1)===LAST,'משחק חוזר: משפטים אחרים');
// כולן סיימו: לא מחכות לסוף הזמן
const z=G.makeRoom('1',now);G.screen(z,'op');G.join(z,'a',{name:'a',fruit:'x'},now);G.start(z,'op',now);while(z.phase!=='faces'){now=z.end;G.view(z,'a',now)}for(let n=1;n<=7;n++){now+=600;G.face(z,'a',{game:1,n},now)}G.view(z,'a',now);assert.equal(z.end,now+2500);
// מסך הקרנה: ארבעה סבבים, הראשון הגרלה, השני שתי המובילות, ואז הגרלות
{const s=G.makeRoom('s',now);G.screen(s,'scr');for(let i=0;i<9;i++)G.join(s,'k'+i,{name:'k'+i,fruit:'x'},now);assert.equal(s.host,'scr');assert.throws(()=>G.start(s,'k0',now));G.start(s,'scr',now,G.GAMES);
 const step=()=>{now=s.end;for(let i=0;i<9;i++)G.view(s,'k'+i,now-1);return G.view(s,'scr',now)};while(s.phase!=='play')step();now+=19000;const m=Math.min(4,s.list.filter(d=>d.good).length);G.score(s,'k3',{game:1,score:m*10,hits:m},now);G.score(s,'k7',{game:1,score:20,hits:2},now);
 const ups=[];let w;for(let n=1;n<=4;n++){while(s.phase!=='dpick')w=step();assert.equal(w.duel.round,n);assert.equal(w.duel.kind,n===2?'top':'raffle');assert.ok(w.screen&&!w.you);const ids=[...s.duel.ids];if(n!==2)assert.ok(ids.every(x=>!ups.includes(x)),'בהגרלה קודם מי שלא עלתה');else{const t=[...s.players.values()].map(p=>p.score+p.duel);const lo=Math.min(...ids.map(i=>s.players.get(i).score+s.players.get(i).duel));assert.ok(t.filter(x=>x>lo).length<2)}ups.push(...ids);
  w=step();assert.equal(w.phase,'duel');const before=G.view(s,ids[0],now).you.score;G.duel(s,'k0',{game:1,round:n,pts:[90,90]},now);assert.equal(s.duel.pts[0],0);G.duel(s,'scr',{game:1,round:n,pts:[15,10]},now);G.duel(s,'scr',{game:1,round:n,pts:[30,20],end:true},now);assert.equal(G.view(s,ids[0],now).you.score,before+30,'גם לניקוד הכללי');assert.equal(s.end,now+1500);w=step();assert.equal(w.phase,'dres')}
 w=step();assert.equal(w.phase,'final');assert.ok(w.duelists.length>=6&&w.duelists.every((p,i,a)=>!i||p.duel<=a[i-1].duel));}
for(let s=0;s<300;s++)for(let n=1;n<5;n++){const t=D.tasks(s,n);assert.equal(t.length,D.TASKS);assert.ok(t.every((x,i)=>x in D.ACT&&x!==t[i-1]&&(x!=='up'||t[i-1]==='sit')&&(x!=='sit'||t[i+1]==='up')))}
{const B={y:.4,len:.25,w:.12},b=(o={})=>({x:.3,y:.4,w:.12,len:.25,hands:false,...o}),L=D.lineFor(b(),B,0,.9),S={jump:b({y:.33}),sit:b({y:.55}),up:b(),hands:b({hands:true}),line:b({x:.5})};assert.equal(L.dir,1);for(const k of['jump','sit','hands','line'])for(const j in S)assert.equal(D.did(k,S[j],B,L),j===k,k+'/'+j);assert.ok(D.did('up',S.up,B)&&!D.did('up',S.sit,B))}
// בחירת משחק אחד, עצירה, דילוג, איפוס, ותחרויות לבד. רק המפעילה, ורק מהמכשיר שלה
{const s=G.makeRoom('q',now),ph=()=>G.view(s,'a',now).phase;G.screen(s,'op');for(const k of['a','b'])G.join(s,k,{name:k,fruit:'x'},now);const run=()=>{const o=[];while(s.phase!=='final'){o.push(s.phase);now=s.end;for(const k of['a','b'])s.players.get(k).seen=now;G.tick(s,now)}return o};
 for(const[g,o]of[['quiz',['qintro','quiz','qshow']],['faces',['fintro','faces']],['fruit',['intro','play','settle']],['tree',['tintro','tree','tsettle']],['duel',Array(4).fill(['dpick','duel','dres']).flat()]]){G.start(s,'op',now,[g]);assert.deepEqual(run(),o,g)}
 G.start(s,'op',now,['x']);assert.equal(ph(),'final');G.start(s,'op',now,['tree','quiz']);assert.equal(ph(),'qintro','הסדר קבוע');G.skip(s,'op',now);assert.equal(ph(),'quiz');now+=3000;G.answer(s,'a',{game:s.game,i:0,a:s.qs[0].ok},now);for(const f of['stop','skip','wait','reset'])assert.throws(()=>G[f](s,'a',now),f);
 G.stop(s,'op',now);assert.equal(ph(),'final');const sc=G.view(s,'a',now).you.score;assert.ok(sc>=10);G.wait(s,'op',now);assert.equal(ph(),'lobby');assert.equal(G.view(s,'a',now).you.score,sc);G.reset(s,'op',now);assert.equal(G.view(s,'a',now).you.score,0)}
{const st={};globalThis.sessionStorage=globalThis.localStorage={getItem:k=>st[k]??null,setItem:(k,v)=>st[k]=v,removeItem:k=>delete st[k]};const {hosting,restore}=await import('./host.js'),op='o'.repeat(16),a='a'.repeat(16),h=hosting(undefined,'c1');h({pid:op,do:'screen'});h({pid:a,do:'join',name:'א',fruit:'x'},true);
 for(const d of['screen','start','stop','skip','lobby','reset','duel'])assert.throws(()=>h({pid:a,do:d},true),/רק המפעילה/);assert.deepEqual(h({do:'who'},true),{here:true});assert.throws(()=>h({pid:'z'.repeat(16),do:'poll'},true));assert.equal(h({pid:op,do:'poll'}).count,1);assert.equal(h({pid:op,do:'start',plan:['faces']}).phase,'fintro');assert.equal(restore('c1').players.size,1);assert.equal(restore('c2'),null)}
{const N=await import('./net.js');const c=await N.codeOf('רימוני  הגליל');assert.match(c,/^[\w-]{16}$/);assert.equal(await N.codeOf(' רימוני הגליל" '),c);assert.notEqual(await N.codeOf('רימוני הגולן'),c)}
// תנועות העץ: הדמות שמדגימה מפעילה את הזיהוי של התנועה שלה, גם עם רעש וגם ברצף, ועמידה רגילה לא
const sk=(q,ar,t)=>{const w=.11,n=k=>Math.sin(t*.0137*k+k)*.004,X=.5*ar+(q.side||0)*w,Y=.35+((q.down||0)-(q.hop||0))*w,c=Math.cos((q.turn||0)*Math.PI*2),p=Array.from({length:33},()=>({x:.5,y:.5,visibility:.9})),s=(i,x,y)=>p[i]={x:(X+x*w)/ar+n(i),y:Y+y*w+n(i+3),visibility:.9};s(0,0,-.8);s(11,.5*c,0);s(12,-.5*c,0);s(23,.3*c,1.75);s(24,-.3*c,1.75);s(15,q.h[0][0]*c,q.h[0][1]);s(16,q.h[1][0]*c,q.h[1][1]);return p};
const go=(m,kf,c,t0=0,max=9000)=>{const tr=tracker(m,c);for(let t=0;t<max;t+=70)if(tr(pose(sk(kf(t),.6,t0+t),.6),t0+t)>=1)return t;return null},still=()=>({h:[[.6,1.35],[-.6,1.35]]});
{const c={};let t=0;go(MOVES[2],still,c,0,2000);for(const m of MOVES){const k=go(m,m.kf,c,t+=9000);assert.ok(k!==null&&k<6500,m.id+' '+k)}}
{const c={},t=go(MOVES[0],MOVES[0].kf,c);assert.ok(t!==null&&t<7000,'ישיבה נקלטת גם בלי הכנה '+t)}
for(const m of MOVES)if(m.id!=='up'){const c={};go(MOVES[2],still,c,0,2000);assert.equal(go(m,still,c,3000),null,'עמידה: '+m.id)}
{const c={};go(MOVES[2],still,c,0,2000);const cross=(a,b)=>assert.equal(go(MOVES.find(m=>m.id===a),MOVES.find(m=>m.id===b).kf,{...c},3000),null,a+' מול '+b);cross('jump','squat');cross('sit','jump');cross('squat','jump');cross('spin','jump');cross('step','jump');cross('arms','step');cross('step','spin');
 assert.equal(go(MOVES[2],t=>({...still(),hop:.12*Math.max(0,Math.sin(t/200))}),{...c},3000),null,'קפיצה קטנה לא עוברת את הקו')}
// הבעות: כל הבעה מאשרת רק את הפרי שלה
const S={wheat:{pitch:25,roll:0,b:{eyeBlinkLeft:.18,eyeBlinkRight:.17}},barley:{pitch:0,roll:25,b:{}},grape:{pitch:0,roll:0,b:{mouthSmileLeft:.9,mouthSmileRight:.8}},fig:{pitch:0,roll:0,b:{eyeBlinkLeft:.8,eyeBlinkRight:.2}},pomegranate:{pitch:0,roll:0,b:{jawOpen:.8}},olive:{pitch:0,roll:0,b:{eyeBlinkLeft:.8,eyeBlinkRight:.8}},date:{pitch:0,roll:0,b:{},hands:true}};
for(const f of FACES)for(const k in S)assert.equal(matches(f.id,S[k]),f.id===k,f.id+'/'+k);assert.deepEqual(FACES.map(f=>f.id),SPECIES);
for(const f of FACES)if(f.id!=='date')assert.equal(matches(f.id,{pitch:3,roll:3,b:{eyeBlinkLeft:.1,eyeBlinkRight:.12,mouthSmileLeft:.4,mouthSmileRight:.4,jawOpen:.05}},undefined,.75),false,'פנים רגועות: '+f.id);
console.log('כל בדיקות החוקים עברו');
