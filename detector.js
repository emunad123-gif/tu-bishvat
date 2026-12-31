import {thumbOf} from './faces.js';
// זיהוי ידיים, הבעות ולייקים, כולו בטלפון. load() מחזירה פונקציה (video, kind), או null כשאי אפשר להפעיל.
// kind: 'catch' => {palms:[{x,y,r}]} · 'face' => {b, pitch, roll} · 'hands' => {hands} · 'thumb' => {thumb:'up'|'down'|null}
// undefined = הרכיב עוד נטען. null = לא רואים אף אחת.
const arOf=v=>(v.videoWidth||v.width)/(v.videoHeight||v.height);
export async function load(){
  if(globalThis.__testDetector)return globalThis.__testDetector;
  const V=await import('./ai/vision_bundle.mjs'),base=new URL('ai',import.meta.url).href,files=await V.FilesetResolver.forVisionTasks(base);
  let last=0;const time=()=>last=Math.max(last+1,Math.round(performance.now())),rest=()=>new Promise(r=>setTimeout(r,60));
  // תמונת בדיקה של דמות עם ידיים למעלה: יש טלפונים שבהם המעבד הגרפי לא מזהה כלום ולא מדווח, ואז עוברים למעבד הרגיל
  const im=new Image();im.src=base+'/check.jpg';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);
  const blank=document.createElement('canvas');blank.width=c.width;blank.height=c.height;blank.getContext('2d').fillRect(0,0,c.width,c.height);
  const make=async(C,m,o,see)=>{const go=async d=>{await rest();const x=await C.createFromOptions(files,{baseOptions:{modelAssetPath:`${base}/${m}.task`,delegate:d},runningMode:'VIDEO',...o});await rest();for(let i=0;i<3;i++)if(see(x,c)){for(let j=0;j<4;j++)see(x,blank);return x} // התמונה הריקה מנקה את המעקב
    x.close();throw Error(m+' '+d+': לא מזהה')};
    try{return await go('GPU')}catch(e){console.warn('GPU',String(e));return go('CPU')}};
  let face,thumb,pose;
  thumb=await make(V.GestureRecognizer,'gesture_recognizer',{numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.6,minTrackingConfidence:.5},(x,c)=>x.recognizeForVideo(c,time()).landmarks.length);
  (async()=>{try{pose=await make(V.PoseLandmarker,'pose_landmarker_lite',{numPoses:1},(x,c)=>x.detectForVideo(c,time()).landmarks.length)}catch(e){console.warn(String(e))}
    try{face=await make(V.FaceLandmarker,'face_landmarker',{numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true},(x,c)=>x.detectForVideo(c,time()).faceLandmarks.length)}catch(e){console.warn(String(e))}})();
  return(v,kind)=>{
    if(kind==='catch'){const ar=arOf(v),h=thumb.recognizeForVideo(v,time()).landmarks.map(p=>({x:(p[0].x+p[9].x)/2,y:(p[0].y+p[9].y)/2,r:Math.hypot((p[0].x-p[9].x)*ar,p[0].y-p[9].y)}));
      if(h.length||!pose)return{palms:h};
      // כף היד לא נראית (אגרוף, תנועה מהירה, מרחק): לפי הזרועות
      const p=pose.detectForVideo(v,time()).landmarks[0];if(!p)return{palms:[]};const w=Math.hypot((p[11].x-p[12].x)*ar,p[11].y-p[12].y);
      return{palms:[[15,17,19],[16,18,20]].filter(a=>p[a[0]].visibility>.7).map(a=>({x:(p[a[0]].x+p[a[1]].x+p[a[2]].x)/3,y:(p[a[0]].y+p[a[1]].y+p[a[2]].y)/3,r:w*.28})).filter(q=>q.x>0&&q.x<1&&q.y>0&&q.y<.9)}}
    if(kind==='thumb'){const r=thumb.recognizeForVideo(v,time()),g=r.gestures.map(x=>x[0]).filter(x=>x&&x.score>.5&&/^Thumb_/.test(x.categoryName)).sort((a,b)=>b.score-a.score)[0];return{thumb:g?g.categoryName==='Thumb_Up'?'up':'down':r.landmarks.map(p=>thumbOf(p,arOf(v))).find(Boolean)??null}}
    if(kind==='pose')return pose?pose.detectForVideo(v,time()).landmarks[0]??null:undefined;
    if(kind==='hands'){if(!pose)return;const p=pose.detectForVideo(v,time()).landmarks[0];if(!p)return null;
      // יד אחת מספיקה, כי היד השנייה אולי מחזיקה את הטלפון. היד צריכה להיות מעל הפה
      const mouth=(p[9].y+p[10].y)/2;return{hands:[15,16].some(i=>p[i].visibility>.5&&p[i].y<mouth)}}
    if(!face)return;const r=face.detectForVideo(v,time()),m=r.facialTransformationMatrixes?.[0]?.data;if(!m)return null;
    return{b:Object.fromEntries(r.faceBlendshapes[0].categories.map(c=>[c.categoryName,c.score])),pitch:Math.atan2(-m[9],m[10])*57.3,roll:Math.atan2(m[1],m[0])*57.3}}}

// גיבוי בלי זיהוי ידיים: כמה זזה התמונה בכל נקודה, מאז הדגימה הקודמת. עובד בכל טלפון וגם לפני שהזיהוי נטען
export function motion(){
  const W=48;let H=64,c,g,prev=null,at=0;
  return{reset(){prev=null},
    // מחזירה פונקציה (x,y,r) באחוזים מהמסך => חלק השטח שזז, או null כשאין עדיין מה להשוות
    sample(v,w,h,t){if(t-at<70)return null;at=t;const hh=Math.round(W*h/w);if(!c||hh!==H){H=hh;c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d',{willReadFrequently:true});prev=null}
      const k=Math.max(W/v.videoWidth,H/v.videoHeight),dw=v.videoWidth*k,dh=v.videoHeight*k;g.setTransform(-1,0,0,1,W,0);g.drawImage(v,(W-dw)/2,(H-dh)/2,dw,dh);
      const d=g.getImageData(0,0,W,H).data,cur=new Float32Array(W*H);let all=0;for(let i=0;i<cur.length;i++)cur[i]=d[4*i]*.3+d[4*i+1]*.6+d[4*i+2]*.1;
      const old=prev;prev=cur;if(!old)return null;const on=cur.map((x,i)=>Math.abs(x-old[i])>24?1:0);for(const x of on)all+=x;
      if(all>on.length*.55)return null; // כל התמונה זזה: הטלפון עצמו זז או שהאור השתנה
      return(x,y,r)=>{const X=x*W,Y=y*H,q=r*W;let n=0,s=0;for(let j=Math.max(0,Math.ceil(Y-q));j<=Math.min(H-1,Y+q);j++)for(let i=Math.max(0,Math.ceil(X-q));i<=Math.min(W-1,X+q);i++)if((i-X)**2+(j-Y)**2<=q*q){n++;s+=on[j*W+i]}return n?s/n:0}}}}

// למסך ההקרנה: שתי משתתפות באותה תמונה. מחזירה פונקציה (video) => עד שני שלדי גוף
export async function loadTwo(){
  if(globalThis.__testTwo)return globalThis.__testTwo;
  const V=await import('./ai/vision_bundle.mjs'),base=new URL('ai',import.meta.url).href,files=await V.FilesetResolver.forVisionTasks(base);let last=0;const time=()=>last=Math.max(last+1,Math.round(performance.now()));
  const im=new Image();im.src=base+'/check.jpg';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');
  for(const delegate of['GPU','CPU'])try{const x=await V.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:base+'/pose_landmarker_lite.task',delegate},runningMode:'VIDEO',numPoses:2});
    g.drawImage(im,0,0);let ok=0;for(let i=0;i<3;i++)ok+=x.detectForVideo(c,time()).landmarks.length;if(!ok&&delegate==='GPU'){x.close();continue}g.fillRect(0,0,c.width,c.height);for(let i=0;i<4;i++)x.detectForVideo(c,time());return v=>x.detectForVideo(v,time()).landmarks}catch(e){if(delegate==='CPU')throw e}}
