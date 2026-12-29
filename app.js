import {drops,GOOD,BAD,PLAY,LANES} from './drops.js';import {FACES,FACE_PTS,FACE_TIME,matches} from './faces.js';import {load,motion} from './detector.js';
import {join as connect,token} from './net.js';import {hosting,restore,forget} from './host.js';
const HE={wheat:'חיטה',barley:'שעורה',grape:'גפן',fig:'תאנה',pomegranate:'רימון',olive:'זית',date:'תמר',apple:'תפוח',orange:'תפוז',carob:'חרוב',banana:'בננה',lemon:'לימון',strawberry:'תות',pear:'אגס',watermelon:'אבטיח',pineapple:'אננס',cherry:'דובדבן',kiwi:'קיווי'};
const ICON={...Object.fromEntries(Object.entries(HE).map(([k,v])=>[v,k])),ענבים:'grape'};
const SPECIES=['wheat','barley','grape','fig','pomegranate','olive','date'];
const $=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a){const v=a[x];if(v==null||v===false)continue;x.startsWith('on')?e.addEventListener(x.slice(2),v):x==='class'?e.className=v:e.setAttribute(x,v===true?'':v)}e.append(...k.flat(9).filter(x=>x!=null&&x!==false&&x!==''));return e};
const app=document.getElementById('app'),put=(...k)=>app.replaceChildren(...k.flat(9).filter(x=>x!=null&&x!==false&&x!==''));
const get=k=>{try{return sessionStorage.getItem(k)}catch{return null}},keep=(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}};
let net=null,isHost=false;
let pid=get('pid');if(!pid){pid=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');keep('pid',pid)}
let code=get('code'),name=get('name')||'',fruit=get('fruit')||'',pic,S=null,endAt=0,key='',ui={},R=null,seq=0,shown=0;
const now=()=>performance.now(),img=(i,c)=>$('img',{src:`img/${i}.png`,alt:HE[i]||'',class:c,draggable:'false'});

async function act(o){
  const n=++seq,j=await net.call({pid,...o},['join','face','answer','start'].includes(o.do)?3:1);
  if(n>shown){shown=n;S=j;endAt=j.left==null?0:now()+j.left;render()}return j}
// פתיחת הקשר: המדריכה מנהלת את המשחק, וכל השאר מתחברות אליה דרך הקישור
async function link(host,room){net?.close();isHost=host;net=await connect({secret:code,host:host?hosting(room||undefined):null,onpic:(k,u)=>document.querySelectorAll(`[data-tok="${k}"]`).forEach(e=>{e.src=u})});keep('code',code);history.replaceState(null,'','#r='+code);awake()}
const awake=()=>navigator.wakeLock?.request('screen').catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&net)awake()});
function leave(msg){net?.close();net=null;isHost=false;forget();code=null;keep('code',null);history.replaceState(null,'',location.pathname);home(msg)}
const BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

// סלפי: מוקטן לריבוע קטן בטלפון, ורק אז נשלח
async function shrink(file){
  const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const c=$('canvas',{width:160,height:160}),s=Math.min(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,160,160);return c.toDataURL('image/jpeg',.75)}finally{URL.revokeObjectURL(u)}}
function face(p,c=''){return $('span',{class:'face '+c},p.pic?$('img',{src:net?.pic(p.pic)||BLANK,'data-tok':p.pic,alt:''}):ICON[p.fruit]?img(ICON[p.fruit]):$('b',{},[...p.name][0]))}

function invite(){return(/^#r=([\w-]{16})$/.exec(location.hash)||[])[1]||''}
function home(msg=''){
  S=null;camOff();R=null;key='home';const pre=invite();let shot=pic;
  const n=$('input',{id:'n',maxlength:18,autocomplete:'off'}),f=$('input',{id:'f',maxlength:20,autocomplete:'off',placeholder:'כל פרי שעולה לך'}),err=$('p',{class:'err c',role:'alert'},msg);
  n.value=name;f.value=fruit;
  const file=$('input',{type:'file',accept:'image/*',capture:'user',hidden:true}),prev=$('span',{class:'face big'}),lab=$('button',{type:'button',class:'alt',onclick:()=>file.click()}),del=$('button',{type:'button',class:'alt x',onclick:()=>{shot=null;file.value='';draw()}},'הסרה');
  const draw=()=>{prev.replaceChildren(shot?$('img',{src:shot,alt:'הסלפי שלך'}):'☺');lab.textContent=shot?'צילום מחדש':'צילום סלפי';del.hidden=!shot};draw();
  file.addEventListener('change',async()=>{if(!file.files[0])return;try{shot=await shrink(file.files[0]);err.textContent=''}catch{err.textContent='התמונה לא נקלטה. אפשר לנסות שוב או להמשיך בלי.'}draw()});
  let busy=false;const go=async d=>{if(busy)return;name=n.value.trim();fruit=f.value.trim();
    if(!name){err.textContent='צריך לכתוב שם';n.focus();return}if(!fruit){err.textContent='איזה פרי היית רוצה להיות?';f.focus();return}
    busy=true;keep('name',name);keep('fruit',fruit);pic=shot;err.textContent='מתחברות…';code=d==='join'?pre:token(12);
    try{await link(d==='create');for(let i=0;i<40&&!net.online();i++)await new Promise(r=>setTimeout(r,200));if(!net.online())throw Error();const tok=shot?await net.share(Uint8Array.from(atob(shot.split(',')[1]),x=>x.charCodeAt(0))):null;await act({do:'join',name,fruit,tok});scrollTo(0,0)}
    catch(e){const on=net?.online();net?.close();net=null;S=null;if(d==='create'){forget();history.replaceState(null,'',location.pathname)}code=null;keep('code',null);err.textContent=e.known?e.message:on?'המדריכה לא מחוברת כרגע. לבקש ממנה לפתוח את המשחק, ולנסות שוב.':'אין חיבור. כדאי לבדוק את האינטרנט ולנסות שוב.'}busy=false};
  put($('img',{class:'cover',src:'img/cover.jpg',alt:'מחנה משותף. מאמץ נושא פרי, ט"ו בשבט'}),$('label',{for:'n'},'שם'),n,$('label',{for:'f'},'איזה פרי הייתי רוצה להיות?'),f,
    $('label',{},'סלפי (לא חובה)'),$('div',{class:'selfie'},prev,lab,del,file),$('p',{class:'sm'},'הסלפי יופיע אצל כל מי שבמשחק הזה, ויימחק תוך שעה.'),err,
    pre?$('button',{onclick:()=>go('join')},'הצטרפות למשחק'):[$('button',{onclick:()=>go('create')},'פתיחת משחק חדש'),$('p',{class:'sm c'},'קיבלת קישור מהמדריכה? נכנסים למשחק דרכו.')])}

const begin=()=>act({do:'start'}).catch(()=>{});
// כל המשחק מתנהל מול המצלמה, ולכן היא פועלת כבר בחדר ההמתנה, שם גם בודקים שהיא רואה את הידיים
const SEEN='רואים את היד שלך. הכול מוכן!';let seen=false;
const camPhase=()=>!!S&&S.phase!=='final',live=()=>!!stream?.active&&video.videoWidth>0;
const blocked=()=>$('div',{class:'card g c'},$('p',{},$('b',{},'המשחק צריך מצלמה, והיא לא פועלת.')),$('p',{class:'sm'},'לאשר לדפדפן להשתמש במצלמה, ואז ללחוץ כאן. אם לא מופיעה בקשה: לפתוח את הקישור ב-Chrome או ב-Safari.'),$('button',{onclick:()=>{camErr=false;camera()}},'הפעלת המצלמה'));
const resume=()=>{if(stream)setTimeout(()=>video.play().catch(()=>{}))};
function lobby(){
  setTimeout(prep,300);camera();
  const url=location.origin+location.pathname+'#r='+code,share=async e=>{const b=e.currentTarget,t='משחקות "מאמץ נושא פרי"! נכנסות מכאן:';try{if(navigator.share)await navigator.share({text:t,url});else{await navigator.clipboard.writeText(t+'\n'+url);b.textContent='הקישור הועתק'}}catch{}};
  put($('div',{class:'card d c'},$('h1',{},'מאמץ נושא פרי')),S.host&&$('div',{class:'card c'},$('p',{},$('b',{},'שולחים לכולן את הקישור, ומחכים שיצטרפו.')),$('p',{class:'sm'},'המשחק מתנהל מהטלפון הזה. להשאיר את המסך פתוח עד הסוף.')),$('button',{class:'alt',onclick:share},'שליחת הקישור לחברות'),
    $('h2',{},`הצטרפו: ${S.count}`),$('div',{class:'crowd'},S.board.map(p=>$('div',{},face(p),$('b',{},p.name),$('span',{class:'sm'},p.fruit)))),$('div',{class:'sp1'}),camErr?blocked():$('div',{class:'check'},video,ui.c=$('b',{'aria-live':'polite'},seen?SEEN:'מפעילות את המצלמה…')),
    S.host?$('button',{onclick:begin},'מתחילות!'):$('p',{class:'card g c'},'עוד רגע מתחילות. מחכות למי שפתחה את המשחק.'));resume()}
function intro(){prep();camera();put($('div',{class:'card d c'},$('h1',{},'תופסות בידיים רק את שבעת המינים!')),$('div',{class:'seven'},SPECIES.map(s=>$('figure',{},img(s),HE[s]))),
  camErr?blocked():$('div',{class:'card c'},$('p',{},'משעינות את הטלפון, כך שרואים אתכן מהמותן ומעלה. תופסות באוויר כל פרי משבעת המינים, ומתחמקות מהשאר.'),$('p',{},$('b',{},`נכון: ${GOOD} נקודות · טעות: מורידה ${BAD}`))),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c','aria-live':'polite'}))}

// המשחק עצמו
const mo=motion();
function play(){
  if(!R||R.game!==S.game)R={game:S.game,palms:[],seenAt:0,list:drops(S.seed),i:0,live:new Set(),score:S.you.fruits,hits:S.you.hits,t0:0,sent:0};
  R.t0=endAt-PLAY*1000;R.live.clear();
  const t=now()-R.t0;while(R.i<R.list.length&&R.list[R.i].t+1500<t)R.i++;
  prep();camera();mo.reset();ui.sky=$('div',{class:'sky air'},video,ui.w=$('div',{class:'wait c'},camErr&&blocked()),ui.p=[0,1].map(()=>$('i',{class:'palm',hidden:true})));resume();put($('div',{class:'top'},ui.s=$('span',{class:'score'},String(R.score)),$('b',{},'רק משבעת המינים'),ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i')),ui.sky,ui.m=$('p',{class:'rank c sm'}))}
function tap(d,e){
  if(d.hit)return;d.hit=true;const g=d.good;if(g){R.score+=GOOD;R.hits++}else R.score=Math.max(0,R.score-BAD);
  ui.s.textContent=R.score;const p=$('span',{class:'pop '+(g?'ok':'no'),dir:'ltr'},(g?'+'+GOOD:'−'+BAD)),q=$('span',{class:'pop2 '+(g?'ok':'no')},HE[d.item]+(g?'!':' לא משבעת המינים'));
  p.style.left=q.style.left=Math.min(ui.sky.clientWidth-70,Math.max(70,e.offsetLeft+e.offsetWidth/2))+'px';p.style.top=d.y+'px';q.style.top=d.y+34+'px';ui.sky.append(p,q);setTimeout(()=>{p.remove();q.remove()},750);e.remove();navigator.vibrate?.(g?15:[40,40,40])}
function step(){
  requestAnimationFrame(step);if(!S)return;const left=Math.max(0,endAt-now());
  if(S.phase==='faces'&&ui.t){const s=Math.ceil(left/1000);ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');ui.b.style.width=left/FACE_TIME/10+'%'}
  if(S.phase==='quiz'&&ui.t){ui.t.textContent=Math.ceil(left/1000);ui.b.style.width=left/ASK/10+'%'}
  if(['intro','fintro','qintro'].includes(S.phase)&&ui.n){const n=Math.ceil(left/1000),x=n>5?'עוד רגע…':String(n||'');if(ui.n.textContent!==x)ui.n.textContent=x}
  if(S.phase!=='play'||!R||!ui.sky?.isConnected)return;
  const t=now()-R.t0,H=ui.sky.clientHeight,W=ui.sky.clientWidth,L=LANES,sz=Math.min(112,W/L);R.sz=sz;
  if(ui.w){const x=live()?'':'מפעילות את המצלמה…';if(!camErr&&ui.w.textContent!==x)ui.w.textContent=x}
  const s=Math.ceil(left/1000);ui.t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');ui.b.style.width=left/PLAY/10+'%';
  while(R.i<R.list.length&&R.list[R.i].t<=t){const d={...R.list[R.i++]},e=$('div',{class:'fr'},img(d.item));e.style.cssText=`width:${sz}px;height:${sz}px;left:${W/L*(d.lane+.5)-sz/2}px`;d.e=e;d.x=W/L*(d.lane+.5);ui.sky.append(e);R.live.add(d)}
  for(const d of R.live){const k=(t-d.t)/d.dur;if(d.hit||k>=1){d.e.remove();R.live.delete(d);continue}d.y=-sz+k*(H+sz);d.e.style.transform=`translateY(${d.y}px) rotate(${d.tilt*(1-k)}deg)`}}
requestAnimationFrame(step);

// שלב הפרצופים: עוברים לפרצוף הבא רק אחרי שמחקים את הנוכחי
const ASK=9,Q_PTS=20;
let det,detState='none',stream=null,camErr=false,F={},opening=false;
const video=$('video',{playsinline:true,autoplay:true,class:'me-cam'});video.muted=true;
const prep=()=>{if(detState==='none'){detState='loading';load().then(d=>{det=d;detState=d?'ready':'manual'},()=>{det=null;detState='manual'})}};
async function camera(){if(stream?.active||opening||camErr)return;opening=true;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});if(!camPhase())return camOff();video.srcObject=stream;await video.play().catch(()=>{})}catch{camErr=true;stream=null}finally{opening=false}if(camPhase()&&S.phase!=='settle'){key='';render()}}
function camOff(){stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null}
const char=(id,c)=>$('img',{src:`img/face-${id}.png`,alt:'',class:c});
function fintro(){prep();camera();F={};put(camErr&&blocked(),$('div',{class:'card d c'},$('h1',{},'עכשיו עושות פרצופים!')),$('div',{class:'seven'},FACES.map(f=>$('figure',{},char(f.id),f.name))),
  $('div',{class:'card c'},$('p',{},'כל אחד משבעת המינים עושה פרצוף. מחקות אותו, ורק אז מגיע הבא.'),$('p',{},$('b',{},`${FACE_PTS} נקודות לכל פרצוף`))),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c'}))}
function faces(){
  prep();camera();const n=S.you.faces,f=FACES[n];if(F.n!==n)F={n,at:now(),rest:F.rest};
  if(!f)return put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{},'כל שבעת המינים!'),$('p',{},'מחכות לשאר…')),img('pomegranate','mid'),$('div',{class:'sp1'}));
  put($('div',{class:'top'},$('div',{class:'dots','aria-label':`${n} מתוך 7`},FACES.map((x,i)=>$('i',{class:i<n?'on':i===n?'cur':''}))),ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i')),
    $('div',{class:'stage'},char(f.id,'char '+f.id),stream&&video),$('div',{class:'card d c'},$('h1',{},f.act)),$('div',{class:'card c'},$('b',{},f.name+': '),f.why,f.tip&&$('p',{class:'sm'},f.tip)),camErr?blocked():ui.f=$('p',{class:'sm c rank'}),ui.h=$('div',{class:'hold'},$('i')));resume()}
async function did(){if(F.sent)return;F.sent=true;const n=F.n;navigator.vibrate?.(30);const s=app.querySelector('.stage');s?.append($('div',{class:'yes'},'+'+FACE_PTS));setTimeout(async()=>{try{await act({do:'face',game:S.game,n:n+1})}catch{}if(F.n===n){F.sent=false;if(S.you.faces===n)app.querySelector('.yes')?.remove()}},650)}
// שלב המשפטים: לייק או לייק הפוך למצלמה
let Q={};
function qintro(){prep();camera();Q={};put(camErr&&blocked(),$('div',{class:'card d c'},$('h1',{},'נכון או לא נכון?')),$('div',{class:'thumbs'},$('figure',{class:'up'},$('span',{},'👍'),'נכון'),$('figure',{class:'down'},$('span',{},'👎'),'לא נכון')),
  $('div',{class:'card c'},$('p',{},'קוראות את המשפט, ומראות למצלמה לייק או לייק הפוך. אפשר לשנות עד שנגמר הזמן.'),$('p',{},$('b',{},`${Q_PTS} נקודות לכל תשובה נכונה`))),$('p',{class:'sm c'},'המצלמה פועלת רק בטלפון שלך. שום תמונה לא נשלחת.'),ui.n=$('p',{class:'count c'}))}
const qtop=x=>$('div',{class:'top'},$('b',{},`משפט ${S.q.i+1} מתוך ${S.q.n}`),x);
function quiz(){
  prep();camera();const id=S.game+'/'+S.q.i;if(Q.id!==id)Q={id,i:S.q.i,at:now(),a:S.q.mine};
  put(qtop(ui.t=$('span',{class:'timer'})),$('div',{class:'bar'},ui.b=$('i')),$('div',{class:'card d c say'},$('h1',{},S.q.text)),
    $('div',{class:'stage quiz'},camErr?blocked():stream?video:$('p',{class:'c'},'מפעילות את המצלמה…')),ui.h=$('div',{class:'hold'},$('i')),
    ui.v=$('div',{class:'row vote'},ui.y=$('span',{},'👍 נכון'),ui.x=$('span',{},'👎 לא נכון')));
  resume();mark()}
function mark(){ui.y?.classList.toggle('on',Q.a===true);ui.x?.classList.toggle('on',Q.a===false)}
function vote(a){if(S?.phase!=='quiz'||Q.a===a)return;const id=Q.id;Q.a=a;mark();navigator.vibrate?.(30);act({do:'answer',game:S.game,i:Q.i,a}).catch(()=>{if(Q.id===id){Q.a=null;mark()}})}
function qshow(){const q=S.q,hit=q.mine===q.ok;put(qtop(),$('div',{class:'card d c say'},$('h1',{},q.text)),$('div',{class:'sp1'}),$('p',{class:'thumb'},q.ok?'👍':'👎'),
  $('div',{class:'card c'},$('h1',{},q.ok?'נכון!':'לא נכון!'),$('p',{},q.why)),$('p',{class:'res c '+(hit?'ok':'no')},hit?`צדקת! ${Q_PTS} נקודות`:q.mine==null?'לא ענית הפעם':'הפעם טעית'),$('div',{class:'sp1'}))}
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
  const air=S?.phase==='play'&&ui.p&&ui.sky?.isConnected&&live();if(air)try{grab()}catch(e){console.warn(String(e))}
  if(S?.phase==='lobby'&&ui.c&&live()&&!seen){if(det)try{ui.k=det(video,'catch').palms.length?(ui.k||0)+1:0;seen=ui.k>1}catch{}const x=seen?SEEN:det?'מרימות יד מול המצלמה, לבדיקה':'טוענות את זיהוי התנועה…';if(ui.c.textContent!==x)ui.c.textContent=x}
  if(S?.phase==='quiz'&&ui.h){const t=now();let g=null;
    if(det&&stream&&video.videoWidth)try{g=det(video,'thumb')?.thumb??null}catch{}
    if(g&&g===Q.g){if(t-Q.up>500)vote(g==='up')}else{Q.g=g;Q.up=t}
    ui.h.firstChild.style.width=g?Math.min(100,(t-Q.up)/5)+'%':'0'}
  if(S?.phase==='faces'&&F.n<FACES.length){const t=now();
    if(det&&stream&&!F.sent&&video.videoWidth)try{const s=det(video,FACES[F.n].id==='date'?'hands':'face');if(ui.f){const x=s?'':s===null?'לא רואים אותך. להתקרב למצלמה':'טוענות את זיהוי הפרצופים…';if(ui.f.textContent!==x)ui.f.textContent=x}if(s){if(s.b){F.rest??={pitch:s.pitch,roll:s.roll};F.rest.pitch=Math.min(F.rest.pitch,s.pitch)}
      if(matches(FACES[F.n].id,s,F.rest,t-F.at>20000?.75:1)&&t-F.at>700){F.up??=t;if(t-F.up>450)did()}else F.up=null;
      if(ui.h)ui.h.firstChild.style.width=F.up?Math.min(100,(t-F.up)/4.5)+'%':'0'}}catch{}}
  setTimeout(watch,air?25:S?.phase==='lobby'?300:90)}
watch();

function row(p){return $('li',{class:p.me?'me':''},$('b',{},p.rank),face(p),$('span',{class:'n'},p.name,$('small',{},p.fruit)),$('b',{},p.score))}
function final(){
  const y=S.you,top=S.board.slice(0,3),rest=S.board.slice(3);
  put($('div',{class:'card d c'},$('h1',{},'לוח המנצחות')),
    $('ol',{class:'podium n'+top.length},top.map((p,i)=>$('li',{class:'p'+(i+1)+(p.me?' me':'')},face(p,'pod'),$('b',{class:'nm'},p.name),$('small',{},p.fruit),$('div',{class:'step'},$('b',{},p.rank),$('span',{},p.score+' נק׳'))))),
    rest.length>0&&$('ol',{class:'board',start:4},rest.map(row)),
    !S.board.some(p=>p.me)&&[$('p',{class:'sm c'},'המקום שלך'),$('ol',{class:'board'},row(y))],
    $('p',{class:'card c'},`${y.name}, אספת ${y.hits} פירות, עשית ${y.faces} פרצופים וצדקת ב-${y.right} משפטים. המאמץ שלך נשא פרי!`),
    S.host&&$('button',{onclick:begin},'משחק נוסף'),$('button',{class:'alt',onclick:()=>leave()},'יציאה'));scrollTo(0,0)}
function render(){
  const k=S.phase+S.game+(S.phase==='lobby'||S.phase==='final'?JSON.stringify([S.count,S.board,S.host,S.you]):S.phase==='faces'?S.you.faces:S.q?S.q.i:'');if(stream&&!camPhase())camOff();
  if(S.phase==='play'&&k===key){R.t0+=(endAt-PLAY*1000-R.t0)*.1;ui.m.textContent=S.count>1?`מקום ${S.you.rank} מתוך ${S.count}`:'';return}
  if(k===key)return;key=k;ui={};
  ({lobby,intro,play,fintro,faces,qintro,quiz,qshow,settle:()=>put($('div',{class:'sp1'}),$('div',{class:'card d c'},$('h1',{},'נגמר הזמן!'),$('p',{},'ועכשיו לשלב הבא…')),img('pomegranate','mid'),$('div',{class:'sp1'})),final})[S.phase]()}
(async function poll(){
  if(code&&S&&net)try{const p=S.phase;await act(R&&R.game===S.game&&(p==='play'||p==='settle')?{do:'score',game:R.game,score:R.score,hits:R.hits}:{do:'poll'})}catch(e){if(e.gone)leave('המשחק הזה הסתיים.')}
  const l=endAt?endAt-now():9e9;setTimeout(poll,S?.phase==='final'?4000:Math.max(120,Math.min(isHost?1000:2200+Math.random()*600,l+60+(isHost?0:Math.random()*250))))})();
addEventListener('hashchange',()=>{if(invite()&&invite()!==code)location.reload()});
(async()=>{const h=invite();if(!code||!name||(h&&h!==code)){code=null;keep('code',null);forget();return home()}
  put($('p',{class:'card g c'},'חוזרות למשחק…'));const room=restore();await link(!!room,room);for(let i=0;i<5;i++)try{await new Promise(r=>setTimeout(r,i||!room?900:0));return await act({do:'poll'})}catch(e){if(e.gone)break}
  net.close();net=null;code=null;keep('code',null);home('לא הצלחנו לחזור למשחק. אפשר להצטרף שוב.')})();
