// בדיקת החוקים: node test.js
import assert from 'node:assert/strict';import * as G from './game.js';import {drops,best,SPECIES,OTHERS,PLAY} from './drops.js';import {FACES,matches} from './faces.js';import {QUIZ,STATEMENTS} from './statements.js';
assert.equal(STATEMENTS.filter(s=>s.ok).length,QUIZ);assert.equal(STATEMENTS.length,QUIZ*2);
for(let s=0;s<300;s++){const d=drops(s);assert.ok(d.length>55&&d.length<100,d.length);assert.ok(d.every((x,i)=>x.lane<3&&x.t+x.dur<=PLAY*1000&&(!i||x.lane!==d[i-1].lane)));assert.ok(best(d)>=150)}
assert.deepEqual(drops(7),drops(7));assert.ok(!OTHERS.some(x=>SPECIES.includes(x)));
let now=1e6;const r=G.makeRoom('123456',now);for(let i=0;i<14;i++)G.join(r,'p'+i,{name:'n'+i,fruit:'תאנה',tok:i?undefined:'abcdefghijklmnop'},now);
assert.throws(()=>G.start(r,'p1',now));G.start(r,'p0',now);const g=r.game;
G.score(r,'p0',{game:g,score:50,hits:5},now);assert.equal(r.players.get('p0').score,0,'אין ניקוד לפני ההתחלה');
now+=9000;assert.equal(G.view(r,'p0',now).phase,'play');
G.score(r,'p0',{game:g,score:9999,hits:999},now);assert.ok(r.players.get('p0').score<=30,'אי אפשר לקפוץ קדימה');
now+=59000;for(let i=0;i<14;i++)G.score(r,'p'+i,{game:g,score:i<2?200:10*i,hits:20},now);G.score(r,'p5',{game:g-1,score:0,hits:0},now);assert.equal(r.players.get('p5').score,50);
G.score(r,'p6',{game:g,score:-5,hits:1},now);assert.equal(r.players.get('p6').score,60);
now+=1000;assert.equal(G.view(r,'p0',now).phase,'settle');G.score(r,'p13',{game:g,score:140,hits:20},now);

now+=2500;assert.equal(G.view(r,'p0',now).phase,'fintro');G.face(r,'p3',{game:g,n:1},now);assert.equal(r.players.get('p3').faces,0);
now+=10000;assert.equal(G.view(r,'p0',now).phase,'faces');G.face(r,'p3',{game:g,n:2},now);assert.equal(r.players.get('p3').faces,0,'אי אפשר לדלג');
for(let n=1;n<=8;n++){now+=600;G.face(r,'p3',{game:g,n},now)}assert.equal(r.players.get('p3').faces,7);G.face(r,'p4',{game:g,n:1},now);G.face(r,'p4',{game:g,n:2},now+100);assert.equal(r.players.get('p4').faces,1,'לא מהר מדי');
for(let i=0;i<14;i++)G.view(r,'p'+i,now);assert.equal(G.view(r,'p0',now).phase,'faces');
now+=90000;assert.equal(G.view(r,'p0',now).phase,'qintro');now=r.end;
const seen=[];for(let i=0;i<QUIZ;i++){let q=G.view(r,'p4',now);assert.equal(q.phase,'quiz');assert.equal(q.q.i,i);assert.ok(!('ok'in q.q)&&!('why'in q.q),'התשובה לא נשלחת מראש');seen.push(q.q.text);const ok=r.qs[i].ok;
  G.answer(r,'p4',{game:g,i,a:!ok},now);G.answer(r,'p4',{game:g,i,a:ok},now);G.answer(r,'p5',{game:g,i,a:!ok},now);G.answer(r,'p6',{game:g,i:i+1,a:ok},now);G.answer(r,'p6',{game:g,i,a:'x'},now);
  now=r.end;q=G.view(r,'p4',now);assert.equal(q.phase,'qshow');assert.equal(q.q.ok,ok);assert.equal(q.you.right,i+1);G.answer(r,'p6',{game:g,i,a:ok},now);now=r.end}
assert.deepEqual([4,5,6].map(i=>r.players.get('p'+i).right),[8,0,0]);assert.equal(r.qs.filter(q=>q.ok).length,4);
const v=G.view(r,'p2',now);assert.equal(v.phase,'final');assert.equal(v.board.length,10);assert.deepEqual(v.board.slice(0,4).map(p=>[p.rank,p.score]),[[1,220],[2,200],[2,200],[4,170]]);
assert.equal(v.you.rank,14);assert.ok(!JSON.stringify(v).includes('pid'));assert.ok(v.board.find(p=>p.id===1).pic);
G.start(r,'p0',now);assert.equal(r.players.get('p3').faces,0);assert.equal(r.players.get('p4').right,0);assert.ok(r.qs.every(q=>!seen.includes(q.text)),'משחק חוזר: משפטים אחרים');
// כולן סיימו: לא מחכות לסוף הזמן
const z=G.makeRoom('1',now);G.join(z,'a',{name:'a',fruit:'x'},now);G.start(z,'a',now);while(z.phase!=='faces'){now=z.end;G.view(z,'a',now)}for(let n=1;n<=7;n++){now+=600;G.face(z,'a',{game:1,n},now)}G.view(z,'a',now);assert.equal(z.end,now+1500);
// הבעות: כל הבעה מאשרת רק את הפרי שלה
const S={wheat:{pitch:25,roll:0,b:{eyeBlinkLeft:.18,eyeBlinkRight:.17}},barley:{pitch:0,roll:25,b:{}},grape:{pitch:0,roll:0,b:{mouthSmileLeft:.9,mouthSmileRight:.8}},fig:{pitch:0,roll:0,b:{eyeBlinkLeft:.8,eyeBlinkRight:.2}},pomegranate:{pitch:0,roll:0,b:{jawOpen:.8}},olive:{pitch:0,roll:0,b:{eyeBlinkLeft:.8,eyeBlinkRight:.8}},date:{pitch:0,roll:0,b:{},hands:true}};
for(const f of FACES)for(const k in S)assert.equal(matches(f.id,S[k]),f.id===k,f.id+'/'+k);
assert.deepEqual(FACES.map(f=>f.id),SPECIES);console.log('כל בדיקות החוקים עברו');

for(const f of FACES)if(f.id!=='date')assert.equal(matches(f.id,{pitch:3,roll:3,b:{eyeBlinkLeft:.1,eyeBlinkRight:.12,mouthSmileLeft:.4,mouthSmileRight:.4,jawOpen:.05}},undefined,.75),false,'פנים רגועות: '+f.id);
for(let s=0;s<100;s++){const d=drops(s),a=d[0].dur,b=d.at(-1).dur;assert.ok(d.every((x,i)=>!i||x.dur<=d[i-1].dur)&&a/b>2&&b>=2000,'מאיץ לקראת הסוף '+a+'/'+b)}
