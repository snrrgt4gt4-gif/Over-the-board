const F='abcdefgh',sq=i=>F[i&7]+(8-(i>>4)),idx=s=>(8-+s[1])*16+F.indexOf(s[0]);
const col=p=>p===p.toUpperCase()?'w':'b',opp=c=>c==='w'?'b':'w';
const D={n:[-33,-31,-18,-14,14,18,31,33],b:[-17,-15,15,17],r:[-16,-1,1,16],k:[-17,-16,-15,-1,1,15,16,17]};D.q=D.k;
function fromFEN(f){const[p,t,c,e,h='0',n='1']=f.split(' '),b=Array(128).fill(null);
 p.split('/').forEach((row,r)=>{let x=0;for(const ch of row){if(ch>'0'&&ch<'9')x+=+ch;else b[r*16+x++]=ch}});
 return{b,t,c:c.replace('-',''),ep:e==='-'?-1:idx(e),h:+h,n:+n}}
const start=()=>fromFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
function attacked(s,i,by){const b=s.b,is=(j,ts)=>!(j&0x88)&&b[j]&&col(b[j])===by&&ts.includes(b[j].toLowerCase());
 const pd=by==='w'?16:-16;if(is(i+pd-1,'p')||is(i+pd+1,'p'))return true;
 if(D.n.some(d=>is(i+d,'n'))||D.k.some(d=>is(i+d,'k')))return true;
 for(const[ds,ts]of[[D.r,'rq'],[D.b,'bq']])for(const d of ds)for(let j=i+d;!(j&0x88);j+=d)if(b[j]){if(is(j,ts))return true;break}
 return false}
const inCheck=(s,c=s.t)=>attacked(s,s.b.indexOf(c==='w'?'K':'k'),opp(c));
function pseudo(s){const m=[],b=s.b,us=s.t;
 for(let i=0;i<120;i++){if(i&0x88||!b[i]||col(b[i])!==us)continue;const t=b[i].toLowerCase();
  const add=(to,x={})=>{if(t==='p'&&(to>>4)%7===0)for(const pr of'qrbn')m.push({from:i,to,pr,...x});else m.push({from:i,to,...x})};
  if(t==='p'){const d=us==='w'?-16:16,j=i+d;
   if(!b[j]){add(j);if((i>>4)===(us==='w'?6:1)&&!b[j+d])add(j+d,{dbl:j})}
   for(const k of[j-1,j+1])if(!(k&0x88)){if(b[k]&&col(b[k])!==us)add(k);else if(k===s.ep)add(k,{ep:true})}
  }else for(const d of D[t])for(let j=i+d;!(j&0x88);j+=d){if(!b[j]||col(b[j])!==us)add(j);if(b[j]||t==='n'||t==='k')break}
  if(t==='k'&&i===(us==='w'?116:4)&&!inCheck(s)){const[K,Q]=us==='w'?'KQ':'kq',R=us==='w'?'R':'r',o=opp(us);
   if(s.c.includes(K)&&b[i+3]===R&&!b[i+1]&&!b[i+2]&&!attacked(s,i+1,o))add(i+2,{castle:1});
   if(s.c.includes(Q)&&b[i-4]===R&&!b[i-1]&&!b[i-2]&&!b[i-3]&&!attacked(s,i-1,o))add(i-2,{castle:-1})}}
 return m}
function make(s,m){const b=s.b.slice(),p=b[m.from],cap=b[m.to];
 b[m.to]=m.pr?(s.t==='w'?m.pr.toUpperCase():m.pr):p;b[m.from]=null;
 if(m.ep)b[m.to+(s.t==='w'?16:-16)]=null;
 if(m.castle){const r=m.castle>0?m.from+3:m.from-4;b[m.from+m.castle]=b[r];b[r]=null}
 let c=s.c;for(const[q,l]of[[116,'KQ'],[4,'kq'],[119,'K'],[112,'Q'],[7,'k'],[0,'q']])if(m.from===q||m.to===q)for(const x of l)c=c.replace(x,'');
 return{b,c,t:opp(s.t),ep:m.dbl??-1,h:p.toLowerCase()==='p'||cap?0:s.h+1,n:s.n+(s.t==='b')}}
const legal=s=>pseudo(s).filter(m=>!inCheck(make(s,m),s.t));
const uci=m=>sq(m.from)+sq(m.to)+(m.pr||'');
function san(s,m,all=legal(s)){const p=s.b[m.from].toUpperCase(),x=s.b[m.to]||m.ep?'x':'';let r;
 if(m.castle)r=m.castle>0?'O-O':'O-O-O';
 else if(p==='P')r=(x?F[m.from&7]+'x':'')+sq(m.to)+(m.pr?'='+m.pr.toUpperCase():'');
 else{const o=all.filter(a=>a.to===m.to&&a.from!==m.from&&s.b[a.from]===s.b[m.from]);let d='';
  if(o.length)d=!o.some(a=>(a.from&7)===(m.from&7))?F[m.from&7]:!o.some(a=>(a.from>>4)===(m.from>>4))?sq(m.from)[1]:sq(m.from);
  r=p+d+x+sq(m.to)}
 const n=make(s,m);if(inCheck(n))r+=legal(n).length?'+':'#';return r}
function parse(s,text){let t=text.replace(/\s|e\.p\.|[+#!?=]/g,'').replace(/0/g,'O').replace(/^o-o(-o)?$/i,x=>x.toUpperCase());
 if(!t)return{err:'Please enter a move.'};
 const all=legal(s),clean=m=>san(s,m,all).replace(/[+#=]/g,'');
 const forms=m=>{const c=clean(m),p=s.b[m.from].toUpperCase(),f=sq(m.from),out=[c];
  if(p!=='P'&&!m.castle){const x=c.includes('x')?'x':'';for(const d of[f[0],f[1],f])out.push(p+d+x+sq(m.to))}return out};
 let hit=all.filter(m=>forms(m).includes(t));
 if(!hit.length)hit=all.filter(m=>uci(m)===t.toLowerCase());
 if(!hit.length&&!/^bx?[a-h]/.test(t))hit=all.filter(m=>forms(m).some(f=>f.toLowerCase()===t.toLowerCase()));
 if(!hit.length&&/^bx?[a-h]/.test(t))hit=all.filter(m=>s.b[m.from].toLowerCase()==='b'&&forms(m).some(f=>f.toLowerCase()===t.toLowerCase())&&!/^bx[ac]/.test(t));
 if(!hit.length)hit=all.filter(m=>s.b[m.from].toUpperCase()+(s.b[m.to]?'x':'')+sq(m.to)===t[0].toUpperCase()+t.slice(1)&&s.b[m.from].toUpperCase()!=='P');
 if(hit.length===1)return{move:hit[0]};
 if(hit.length)return{err:'Two or more pieces can make that move. Please specify which one, e.g. '+hit.map(m=>san(s,m,all)).join(' or ')+'.'};
 if(all.some(m=>m.pr&&clean(m).toLowerCase().slice(0,-1)===t.toLowerCase()))return{err:'Say what the pawn becomes, e.g. '+t+'=Q.'};
 if(/^([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8][QRBN]?|[a-h][1-8][a-h][1-8][qrbn]?|O-O(-O)?)$/i.test(t))return{err:'That move is not legal in the current position.'+(inCheck(s)?' You are in check.':'')};
 return{err:'Move not recognised. Try e4, Nf3 or e2e4.'}}
const key=s=>s.b.map(p=>p||'.').join('')+s.t+s.c+(s.ep>=0&&legal(s).some(m=>m.ep)?s.ep:'');
function replay(list){let s=start();const sans=[],seen={[key(s)]:1};let reps=1;
 for(const u of list){const all=legal(s),m=all.find(a=>uci(a)===u);if(!m)throw Error('Saved game is damaged');sans.push(san(s,m,all));s=make(s,m);const k=key(s);reps=seen[k]=(seen[k]||0)+1}
 return{s,sans,seen,over:result(s,reps)}}
function result(s,reps=1){if(!legal(s).length)return inCheck(s)?{r:s.t==='w'?'0-1':'1-0',why:'Checkmate. '+(s.t==='w'?'Black':'White')+' wins.'}:{r:'1/2-1/2',why:'Draw by stalemate.'};
 const rest=s.b.map((p,i)=>p&&p.toLowerCase()!=='k'?[p.toLowerCase(),((i>>4)+(i&7))%2]:null).filter(Boolean);
 let why=!rest.length||(rest.length===1&&'bn'.includes(rest[0][0]))||rest.every(a=>a[0]==='b'&&a[1]===rest[0][1])?'insufficient material':reps>=3?'threefold repetition':s.h>=100?'the fifty-move rule':null;
 return why?{r:'1/2-1/2',why:'Draw by '+why+'.'}:null}
const V={p:100,n:320,b:330,r:500,q:900,k:0};
function score(s){let v=0,mat=0;const all=[],K={};for(let i=0;i<120;i++){const p=!(i&0x88)&&s.b[i];if(!p)continue;const t=p.toLowerCase();if(t==='k')K[col(p)]=i;else if(t!=='p')mat+=V[t];all.push([i,p,t])}
 const end=mat<=2600,mid=i=>Math.abs((i&7)-3.5)+Math.abs((i>>4)-3.5);
 for(const[i,p,t]of all){const w=col(p)==='w',f=i&7,r=i>>4,adv=w?6-r:r-1;
  let x=V[t]+(t==='k'?0:14-2*mid(i)*(t==='r'||t==='q'?.3:1));
  if(t==='p')x+=end?adv*adv*4:adv*4;if(t==='k'){if(end)x+=30-8*mid(i);else if(r===(w?7:0)&&(f<3||f>5))x+=25}v+=w?x:-x}
 if(end&&Math.abs(v)>300){const l=K[v>0?'b':'w'],d=Math.abs((K.w&7)-(K.b&7))+Math.abs((K.w>>4)-(K.b>>4));v+=Math.sign(v)*Math.round(10*mid(l)+4*(14-d))}
 v=Math.round(v);return s.t==='w'?v:-v}
const LEVELS={'Beginner':{d:1,T:90,blind:.35,max:500,elo:200},'Club Beginner':{d:2,T:45,blind:.12,max:320,elo:550},'Intermediate':{d:3,T:18,blind:0,max:100,elo:950},'Advanced':{d:6,T:0,blind:0,max:0,elo:1250}};
function search(s,d,a,b,end){if(Date.now()>end)throw 'time';
 const q=d<=0;if(q){const e=score(s);if(e>=b||d<-4)return e;a=Math.max(a,e)}
 const all=legal(s);if(!all.length)return inCheck(s)?-1e5-d:0;
 const g=m=>s.b[m.to]?10*V[s.b[m.to].toLowerCase()]-V[s.b[m.from].toLowerCase()]/10:0;
 for(const m of all.filter(m=>!q||s.b[m.to]).sort((x,y)=>g(y)-g(x))){const v=-search(make(s,m),d-1,-b,-a,end);if(v>=b)return v;a=Math.max(a,v)}
 return a}
function choose(s,level,{adapt=0,seen={},ms=3000}={}){const L=LEVELS[level],all=legal(s);
 const T=Math.max(0,L.T*(1-.5*adapt))+(L.T?0:Math.max(0,-adapt)*30),blind=L.blind*(1-.6*adapt),max=Math.round(L.max*(1-.4*adapt)+(L.T?0:Math.max(0,-adapt)*80));
 const open=s.n<=8,bias=m=>{if(!open)return 0;if(m.castle)return 60;const p=s.b[m.from].toLowerCase(),f=m.from&7,home=(m.from>>4)===(s.t==='w'?7:0);
  if(p==='p')return f===3||f===4?40:f===2?15:-60;if((p==='n'||p==='b')&&home)return(m.to&7)%7?35:-25;return p==='n'||p==='b'?0:-40};
 const ahead=score(s)>100,list=all.map(m=>{const n=make(s,m);return{m,n,z:bias(m)-(ahead&&seen[key(n)]?80:0),mate:inCheck(n)&&!legal(n).length}});
 if(open){const f=list.filter(x=>bias(x.m)>-25||s.b[x.m.to]);if(f.length)list.splice(0,list.length,...f)}
 const mate=list.find(x=>x.mate);if(mate&&level!=='Beginner')return mate.m;
 const soft=rows=>{const top=Math.max(...rows.map(r=>r.v)),ok=rows.filter(r=>r.v>=top-max);if(!T)return ok.find(r=>r.v===top).m;
  const w=ok.map(r=>Math.exp((r.v-top)/T));let x=Math.random()*w.reduce((a,b)=>a+b);return(ok.find((r,i)=>(x-=w[i])<=0)||ok[0]).m};
 if(Math.random()<blind)return soft(list.map(x=>({m:x.m,v:-score(x.n)+x.z})));
 const end=Date.now()+ms;let best=list[0].m;
 try{for(let d=1;d<=L.d;d++){let top=-1e9;const rows=list.map(x=>{const v=-search(x.n,d-1,-1e9,top===-1e9?1e9:-(top-max-1-x.z),end)+x.z;top=Math.max(top,v);return{m:x.m,v,x}});
  best=soft(rows);rows.sort((a,b)=>b.v-a.v);list.splice(0,list.length,...rows.map(r=>r.x))}}catch(e){if(e!=='time')throw e}
 return best}
if(typeof module!=='undefined')module.exports={fromFEN,start,legal,make,san,parse,uci,replay,result,choose,inCheck,sq,LEVELS};
