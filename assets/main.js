(()=>{
const doc=document.documentElement;
doc.classList.remove('no-js');doc.classList.add('js');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
// invite links: ?r=<code> is the friend who sent this visitor, ?mine=<code> is a member checking their own link
let myCode='',memberName='',memberCountry='';const CODE_RE=/^[a-z0-9]{8,16}$/,qs=new URLSearchParams(location.search);
let invitedBy=CODE_RE.test(qs.get('r')||'')?qs.get('r'):'', mine=CODE_RE.test(qs.get('mine')||'')?qs.get('mine'):'';
// drop utm_*/fbclid etc. from the address bar (links from Instagram/Facebook), keep any #anchor
try{const u=new URL(location.href),t=[...u.searchParams.keys()].filter(k=>/^(utm_|fbclid$|gclid$|gbraid$|wbraid$|msclkid$|igshid$|mc_[ce]id$|_ga$|ref$|ref_src$|r$)/i.test(k));if(t.length){t.forEach(k=>u.searchParams.delete(k));history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}catch(e){}
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const TAU=Math.PI*2;
const t=window.t||(k=>k); // words for this page's language (assets/i18n.js)

/* ---------- kinetic word split ---------- */
function split(el){let i=0;const walk=n=>{[...n.childNodes].forEach(ch=>{
  if(ch.nodeType===3){const f=document.createDocumentFragment();
    ch.textContent.split(/(\s+)/).forEach(p=>{if(!p)return;
      if(/^\s+$/.test(p)){f.appendChild(document.createTextNode(' '));return}
      const w=document.createElement('span');w.className='w';const wi=document.createElement('span');wi.className='wi';wi.style.setProperty('--i',i++);wi.textContent=p;w.appendChild(wi);f.appendChild(w)});
    ch.replaceWith(f)}
  else if(ch.nodeType===1&&ch.tagName!=='BR')walk(ch)})};walk(el)}
$$('.kin').forEach(split);
// Some languages have words longer than a phone is wide (Finnish, German, Hungarian…). Words can't wrap
// inside the animation spans, so shrink just that heading until its longest word fits.
function fitWords(){$$('.kin').forEach(el=>{el.style.fontSize='';const room=el.clientWidth;if(!room)return;
  const widest=Math.max(0,...$$('.w',el).map(w=>w.getBoundingClientRect().width));
  if(widest>room){const fs=parseFloat(getComputedStyle(el).fontSize);el.style.fontSize=Math.floor(fs*room/widest*.97)+'px'}})}
fitWords();

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.25,rootMargin:'0px 0px -8% 0px'});
$$('.kin').forEach(el=>{if(!el.closest('.step'))io.observe(el)});
$$('.ask-list li').forEach(el=>io.observe(el));

/* ---------- ticker ---------- */
const starSvg='<svg viewBox="-1 -1 2 2"><use href="#star" fill="#FFCC00" style="color:#FFCC00"/></svg>';
const T1=t('js.tick1'),T2=t('js.tick2');
$$('.ticker .row').forEach((r,k)=>{const items=(k?T2:T1);let h='';for(let n=0;n<4;n++)items.forEach(t=>h+=`<span>${t}${starSvg}</span>`);r.innerHTML=h});

/* ---------- veto steps ---------- */
const topEl=$('.top');const steps=$$('.step'), meter=$$('.meter b');let curStep=-1;
function setStep(s){if(s===curStep)return;curStep=s;
  steps.forEach((el,i)=>{const on=i===s;el.classList.toggle('on',on);$$('.kin',el).forEach(k=>k.classList.toggle('in',on))});
  meter.forEach((m,i)=>m.classList.toggle('on',i===s))}

/* ---------- canvas setup ---------- */
const cv=$('#sky'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1,phone=false;
const STAR=new Path2D();
for(let k=0;k<10;k++){const r=k%2?.4:1,a=-Math.PI/2+k*Math.PI/5;k?STAR.lineTo(r*Math.cos(a),r*Math.sin(a)):STAR.moveTo(r*Math.cos(a),r*Math.sin(a))}STAR.closePath();

function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R0=rng(1955);
const N=27, V=13; // V: the star that turns away
const scatter=Array.from({length:N},()=>[R0(),R0()]);
const skyPos=Array.from({length:N},()=>[R0(),R0(),R0()]);
const dust=Array.from({length:170},()=>({u:R0(),v:R0(),d:.15+R0()*.85,ph:R0()*TAU,r:.5+R0()*1.1}));
const userStars=[];

const GOLD=[255,204,0],WHITE=[255,255,255],GREY=[120,140,196];
const BG={blue:[0,51,153],deep:[0,38,122],veto:[0,30,100],night:[0,23,77]};

let M={kf:[]};
const abs=el=>el.getBoundingClientRect().top+scrollY;
const veto=$('#veto'),story=$('#story'),asks=$('#asks'),join=$('#join'),tlDots=$$('.tl-dot'),tlLine=$('.tl-line'),tlFill=$('.tl-fill'),ticker=$('.ticker'),rows=$$('.ticker .row');
function measure(){
  M.vetoT=abs(veto);M.vetoSpan=veto.offsetHeight-H;
  M.nodes=tlDots.map(d=>{const r=d.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2+scrollY}});
  const lr=tlLine.getBoundingClientRect();M.line={x:lr.left+lr.width/2,y0:lr.top+scrollY,y1:lr.bottom+scrollY};
  M.asksT=abs(asks);M.asksB=M.asksT+asks.offsetHeight;M.joinT=abs(join);M.interT=abs($('.interlude'));M.tickT=abs(ticker);
  const v=M.vetoT,s=M.vetoSpan,n0=M.nodes[0].y,nL=M.nodes[M.nodes.length-1].y;
  M.kf=[
    {a:-1e9,b:H*.08,s:'hero'},
    {a:v+s*.03,b:v+s*.17,s:'ring27'},
    {a:v+s*.31,b:v+s*.45,s:'veto'},
    {a:v+s*.55,b:v+s*.68,s:'stall'},
    {a:v+s*.8,b:v+s+H*.15,s:'reform'},
    {a:n0-H*.55,b:nL-H*.45,s:'line'},
    {a:M.interT-H*.3,b:M.interT+H*.2,s:'quote'},
    {a:M.asksT-H*.15,b:M.asksB-H*1.05,s:'dial'},
    {a:M.joinT-H*.35,b:1e9,s:'sky'}
  ];
}
let lastW=0,lastH=0;
function resize(force){
  const w=innerWidth,h=cv.clientHeight||innerHeight;
  if(!force&&w===lastW&&Math.abs(h-lastH)<140){measure();return}
  lastW=w;lastH=h;W=w;H=h;phone=W<761;DPR=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  measure();
  if(RM)requestAnimationFrame(render);
}

/* ---------- pointer / tilt ---------- */
let tpx=0,tpy=0,px=0,py=0;
addEventListener('pointermove',e=>{tpx=e.clientX/W*2-1;tpy=e.clientY/H*2-1},{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tpx=clamp(e.gamma/30,-1,1);tpy=clamp((e.beta-45)/30,-1,1)},{passive:true});

/* ---------- geometry ---------- */
function proj(cx,cy,R,tx,ty,th){
  const x=R*Math.cos(th),y=R*Math.sin(th);
  const y1=y*Math.cos(tx),z1=y*Math.sin(tx);
  const x2=x*Math.cos(ty)+z1*Math.sin(ty),z2=-x*Math.sin(ty)+z1*Math.cos(ty);
  const F=R*3.4,p=F/(F+z2);return[cx+x2*p,cy+y1*p,z2,p];
}
function ringStars(n,cx,cy,R,tx,ty,spin,size){
  const out=[];for(let i=0;i<n;i++){const[x,y,z,p]=proj(cx,cy,R,tx,ty,spin+i*TAU/n-Math.PI/2);out.push({x,y,z,s:size*p,a:Math.min(1,.4+.6*p*p),ry:ty,w:0,g:0})}return out;
}
function heroGeo(){return phone?{cx:W*.5,cy:H*.34,R:Math.min(W*.38,H*.2)}:{cx:W*.75,cy:H*.48,R:Math.min(H*.33,W*.215)}}
function vetoGeo(){return phone?{cx:W*.5,cy:H*.24,R:Math.min(W*.36,H*.17)}:{cx:W*.72,cy:H*.5,R:Math.min(H*.32,W*.22)}}

const t0=performance.now();
const scenes={
  hero(t){
    const {cx,cy,R}=heroGeo();
    const ty=.38+Math.sin(t*.32)*.3+px*.4, tx=.62+Math.sin(t*.23)*.14+py*.32, spin=t*.07;
    const ip=RM?1:clamp((performance.now()-t0-250)/1900);
    // The campaign mark, in 3D: white stars threaded on a solid gold ring, with a gold star at the centre.
    // Deliberately not the flag: no bare circle of gold stars on blue.
    const r=ringStars(12,cx,cy,R,tx,ty,spin,R*.11);
    const out=[];
    for(let i=0;i<N;i++){
      if(i<12){const st=r[i],k=ease(clamp(ip*1.5-i*.04));
        out.push({x:lerp(scatter[i][0]*W,st.x,k),y:lerp(scatter[i][1]*H,st.y,k),z:st.z,s:st.s*k,a:k,ry:lerp(TAU*1.5,st.ry,k),w:1,g:0})}
      else{const st=r[i%12];out.push({...st,s:0,a:0,w:1})}
    }
    const ck=ease(clamp(ip*1.4-.55)),ccx=cx+px*6,ccy=cy+py*6;
    return{st:out,bg:BG.blue,ring:{cx,cy,R,tx,ty},lineA:ease(clamp(ip*1.2-.3)),lw:phone?4:6,core:{x:ccx,y:ccy,s:R*.36*ck,a:ck,ry:Math.sin(t*.5)*.5+px*.6},dust:1};
  },
  ring27(t){
    const {cx,cy,R}=vetoGeo();
    const ty=Math.sin(t*.3)*.3+px*.35, tx=.18+py*.25, spin=t*.1;
    // order so that the first 12 keep their angular slots and the new 15 emerge between them
    const r=ringStars(N,cx,cy,R*1.08,tx,ty,spin,R*.09);
    return{st:order27(r),bg:BG.deep,ring:{cx,cy,R:R*1.08,tx,ty},lineA:.32,dust:1};
  },
  veto(t){
    const {cx,cy,R}=vetoGeo();
    const ty=Math.sin(t*.3)*.18+px*.2, tx=.12+py*.15, spin=t*.03;
    const r=order27(ringStars(N,cx,cy,R*1.08,tx,ty,spin,R*.085));
    r.forEach((s,i)=>{if(i!==V){s.a=.92}});
    r[V]={x:cx+px*8,y:cy+py*8,z:-9999,s:R*.62,a:1,ry:Math.PI+Math.sin(t*.8)*.08,w:1,g:0};
    return{st:r,bg:BG.veto,ring:{cx,cy,R:R*1.08,tx,ty},lineA:.12,dust:.7};
  },
  stall(t){
    const {cx,cy,R}=vetoGeo();
    const r=order27(ringStars(N,cx,cy,R*1.08,.12,0,0,R*.075));
    r.forEach((s,i)=>{if(i!==V){const k=(i*37%11)/11;s.y+=R*(.08+k*.14);s.a=.42;s.g=1;s.ry=.5+k*.6}});
    r[V]={x:cx,y:cy,z:-9999,s:R*.72,a:1,ry:Math.PI,w:1,g:0};
    return{st:r,bg:BG.night,ring:{cx,cy,R:R*1.08,tx:.12,ty:0},lineA:0,dust:.4};
  },
  reform(t){
    const {cx,cy,R}=vetoGeo();
    const ty=Math.sin(t*.4)*.35+px*.4, tx=.25+Math.sin(t*.3)*.1+py*.3, spin=t*.16;
    const r=order27(ringStars(N,cx,cy,R*.98,tx,ty,spin,R*.1));
    return{st:r,bg:BG.blue,ring:{cx,cy,R:R*.98,tx,ty},lineA:.6,dust:1};
  },
  line(t,sy){
    const out=[],nd=M.nodes,L=M.line,k=nd.length,big=phone?11:15;
    for(let i=0;i<N;i++){
      if(i<k){const n=nd[i];out.push({x:n.x,y:n.y-sy,z:0,s:big,a:1,ry:0,w:0,g:0})}
      else{const j=i-k,m=N-k,f=(j+.5)/m,y=lerp(L.y0,L.y1,f);out.push({x:L.x,y:y-sy,z:0,s:3.2,a:.75,ry:0,w:.6,g:0})}
    }
    return{st:out,bg:BG.blue,ring:null,lineA:0,dust:.8};
  },
  quote(t){
    const cx=phone?W*.8:W*.84, cy=phone?H*.16:H*.5, R=phone?W*.14:Math.min(H*.26,W*.12);
    const ty=RM?.9:t*.55, tx=.1;
    const r=order27(ringStars(N,cx,cy,R,tx,ty,t*.05,R*.15));
    r.forEach(s=>{s.ry=0});
    return{st:r,bg:BG.blue,ring:{cx,cy,R,tx,ty},lineA:.5,dust:1};
  },
  dial(t,sy){
    const R=phone?W*.5:Math.min(H*.46,W*.3), cx=phone?W*1.12:W+R*.22, cy=phone?H*.32:H*.52;
    const spin=-(sy-M.asksT)/H*.55+t*.015;
    const r=ringStars(N,cx,cy,R,0,0,spin,R*(phone?.055:.05));
    const a=phone?.32:1;r.forEach(s=>s.a=a);
    return{st:r,bg:BG.deep,ring:{cx,cy,R,tx:0,ty:0},lineA:phone?.18:.3,dust:1};
  },
  sky(t,sy){
    const out=[],off=phone?M.joinT-sy:0;
    for(let i=0;i<N;i++){const p=skyPos[i];
      const x=phone?lerp(W*.06,W*.94,p[0]):lerp(W*.56,W*.96,p[0]);
      const y=off+(phone?lerp(H*.1,H*.34,p[1]):lerp(H*.12,H*.88,p[1]));
      out.push({x,y,z:0,s:(phone?3.5:4.5)+p[2]*(phone?6:10),a:.55+.45*(.5+.5*Math.sin(t*1.3+i*1.7)),ry:0,w:p[2]<.3?.7:0,g:0})}
    return{st:out,bg:BG.night,ring:null,lineA:0,dust:2.2};
  }
};
// map ring index -> star index so stars 0..11 keep the 12 "flag" slots and 13..26 emerge between them
const SLOT=(()=>{const slots=[];for(let i=0;i<12;i++)slots.push(Math.round(i*N/12));const rest=[];for(let i=0;i<N;i++)if(!slots.includes(i))rest.push(i);return slots.concat(rest)})();
function order27(r){return SLOT.map(ix=>r[ix])}

function blend(A,B,p){
  const st=A.st.map((a,i)=>{const b=B.st[i];return{x:lerp(a.x,b.x,p),y:lerp(a.y,b.y,p),z:lerp(a.z,b.z,p),s:lerp(a.s,b.s,p),a:lerp(a.a,b.a,p),ry:lerp(a.ry,b.ry,p),w:lerp(a.w,b.w,p),g:lerp(a.g,b.g,p)}});
  let ring=null,lineA=lerp(A.lineA,B.lineA,p);
  if(A.ring&&B.ring){ring={};for(const k in A.ring)ring[k]=lerp(A.ring[k],B.ring[k],p)}
  else ring=A.ring||B.ring;
  const lw=lerp(A.lw||1.4,B.lw||1.4,p);
  let core=null;if(A.core||B.core){const a=A.core||{...B.core,a:0,s:0},b=B.core||{...A.core,a:0,s:A.core.s*.4};core={};for(const k in a)core[k]=lerp(a[k],b[k],p)}
  return{st,bg:A.bg.map((c,i)=>lerp(c,B.bg[i],p)),ring,lineA,lw,core,dust:lerp(A.dust,B.dust,p)};
}

/* ---------- draw ---------- */
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
function drawStar(x,y,r,ry,col,a,bg){
  if(r<.3||a<.01)return;
  const c=Math.cos(ry),sx=Math.max(Math.abs(c),.035);
  ctx.save();ctx.translate(x,y);ctx.scale(r*sx,r);
  if(c>=0){ctx.fillStyle=rgba(col,a);ctx.fill(STAR)}
  else{ctx.fillStyle=rgba(bg,a*.9);ctx.fill(STAR);ctx.lineJoin='round';ctx.lineWidth=2.2/r;ctx.strokeStyle=rgba(WHITE,a);ctx.stroke(STAR)}
  ctx.restore();
}
function render(now){
  const t=RM?2:now/1000, sy=scrollY;
  px+=(tpx-px)*.05;py+=(tpy-py)*.05;
  const kf=M.kf;let S,skyW=0;
  for(let i=0;i<kf.length;i++){
    const k=kf[i];
    if(sy<=k.b){
      if(sy>=k.a||i===0){S=scenes[k.s](t,sy);skyW=k.s==='sky'?1:0}
      else{const j=kf[i-1];let p=clamp((sy-j.b)/(k.a-j.b));p=RM?(p<.5?0:1):ease(p);
        S=blend(scenes[j.s](t,sy),scenes[k.s](t,sy),p);skyW=k.s==='sky'?p:0}
      break;
    }
  }
  if(!S){S=scenes.sky(t,sy);skyW=1}
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle=rgba(S.bg,1);ctx.fillRect(0,0,W,H);
  // dust
  const da=.22*S.dust;
  for(const d of dust){const y=((d.v*H*3-sy*d.d*.25)%H+H)%H,x=d.u*W;const tw=RM?.7:.5+.5*Math.sin(t*1.6*d.d+d.ph);
    ctx.fillStyle=`rgba(255,255,255,${Math.min(.9,da*(.4+tw)*d.d)})`;ctx.fillRect(x,y,d.r,d.r)}
  // the ring line
  if(S.ring&&S.lineA>.01){const g=S.ring;ctx.beginPath();for(let k=0;k<=96;k++){const[x,y]=proj(g.cx,g.cy,g.R,g.tx,g.ty,k/96*TAU);k?ctx.lineTo(x,y):ctx.moveTo(x,y)}
    ctx.strokeStyle=rgba(GOLD,S.lineA);ctx.lineWidth=S.lw||1.4;ctx.lineCap='round';ctx.stroke()}
  // the centre star of the campaign mark (hero only)
  if(S.core&&S.core.a>.01){const c=S.core;drawStar(c.x,c.y,c.s,c.ry,GOLD,c.a,S.bg)}
  // stars, back to front
  const order=S.st.map((s,i)=>i).sort((a,b)=>S.st[b].z-S.st[a].z);
  for(const i of order){const s=S.st[i];drawStar(s.x,s.y,s.s,s.ry,mix(mix(GOLD,WHITE,s.w),GREY,s.g),s.a,S.bg)}
  // your stars
  if(userStars.length&&skyW>0){
    for(const u of userStars){
      const k=RM?1:clamp((now-u.born)/1500),e=ease(k);if(now<u.born)continue;
      const tx=u.x*W,ty=u.y*H+(phone?M.joinT-sy:0);
      const x=lerp(u.sx,tx,e),y=lerp(u.sy,ty,e)-Math.sin(e*Math.PI)*H*.18;
      if(k>=1){ // constellation threads
        ctx.strokeStyle=rgba(WHITE,.32*skyW);ctx.lineWidth=1;ctx.beginPath();
        for(const n of u.links){const st=S.st[n];ctx.moveTo(tx,ty);ctx.lineTo(st.x,st.y)}ctx.stroke();
      }else{ctx.strokeStyle=rgba(GOLD,.5*(1-k)*skyW);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(u.sx,u.sy);ctx.quadraticCurveTo(lerp(u.sx,tx,.5),lerp(u.sy,ty,.5)-H*.2,x,y);ctx.stroke()}
      drawStar(x,y,lerp(14,10,e)+(k>=1?Math.sin(t*2)*.8:0),RM?0:(1-e)*TAU*2,k>=1?GOLD:WHITE,skyW,S.bg);
    }
  }
  // DOM side effects
  topEl.style.backgroundColor=sy>40?rgba(S.bg,.94):'transparent';
  const q=(sy-M.vetoT)/M.vetoSpan;setStep(q<.26?0:q<.5?1:q<.74?2:3);
  const L=M.line;tlFill.style.transform=`scaleY(${clamp((sy+H*.5-L.y0)/(L.y1-L.y0)).toFixed(4)})`;
  if(!RM){const off=(sy-M.tickT+H);rows.forEach(r=>{const d=+r.dataset.dir;r.style.transform=`translate3d(${-r.scrollWidth*.25-d*off*.35}px,0,0)`})}
}
function loop(now){render(now);requestAnimationFrame(loop)}
resize(true);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{fitWords();resize(true)});
addEventListener('load',()=>resize(true));
addEventListener('resize',()=>{fitWords();resize(false)});
if('ResizeObserver'in window)new ResizeObserver(()=>measure()).observe(document.body);
if(RM){render(performance.now());addEventListener('scroll',()=>requestAnimationFrame(render),{passive:true});setInterval(()=>render(performance.now()),1000)}
else requestAnimationFrame(loop);

/* hero headline in */
requestAnimationFrame(()=>setTimeout(()=>$('.hero-h').classList.add('in'),RM?0:500));

/* ---------- join ---------- */
const form=$('#joinForm'),done=$('#done');
const fmsg=$('.form-msg',form),fbtns=[...form.querySelectorAll('.submit')],picks=[...form.querySelectorAll('input[name=emailchoice]')],nameIn=$('#j-name'),emailIn=$('#j-email');
let fbtn=fbtns[0];
// The email choice is required and starts empty. The button stays enabled: pressing it without a choice highlights the group and moves focus to it, so neither option is favoured.
const chosen=()=>picks.find(r=>r.checked),hint=$('#memberHint'),mnote=$('#memberNote');let sending=false;
const sync=()=>{fbtns.forEach(b=>b.disabled=sending);hint.hidden=!!chosen();mnote.hidden=!chosen();$('#emailPick').classList.remove('err');if(chosen()&&fmsg.classList.contains('err')){fmsg.textContent='';fmsg.classList.remove('err')}};
const busy=()=>sending,setBusy=v=>{sending=v;sync()};
picks.forEach(r=>r.addEventListener('change',sync));form.addEventListener('reset',()=>setTimeout(sync));sync();
// One membership button. The unticked box decides the email choice: ticked = database kind "member" (campaign emails, confirmation link),
// unticked = kind "star" (member and star on the map, never emailed). Needs supabase/star-signup.sql; until it is run, an unticked sign-up is refused, never turned into an email subscription.
const ready=window.empDb&&window.empDb.ready?window.empDb.signupReady():Promise.resolve(false);
const say=(t,err)=>{fmsg.textContent=t;fmsg.classList.toggle('err',!!err)};
// Every press of the sign-up button used to be logged as "Form submitted", even when it was turned back
// (box not ticked, email mistyped), so most members showed 2 or 3 submits. Presses that are turned
// back are now stopped here, before the analytics script sees them, and logged as "Sign-up blocked"
// with the reason. "Form submitted" now means a sign-up that was actually sent to the database.
// (A window capture listener runs before analytics.js's document listener.)
/* Country box. Pre-filled from the visitor's connection (the database answers with a country code only),
   so a VPN can't silently give a wrong country; the member can change it or choose not to say.
   If the database can't say (supabase/member-country-choice.sql not run yet), the box stays hidden
   and sign-up works the old way. */
const countrySel=$('#j-country'),countryBox=$('#countryField');
let countryGuess='',countryReady=false;
(function(){
  if(!countrySel||!window.empDb||!window.empDb.ready)return;
  const ALL='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
  let dn=null;try{dn=new Intl.DisplayNames([document.documentElement.lang||'en'],{type:'region'})}catch(_){}
  const own=(window.I18N&&window.I18N.countries)||{}; // for languages that some browsers have no country names in (i18n/country-names.json)
  const nm=c=>own[c]||(c==='XK'?'Kosovo':(dn&&dn.of(c))||c);
  const loc=document.documentElement.lang||'en';
  const list=ALL.map(c=>[c,nm(c)]).sort((a,b)=>a[1].localeCompare(b[1],loc));
  window.empDb.visitorCountry().then(code=>{
    code=String(code||'').toUpperCase();
    if(!/^[A-Z]{2}$/.test(code)||!ALL.includes(code))code='';
    countryGuess=code;
    const add=(v,txt,sel)=>{const o=document.createElement('option');o.value=v;o.textContent=txt;if(sel)o.setAttribute('selected','');countrySel.appendChild(o)};
    list.forEach(([c,n])=>add(c,n,c===code));
    add('ZZ',t('js.countryNone'),!code); // "prefer not to say": nothing is stored
    countryBox.hidden=false;countryReady=true;
  }).catch(()=>{}); // not set up yet, or offline: leave the box hidden
  countrySel.addEventListener('change',()=>{if(window.track)window.track('Sign-up country changed',{to:countrySel.value==='ZZ'?'none':(countrySel.value===countryGuess?'same':'other')})});
})();
const blocked=reason=>{if(window.track)window.track('Sign-up blocked',{reason})};
addEventListener('submit',e=>{
  if(e.target!==form)return;
  const email=emailIn.value.trim();
  const badEmail=!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  emailIn.closest('label').classList.toggle('err',badEmail);
  const noChoice=!chosen();$('#emailPick').classList.toggle('err',noChoice);
  let why='';
  if(busy())why='busy'; // already sending: a second press does nothing
  else if(form.elements.fe_hp.value){why='honeypot';say(t('js.failed'),1)} // bots fill hidden fields
  else if(badEmail){why='email';say(t('js.errEmail'),1);emailIn.focus()}
  else if(noChoice){why='no-email-choice';say('');$('#emailPick').focus()} // the group itself takes focus, not either option
  else if(!window.empDb||!window.empDb.ready){why='not-open';say(t('js.notOpen'),1)}
  if(!why)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(why!=='busy')blocked(why);
},true);
// After a sign-up without emails: one gentle invitation to also get campaign emails. The email is already given, so it is one click.
// It is the person's own explicit choice, and what they agree to is the notice above it, recorded the same way as the form does.
const squashT=x=>x.textContent.replace(/\s+/g,' ').trim();let lastStar=null;const upBox=$('#upgrade'),upBtn=$('#upgradeBtn'),upNo=$('#upgradeNo'),upChoices=$('.choices',upBox),upMsg=$('#upgradeMsg');
// Shown once, right after a sign-up without emails, with an equally easy "no": it just closes and nothing is saved or sent.
upNo.addEventListener('click',()=>{lastStar=null;upBox.hidden=true;upMsg.textContent=''});
upBtn.addEventListener('click',async()=>{
  if(!lastStar)return;const s=lastStar;
  const note=squashT($('.upgrade-note')),consentText=('[terms '+$('.consent-text',form).dataset.terms+'] [choice: member, offered after star] '+s.consent+' '+note).trim();
  upBtn.disabled=true;upNo.disabled=true;upMsg.textContent=t('js.adding');upMsg.classList.remove('err');
  let result;
  try{result=await window.empDb.join(s.email,s.first,consentText,myCode,'',s.country,'member')}
  catch(err){upBtn.disabled=false;upNo.disabled=false;upMsg.textContent=t('js.failed');upMsg.classList.add('err');return}
  if(window.track)window.track('Sign-up',{campaign:'federalise-europe',type:'member',emails:'yes',upgrade:'yes'},true);
  lastStar=null;upChoices.hidden=true;$('.upgrade-note').hidden=true;
  upMsg.textContent=t(result==='confirm'?'js.upConfirm':'js.upDone');
});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const wantsEmails=chosen().value==='yes',kind=wantsEmails?'member':'star'; // database kinds: member = campaign emails, star = no emails
  fbtn=e.submitter||fbtns[0];
  const email=emailIn.value.trim(),first=nameIn.value.trim();
  const cn=$('.consent-text',form),squash=x=>x.textContent.replace(/\s+/g,' ').trim(),pickText=squash($('#emailPick legend'))+': '+squash(chosen().nextElementSibling)+'. '+$$('#emailPick .why').map(squash).join(' '),consentText=('[terms '+cn.dataset.terms+'] [choice: '+(wantsEmails?'member, emails: send me campaign emails':'member, emails: no emails')+'] '+squash(cn)+' '+pickText).trim(); // the notice and the email choice's wording, with the version and which option was picked, are the record
  const isReady=await ready;
  if(kind==='star'&&!isReady){say(t('js.notOpen'),1);blocked('not-open');return}
  setBusy(true);say(t('js.adding'));
  const code=newCode();
  let result;
  try{result=await window.empDb.join(email,first,consentText,code,invitedBy,countryReady?countrySel.value:undefined,kind)}
  catch(err){setBusy(false);say(t('js.failed'),1);if(window.track)window.track('Sign-up failed',{error:String(err&&err.message||err).slice(0,40)});return}
  setBusy(false);say('');
  if(window.track)window.track('Sign-up',{campaign:'federalise-europe',type:kind,emails:wantsEmails?'yes':'no',invited:invitedBy?'yes':'no',country:!countryReady?'n/a':countrySel.value==='ZZ'?'none':countrySel.value===countryGuess?'kept':'changed'},true); // every sign-up is a membership, so every one is a conversion
  const b=fbtn.getBoundingClientRect();
  const rr=rng(Date.now()|0);
  const x=phone?lerp(.12,.88,rr()):lerp(.6,.94,rr()), y=phone?lerp(.12,.32,rr()):lerp(.16,.84,rr());
  // link to the two nearest stars of the current sky
  const tx=x*W,ty=y*H,d=[];for(let i=0;i<N;i++){const p=skyPos[i];const sx=phone?lerp(W*.06,W*.94,p[0]):lerp(W*.56,W*.96,p[0]),syy=phone?lerp(H*.1,H*.34,p[1]):lerp(H*.12,H*.88,p[1]);d.push([Math.hypot(sx-tx,syy-ty),i])}
  d.sort((a,b)=>a[0]-b[0]);
  if(phone){scrollTo({top:M.joinT,behavior:RM?'auto':'smooth'});userStars.push({x,y,sx:W*.5,sy:H*1.05,born:performance.now()+500,links:[d[0][1],d[1][1]]})}
  else userStars.push({x,y,sx:b.right-30,sy:b.top+b.height/2,born:performance.now(),links:[d[0][1],d[1][1]]});
  const name=first.split(' ')[0],doneT=$('#doneTitle');memberName=name.slice(0,18);
  doneT.dataset.plain=doneT.dataset.plain||doneT.textContent;
  doneT.textContent=name?t('js.doneName',{name}):doneT.dataset.plain;
  lastStar=kind==='star'?{email,first,country:countryReady?countrySel.value:undefined,consent:squash(cn)}:null;
  upBox.hidden=!lastStar;if(lastStar){upMsg.textContent='';upBtn.disabled=false;upNo.disabled=false;upChoices.hidden=false;$('.upgrade-note').hidden=false}
  memberCountry=countryReady&&countrySel.value!=='ZZ'?countrySel.value:''; // for their card, before the form is emptied
  done.hidden=false;form.reset();form.hidden=true;$('#invited').hidden=true;
  setInvite(code);
  const needsConfirm=result==='confirm';$('#doneConfirm').hidden=!needsConfirm;
  if(!needsConfirm)tallyAdd(); // a member's star counts after they confirm
});
/* ---------- live star count ---------- */
// The database returns sign-ups before the current hour, rounded down to 10 (see supabase/star-count.sql).
const tally=$('#tally'),tN=$('#tallyN'),tBar=$('.tally-bar i'),tNext=$('#tallyNext');
const EARLY=50, MILES=[100,250,500,1000,2500,5000,10000,25000,50000,100000,250000,500000,1000000];
const fmt=window.fmtNum||(n=>n.toLocaleString('en-GB'));
let shown=0, total=null;
function tallyDraw(n,animate){
  const from=shown, t0=performance.now(), dur=animate&&!RM?Math.min(2400,900+Math.log10(Math.max(n-from,1))*500):0;
  (function step(now){const p=dur?clamp((now-t0)/dur):1, e=1-Math.pow(1-p,4);
    shown=Math.round(lerp(from,n,e));tN.textContent=fmt(shown);if(p<1)requestAnimationFrame(step)})(t0);
  const next=MILES.find(m=>m>n)||Math.ceil((n+1)/1e6)*1e6, prev=[0,...MILES].filter(m=>m<=n).pop()||0;
  tBar.style.width=(100*(n-prev)/(next-prev)).toFixed(1)+'%';
  tNext.textContent=t('js.next',{n:next});
}
function tallyShow(){
  if(total===null)return;
  tally.hidden=false;
  if(total<EARLY){
    tally.classList.add('early');
    $('.tally-n',tally).innerHTML=t('js.early');
    tBar.style.width=Math.max(total,4)+'%';tNext.textContent='';
  }else tallyDraw(total,true);
  requestAnimationFrame(()=>tally.classList.add('in'));
}
if(window.empDb&&window.empDb.ready&&window.empDb.count){
  window.empDb.count().then(n=>{
    if(typeof n!=='number'||!(n>=0))return;
    total=n;
    if(n>=EARLY){const hc=$('#heroCount');hc.innerHTML=t('js.soFar',{stars:t('js.starsB',{n})});hc.hidden=false}
    const tio=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){tio.disconnect();tallyShow()}},{threshold:.4});
    tio.observe(join);
  }).catch(()=>{}); // no count, no counter: the form still works
}
// called after a successful sign-up: your star joins the count
function tallyAdd(){
  if(total===null||total<EARLY||tally.hidden)return;
  total+=1;tallyDraw(total,true);
  tally.classList.remove('bump');void tally.offsetWidth;tally.classList.add('bump');
}
/* ---------- small star map next to the counter (links to map/) ---------- */
// The map code loads only when the join section comes near. See starmap.js and supabase/star-map.sql.
(function(){
  const box=$('#minimap');if(!box||!window.IntersectionObserver)return;
  const demo=/[?&]demo\b/.test(location.search);
  if(!demo&&!(window.empDb&&window.empDb.ready))return;
  const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  const io=new IntersectionObserver(es=>{
    if(!es.some(e=>e.isIntersecting))return;io.disconnect();
    load('/assets/europe-map.js').then(()=>load('/assets/starmap.js')).then(()=>window.StarMap.load()).then(d=>{
      const total=Object.values(d.counts).reduce((a,b)=>a+b,0)+d.unknown;
      if(!total)$('.minimap-cap span',box).textContent=t('js.mapFirst');
      box.hidden=false;
      new window.StarMap($('canvas',box),{mode:'mini',counts:d.counts,unknown:d.unknown,
        region:(w,h)=>({x:-w*.16,y:-h*.06,w:w*1.36,h:h*1.2,fill:1})});
      requestAnimationFrame(()=>box.classList.add('in'));
    }).catch(()=>{}); // no map data yet: nothing shows
  },{rootMargin:'600px 0px'});
  io.observe(join);
})();
$('#againBtn').addEventListener('click',()=>{if(myCode)invitedBy=myCode; // whoever they sign up counts as their invite
  done.hidden=true;upBox.hidden=true;lastStar=null;form.hidden=false;nameIn.focus()});
/* ---------- sharing and invite links ---------- */
// Share the canonical address (never the URL this visitor arrived on). After joining, it is /star/ in this language with
// the new member's invite code: a small page with its own link preview (tools/build-share.mjs) that sends friends on to
// the homepage with that code, so the ones who join are counted for them (supabase/referrals.sql in Siipy/emp).
const home=($('link[rel="canonical"]')||{}).href||'https://federalise.eu/',msg=t('js.shareMsg');
let url=home;
function newCode(){const a='abcdefghijkmnpqrstuvwxyz23456789',b=new Uint8Array(10);crypto.getRandomValues(b);return[...b].map(x=>a[x%a.length]).join('')}
/* ---------- badges and the top-inviters board (supabase/leaderboard.sql in Siipy/emp) ---------- */
const BADGES=[1,3,10,25];
function referral(code){
  const box=$('#referral');if(!box||!window.empDb||!window.empDb.summary)return;
  Promise.all([window.empDb.summary(code),window.empDb.board().catch(()=>null)]).then(([me,rows])=>{
    if(!me||typeof me.count!=='number')return;
    const n=me.count;box.textContent='';
    const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
    const row=el('div','badges');
    BADGES.forEach(b=>{const x=el('span','badge'+(n>=b?' on':''));x.append(el('b',null,b),el('i',null,t('js.badge'+b)));row.append(x)});
    box.append(row);
    const next=BADGES.find(b=>b>n);
    box.append(el('p','ref-next',next?t('js.refNext',{n:next-n,badge:t('js.badge'+next)}):t('js.refAll')));
    if(rows){
      box.append(el('h4',null,t('js.refBoardH')));
      if(rows.length){const ol=el('ol','board');rows.forEach(r=>{const li=el('li');li.append(el('span',null,r.name),el('em',null,t('js.refBoardCount',{n:r.joined})));ol.append(li)});box.append(ol)}
      else box.append(el('p','ref-next',t('js.refBoardEmpty')));
      const form=el('form','ref-opt'),msg=el('p','ref-next'),inp=el('input'),go=el('button','btn',me.name?t('js.refRemove'):t('js.refAdd'));
      inp.maxLength=24;inp.placeholder=t('js.refPlaceholder');inp.setAttribute('aria-label',t('js.refPlaceholder'));inp.autocomplete='off';
      go.type='submit';
      const state=name=>{msg.textContent=name?t('js.refOn',{name}):t('js.refOptP');inp.hidden=!!name;go.textContent=name?t('js.refRemove'):t('js.refAdd');form.dataset.name=name||''};
      state(me.name);form.append(msg,inp,go);
      form.addEventListener('submit',e=>{e.preventDefault();const clear=!!form.dataset.name;go.disabled=true;
        window.empDb.boardName(code,clear?null:inp.value).then(ok=>{
          if(!ok){msg.textContent=t('js.refBad');return}
          if(window.track)window.track(clear?'Board left':'Board joined');
          referral(code); // redraw with the new board
        }).catch(()=>{msg.textContent=t('js.refErr')}).finally(()=>{go.disabled=false})});
      box.append(form);
    }
    box.hidden=false;
  }).catch(()=>{}); // leaderboard.sql not run yet: nothing shows
}
function setShare(u){url=u;$('#waBtn').href='https://wa.me/?text='+encodeURIComponent(msg+' '+url)}
function setInvite(code){
  myCode=code;
  setShare(home+'star/?r='+code);
  window.feMember={url,code,name:memberName,country:memberCountry};document.dispatchEvent(new Event('femember')); // the member card, card.js
  const note=$('#inviteNote'),own=home+'?mine='+code;
  note.innerHTML=t('js.inviteNote',{link:'<a href="'+own+'#join">'+own.replace(/^https:\/\//,'')+'</a>'});
  note.hidden=false;
  referral(code);
}
setShare(home);
if(invitedBy){const inv=$('#invited');$('span',inv).textContent=t('js.invited');inv.hidden=false;if(window.track)window.track('Invite visit')}
// a member opening their own link (?mine=code): show how many joined through it, and the share buttons
if(mine&&window.empDb&&window.empDb.ready&&window.empDb.invites){
  window.empDb.invites(mine).then(n=>{
    if(typeof n!=='number')return;
    const doneT=$('#doneTitle');doneT.dataset.plain=doneT.dataset.plain||doneT.textContent;
    doneT.textContent=n?t('js.mineTitle',{n}):t('js.mineNone');
    form.hidden=true;$('#invited').hidden=true;done.hidden=false;setInvite(mine);
    if(!location.hash)setTimeout(()=>join.scrollIntoView(),400);
  }).catch(()=>{}); // no invite links in the database yet: the page works as normal
}
$('#shareBtn').addEventListener('click',()=>{if(navigator.share)navigator.share({title:'Federalise Europe',text:msg,url}).catch(()=>{});else $('#copyBtn').click()});
$('#copyBtn').addEventListener('click',e=>{const b=e.currentTarget,label=b.dataset.label=b.dataset.label||b.textContent;(navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{b.textContent=t('js.copied')},()=>{b.textContent=t('js.copyFailed')}).finally(()=>setTimeout(()=>b.textContent=label,1800))});
})();
