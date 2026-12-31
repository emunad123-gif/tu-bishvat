import {drops,GOOD,BAD,PLAY,LANES} from './drops.js';import {FACES,FACE_PTS,FACE_TIME,matches} from './faces.js';import {load,motion} from './detector.js';
import {join as connect,token,plain,codeOf} from './net.js';import {hosting,restore,forget} from './host.js';import {ASK,Q_PTS,FAST_PTS} from './statements.js';import {makeScreen} from './screen.js';import {TREE,MOVES,STEP_PTS,BONUS,tracker,pose,draw,lineAt,loadPoses} from './tree.js';
const HE={wheat:'חיטה',barley:'שעורה',grape:'גפן',fig:'תאנה',pomegranate:'רימון',olive:'זית',date:'תמר',apple:'תפוח',orange:'תפוז',carob:'חרוב',banana:'בננה',lemon:'לימון',strawberry:'תות',pear:'אגס',watermelon:'אבטיח',pineapple:'אננס',cherry:'דובדבן',kiwi:'קיווי'};
const ICON={...Object.fromEntries(Object.entries(HE).map(([k,v])=>[v,k])),ענבים:'grape'};
const SPECIES=['wheat','barley','grape','fig','pomegranate','olive','date'];
const $=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a){const v=a[x];if(v==null||v===false)continue;x.startsWith('on')?e.addEventListener(x.slice(2),v):x==='class'?e.className=v:e.setAttribute(x,v===true?'':v)}e.append(...k.flat(9).filter(x=>x!=null&&x!==false&&x!==''));return e};
const app=document.getElementById('app'),put=(...k)=>app.replaceChildren(...k.flat(9).filter(x=>x!=null&&x!==false&&x!==''));
const get=k=>{try{return sessionStorage.getItem(k)}catch{return null}},keep=(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}};
// שני קישורים: העמוד הראשי לשחקניות, ו-manage.html למפעילה
const OP=document.documentElement.dataset.role==='op',HOME=new URL('./',location.href).href;let net=null,isHost=false;
let pid=get('pid');if(!pid){pid=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');keep('pid',pid)}
// מי שיצאה בטעות: הטלפון זוכר את המשחק האחרון לשעתיים, ומציע לחזור אליו עם אותו שם ואותו ניקוד
const LAST='last',remember=()=>{if(!OP)try{localStorage.setItem(LAST,JSON.stringify({code,group,pid,name,fruit,at:Date.now()}))}catch{}},forgetLast=()=>{try{localStorage.removeItem(LAST)}catch{}};
const recall=()=>{try{const l=JSON.parse(localStorage.getItem(LAST));return l?.group&&Date.now()-l.at<72e5&&/^[\w-]{16}$/.test(l.code)?l:null}catch{return null}};
let code=get('code'),group=get('group')||'',name=get('name')||'',fruit=get('fruit')||'',pic,S=null,endAt=0,key='',ui={},R=null,seq=0,shown=0;
const now=()=>performance.now(),img=(i,c)=>$('img',{src:`img/${i}.png`,alt:HE[i]||'',class:c,draggable:'false'});

async function act(o){
  const n=++seq,j=await net.call({pid,...o},['face','answer','grow'].includes(o.do)?3:o.do==='join'?2:1);
  if(n>shown){shown=n;S=j;endAt=j.left==null?0:now()+j.left;render()}return j}
// פתיחת הקשר: המכשיר של המפעילה מנהל את המשחק, וכל השאר מתחברות אליו לפי שם הקבוצה
async function link(host,room){net?.close();isHost=host;net=await connect({secret:code,host:host?hosting(room||undefined,code):null,onpic:(k,u)=>document.querySelectorAll(`[data-tok="${k}"]`).forEach(e=>{e.src=u})});keep('code',code);keep('group',group);history.replaceState(null,'',tag());history.pushState(null,'',tag());awake()}
const tag=()=>'#g='+encodeURIComponent(group),online=async()=>{for(let i=0;i<40&&!net.online();i++)await new Promise(r=>setTimeout(r,200));if(!net.online())throw Error()},NONET='אין חיבור. כדאי לבדוק את האינטרנט ולנסות שוב.';
// כפתור "אחורה" באמצע משחק לא מוציא ממנו
addEventListener('popstate',()=>{if(net&&S&&S.phase!=='final')history.pushState(null,'',tag())});
const awake=()=>navigator.wakeLock?.request('screen').catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&net)awake()});
function leave(msg){net?.close();net=null;isHost=false;if(OP)forget();else forgetLast();code=null;keep('code',null);history.replaceState(null,'',location.pathname);home(msg)}
const BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

// סלפי: מוקטן לריבוע קטן בטלפון, ורק אז נשלח
async function shrink(file){
  const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const c=$('canvas',{width:160,height:160}),s=Math.min(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,160,160);return c.toDataURL('image/jpeg',.75)}finally{URL.revokeObjectURL(u)}}
function face(p,c=''){return $('span',{class:'face '+c},p.pic?$('img',{src:net?.pic(p.pic)||BLANK,'data-tok':p.pic,alt:''}):ICON[p.fruit]?img(ICON[p.fruit]):$('b',{},[...p.name][0]))}

function invite(){try{return plain(decodeURIComponent((/^#g=(.+)$/.exec(location.hash)||[])[1]||''))?decodeURIComponent(location.hash.slice(3)).slice(0,30):''}catch{return''}}
const cover=()=>$('img',{class:'cover',src:'img/cover.jpg',alt:'מחנה משותף. מאמץ נושא פרי, ט"ו בשבט'});
const undo=()=>{net?.close();net=null;S=null;code=null;keep('code',null)};
// העמוד של המפעילה: פותחת קבוצה בשם שהיא בוחרת
function opHome(msg=''){
  const g=$('input',{id:'g',maxlength:30,autocomplete:'off'}),err=$('p',{class:'err c',role:'alert'},msg);g.value=group||invite();let busy=false;
  const go=async()=>{if(busy)return;const v=g.value.replace(/\s+/g,' ').trim();if(plain(v).length<3){err.textContent='שם הקבוצה צריך להיות באורך 3 אותיות לפחות';g.focus();return}
    busy=true;err.textContent='פותחות את הקבוצה…';group=v;
    try{code=await codeOf(v);const room=restore(code);
      // אותו שם כבר פתוח במכשיר אחר?
      if(!room){net=await connect({secret:code});await online();let used=false;try{used=!!(await net.call({do:'who'},1,2500))?.here}catch{}net.close();if(used)throw Object.assign(Error('יש כבר קבוצה פתוחה בשם הזה. לבחור שם אחר.'),{known:true})}
      await link(true,room);await online();await act({do:'screen'});scrollTo(0,0)}
    catch(e){undo();history.replaceState(null,'',location.pathname);err.textContent=e.known?e.message:NONET}busy=false};
  put(cover(),$('div',{class:'card d c'},$('h1',{},'העמוד של המפעילה')),$('label',{for:'g'},'שם הקבוצה'),g,$('p',{class:'sm'},'בוחרות שם מיוחד, למשל "רימוני הגליל", ואומרות אותו לשחקניות. מי שיודעת את השם יכולה להצטרף.'),err,$('button',{onclick:go},'פתיחת הקבוצה'),
    $('p',{class:'sm c'},'המשחק מתנהל מהמכשיר הזה, ולכן העמוד צריך להישאר פתוח עד הסוף. יש מקרן? פותחים את העמוד במחשב שמחובר אליו.'))}
function home(msg=''){
  S=null;app.classList.remove('wide');camOff();R=null;key='home';if(OP)return opHome(msg);const pre=invite(),old=recall(),back=old&&(!pre||plain(pre)===plain(old.group))?old:null;let shot=pic;
  const g=$('input',{id:'g',maxlength:30,autocomplete:'off'}),n=$('input',{id:'n',maxlength:18,autocomplete:'off'}),f=$('input',{id:'f',maxlength:20,autocomplete:'off',placeholder:'כל פרי שעולה לך'}),err=$('p',{class:'err c',role:'alert'},msg);
  g.value=pre||group;n.value=name;f.value=fruit;
  const file=$('input',{type:'file',accept:'image/*',capture:'user',hidden:true}),prev=$('span',{class:'face big'}),lab=$('button',{type:'button',class:'alt',onclick:()=>file.click()}),del=$('button',{type:'button',class:'alt x',onclick:()=>{shot=null;file.value='';draw()}},'הסרה');
  const draw=()=>{prev.replaceChildren(shot?$('img',{src:shot,alt:'הסלפי שלך'}):'☺');lab.textContent=shot?'צילום מחדש':'צילום סלפי';del.hidden=!shot};draw();
  file.addEventListener('change',async()=>{if(!file.files[0])return;try{shot=await shrink(file.files[0]);err.textContent=''}catch{err.textContent='התמונה לא נקלטה. אפשר לנסות שוב או להמשיך בלי.'}draw()});
  let busy=false;const go=async()=>{if(busy)return;const v=g.value.replace(/\s+/g,' ').trim();name=n.value.trim();fruit=f.value.trim();
    if(!plain(v)){err.textContent='צריך לכתוב את שם הקבוצה';g.focus();return}if(!name){err.textContent='צריך לכתוב שם';n.focus();return}if(!fruit){err.textContent='איזה פרי היית רוצה להיות?';f.focus();return}
    busy=true;group=v;keep('name',name);keep('fruit',fruit);pic=shot;err.textContent='מתחברות…';
    try{code=await codeOf(v);await link(false);await online();const tok=shot?await net.share(Uint8Array.from(atob(shot.split(',')[1]),x=>x.charCodeAt(0))):null;await act({do:'join',name,fruit,tok});remember();scrollTo(0,0)}
    catch(e){const on=net?.online();undo();err.textContent=e.known?e.message:on?'לא מצאנו קבוצה פתוחה בשם הזה. לבדוק עם המפעילה את השם המדויק, ולנסות שוב.':NONET}busy=false};
  put(cover(),back&&$('div',{class:'card g c'},$('p',{},$('b',{},'יצאת באמצע משחק?')),$('button',{onclick:()=>{pid=back.pid;keep('pid',pid);code=back.code;group=back.group;name=back.name;fruit=back.fruit;keep('name',name);keep('fruit',fruit);resumeGame()}},`חזרה למשחק בתור ${back.name}`)),
    $('label',{for:'g'},'שם הקבוצה'),g,$('p',{class:'sm'},'השם שהמפעילה אמרה לכן.'),$('label',{for:'n'},'השם שלך'),n,$('label',{for:'f'},'איזה פרי הייתי רוצה להיות?'),f,
    $('label',{},'סלפי (לא חובה)'),$('div',{class:'selfie'},prev,lab,del,file),$('p',{class:'sm'},'הסלפי יופיע אצל כל מי שבמשחק הזה, ויימחק תוך שעה.'),err,$('button',{onclick:go},'הצטרפות למשחק'),$('p',{class:'sm c'},$('a',{href:'manage.html'},'מפעילה את המשחק? לכאן')))}

// כל המשחק מתנהל מול המצלמה, ולכן היא פועלת כבר בחדר ההמתנה, שם גם בודקים שהיא רואה את הידיים
const SEEN='רואים את היד שלך. הכול מוכן!';let seen=false;
const camPhase=()=>!!S&&(S.screen?scr.cam(S):S.phase!=='final'&&!['dpick','duel','dres'].includes(S.phase)),live=()=>!!stream?.active&&video.videoWidth>0;
const blocked=()=>$('div',{class:'card g c'},$('p',{},$('b',{},'המשחק צריך מצלמה, והיא לא פועלת.')),$('p',{class:'sm'},'לאשר לדפדפן להשתמש במצלמה, ואז ללחוץ כאן. אם לא מופיעה בקשה: לפתוח את הקישור ב-Chrome או ב-Safari.'),$('button',{onclick:()=>{camErr=false;camera()}},'הפעלת המצלמה'));
const resume=()=>{if(stream)setTimeout(()=>video.play().catch(()=>{}))};
function lobby(){
  setTimeout(prep,300);camera();
  put($('div',{class:'card d c'},$('h1',{},group)),$('h2',{},`הצטרפו: ${S.count}`),$('div',{class:'crowd'},S.board.map(p=>$('div',{},face(p),$('b',{},p.name),$('span',{class:'sm'},p.fruit)))),$('div',{class:'sp1'}),camErr?blocked():$('div',{class:'check'},video,ui.c=$('b',{'aria-live':'polite'},seen?SEEN:'מפעילות את המצלמה…')),
    $('p',{class:'card g c'},'עוד רגע מתחילות. המפעילה תפתח את המשחק.'));resume()}
function intro(){prep();camera();put($('div',{class:'card d c'},$('h1',{},'תופסות בידיים רק את שבעת המינים!')),$('div',{class:'seven'},SPECIES.map(s=>$('figure',{},img(s),HE[s]))),
  camErr?blocked():$('div',{class:'card c'},$('p',{},'משעינות את הטלפון, כך שרואים אתכן מהמותן ומעלה. הקצב הולך ועולה! תופסות באוויר כל פרי משבעת המינים, ומתחמקות מהשאר.'),$('p',{},$('b',{},`נכון: ${GOOD} נקודות · טעות: מורידה ${BAD}`))),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c','aria-live':'polite'}))}

// המשחק עצמו
const mo=motion();
function play(){
  if(!R||R.game!==S.game)R={game:S.game,palms:[],seenAt:0,list:drops(S.seed),i:0,live:new Set(),base:S.you.score-S.you.fruits,score:S.you.fruits,hits:S.you.hits,t0:0};
  R.t0=endAt-PLAY*1000;R.live.clear();
  const t=now()-R.t0;while(R.i<R.list.length&&R.list[R.i].t+1500<t)R.i++;
  prep();camera();mo.reset();ui.sky=$('div',{class:'sky air'},video,ui.w=$('div',{class:'wait c'},camErr&&blocked()),ui.p=[0,1].map(()=>$('i',{class:'palm',hidden:true})));resume();put($('div',{class:'top'},ui.s=$('span',{class:'score'},String(R.base+R.score)),$('b',{},'רק משבעת המינים'),ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i')),ui.sky,ui.m=$('p',{class:'rank c sm'}))}
function tap(d,e){
  if(d.hit)return;d.hit=true;const g=d.good;if(g){R.score+=GOOD;R.hits++}else R.score=Math.max(0,R.score-BAD);
  ui.s.textContent=R.base+R.score;if(!g){const k=ui.sky;k.classList.remove('shake');void k.offsetWidth;k.classList.add('shake')}const p=$('span',{class:'pop '+(g?'ok':'no'),dir:'ltr'},(g?'+'+GOOD:'−'+BAD)),q=$('span',{class:'pop2 '+(g?'ok':'no')},HE[d.item]+(g?'!':' לא משבעת המינים'));
  p.style.left=q.style.left=Math.min(ui.sky.clientWidth-70,Math.max(70,e.offsetLeft+e.offsetWidth/2))+'px';p.style.top=d.y+'px';q.style.top=d.y+34+'px';ui.sky.append(p,q);setTimeout(()=>{p.remove();q.remove()},750);e.remove();navigator.vibrate?.(g?15:[40,40,40])}
function step(){
  requestAnimationFrame(step);if(!S)return;if(S.screen)return scr.step(S);const left=Math.max(0,endAt-now());
  if(S.phase==='faces'&&ui.t){const s=Math.ceil(left/1000);ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');ui.b.style.width=left/FACE_TIME/10+'%'}
  if(S.phase==='quiz'&&ui.t&&!Q.busy){const l=Math.max(0,ASK*1000-(now()-Q.at));ui.t.textContent=Math.ceil(l/1000);ui.b.style.width=l/ASK/10+'%'}
  if(S.phase==='tree'&&ui.t){const s=Math.ceil(left/1000);ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');ui.b.style.width=left/TREE/10+'%';if(ui.d)draw(ui.d.getContext('2d'),520,760,MOVES[T.n],now())}
  if(['intro','fintro','qintro','tintro'].includes(S.phase)&&ui.n){const n=Math.ceil(left/1000),x=n>5?'עוד רגע…':String(n||'');if(ui.n.textContent!==x)ui.n.textContent=x}
  if(S.phase!=='play'||!R||!ui.sky?.isConnected)return;
  const t=now()-R.t0,H=ui.sky.clientHeight,W=ui.sky.clientWidth,L=LANES,sz=Math.min(112,W/L);R.sz=sz;
  if(ui.w){const x=live()?'':'מפעילות את המצלמה…';if(!camErr&&ui.w.textContent!==x)ui.w.textContent=x}
  const s=Math.ceil(left/1000);ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');ui.b.style.width=left/PLAY/10+'%';
  const g=Math.floor(t/(PLAY*1000/3));if(g!==R.gear){if(g>0&&g<3&&R.gear!=null){const e=$('div',{class:'gear'},g===1?'מגבירות קצב!':'הכי מהר!');ui.sky.append(e);setTimeout(()=>e.remove(),1300)}R.gear=g}
  while(R.i<R.list.length&&R.list[R.i].t<=t){const d={...R.list[R.i++]},e=$('div',{class:'fr'},img(d.item));e.style.cssText=`width:${sz}px;height:${sz}px;left:${W/L*(d.lane+.5)-sz/2}px`;d.e=e;d.x=W/L*(d.lane+.5);ui.sky.append(e);R.live.add(d)}
  for(const d of R.live){const k=(t-d.t)/d.dur;if(d.hit||k>=1){d.e.remove();R.live.delete(d);continue}d.y=-sz+k*(H+sz);d.e.style.transform=`translateY(${d.y}px) rotate(${d.tilt*(1-k)}deg)`}}
requestAnimationFrame(step);

// שלב הפרצופים: עוברים לפרצוף הבא רק אחרי שמחקים את הנוכחי
let det,detState='none',stream=null,camErr=false,F={},opening=false;
const video=$('video',{playsinline:true,autoplay:true,class:'me-cam'});video.muted=true;
const prep=()=>{if(detState==='none'){detState='loading';load().then(d=>{det=d;detState=d?'ready':'manual'},()=>{det=null;detState='manual'})}};
async function camera(){if(stream?.active||opening||camErr)return;opening=true;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:S?.screen?1280:640},height:{ideal:S?.screen?720:480}},audio:false});if(!camPhase())return camOff();video.srcObject=stream;await video.play().catch(()=>{})}catch{camErr=true;stream=null}finally{opening=false}if(camPhase()&&S.phase!=='settle'){key='';render()}}
function camOff(){stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null}
const char=(id,c)=>$('img',{src:`img/face-${id}.png`,alt:'',class:c});
function fintro(){prep();camera();F={};put(camErr&&blocked(),$('div',{class:'card d c'},$('h1',{},'עכשיו עושות פרצופים!')),$('div',{class:'seven'},FACES.map(f=>$('figure',{},char(f.id),f.name))),
  $('div',{class:'card c'},$('p',{},'כל אחד משבעת המינים עושה פרצוף. מחקות אותו, ורק אז מגיע הבא.'),$('p',{},$('b',{},`${FACE_PTS} נקודות לכל פרצוף`))),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c'}))}
function faces(){
  prep();camera();const n=S.you.faces,f=FACES[n];if(F.n!==n)F={n,at:now(),rest:F.rest};
  if(!f)return put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{},'כל שבעת המינים!'),$('p',{},'מחכות לשאר…')),img('pomegranate','mid'),$('div',{class:'sp1'}));
  put($('div',{class:'top'},$('div',{class:'dots','aria-label':`${n} מתוך 7`},FACES.map((x,i)=>$('i',{class:i<n?'on':i===n?'cur':''}))),$('span',{class:'score'},S.you.score),ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i')),
    $('div',{class:'stage'},char(f.id,'char '+f.id),$('b',{class:'fname'},f.name),stream&&video),$('div',{class:'card d c'},$('h1',{},f.act)),$('div',{class:'card c'},f.why,f.tip&&$('p',{class:'sm'},f.tip)),camErr?blocked():ui.f=$('p',{class:'sm c rank'}),ui.h=$('div',{class:'hold'},$('i')));resume()}
async function did(){if(F.sent)return;F.sent=true;const n=F.n;navigator.vibrate?.(30);const s=app.querySelector('.stage');s?.append($('div',{class:'yes'},'+'+FACE_PTS));setTimeout(async()=>{try{await act({do:'face',game:S.game,n:n+1})}catch{}if(F.n===n){F.sent=false;if(S.you.faces===n)app.querySelector('.yes')?.remove()}},650)}
// שלב המשפטים: לייק או לייק הפוך למצלמה
let Q={};
function qintro(){prep();camera();Q={};put(camErr&&blocked(),$('div',{class:'card d c'},$('h1',{},'נכון או לא נכון?')),$('div',{class:'thumbs'},$('figure',{class:'up'},$('span',{},'👍'),'נכון'),$('figure',{class:'down'},$('span',{},'👎'),'לא נכון')),
  $('div',{class:'card c'},$('p',{},'קוראות את המשפט, ומראות למצלמה לייק או לייק הפוך. ומיד עוברות למשפט הבא.'),$('p',{},$('b',{},'שימי לב: ברגע שעשית לייק או לייק הפוך, אי אפשר לשנות!')),$('p',{},$('b',{},'גם המהירות נחשבת!'),` תשובה נכונה: ${Q_PTS} נקודות, ועוד עד ${FAST_PTS} נקודות למי שעונה מהר.`)),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c'}))}
const waitAll=h=>put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{},h),$('p',{},'מחכות לשאר…')),img('pomegranate','mid'),$('div',{class:'sp1'}));
function quiz(){
  if(!S.q)return waitAll('ענית על הכול!');
  prep();camera();const id=S.game+'/'+S.q.i;if(Q.id!==id)Q={id,i:S.q.i,at:now(),a:null,armed:false};
  put($('div',{class:'top'},$('span',{class:'score'},S.you.score),$('b',{},`משפט ${S.q.i+1} מתוך ${S.q.n}`),ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i')),$('div',{class:'card d c say'},$('h1',{},S.q.text)),
    ui.st=$('div',{class:'stage quiz'},camErr?blocked():stream?video:$('p',{class:'c'},'מפעילות את המצלמה…')),ui.h=$('div',{class:'hold'},$('i')),
    $('div',{class:'row vote'},ui.y=$('span',{},'👍 נכון'),ui.x=$('span',{},'👎 לא נכון')));
  resume();mark()}
function mark(){ui.y?.classList.toggle('on',Q.a===true);ui.x?.classList.toggle('on',Q.a===false)}
// התשובה ננעלת מיד, מופיעה לרגע התוצאה, ועוברים למשפט הבא. a=null: נגמר הזמן
async function vote(a){
  if(S?.phase!=='quiz'||Q.busy)return;const q=Q;q.busy=true;q.a=a;mark();if(a!==null)navigator.vibrate?.(30);
  let l;try{l=(await act({do:'answer',game:S.game,i:q.i,a})).last}catch{}
  if(Q!==q||S?.phase!=='quiz')return;
  if(l?.i!==q.i){q.busy=false;q.a=null;q.at=Math.max(q.at,now()-ASK*1000+1500);mark();return}
  ui.st?.append($('div',{class:'fb '+(l.hit?'ok':'no'),role:'status'},l.any&&l.hit?[$('b',{},'מה שתגידי!'),$('span',{},l.why)]:$('b',{},l.hit?['נכון! ',$('span',{dir:'ltr'},'+'+l.pts)]:a===null?'נגמר הזמן':'הפעם טעית')));
  setTimeout(()=>{if(Q!==q)return;q.busy=false;if(S?.phase==='quiz'){key='';render()}},l.any&&l.hit?2800:1100)}
function qshow(){const m=S.miss||[];put($('div',{class:'card d c'},$('h1',{},m.length?'כדאי לזכור':'צדקת בכל המשפטים!')),
  m.length?m.map(q=>$('div',{class:'card'},$('p',{},$('b',{},(q.ok?'👍 ':'👎 ')+q.text)),$('p',{class:'sm'},q.why))):[$('div',{class:'sp1'}),img('pomegranate','mid')],$('div',{class:'sp1'}));scrollTo(0,0)}

// השלב הרביעי: עוזרות לעץ לצמוח, בתנועות שמחקות את הדמות שעל המסך
let T={},body={};
function tintro(){prep();camera();loadPoses();T={};body={};put(camErr&&blocked(),$('div',{class:'card d c'},$('h1',{},'עוזרות לעץ לצמוח!')),img('grow-tree','mid'),
  $('div',{class:'card c'},$('p',{},$('b',{},'מחקות את התנועות שעל המסך, מהזריעה ועד הקטיף.')),$('p',{},'כל תנועה מגדילה את העץ שלך. מי שמשלימה את העץ ראשונה, מנצחת!'),$('p',{},$('b',{},`${STEP_PTS} נקודות לכל תנועה, ועוד ${BONUS[0]} למי שמסיימת ראשונה`))),
  $('p',{class:'card g c'},'משעינות את הטלפון ומתרחקות שני צעדים, כך שרואים את כל הגוף. לפנות קצת מקום מסביב!'),ui.f=$('p',{class:'c'},''),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c'}))}
const grown=(k,c)=>{const n=k/MOVES.length;if(!k)return $('span',{class:c});const e=$('img',{src:`img/grow-${n<.6?'seed':n<.85?'sapling':'tree'}.png`,alt:'',class:c});e.style.height=(c.includes('full')?92:n<.6?34+n*50:n<.85?50+n*30:98)+'%';return e};
function race(){const f=S.first,l=S.lead;const x=f?(f.me?'סיימת ראשונה!':`${f.name} סיימה ראשונה! ממשיכות עד הסוף`):l?(l.me?'את מובילה!':`מובילה: ${l.name}, ${l.n} מתוך ${MOVES.length}`):'מי תשלים את העץ ראשונה?';if(ui.m&&ui.m.textContent!==x)ui.m.textContent=x}
function tree(){
  prep();camera();const n=S.you.grow,m=MOVES[n];if(T.game!==S.game||T.n!==n)T={game:S.game,n,at:now(),tr:m&&tracker(m,body),k:0};
  const top=[$('div',{class:'top'},$('div',{class:'dots','aria-label':`${n} מתוך ${MOVES.length}`},MOVES.map((x,i)=>$('i',{class:i<n?'on':i===n?'cur':''}))),$('span',{class:'score'},S.you.score),ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i'))];
  if(!m){put(top,$('div',{class:'card d c'},$('h1',{},'העץ שלך שלם!'),$('p',{},'מחכות לשאר…')),$('div',{class:'stage growth'},grown(n,'plant full')),ui.m=$('p',{class:'c rank'}));return race()}
  put(top,$('div',{class:'card d c'},$('h1',{},m.act),$('p',{},m.tip)),$('div',{class:'stage growth'},ui.d=$('canvas',{class:'demo',width:520,height:760}),$('div',{class:'mirror'},stream&&video,ui.l=$('i',{class:'over',hidden:true})),$('div',{class:'soil'},grown(n,'plant'))),camErr?blocked():ui.f=$('p',{class:'sm c rank'}),$('div',{class:'hold'},ui.h=$('i')),ui.m=$('p',{class:'c rank'}));resume();race()}
async function grew(){if(T.sent)return;T.sent=true;const n=T.n;navigator.vibrate?.(30);app.querySelector('.stage')?.append($('div',{class:'yes'},'+'+STEP_PTS));setTimeout(async()=>{try{await act({do:'grow',game:S.game,n:n+1})}catch{}if(T.n===n){T.sent=false;app.querySelector('.yes')?.remove()}},450)}
function growWatch(){
  if(!T.tr||T.sent||!det||!live())return;const t=now(),p=det(video,'pose'),x=p?'':p===null?'לא רואים אותך. להתרחק קצת מהמצלמה':'טוענות את זיהוי התנועה…';if(ui.f&&ui.f.textContent!==x)ui.f.textContent=x;
  if(!p)return;const q=pose(p,video.videoWidth/video.videoHeight);if(!q.hips&&ui.f)ui.f.textContent='להתרחק עוד קצת, כך שרואים את כל הגוף';if(t-T.at<500)return;
  T.k=T.tr(q,t,t-T.at>12000?.65:1);
  // הקו נשאר בגובה הקבוע מעל הראש, ולא עולה עם הקפיצה
  if(ui.l&&MOVES[T.n].line&&body.len){T.nose??=q.nose;if(Math.abs(q.y-body.stand)<.06*body.len)T.nose+=(q.nose-T.nose)*.2;const H=ui.l.parentNode.clientHeight,W=ui.l.parentNode.clientWidth,k=Math.max(W/video.videoWidth,H/video.videoHeight)*video.videoHeight;ui.l.hidden=false;ui.l.style.top=Math.max(4,H/2+(lineAt(body,T.nose)-.5)*k)+'px'}
if(ui.h)ui.h.style.width=T.k*100+'%';if(T.k>=1)grew()}
// תפיסה: בודקים את כל המסלול שהיד עברה מאז המדידה הקודמת, כדי שגם תנועה מהירה תיתפס
function grab(){
  const W=ui.sky.clientWidth,H=ui.sky.clientHeight,vw=video.videoWidth,vh=video.videoHeight,k=Math.max(W/vw,H/vh);
  const t=now(),raw=det?det(video,'catch')?.palms||[]:[],ps=raw.map(p=>({x:W/2+(.5-p.x)*vw*k,y:H/2+(p.y-.5)*vh*k,r:Math.min(70,Math.max(26,p.r*vh*k*.7))}));
  for(const p of ps){const o=R.palms.map(q=>[Math.hypot(q.x-p.x,q.y-p.y),q]).sort((a,b)=>a[0]-b[0])[0],q=o&&o[0]<W*.5?o[1]:p,dx=p.x-q.x,dy=p.y-q.y,n=dx*dx+dy*dy;
    for(const d of R.live){if(d.hit||d.y==null)continue;const cy=d.y+R.sz/2;if(cy<0)continue;const u=n?Math.max(0,Math.min(1,((d.x-q.x)*dx+(cy-q.y)*dy)/n)):0;
      if(Math.hypot(d.x-q.x-dx*u,cy-q.y-dy*u)<p.r+R.sz*(d.good?.45:.1))tap(d,d.e)}}
  // תנועה מהירה, אגרוף או מרחק מסתירים את היד מהזיהוי, ולכן פרי נתפס גם לפי התנועה עצמה במקום שלו. טעות נרשמת כך רק כשלא רואים ידיים
  const m=mo.sample(video,W,H,t);if(ps.length)R.seenAt=t;if(m)for(const d of R.live)if(!d.hit&&d.y>0&&(d.good||t-R.seenAt>350)&&m(d.x/W,(d.y+R.sz/2)/H,R.sz*.4/W)>(d.good?.35:.65))tap(d,d.e);
  if(ps.length||t-R.seenAt>200)R.palms=ps;ui.p.forEach((e,i)=>{const p=ps[i];e.hidden=!p;if(p)e.style.cssText=`width:${2*p.r}px;height:${2*p.r}px;transform:translate(${p.x-p.r}px,${p.y-p.r}px)`})}
function watch(){
  if(stream&&!stream.active&&camPhase()){stream=null;camera()}
  if(S?.screen){scr.watch(S);return setTimeout(watch,S.phase==='duel'?30:400)}
  const air=S?.phase==='play'&&ui.p&&ui.sky?.isConnected&&live();if(air)try{grab()}catch(e){console.warn(String(e))}
  if(S?.phase==='lobby'&&ui.c&&live()&&!seen){if(det)try{ui.k=det(video,'catch').palms.length?(ui.k||0)+1:0;seen=ui.k>1}catch{}const x=seen?SEEN:det?'מרימות יד מול המצלמה, לבדיקה':'טוענות את זיהוי התנועה…';if(ui.c.textContent!==x)ui.c.textContent=x}
  // כבר בהוראות לומדים איך היא עומדת, כדי שהתנועה הראשונה תיקלט
  if(S?.phase==='tintro'&&det&&live())try{const p=det(video,'pose');T.prime??=tracker(MOVES[2],body);if(p){const q=pose(p,video.videoWidth/video.videoHeight);T.prime(q,now());T.seen=q.hips}if(ui.f){const x=p&&T.seen?'רואים את כל הגוף. מוכנות!':'להתרחק מהטלפון, עד שרואים את כל הגוף';if(ui.f.textContent!==x)ui.f.textContent=x}}catch{}
  if(S?.phase==='tree')try{growWatch()}catch(e){console.warn(String(e))}
  if(S?.phase==='quiz'&&ui.h&&!Q.busy){const t=now();let g=null;
    if(det&&stream&&video.videoWidth)try{g=det(video,'thumb')?.thumb??null}catch{}
    // היד מהמשפט הקודם עוד באוויר: סופרים תשובה רק אחרי שהיא ירדה, או אחרי זמן מספיק לקרוא
    if(!g)Q.armed=true;else if(!Q.armed){if(t-Q.at<3000)g=null;else Q.armed=true}
    if(g&&g===Q.g){if(t-Q.up>700)vote(g==='up')}else{Q.g=g;Q.up=t}
    ui.h.firstChild.style.width=g?Math.min(100,(t-Q.up)/7)+'%':'0';if(t-Q.at>ASK*1000)vote(null)}
  if(S?.phase==='faces'&&F.n<FACES.length){const t=now();
    if(det&&stream&&!F.sent&&video.videoWidth)try{const s=det(video,FACES[F.n].id==='date'?'hands':'face');if(ui.f){const x=s?'':s===null?'לא רואים אותך. להתקרב למצלמה':'טוענות את זיהוי הפרצופים…';if(ui.f.textContent!==x)ui.f.textContent=x}if(s){if(s.b){F.rest??={pitch:s.pitch,roll:s.roll};F.rest.pitch=Math.min(F.rest.pitch,s.pitch)}
      if(matches(FACES[F.n].id,s,F.rest,t-F.at>20000?.75:1)&&t-F.at>700){F.up??=t;if(t-F.up>450)did()}else F.up=null;
      if(ui.h)ui.h.firstChild.style.width=F.up?Math.min(100,(t-F.up)/4.5)+'%':'0'}}catch{}}
  setTimeout(watch,air||S?.phase==='tree'?40:S?.phase==='lobby'?300:90)}
watch();

function row(p){return $('li',{class:p.me?'me':''},$('b',{},p.rank),face(p),$('span',{class:'n'},p.name,$('small',{},p.fruit)),$('b',{},p.score))}
const podium=S=>{const top=S.board.slice(0,3),rest=S.board.slice(3);return[$('ol',{class:'podium n'+top.length},top.map((p,i)=>$('li',{class:'p'+(i+1)+(p.me?' me':'')},face(p,'pod'),$('b',{class:'nm'},p.name),$('small',{},p.fruit),$('div',{class:'step'},$('b',{},p.rank),$('span',{},p.score+' נק׳'))))),rest.length>0&&$('ol',{class:'board',start:4},rest.map(row))]};
const contests=S=>S.duelists?.length>0&&[$('h2',{},'התחרויות מול המסך'),$('ol',{class:'board'},S.duelists.map((p,i,a)=>$('li',{class:p.me?'me':''},$('b',{},1+a.filter(q=>q.duel>p.duel).length),face(p),$('span',{class:'n'},p.name),$('b',{},p.duel)))),$('p',{class:'sm c'},'הנקודות האלה כבר כלולות בניקוד הכללי.')];
function final(){
  const y=S.you,did=y?[y.right&&'צדקת ב'+(y.right>1?`-${y.right} משפטים`:'משפט אחד'),y.faces&&'עשית '+(y.faces>1?`${y.faces} פרצופים`:'פרצוף אחד'),y.hits&&'אספת '+(y.hits>1?`${y.hits} פירות`:'פרי אחד'),y.grow&&(y.grow===MOVES.length?'הצמחת עץ שלם':`הצמחת ${y.grow} מתוך ${MOVES.length} חלקים של העץ`)].filter(Boolean):[];
  put($('div',{class:'card d c'},$('h1',{},'לוח המנצחות')),podium(S),
    y&&!S.board.some(p=>p.me)&&[$('p',{class:'sm c'},'המקום שלך'),$('ol',{class:'board'},row(y))],
    did.length>0&&$('p',{class:'card c'},`${y.name}, במשחק האחרון ${did.length>1?did.slice(0,-1).join(', ')+' ו'+did.at(-1):did[0]}. המאמץ שלך נשא פרי!`),
    contests(S),$('p',{class:'card g c'},'נשארות כאן: אם המפעילה תפתח משחק נוסף, הוא יופיע לבד.'),$('button',{class:'alt',onclick:()=>leave()},'יציאה'));scrollTo(0,0)}
// תחרות מול מסך ההקרנה, כפי שהיא נראית בטלפונים
function onscreen(){const d=S.duel,me=d.two.findIndex(p=>p.me),p=S.phase;put($('div',{class:'top'},$('span',{class:'score'},S.you.score),$('b',{},`תחרות ${d.round} מתוך ${d.of}`)),$('div',{class:'sp1'}),
  $('div',{class:'card d c'},$('h1',{},p==='dres'?(d.pts[0]===d.pts[1]?'תיקו!':`${d.two[d.pts[0]>d.pts[1]?0:1].name} ניצחה!`):me>=0?'תורך! לגשת למסך':d.kind==='top'?'שתי המובילות מתחרות!':'ההגרלה בחרה!')),
  $('div',{class:'two mid2'},d.two.map((x,i)=>$('div',{class:'who'},face(x,'pod'),$('b',{},x.name),p!=='dpick'&&$('span',{class:'score'},d.pts[i])))),$('p',{class:'c'},p==='dres'?'הנקודות נוספו גם לניקוד הכללי.':me>=0?'עומדות זו לצד זו מול המצלמה, ועושות מה שהמסך אומר.':'מסתכלות על המסך הגדול ומעודדות!'),$('div',{class:'sp1'}))}
const scr=makeScreen({$,put,face,video,act,blocked,podium,contests,leave,left:()=>Math.max(0,endAt-now()),now,again:()=>{camErr=false;key='';render()},info:()=>({group,url:HOME+tag(),home:HOME})});
function render(){
  app.classList.toggle('wide',!!S.screen);
  if(S.screen){if(stream&&!camPhase())camOff();const k='scr'+S.phase+S.game+(S.duel?.round||'')+(S.phase==='duel'||S.phase==='dpick'?'':JSON.stringify([S.count,S.board]))+camErr+!!stream;if(k===key)return;key=k;ui={};if(camPhase())camera();scr.render(S,camErr);resume();return}
  const k=S.phase+S.game+(S.phase==='lobby'||S.phase==='final'?JSON.stringify([S.count,S.board,S.host,S.you]):S.phase==='faces'?S.you.faces:S.phase==='quiz'?S.you.asked:S.phase==='tree'?S.you.grow:S.duel?S.duel.round+'/'+S.duel.pts:'');if(stream&&!camPhase())camOff();
  if(S.phase==='play'&&k===key){R.t0+=(endAt-PLAY*1000-R.t0)*.1;ui.m.textContent=S.count>1?`מקום ${S.you.rank} מתוך ${S.count}`:'';return}
  if(S.phase==='tree'&&k===key)race();if(k===key||(S.phase==='quiz'&&Q.busy))return;key=k;ui={};
  ({dpick:onscreen,duel:onscreen,dres:onscreen,lobby,intro,play,fintro,faces,qintro,quiz,qshow,tintro,tree,tsettle:()=>put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{},S.first?S.first.me?'הצמחת את העץ ראשונה!':S.first.name+' הצמיחה את העץ ראשונה!':'איזה עץ!'),$('p',{},'עוד רגע רואות את הניקוד…')),img('grow-tree','mid'),$('div',{class:'sp1'})),settle:()=>put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{},'נגמר הזמן!'),$('p',{},'עוד רגע ממשיכות…')),img('pomegranate','mid'),$('div',{class:'sp1'})),final})[S.phase]()}
(async function poll(){
  if(code&&S&&net)try{const p=S.phase;await act(R&&R.game===S.game&&(p==='play'||p==='settle')?{do:'score',game:R.game,score:R.score,hits:R.hits}:{do:'poll'})}catch(e){if(e.gone)leave('המשחק הזה הסתיים.')}
  const l=endAt?endAt-now():9e9;setTimeout(poll,S?.phase==='final'?4000:Math.max(120,Math.min(isHost?1000:2200+Math.random()*600,l+60+(isHost?0:Math.random()*250))))})();
addEventListener('hashchange',()=>{if(invite()&&plain(invite())!==plain(group))location.reload()});
async function resumeGame(){
  put($('p',{class:'card g c'},'חוזרות למשחק…'));const room=OP?restore(code):null;if(OP&&!room)return leave();await link(OP,room);if(OP)try{await online()}catch{}for(let i=0;i<5;i++)try{await new Promise(r=>setTimeout(r,i||!room?900:0));await act({do:OP?'screen':'poll'});remember();return}catch(e){if(e.gone)break}
  net.close();net=null;code=null;keep('code',null);home('לא הצלחנו לחזור למשחק. אפשר להצטרף שוב, עם שם הקבוצה.')}
{const h=invite();if(!code||!group||(!OP&&!name)||(h&&plain(h)!==plain(group))){code=null;keep('code',null);home()}else resumeGame()}
