// העמוד של המפעילה, שהוא גם מסך ההקרנה: הצטרפות, בחירת משחק, לוח חי, וארבע תחרויות של שתי משתתפות מול המצלמה
import {ACT,TASK_MS,READY_MS,DUEL,DO_PTS,FIRST_PTS,tasks,body,did,lineFor} from './duel.js';import {loadTwo} from './detector.js';import {qr} from './qr.js';
const TITLES={qintro:'נכון או לא נכון?',quiz:'נכון או לא נכון?',qshow:'כדאי לזכור',fintro:'עושות פרצופים!',faces:'עושות פרצופים!',intro:'תופסות פירות!',play:'תופסות פירות!',settle:'נגמר הזמן!',tintro:'עוזרות לעץ לצמוח!',tree:'עוזרות לעץ לצמוח!',tsettle:'איזה עץ!'};
const GAMES=[['quiz','נכון או לא?'],['faces','עושות פרצופים'],['fruit','תופסות פירות'],['tree','מצמיחות עץ']];
export function makeScreen({$,put,face,video,act,blocked,podium,contests,leave,left,now,again,info}){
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
      $('div',{class:'ctl'},$('h2',{},none?'מחכות לשחקניות…':'מה משחקות?'),play('כל המשחקים ברצף',['quiz','faces','fruit','tree',duels&&'duel'].filter(Boolean)),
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
    if(p==='dpick'){const d=S.duel;put($('div',{class:'card d c'},$('h1',{},`תחרות ${d.round} מתוך ${d.of}: ${KIND(d)}`)),$('div',{class:'two mid2'},d.two.map(x=>who(x))),$('div',{class:'stage duel'},camErr?blocked():video,$('i',{class:'half'})),$('p',{class:'card c big'},'ניגשות למסך ועומדות זו לצד זו, כל אחת בצד שלה. ',ui.n=$('b',{})));return}
    if(p==='duel'){if(D.id!==S.game+'/'+S.duel.round)D={id:S.game+'/'+S.duel.round,list:tasks(S.seed,S.duel.round),k:-1,at:0,base:[],line:[],ok:[0,0],sat:[0,0],pts:[...S.duel.pts],last:[]};
      put($('div',{class:'top vs'},S.duel.two.map((x,i)=>$('div',{class:'row'},face(x),$('b',{},x.name),(ui.p??=[])[i]=$('span',{class:'score'})))),$('div',{class:'card d c'},ui.a=$('h1',{class:'huge'},'מתכוננות…')),ui.g=$('div',{class:'stage duel'},camErr?blocked():video,$('i',{class:'half'}),ui.l=[0,1].map(()=>$('i',{class:'line',hidden:true})),ui.v=[0,1].map(i=>$('b',{class:'done s'+i,hidden:true},'✓'))),$('div',{class:'bar'},ui.b=$('i')));return}
    if(p==='dres'){const d=S.duel,[a,b]=d.pts;put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{class:'huge'},a===b?'תיקו!':`${d.two[a>b?0:1].name} ניצחה!`)),$('div',{class:'two mid2'},d.two.map((x,i)=>who(x,$('span',{class:'score huge'},d.pts[i])))),$('p',{class:'c big'},'הנקודות נוספו גם לניקוד הכללי'),$('div',{class:'sp1'}));return}
    put($('div',{class:'top'},$('h1',{class:'huge'},TITLES[p]||''),ui.t=$('span',{class:'timer'})),$('p',{class:'big'},'משחקות עכשיו בטלפונים. הלוח מתעדכן כל הזמן:'),$('ol',{class:'board wide2'},S.board.map(row)))}
  function step(S){const l=left(),s=Math.ceil(l/1000);if(ui.t)ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(ui.n)ui.n.textContent=s}
  // לולאת התחרות
  function watch(S){
    if(S.phase!=='duel'||!ui.g?.isConnected||!two||!video.videoWidth||D.over)return;const t=now(),ar=video.videoWidth/video.videoHeight,el=DUEL*1000-left();
    let bs=[];try{bs=two(video).map(p=>body(p,ar)).filter(b=>b.w>.03).sort((a,b)=>b.w-a.w).slice(0,2).sort((a,b)=>a.x-b.x)}catch(e){console.warn(String(e))}
    // המשתתפת הראשונה בצד ימין של המסך. התמונה הפוכה כמו במראה, ולכן זה הצד השמאלי של הצילום
    const b=bs.length===2?bs:bs.length?(bs[0].x<ar/2?[bs[0],null]:[null,bs[0]]):[null,null],send=end=>act({do:'duel',game:S.game,round:S.duel.round,pts:D.pts,end}).catch(()=>{});
    for(const i of[0,1])if(b[i]){D.last[i]=b[i];if(!D.base[i]||(D.k<0))D.base[i]={...b[i]}}
    const start=k=>{D.k=k;D.at=t;D.ok=[0,0];D.next=0;const w=D.list[k];for(const i of[0,1]){const c=b[i],B=D.base[i];if(c&&B&&w!=='up'&&Math.abs(c.y-B.y)<B.len*.25)D.base[i]={...c};D.line[i]=w==='line'&&c?lineFor(c,D.base[i],i?ar/2:0,i?ar:ar/2):null}ui.a.textContent=ACT[w]};
    if(D.k<0){if(el>=READY_MS)start(0)}
    else if(D.next){if(t>=D.next){if(D.k+1<D.list.length)start(D.k+1);else{D.over=true;ui.a.textContent='כל הכבוד!';send(true)}}}
    else{const w=D.list[D.k],hit=[0,1].filter(i=>{if(D.ok[i]||!b[i]||!D.base[i]||(w==='line'&&!(D.line[i]??=lineFor(b[i],D.base[i],i?ar/2:0,i?ar:ar/2)))||(w==='up'&&!D.sat[i]))return false;return t-D.at>250&&did(w,b[i],D.base[i],D.line[i])}),first=!D.ok[0]&&!D.ok[1];
      for(const i of hit){D.ok[i]=1;D.sat[i]=w==='sit'?1:0;D.pts[i]+=DO_PTS+(first?FIRST_PTS:0)}if(hit.length)send(false);
      if(D.ok[0]&&D.ok[1]||t-D.at>TASK_MS)D.next=t+700}
    ui.p.forEach((e,i)=>e.textContent=D.pts[i]);ui.v.forEach((e,i)=>e.hidden=!(D.k>=0&&D.ok[i]));ui.b.style.width=D.k<0||D.next?'100%':Math.max(0,100-(t-D.at)/TASK_MS*100)+'%';
    const W=ui.g.clientWidth,H=ui.g.clientHeight,vw=video.videoWidth,vh=video.videoHeight,q=Math.max(W/vw,H/vh);ui.l.forEach((e,i)=>{const L=D.k>=0&&D.list[D.k]==='line'&&!D.ok[i]&&D.line[i];e.hidden=!L;if(L)e.style.left=W/2+(.5-L.x/ar)*vw*q+'px'})}
  return{render,step,watch,cam,peek:()=>D}}
