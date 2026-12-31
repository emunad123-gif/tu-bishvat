// העמוד של המפעילה, שהוא גם מסך ההקרנה: הצטרפות, בחירת משחק, לוח חי, וארבע תחרויות של שתי משתתפות מול המצלמה
import {READY_MS,DUEL,STEPS,DO_PTS,WIN_PTS,tasks,follow} from './duel.js';import {MOVES,pose,tracker,draw as demo,lineAt,loadPoses} from './tree.js';import {loadTwo} from './detector.js';import {qr} from './qr.js';
const TITLES={qintro:'נכון או לא נכון?',quiz:'נכון או לא נכון?',qshow:'כדאי לזכור',fintro:'עושות פרצופים!',faces:'עושות פרצופים!',intro:'תופסות פירות!',play:'תופסות פירות!',settle:'נגמר הזמן!',wintro:'עולות עם הביכורים!',walk:'עולות עם הביכורים!',wsettle:'איזו עלייה!'};
const GAMES=[['quiz','נכון או לא?'],['faces','עושות פרצופים'],['fruit','תופסות פירות'],['walk','עולות עם הביכורים']];
export function makeScreen({$,put,face,video,act,runner,STEPS:WAY,blocked,podium,contests,leave,left,now,again,info}){
  let duels=false,ui={},D={},two=null,loading=false;
  const code=url=>{const m=qr(url),q=4,n=m.length+2*q,c=$('canvas',{width:n*10,height:n*10,class:'qr',role:'img','aria-label':'ברקוד להצטרפות'}),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n*10,n*10);g.fillStyle='#1c1e1a';m.forEach((r,y)=>r.forEach((v,x)=>v&&g.fillRect((x+q)*10,(y+q)*10,10,10)));return c};
  const prep=()=>{if(two||loading)return;loading=true;loadTwo().then(d=>two=d,e=>{console.warn(String(e));loading=false})};
  const row=p=>$('li',{},$('b',{},p.rank),face(p),$('span',{class:'n'},p.name,$('small',{},p.fruit)),$('b',{},p.score));
  const who=(p,x)=>$('div',{class:'who'},face(p,'pod'),$('b',{},p.name),x);
  const KIND=d=>d.kind==='top'?'שתי המובילות!':'ההגרלה בחרה:';
  const DUELS=['dpick','duel','dres'],cam=S=>DUELS.includes(S.phase)||(duels&&S.phase!=='final'),go=(o,b)=>{if(b)b.disabled=true;return act(o).catch(()=>{}).then(()=>{if(b?.isConnected)b.disabled=false})};
  const btn=(t,o,c)=>$('button',{class:c,onclick:e=>go(o,e.currentTarget)},t);
  // בחירת המשחקים, לוח הניקוד והאיפוס
  function panel(S,camErr){
    const {group,url,home}=info(),lob=S.phase==='lobby',none=!S.count,play=(t,plan,c)=>$('button',{class:c,disabled:none||(plan[0]==='duel'&&S.count<2),onclick:e=>go({do:'start',plan},e.currentTarget)},t);
    const share=async e=>{const b=e.currentTarget,t=`משחקות "מאמץ נושא פרי"! נכנסות לקישור, ושם הקבוצה: ${group}`;try{if(navigator.share)await navigator.share({text:t,url});else{await navigator.clipboard.writeText(t+'\n'+url);b.textContent='הקישור הועתק'}}catch{}};
    const box=$('input',{type:'checkbox',checked:duels,onchange:e=>{duels=e.currentTarget.checked;again()}});
    put($('div',{class:'card d c'},$('h1',{},lob?`הקבוצה: ${group}`:'לוח המנצחות')),
      lob?$('div',{class:'two join'},$('div',{class:'c'},code(url),$('button',{class:'alt',onclick:share},'שליחת הקישור לשחקניות')),
        $('div',{},$('p',{},'סורקות את הברקוד, או נכנסות לכתובת ',$('b',{dir:'ltr'},home.replace(/^https?:\/\/|\/$/g,'')),' וכותבות את שם הקבוצה.'),$('h2',{},`הצטרפו: ${S.count}`),$('div',{class:'crowd'},S.board.map(p=>$('div',{},face(p),$('b',{},p.name),$('span',{class:'sm'},p.fruit))))))
        :[podium(S),contests(S)],
      $('div',{class:'ctl'},$('h2',{},none?'מחכות לשחקניות…':'מה משחקות?'),play('כל המשחקים ברצף',['quiz','faces','fruit','walk',duels&&'duel'].filter(Boolean)),
        $('div',{class:'pick'},GAMES.map(([id,t])=>play(t,[id],'alt')),duels&&play('תחרויות מול המסך',['duel'],'alt')),
        $('label',{class:'chk'},box,$('span',{},'יש מקרן ומצלמה במחשב: להוסיף 4 תחרויות תנועה בין שתי משתתפות מול המסך')),
        duels&&lob&&(camErr?blocked():$('div',{class:'check'},video,$('p',{},'כדאי לכוון את המצלמה כך שרואים שתי משתתפות עומדות, מהראש ועד הברכיים לפחות.'))),
        $('div',{class:'pick'},lob?btn('הצגת לוח הניקוד',{do:'stop'},'alt'):btn('חזרה לחדר ההמתנה',{do:'lobby'},'alt'),btn('איפוס הניקוד',{do:'reset'},'alt'),document.fullscreenEnabled&&$('button',{class:'alt',onclick:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})},'מסך מלא')),
        $('p',{class:'sm c'},'הניקוד מצטבר ממשחק למשחק, עד שמאפסות. העמוד הזה צריך להישאר פתוח עד הסוף.'),$('button',{class:'link',onclick:()=>confirm('לסגור את הקבוצה? המשחק ייסגר אצל כולן.')&&leave()},'סגירת הקבוצה')))}
  // שליטה באמצע משחק
  const ctl=()=>$('div',{class:'pick mid3'},btn('לשלב הבא',{do:'skip'},'alt'),btn('סיום והצגת הניקוד',{do:'stop'},'alt'));
  function render(S,camErr){draw(S,camErr);if(S.phase!=='lobby'&&S.phase!=='final')document.getElementById('app').append(ctl())}
  function draw(S,camErr){
    ui={};const p=S.phase;if(cam(S))prep();
    if(p==='lobby'||p==='final'){panel(S,camErr);return}
    if(p==='dpick'){const d=S.duel;put($('div',{class:'card d c'},$('h1',{},`תחרות ${d.round} מתוך ${d.of}: ${KIND(d)}`)),$('div',{class:'two mid2'},d.two.map(x=>who(x))),$('div',{class:'stage duel'},camErr?blocked():video,$('i',{class:'half'})),$('p',{class:'card c big'},'ניגשות למסך ועומדות זו לצד זו, כל אחת בחצי שלה. מחקות את התנועות, ומי שמצמיחה את העץ שלה ראשונה מנצחת! ',ui.n=$('b',{})));return}
    if(p==='duel'){loadPoses();const id=S.game+'/'+S.duel.round;if(D.id!==id)D={id,list:tasks(S.seed,S.duel.round),go:false,over:false,win:-1,pts:[...S.duel.pts],w:[0,1].map(()=>({n:0,k:0,c:{},tr:null,at:0,seen:0}))};
      put($('div',{class:'split'},S.duel.two.map((x,i)=>{const u=(ui.w??=[])[i]={};return $('section',{},$('div',{class:'top'},face(x),$('b',{class:'big n'},x.name),u.p=$('span',{class:'score'})),u.a=$('div',{class:'card d c'}),
        $('div',{class:'stage growth lane'},u.v=$('canvas',{class:'cam',width:480,height:640}),u.d=$('canvas',{class:'guide',width:300,height:440}),u.t=$('div',{class:'soil'}),u.f=$('p',{class:'lost',hidden:true},`לא רואים את ${x.name}. לעמוד בחצי שלך`)),$('div',{class:'hold'},u.h=$('i')))})),camErr&&blocked(),$('div',{class:'bar'},ui.b=$('i')));D.w.forEach((w,i)=>show(i));return}
    if(p==='dres'){const d=S.duel,[a,b]=d.pts;put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{class:'huge'},a===b?'תיקו!':`${d.two[a>b?0:1].name} ניצחה!`)),$('div',{class:'two mid2'},d.two.map((x,i)=>who(x,$('span',{class:'score huge'},d.pts[i])))),$('p',{class:'c big'},'הנקודות נוספו גם לניקוד הכללי'),$('div',{class:'sp1'}));return}
    if(p==='walk'||p==='wsettle'){put($('div',{class:'top'},$('h1',{class:'huge'},TITLES[p]),p==='walk'&&(ui.t=$('span',{class:'timer'}))),$('p',{class:'big'},S.first?`${S.first.name} הגיעה ראשונה לירושלים!`:'מי תגיע ראשונה לירושלים?'),
      $('div',{class:'ways'},$('img',{src:'img/jerusalem.png',alt:'ירושלים'}),$('div',{},S.board.map(x=>$('div',{class:'way'},$('b',{},x.name),$('span',{},$('i',{style:`width:${x.walk/WAY*100}%`})),$('b',{},x.score))))));return}
    put($('div',{class:'top'},$('h1',{class:'huge'},TITLES[p]||''),ui.t=$('span',{class:'timer'})),$('p',{class:'big'},'משחקות עכשיו בטלפונים. הלוח מתעדכן כל הזמן:'),$('ol',{class:'board wide2'},S.board.map(row)))}
  function step(S){const l=left(),s=Math.ceil(l/1000);if(ui.t)ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(ui.n)ui.n.textContent=s}
  // לולאת התחרות: כל אחת מתקדמת בקצב שלה
  // העץ של כל משתתפת בתחרות: זרע, שתיל ואז עץ, גבוה יותר אחרי כל תנועה
  const treeOf=n=>{const e=$('img',{class:'plant',src:`img/grow-${n<2?'seed':n<4?'sapling':'tree'}.png`,alt:`${n} מתוך ${STEPS}`});e.style.height=[36,52,60,72,80,90,100][n]+'%';return e};
  function show(i){const w=D.w[i],u=ui.w?.[i];if(!u)return;const m=D.go&&D.list[w.n];u.a.replaceChildren($('h1',{},w.n>=STEPS?'העץ שלם!':D.over?'כל הכבוד!':m?m.act:'מתכוננות…'),$('p',{},w.n>=STEPS?'ניצחת!':D.over?'העץ שלך כמעט שלם':m?m.tip:'לעמוד ישר, כך שרואים את כל הגוף'));u.t.replaceChildren(treeOf(w.n));u.p.textContent=D.pts[i]}
  function watch(S){
    if(S.phase!=='duel'||!ui.w||!ui.w[0].v.isConnected)return;const t=now(),el=DUEL*1000-left(),vw=video.videoWidth,vh=video.videoHeight,ar=vw/vh||1;ui.b.style.width=Math.max(0,left()/DUEL/10)+'%';
    const send=end=>act({do:'duel',game:S.game,round:S.duel.round,pts:D.pts,end}).catch(()=>{});
    let bs=[];if(two&&vw&&!D.over)try{bs=two(video).map(p=>pose(p,ar)).sort((a,b)=>b.len-a.len).slice(0,2).sort((a,b)=>a.x-b.x)}catch(e){console.warn(String(e))}
    // המשתתפת הראשונה בחצי הימני של המסך. התמונה הפוכה כמו במראה, ולכן זה החצי השמאלי של הצילום
    const b=bs.length===2?bs:bs.length?(bs[0].x<ar/2?[bs[0],null]:[null,bs[0]]):[null,null];
    if(!D.go&&two&&vw&&el>=READY_MS){D.go=true;for(const i of[0,1]){D.w[i].at=t;D.w[i].tr=null;show(i)}}
    for(const i of[0,1]){const w=D.w[i],u=ui.w[i],q=b[i],lo=i?ar/2:0,hi=i?ar:ar/2,m=D.go&&!D.over?D.list[w.n]:null;
      if(q){w.seen=t;w.tr??=m?follow(m,w.c,lo,hi):tracker(MOVES[2],w.c);const k=w.tr(q,t,t-w.at>8000?.65:1);if(w.nose==null)w.nose=q.nose;else if(Math.abs(q.y-w.c.stand)<.06*w.c.len)w.nose+=(q.nose-w.nose)*.2;
        if(m&&t-w.at>400){w.k=k;if(k>=1){w.n++;w.k=0;w.at=t;w.tr=null;D.pts[i]+=DO_PTS;const y=$('div',{class:'yes'},'+'+DO_PTS);u.t.parentNode.append(y);setTimeout(()=>y.remove(),700);
          if(w.n>=STEPS){D.over=true;D.pts[i]+=WIN_PTS;show(1-i)}show(i);send(D.over)}}}
      u.f.hidden=!!q||D.over||!two||t-w.seen<900;u.h.style.width=w.k*100+'%';
      // חצי הצילום שלה, הפוך כמו במראה, עם הקו לקפיצה או הקו לחצייה
      const g=u.v.getContext('2d'),W=480,H=640;if(vw){const z=Math.max(W/(vw/2),H/vh),sw=W/z,sh=H/z,sx=(i?vw/2:0)+(vw/2-sw)/2,sy=vh-sh;g.setTransform(-1,0,0,1,W,0);g.drawImage(video,sx,sy,sw,sh,0,0,W,H);g.fillStyle='#8e2032';g.strokeStyle='#fff';g.lineWidth=2;
        if(m?.line&&w.c.len&&w.nose!=null){const y=Math.max(8,(lineAt(w.c,w.nose)*vh-sy)*z);g.fillRect(0,y-6,W,12);g.strokeRect(-4,y-6,W+8,12)}
        const L=m?.id==='line'&&w.tr?.line;if(L){const x=(L.x/ar*vw-sx)*z;g.fillRect(x-7,0,14,H);g.strokeRect(x-7,-4,14,H+8)}g.setTransform(1,0,0,1,0,0)}
      if(m)demo(u.d.getContext('2d'),300,440,m.id==='line'&&w.tr?.line?.dir>0?{...m,kf:x=>{const k=m.kf(x);return{...k,side:-k.side}}}:m,t-w.at);u.d.hidden=!m}}
  return{render,step,watch,cam}}
