// שלב הפרצופים: שבעת המינים לפי סדר הפסוק, לכל אחד הבעה שנובעת מהתוכן שלו.
export const FACES=[
{id:'wheat',name:'חיטה',act:'להוריד את הראש למטה',why:'דווקא השיבולת המלאה בגרגירים מתכופפת.'},
{id:'barley',name:'שעורה',act:'להטות את הראש הצידה',why:'השעורה מתנועעת ברוח, וממשיכה לצמוח.'},
{id:'grape',name:'ענבים',act:'חיוך ענק',why:'מענבי הגפן עושים יין, "ויין ישמח לבב אנוש".'},
{id:'fig',name:'תאנה',act:'קריצה',why:'התאנים לא מבשילות יחד: אחת כבר ערה, ואחת עוד ישנה.'},
{id:'pomegranate',name:'רימון',act:'לפתוח פה גדול',why:'רימון בשל נפתח, ומגלה כמה הוא מלא בפנים.'},
{id:'olive',name:'זית',act:'לעצום עיניים חזק',why:'רק כשכותשים את הזית יוצא ממנו שמן. מאמץ נושא פרי!'},
{id:'date',name:'תמר',act:'ידיים למעלה!',tip:'אפשר גם יד אחת, אם השנייה מחזיקה את הטלפון.',why:'"צדיק כתמר יפרח": התמר גבוה וזקוף.'}];
export const FACE_PTS=20,FACE_TIME=90;
// s: {b: הבעות 0–1, pitch/roll: זוויות הראש במעלות (pitch חיובי = למטה), hands: שתי הידיים מעל הכתפיים}; n: זוויות המנוחה
// אגודל לפי צורת היד, גם כשהוא באלכסון: שלוש אצבעות לפחות מקופלות, האגודל ישר ופונה למעלה או למטה. ar = רוחב חלקי גובה
export function thumbOf(p,ar=1){
  const d=(a,b)=>Math.hypot((p[a].x-p[b].x)*ar,p[a].y-p[b].y),size=d(0,9);
  const curled=[[8,6],[12,10],[16,14],[20,18]].filter(([tip,mid])=>d(tip,0)<d(mid,0)*1.08).length;
  const out=d(4,2)>size*.45&&d(4,5)>size*.45,k=(p[4].y-p[2].y)/d(4,2);
  return curled>=3&&out&&Math.abs(k)>.45?k<0?'up':'down':null}
export function matches(id,s,n={pitch:0,roll:0},e=1){ // e<1: מקלות, כשפרצוף לא נקלט זמן רב
  if(id==='date')return!!s.hands;if(!s.b)return false;
  const b=k=>s.b[k]||0,l=b('eyeBlinkLeft'),r=b('eyeBlinkRight'),smile=(b('mouthSmileLeft')+b('mouthSmileRight'))/2;
  switch(id){
    case'wheat':return s.pitch-n.pitch>16*e;
    case'barley':return Math.abs(s.roll-n.roll)>16*e;
    case'grape':return smile>.78*e;
    case'fig':return Math.max(l,r)>.36*e&&Math.min(l,r)<.32&&Math.abs(l-r)>.2*e;
    case'pomegranate':return b('jawOpen')>.5*e;
    case'olive':return l>.5*e&&r>.5*e;
  }return false}
