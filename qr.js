// ברקוד לקישור ההצטרפות, נוצר במחשב עצמו. גרסה 4 או 5, תיקון שגיאות L, מסכה 0.
export function qr(text){
  const b=[...new TextEncoder().encode(text)],v=b.length<=78?4:5,D=v===4?80:108,E=v===4?20:26,N=17+4*v;if(b.length>106)throw Error('ארוך מדי');
  const bits=[];const add=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>i&1)};add(4,4);add(b.length,8);b.forEach(x=>add(x,8));add(0,Math.min(4,D*8-bits.length));while(bits.length%8)bits.push(0);
  const d=[];for(let i=0;i<bits.length;i+=8)d.push(parseInt(bits.slice(i,i+8).join(''),2));for(let i=0;d.length<D;i++)d.push(i%2?17:236);
  const ex=[],lg=[];for(let i=0,x=1;i<255;i++){ex[i]=x;lg[x]=i;x<<=1;if(x>255)x^=285}const mul=(a,c)=>a&&c?ex[(lg[a]+lg[c])%255]:0;
  let g=[1];for(let i=0;i<E;i++){const n=Array(g.length+1).fill(0);g.forEach((c,j)=>{n[j]^=c;n[j+1]^=mul(c,ex[i])});g=n}
  const r=[...d,...Array(E).fill(0)];for(let i=0;i<D;i++){const c=r[i];if(c)g.forEach((y,j)=>r[i+j]^=mul(y,c))}const all=[...d,...r.slice(D)];
  const m=Array.from({length:N},()=>Array(N).fill(null)),set=(y,x,k)=>{if(y>=0&&x>=0&&y<N&&x<N)m[y][x]=k?1:0};
  for(const[Y,X]of[[0,0],[0,N-7],[N-7,0]])for(let y=-1;y<8;y++)for(let x=-1;x<8;x++)set(Y+y,X+x,x>=0&&y>=0&&x<7&&y<7&&(x%6===0||y%6===0||(x>1&&x<5&&y>1&&y<5)));
  const c=N-7;for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)set(c+y,c+x,Math.max(Math.abs(x),Math.abs(y))!==1);
  for(let i=8;i<N-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  let f=1<<3,e=f<<10;for(let i=14;i>=10;i--)if(e>>i&1)e^=0x537<<(i-10);f=((f<<10)|e)^0x5412;const F=i=>f>>i&1; // L, מסכה 0
  for(let i=0;i<15;i++){const y=i<6?i:i<8?i+1:N-15+i,x=i<8?N-1-i:i===8?7:14-i;set(y,8,F(i));set(8,x,F(i))}set(N-8,8,1);
  let i=0;for(let x=N-1;x>0;x-=2){if(x===6)x--;for(let k=0;k<N;k++){const y=((x+1)&2)===0?N-1-k:k;for(const X of[x,x-1])if(m[y][X]===null){const bit=i<all.length*8?all[i>>3]>>(7-i%8)&1:0;i++;m[y][X]=bit^((y+X)%2===0?1:0)}}}
  return m}
