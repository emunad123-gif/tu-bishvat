// השלב הרביעי: עוזרות לעץ לצמוח, בתנועות של כל הגוף. כל תנועה מגדילה את העץ. מי שמשלימה ראשונה מנצחת.
// kf(t) = איך הדמות שמדגימה עומדת בזמן t: down ירידה, hop קפיצה, side צעד הצידה, turn סיבוב (0–1), h כפות הידיים ביחס לכתפיים. המידות ביחידות של רוחב כתפיים
const REST=[[.6,1.35],[-.6,1.35]],UP=[[.75,-1.3],[-.75,-1.3]],wave=(t,ms)=>(1-Math.cos(t/ms*Math.PI*2))/2,ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const HOP=(t,ms)=>({hop:.75*Math.max(0,Math.sin(t/ms*Math.PI*2)),h:Math.sin(t/ms*Math.PI*2)>0?[[1,-.2],[-1,-.2]]:REST});
export const MOVES=[
{id:'sit',act:'לשבת!',tip:'עומדות, ואז יורדות למטה כמו זרע באדמה',kf:t=>{const u=t%3000,d=ease((u-900)/500)*(1-ease((u-2700)/300));return{down:1.5*d,h:d>.5?[[.3,.7],[-.3,.7]]:REST}}},
{id:'up',act:'לקום!',tip:'הנבט יוצא מהאדמה',kf:t=>({down:1.5*(1-ease((t%2200)/900)),h:REST})},
{id:'jump',n:2,line:true,act:'לקפוץ מעל הקו!',tip:'פעמיים. הגזע גובה',kf:t=>HOP(t,1300)},
{id:'step',act:'צעד ימינה, צעד שמאלה!',tip:'השורשים מתפשטים לצדדים',kf:t=>({side:1.1*Math.sin(t/2000*Math.PI*2),h:REST})},
{id:'squat',n:2,act:'לשבת ולקום!',tip:'פעמיים. משקות את העץ',kf:t=>({down:1.4*wave(t,1800),h:[[.4,.5],[-.4,.5]]})},
{id:'spin',act:'להסתובב!',tip:'סיבוב שלם במקום. הרוח נושבת בעלים',kf:t=>({turn:(t%3400)/3400,h:[[1.1,.7],[-1.1,.7]]})},
{id:'arms',act:'ידיים למעלה!',tip:'הענפים נפתחים. מחזיקות רגע',kf:t=>({h:UP.map(([x,y])=>[x*(1+.15*wave(t,1200)),y])})},
{id:'jump',n:3,line:true,act:'לקפוץ ולקטוף פרי!',tip:'שלוש פעמים, מעל הקו',kf:t=>{const q=HOP(t,1150);return{...q,h:q.hop>.05?UP:REST}}}];
export const TREE=90,STEP_PTS=15,BONUS=[30,20,10],LINE=.17;
// נקודות השלד של MediaPipe -> מידות הגוף, ביחידות של גובה התמונה. ar = רוחב התמונה חלקי הגובה. hips: רואים גם את האגן
export function pose(p,ar){
  const m=(i,j)=>[(p[i].x+p[j].x)/2*ar,(p[i].y+p[j].y)/2],[x,y]=m(11,12),[hx,hy]=m(23,24),sw=(p[11].x-p[12].x)*ar;
  return{x,y,sw,len:Math.max(.05,Math.hypot(x-hx,y-hy)),nose:p[0].y,arms:[15,16].every(i=>p[i].y<p[0].y),hips:[23,24].every(i=>(p[i].visibility??1)>.4&&p[i].y<1)}}
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
// עוקבת אחרי תנועה אחת. c נשמר בין התנועות: stand = גובה הכתפיים בעמידה, len = אורך הגו, w = רוחב הכתפיים. מחזירה 0–1. e<1 מקל, כשתנועה לא נקלטת זמן רב
export function tracker(m,c={}){
  let ys=[],n=0,air=false,low=false,bottom=null,since=null,lo=null,hi=null,d=0,thin=false,thins=0,back=false,t0=null;const need=m.n||1;
  const hold=(ok,t,ms)=>{if(!ok){since=null;return 0}since??=t;return Math.min(1,(t-since)/ms)};
  return(q,t,e=1)=>{
    t0??=t;const low1=['sit','up','squat'].includes(m.id);
    ys.push([t,q.y]);ys=ys.filter(a=>t-a[0]<1600);{const v=(low1?ys.filter(a=>t-a[0]<500):ys).map(a=>a[1]),k=med(v);if(v.length>(low1?3:5)&&Math.max(...v)-Math.min(...v)<.14*q.len&&(!low1||k-(c.stand??k)<.15*q.len))c.stand=k} // גובה העמידה מתעדכן רק כשעומדות
    if(Math.abs(q.y-(c.stand??q.y))<.15*q.len){c.len=c.len?c.len*.9+q.len*.1:q.len;c.w=Math.max((c.w||0)*.995,Math.abs(q.sw))}
    c.stand??=q.y;c.len??=q.len;c.w??=Math.abs(q.sw);
    const drop=(q.y-c.stand)/c.len;
    switch(m.id){
      case'sit':return hold(drop>.38*e,t,600);
      case'up':bottom=Math.max(bottom??q.y,q.y);return drop<.15||(bottom-q.y)/c.len>.45?hold(true,t,250):hold(false);
      case'squat':if(drop>.38*e)low=true;else if(low&&drop<.18){low=false;n++}return Math.min(1,(n+(low?.5:0))/need);
      case'jump':if(ys.length<=5)return 0;if(drop<-LINE*e)air=true;else if(air&&drop>-.07){air=false;n++}return Math.min(1,n/need);
      case'step':if(lo===null)lo=hi=q.x;lo=Math.min(lo,q.x);hi=Math.max(hi,q.x);{const a=.5*e*c.len;if(d<=0&&q.x-lo>a){d=1;n++;hi=q.x}else if(d>=0&&hi-q.x>a){d=-1;n++;lo=q.x}}return Math.min(1,n/2);
      case'spin':{const k=q.sw/c.w;if(k<-.2)back=true;if(k<.45&&!thin){thin=true;thins++;since??=t}else if(k>.55&&thin){thin=false;if(back||thins>=(e<1?1:2))n=1}return n?1:back?.6:thins?.3:0}
      case'arms':return hold(q.arms,t,800)}
    return 0}}
// גובה הקו לקפיצה, באחוזים מגובה התמונה: מעט מעל קצה הראש
export const lineAt=(c,nose)=>nose-c.len*(LINE+.33);
// הדמות מאוירת (img/poses.webp): תשע תנוחות באותו קנה מידה. לכל אחת: מיקום בגיליון, רוחב, גובה וציר הגוף
const P={stand:[0,147,503,75],sit:[153,197,347,86],jump:[356,416,444,205],reach:[778,204,497,109],step:[988,328,483,175],squat:[1322,214,372,109],back:[1542,283,498,139],side:[1831,209,495,83],arms:[2046,385,504,189]};
let sheet;export const loadPoses=()=>{if(!sheet){sheet=new Image();sheet.src='img/poses.webp'}return sheet};
export const poseOf=k=>{const{h,down=0,hop=0,side=0,turn}=k,up=h[0][1]<-1;if(turn!==undefined)return[['stand'],['side'],['back'],['side',1]][Math.round(turn*4)%4];
  if(hop>.05)return[up?'reach':'jump'];if(down>.7)return['sit'];if(down>.3)return['squat'];if(Math.abs(side)>.3)return['step',side<0];return[up?'arms':'stand']};
export function draw(g,W,H,m,t){
  const s=loadPoses();g.clearRect(0,0,W,H);if(!s.complete||!s.naturalWidth)return;
  const k=m.kf(t),[id,flip]=poseOf(k),[x,w,h,ax]=P[id],z=Math.min(W/430,H/640),fy=H-14*z,y=fy-(k.hop||0)*150*z,cx=W/2+(k.side||0)*70*z;
  g.fillStyle='#1c1e1a22';g.beginPath();g.ellipse(cx,fy,(75-(k.hop||0)*25)*z,9*z,0,0,7);g.fill();
  if(m.line){g.strokeStyle='#8e2032';g.lineWidth=6*z;g.setLineDash([18*z,12*z]);g.beginPath();g.moveTo(8*z,fy-520*z);g.lineTo(W-8*z,fy-520*z);g.stroke();g.setLineDash([])}
  g.save();g.translate(cx,y);if(flip)g.scale(-1,1);g.drawImage(s,x,0,w,h,-ax*z,-h*z,w*z,h*z);g.restore()}
