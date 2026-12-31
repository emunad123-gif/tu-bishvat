// התקשורת בין הטלפונים. הטלפון של המדריכה מנהל את המשחק, והשאר שולחים אליו בקשות דרך שרתי הודעות ציבוריים.
// הכול מוצפן במפתח שנגזר משם הקבוצה. מי שיודעת או מנחשת את שם הקבוצה יכולה להצטרף אליה, ולכן כדאי שם מיוחד.
import {connect} from './mqtt.js';
export const RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const PIC_LIFE=3600,b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
export const token=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
// שם הקבוצה הוא המפתח: כל מי שכותבת אותו שם מגיעה לאותו משחק. גרשיים, רווחים כפולים ואותיות גדולות לא משנים
export const plain=s=>String(s||'').normalize('NFKC').replace(/["'`׳״“”‘’]/g,'').replace(/\s+/g,' ').trim().toLowerCase().slice(0,30);
export async function codeOf(group){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(plain(group)),'PBKDF2',false,['deriveBits']);return b64(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('tu-bishvat'),iterations:300000},k,96)))}
export async function join({secret,host=null,onpic=()=>{},relays=RELAYS}){
  const topic='mm/'+[...(await sha(secret+'|topic')).slice(0,12)].map(x=>x.toString(16).padStart(2,'0')).join(''),key=await crypto.subtle.importKey('raw',await sha(secret+'|key'),'AES-GCM',false,['encrypt','decrypt']);
  const seal=async u=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,u)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o};
  const open=async u=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},key,u.slice(12)));
  const pack=o=>seal(new TextEncoder().encode(JSON.stringify(o))),unpack=async u=>JSON.parse(new TextDecoder().decode(await open(u)));
  const me=token(9),wait=new Map(),pics=new Map(),mine=new Map();let n=0;
  const got=async(link,t,data)=>{try{
    if(t.startsWith(topic+'/pic/')){const k=t.slice(topic.length+5);if(!data.length||pics.has(k))return;const p=await open(data);if(p[0]!==0xff||p[1]!==0xd8||p[2]!==0xff||p.length>40000)return;pics.set(k,URL.createObjectURL(new Blob([p],{type:'image/jpeg'})));onpic(k,pics.get(k));return}
    const m=await unpack(data);
    if(t===topic+'/up'&&host){let r;try{r={id:m.id,v:host(m.b,true)}}catch(e){r={id:m.id,error:e.message,gone:e.gone}}if(/^[\w-]{12}$/.test(m.me))link.send(topic+'/to/'+m.me,await pack(r))}
    else if(t===topic+'/to/'+me){const w=wait.get(m.id);if(w){wait.delete(m.id);m.error?w.no(Object.assign(Error(m.error),{gone:m.gone,known:true})):w.ok(m.v)}}}catch{}};
  const links=relays.map(url=>{const l=connect(url,[host?topic+'/up':topic+'/to/'+me,topic+'/pic/+'],(t,d)=>got(l,t,d),()=>{for(const[k,v]of mine)l.send(topic+'/pic/'+k,v,PIC_LIFE)});return l});
  const once=(b,ms=4500)=>new Promise(async(ok,no)=>{const id=++n,d=await pack({id,me,b});wait.set(id,{ok,no});setTimeout(()=>{if(wait.delete(id))no(Error('אין תשובה'))},ms);let sent=false;for(const l of links)if(l.up)sent=l.send(topic+'/up',d)||sent;if(!sent&&wait.delete(id))setTimeout(()=>no(Error('אין חיבור')),700)});
  return{online:()=>links.some(l=>l.up),pic:k=>pics.get(k),
    async call(b,tries=1,ms){if(host)return host(b);for(;;)try{return await once(b,ms)}catch(e){if(e.known||--tries<1)throw e}},
    // התמונה נשמרת בשרתי ההודעות מוצפנת, ונמחקת מהם אחרי שעה
    async share(bytes){const k=token(12),d=await seal(bytes);mine.set(k,d);pics.set(k,URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'})));for(const l of links)l.send(topic+'/pic/'+k,d,PIC_LIFE);return k},
    close(){for(const l of links)l.close()}}}
