// לקוח MQTT 5 קטן מעל WebSocket, רק מה שהמשחק צריך: התחברות, הרשמה לנושאים, שליחה, וחיבור מחדש.
const enc=new TextEncoder(),dec=new TextDecoder();
const str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]},num=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;o.push(b)}while(n);return o};
const pack=(head,...parts)=>{const len=parts.reduce((a,p)=>a+p.length,0),l=num(len),u=new Uint8Array(1+l.length+len);u[0]=head;u.set(l,1);let i=1+l.length;for(const p of parts){u.set(p,i);i+=p.length}return u};
const read=(b,i)=>{let n=0,m=1,k=0;for(;;){if(i>=b.length||k++>3)return null;const x=b[i++];n+=(x&127)*m;m*=128;if(x<128)return[n,i]}};
export function connect(url,topics,onmsg,onup=()=>{}){
  let ws,ping,wait=500,closed=false;const me={up:false,send,close(){closed=true;clearInterval(ping);me.up=false;try{ws.close()}catch{}}};
  function send(topic,data,keep=0){if(!me.up)return false;ws.send(pack(0x30|(keep?1:0),str(topic),keep?[5,2,keep>>>24&255,keep>>>16&255,keep>>>8&255,keep&255]:[0],data));return true}
  function open(){
    if(closed)return;let buf=new Uint8Array(0);try{ws=new WebSocket(url,'mqtt')}catch{return}const s=ws;s.binaryType='arraybuffer';
    const slow=setTimeout(()=>s.close(),9000);
    s.onopen=()=>s.send(pack(0x10,str('MQTT'),[5,2,0,40,0],str('mm'+Math.random().toString(36).slice(2,14))));
    s.onmessage=e=>{const x=new Uint8Array(e.data),j=new Uint8Array(buf.length+x.length);j.set(buf);j.set(x,buf.length);buf=j;
      for(;;){const r=buf.length>1&&read(buf,1);if(!r||buf.length<r[0]+r[1])return;const h=buf[0],b=buf.slice(r[1],r[1]+r[0]);buf=buf.slice(r[1]+r[0]);
        if(h>>4===2){if(b[1]){s.close();return}clearTimeout(slow);wait=500;me.up=true;s.send(pack(0x82,[0,1,0],...topics.map(t=>[...str(t),0])));clearInterval(ping);ping=setInterval(()=>{if(s.readyState===1)s.send(new Uint8Array([0xc0,0]))},25000)}
        else if(h>>4===9)onup();
        else if(h>>4===3){const n=b[0]<<8|b[1],t=dec.decode(b.slice(2,2+n)),p=read(b,2+n);if(p)onmsg(t,b.slice(p[0]+p[1]))}}};
    s.onclose=()=>{clearTimeout(slow);if(s!==ws)return;clearInterval(ping);me.up=false;if(!closed)setTimeout(open,wait=Math.min(wait*1.7,8000))};s.onerror=()=>{}}
  open();return me}
