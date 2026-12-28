import {thumbOf} from './faces.js';
// זיהוי הבעות, ידיים ולייקים, כולו בטלפון. load() מחזירה פונקציה (video, kind), או null כשאי אפשר להפעיל.
// kind: 'catch' => {palms:[{x,y,r}]} · 'face' => {b, pitch, roll} · 'hands' => {hands} · 'thumb' => {thumb:'up'|'down'|null}
export async function load(){
  if(globalThis.__testDetector)return globalThis.__testDetector;
  const V=await import('./ai/vision_bundle.mjs'),base=new URL('ai',import.meta.url).href,files=await V.FilesetResolver.forVisionTasks(base);
  const rest=()=>new Promise(r=>setTimeout(r,60)),make=async(C,m,o)=>{await rest();const go=d=>C.createFromOptions(files,{baseOptions:{modelAssetPath:`${base}/${m}.task`,delegate:d},runningMode:'VIDEO',...o});try{return await go('GPU')}catch(e){console.warn('GPU',String(e));return go('CPU')}};
  const face=await make(V.FaceLandmarker,'face_landmarker',{numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true}),
    thumb=await make(V.GestureRecognizer,'gesture_recognizer',{numHands:2}),pose=await make(V.PoseLandmarker,'pose_landmarker_lite',{numPoses:1});
  let last=0;const time=()=>last=Math.max(last+1,Math.round(performance.now()));
  const det=(v,kind)=>{
    if(kind==='catch'){const ar=(v.videoWidth||v.width)/(v.videoHeight||v.height);return{palms:thumb.recognizeForVideo(v,time()).landmarks.map(p=>({x:(p[0].x+p[9].x)/2,y:(p[0].y+p[9].y)/2,r:Math.hypot((p[0].x-p[9].x)*ar,p[0].y-p[9].y)}))}}
    if(kind==='thumb'){const r=thumb.recognizeForVideo(v,time()),g=r.gestures.map(x=>x[0]).filter(x=>x&&x.score>.5&&/^Thumb_/.test(x.categoryName)).sort((a,b)=>b.score-a.score)[0];return{thumb:g?g.categoryName==='Thumb_Up'?'up':'down':r.landmarks.map(p=>thumbOf(p,(v.videoWidth||v.width)/(v.videoHeight||v.height))).find(Boolean)??null}}
    if(kind==='hands'){const p=pose.detectForVideo(v,time()).landmarks[0];if(!p)return null;
      // יד אחת מספיקה, כי היד השנייה אולי מחזיקה את הטלפון. היד צריכה להיות מעל הפה
      const mouth=(p[9].y+p[10].y)/2;return{hands:[15,16].some(i=>p[i].visibility>.5&&p[i].y<mouth)}}
    const r=face.detectForVideo(v,time()),m=r.facialTransformationMatrixes?.[0]?.data;if(!m)return null;
    return{b:Object.fromEntries(r.faceBlendshapes[0].categories.map(c=>[c.categoryName,c.score])),pitch:Math.atan2(-m[9],m[10])*57.3,roll:Math.atan2(m[1],m[0])*57.3}};
  // הפעלה ראשונה איטית, ולכן עושים אותה לפני המשחק
  const c=document.createElement('canvas');c.width=320;c.height=240;c.getContext('2d').fillRect(0,0,320,240);for(const k of['face','hands','thumb']){await rest();det(c,k)}
  return det}
