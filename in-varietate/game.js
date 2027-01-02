/* In Varietate in one minute: the storm in which one veto stops everyone, the vote, and the same storm again, together.
   One button: HOLD or LET GO. The pages are written by tools/build-game.mjs, which also collects the words (words.js).
   Everything is drawn and played live: two canvases (one painted in 2D, one in WebGL 2 for the sea and 27 flocks of 1,024
   birds) and WebAudio. Nothing is stored on the device, and the visitor statistics are never told which way anyone votes.
   Music: Beethoven, Symphony No. 9, Op. 125, IV (1824), our own arrangement. Type: EB Garamond. See LICENCES.txt. */
'use strict';(()=>{
// ───────────────────────── small maths ─────────────────────────
const {sin,cos,PI,hypot,abs,min,max,pow,sqrt,floor,round,ceil,atan2,exp}=Math, TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const ease=(rate,dt)=>1-exp(-rate*dt);          // frame-rate independent approach
let seed=38;                                     // one seeded generator, so every painting is the same every time
const rnd=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296};
const gauss=()=>rnd()+rnd()+rnd()-1.5;
const seeded=(s,fn)=>{const keep=seed;seed=s;const r=fn();seed=keep;return r};
const cell=n=>{const s=sin(n*127.1+31.7)*43758.5453;return s-floor(s)};
const shuffle=(a,r=Math.random)=>{for(let i=a.length-1;i>0;i--){const j=floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// ───────────────────────── canvases and the paintbox ─────────────────────────
// #paint  – the two painted vistas (the bridge and the island), drawn with the 2D brush
// #gpu    – WebGL 2: the storm and every bird
// over    – the lead bird, the falcons and the few words that live in the picture
const $=id=>document.getElementById(id);
const paintCanvas=$('paint'),P=paintCanvas.getContext('2d');
const glCanvas=$('gpu');
const overCanvas=document.createElement('canvas'),O=overCanvas.getContext('2d');glCanvas.after(overCanvas);
const fadeCanvas=document.createElement('canvas'),F=fadeCanvas.getContext('2d');overCanvas.after(fadeCanvas);
fadeCanvas.style.cssText='pointer-events:none;opacity:0';
const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=1600,S=900,quality=1,pxScale=1;            // the view is always 900 units high and W wide
let time=0,dt=0,rdt=0,breath=1,clock=0;          // story seconds · real seconds · breath below 1: the world slows down for a moment
let E=P;                                         // the 2D context every painter below draws into
const tall=()=>W<760;

const cache=new Map();
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=ceil(w);c.height=ceil(h);return c};
function once(key,w,h,draw){                     // paint something once, keep it
  if(!cache.has(key)){const e=E,s=seed,c=sheet(w,h);seed=147;E=c.getContext('2d');draw();E=e;seed=s;cache.set(key,c)}
  return cache.get(key);
}
const rect=(x,y,w,h,c)=>{E.fillStyle=c;E.fillRect(x,y,w,h)};
function trace(p){E.beginPath();E.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)E.lineTo(p[i],p[i+1])}
const poly=(c,...p)=>{trace(p);E.closePath();E.fillStyle=c;E.fill()};
const line=(c,w,...p)=>{trace(p);E.strokeStyle=c;E.lineWidth=w;E.stroke()};
const oval=(x,y,rx,ry,c)=>{E.beginPath();E.ellipse(x,y,abs(rx),abs(ry),0,0,TAU);E.fillStyle=c;E.fill()};
const ring=(x,y,r,w,c)=>{if(r<=0)return;E.beginPath();E.arc(x,y,r,0,TAU);E.strokeStyle=c;E.lineWidth=w;E.stroke()};
function grad(y0,y1,...c){const g=E.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g}
function fade(a,draw){if(a<.004)return;E.save();E.globalAlpha*=clamp(a);draw();E.restore()}
function glow(x,y,rx,ry,c,a=1){
  E.save();E.globalAlpha*=clamp(a);E.translate(x,y);E.scale(1,ry/rx);
  const g=E.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');rect(-rx,-rx,rx*2,rx*2,g);E.restore();
}
const hexMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>round(lerp(v,y[i],clamp(t))).toString(16).padStart(2,'0')).join('')};
// value noise and its layered version
const noiseTable=seeded(38,()=>Float32Array.from({length:65536},rnd));
function noise(x,y){
  const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j),k=i+j*256;
  return lerp(lerp(noiseTable[k&65535],noiseTable[k+1&65535],u),lerp(noiseTable[k+256&65535],noiseTable[k+257&65535],u),v);
}
function fbm(x,y){let s=0;for(let k=1;k<=64;k*=2)s+=(noise(k*x,k*y)-.5)/k**.84;return s}
const cloudShape=()=>once('cloud',720,420,()=>{
  const im=E.createImageData(720,420),d=im.data;
  for(let i=0;i<d.length;i+=4){const x=i/4%720,y=floor(i/2880);d[i+3]=255*smooth(.4+fbm(x/115,y/55)*1.34)*smooth(min(y,420-y)/75)*smooth(min(x,720-x)/90)}
  E.putImageData(im,0,0)});
const cloud=hex=>once('cloud'+hex,720,420,()=>{E.drawImage(cloudShape(),0,0);E.globalCompositeOperation='source-in';rect(0,0,720,420,'#'+hex)});   // one soft cloud bank, tinted
let brushPattern=null;
const brushSheet=()=>once('brush',600,600,()=>{for(let i=0;i<8e4;i++){const px=rnd()*600,py=rnd()*600,l=rnd()**4*17;
  line(rnd()<.5?'#100e2260':'#fff6dd60',rnd()*1.8,px,py,px+l,py-l*(.2+noise(px/60,py/60)*.7))}});
function brushwork(a=.15,x=0,y=0,w=W,h=900){     // visible strokes over whatever is already there
  brushPattern??=E.createPattern(brushSheet(),'repeat');fade(a,()=>rect(x,y,w,h,brushPattern));
}
function hills2D(y,amp,c,k=0){const p=[-5,920];for(let x=-5;x<W+12;x+=5)p.push(x,y+amp*fbm(x/340,k+20));poly(c,...p,W+10,920)}
function skyline(y,h,c){
  for(let x=-10;x<W;){const w=5+rnd()*22,t=h*(.28+rnd()*.67);rect(x,y-t,w,t+4,c);poly(c,x,y-t,x+w*.5,y-t-5-rnd()*6,x+w,y-t);
    if(rnd()<.09)poly(c,x,y-t,x+4,y-t-h,x+8,y-t);
    for(let i=2;i<w-1;i+=5)for(let j=4;j<t;j+=7)if(rnd()<.24)rect(x+i,y-j,1.6,3,'#ffdf9d77');x+=w-.3}
}
function water2D(y,top,deep,sunX,sun=1,sunC='#ffb13e'){
  rect(0,y,W,900-y,grad(y,900,top,deep));const keep=seed;seed=234;
  for(let i=0;i<1900*W/1500;i++){const a=rnd()**1.7,yy=y+a*(900-y),w=2+rnd()*(4+52*a),x=rnd()*W+sin(time*1.5+i)*a*7;rect(x,yy,w,.45+a*1.4,rnd()<.5?'#05091a45':'#9ab5ce24')}
  glow(sunX,y,70,310,'#ffad46',.18*sun);
  for(let i=0;i<370;i++){const a=rnd()**1.6,yy=y+a*(900-y),x=sunX+gauss()*(10+a*88)+sin(i+time*2)*6*a;
    E.globalAlpha=clamp(sun*(1-a)*(.55+.45*sin(i+time*2)));rect(x-rnd()*15,yy,4+rnd()*(12+18*a),.5+rnd()*2,i%4?sunC:'#fff3b7')}
  E.globalAlpha=1;seed=keep;
}
// the lead starling: this one is you
function starling(x,y,size,bank,flap,halo=1,tuck=0){
  E.save();E.translate(x,y);E.rotate(bank);E.scale(size/50,size/50);if(halo)glow(0,0,93,68,'#ffe7ae',.55*halo);
  for(const s of[-1,1]){E.save();E.scale(s*(1-.40*tuck),1);const tip=flap*26-9,mid=flap*8-10;
    poly('#1c243a',0,-3,15,mid,31,mid*.85,51,tip,41,tip+9,31,mid+10,19,mid+14,4,6);
    poly('#fff2c7',0,-4,16,mid-2,32,mid*.78-2,53,tip,28,mid*.83+2,16,mid+2);
    for(let i=0;i<6;i++)line('#778296',.9,14+i*3,mid+2,17+i*4,lerp(mid+12,tip+6,i/7));E.restore()}
  poly('#182135',-3,4,-7,15,0,13,7,15,3,4);oval(0,-1,5,10,'#1d2533');oval(0,-8,3.2,2,'#ffe6a3');E.restore();
}
function falcon(x,y,s=1,a=0,fold=0){              // a: where it is heading (0 = up), fold: wings closed for the stoop
  E.save();E.translate(x,y);E.rotate(a);E.scale(s*(1-.58*fold),s*(1+.16*fold));const f=sin(time*4.7)*14*(1-fold);
  for(const d of[-1,1]){E.save();E.scale(d,1);poly('#22182a',3,-7,24,-26,59,-29-f,94,-12-f,61,-9-f,31,12,6,9);poly('#56384a',3,-9,22,-26,57,-29-f,86,-15-f,59,-22-f,25,-15);
    for(let i=0;i<8;i++){const a=23+i*5;poly(i%2?'#483047':'#332239',a,-16-f*i/8,a+13,8-i*2.5-f*i/8,a+5,-19-f*i/8)}
    line('#f1aa70',1.7,7,-13,26,-27,58,-30-f,93,-13-f);E.restore()}
  poly('#170f22',-6,2,-13,41,0,35,12,41,6,2);oval(0,-2,10,24,'#231729');oval(0,-18,10,11,'#39273a');
  poly('#f7b96a',-8,-22,-4,-19,1,-21,6,-19,8,-22,3,-25,-2,-24);poly('#e2aa67',-3,-27,2,-31,5,-30,3,-25);E.restore();
}
function words(t,y=155,a=1,size=32,space=5,c='#fff8e5',x=W/2){
  fade(a,()=>{E.textAlign='center';E.textBaseline='middle';E.font=size+'px '+FONT;E.letterSpacing=space+'px';E.shadowColor='#0a1326';E.shadowBlur=14;E.fillStyle=c;E.fillText(t,x+space/2,y,W*.92);E.shadowBlur=0;E.letterSpacing='0px'});
}
function resize(){
  const was=W;W=900*innerWidth/innerHeight;S=min(W,900);pxScale=min(2,devicePixelRatio||1,2200/innerWidth)*quality;
  if(abs(W/was-1)>.04)for(const k of[...cache.keys()])if(/^wide/.test(k))cache.delete(k);
  for(const c of[paintCanvas,glCanvas,overCanvas]){c.width=max(2,round(innerWidth*pxScale));c.height=max(2,round(innerHeight*pxScale))}
  for(const g of[P,O])g.setTransform(paintCanvas.width/W,0,0,paintCanvas.height/900,0,0);
  skyBuffer();
}
// a cross-fade from whatever is on screen to whatever comes next
let fadeWanted=0;const crossfade=(s=1.3)=>{fadeWanted=s};
function runCrossfade(){
  if(!fadeWanted)return;fadeCanvas.width=paintCanvas.width;fadeCanvas.height=paintCanvas.height;
  for(const c of[paintCanvas,glCanvas,overCanvas])if(c.style.visibility!=='hidden')F.drawImage(c,0,0);
  fadeCanvas.getAnimations().forEach(a=>a.cancel());fadeCanvas.animate([{opacity:1},{opacity:0}],{duration:fadeWanted*1e3,easing:'ease-in-out'});fadeWanted=0;
}
let shake=0;
function shakeView(){shake*=1-ease(5.5,rdt);$('view').style.transform=shake>.02&&!gentle?`translate(${sin(clock*71)*7*shake}px,${cos(clock*59)*5*shake}px) scale(${1+.03*shake})`:''}

// ───────────────────────── words, in every language of the site ─────────────────────────
// HOLD and LET GO teach the one button and come back as the vote, so each language uses words that mean both.
const LANGS=window.IN_VARIETATE,FONT='"EB Garamond Game",Georgia,serif',SITE='';
const[T_HOLD,T_LETGO,T_NO,T_NOTYET,T_WHERE,T_ENOUGH,T_STOPS,T_MOTION,T_SAME,T_ACT,T_UNITY,T_JOIN,T_REPLAY,T_SOUND,T_LANGUAGE,T_MINUTE,T_CREDIT,T_PRIVACY,T_HOME]=Array.from({length:19},(_,i)=>i+2);
let L=LANGS[0],lang='en',muted=false;
const track=name=>{if(window.track)window.track(name,{lang})};
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
function speak(code){
  L=LANGS.find(r=>r[0]===code)||LANGS[0];lang=L[0];document.documentElement.lang=lang;$('language').value=lang;$('code').textContent=lang.toUpperCase();document.fonts?.load?.('40px '+FONT,L.join(''));
  for(const[id,t]of Object.entries({minute:T_MINUTE,unity:T_UNITY,join:T_JOIN,again:T_REPLAY,credit:T_CREDIT,privacy:T_PRIVACY}))$(id).textContent=L[t];
  const home=SITE+(lang==='en'?'/':'/'+lang+'/');$('home').href=home;$('home').setAttribute('aria-label',L[T_HOME]);$('join').href=home+'?utm_source=game&utm_medium=one-minute#join';   // tagged the way the quiz is
  $('language').setAttribute('aria-label',L[T_LANGUAGE]);$('mute').title=L[T_SOUND];$('mute').setAttribute('aria-label',L[T_SOUND]);
}
function drawMute(){$('mute').innerHTML=icon('M3 9h4l5-4v14l-5-4H3z '+(muted?'M16 9l6 6m0-6l-6 6':'M16 9q3 3 0 6m3-9q6 6 0 12'));$('mute').setAttribute('aria-pressed',!muted)}
function setupWords(){
  for(const[c,n]of LANGS)$('language').add(new Option(n,c));
  $('language').onchange=()=>{speak($('language').value);$('language').blur()};$('mute').onclick=()=>{muted=!muted;wakeSound();drawMute()};drawMute();
  // A page in another language stays in it. The English address is the one that gets passed around, so there the game
  // speaks the visitor's own language if it can. It never redirects, and remembers nothing.
  const own=document.documentElement.lang.split('-')[0],known=c=>LANGS.some(r=>r[0]===c);
  speak(own!=='en'&&known(own)?own:navigator.languages.map(l=>l.split('-')[0].toLowerCase()).map(c=>c==='no'||c==='nn'?'nb':c).find(known));
}
const said={where:'',line:''};
function tell(id,t){if(said[id]===t)return;said[id]=t;if(t)$(id).textContent=t;$(id).classList.toggle('on',!!t)}
const underLine=()=>$('line').getBoundingClientRect().bottom/innerHeight*900;
function showEnd(){$('end').hidden=false;void $('end').offsetWidth;$('end').classList.add('on');setTimeout(()=>$('end').classList.add('live'),700)}
function hideEnd(){$('end').classList.remove('on','live');$('end').hidden=true}
// a finger still down from the game must not press the button that comes up under it: the press has to begin there
// (caught at the window, so the visitor statistics don't count it either)
let press=null,lifted=0;addEventListener('pointerdown',e=>{press=e.target},true);for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{lifted=performance.now()},true);
addEventListener('click',e=>{const b=e.target.closest?.('#end a,#end button');if(b&&press&&!b.contains(press)&&performance.now()-lifted<700){e.preventDefault();e.stopPropagation()}},true);

// ───────────────────────── the two painted vistas ─────────────────────────
// Strasbourg: the footbridge over the Rhine, five cables, a stave
const fineness=()=>min(2,paintCanvas.width/W),cable=i=>tall()?330+i*40:302+i*42;
const bridge=()=>once('wide-bridge'+tall(),W*fineness(),900*fineness(),()=>{E.scale(fineness(),fineness());
  rect(0,0,W,900,grad(0,701,'#414472','#b67488','#ffac79','#ffe2a6'));glow(W*.64,547,445,382,'#ffd696',.92);fade(.48,()=>E.drawImage(cloud('8b5773'),-W*.27,-258,W*1.5,640));fade(.53,()=>E.drawImage(cloud('ffcea3'),-W*.22,78,W*1.56,420));oval(W*.64,562,44,44,'#fff8cc');
  for(let i=0;i<3;i++)hills2D(625+i*22,64,['#b9747c','#885672','#694165'][i],i*1.43);skyline(710,53,'#583751');const x=W*.78,c='#5f3955';
  poly(c,x-47,679,x-45,596,x-7,567,x+10,598,x+10,678);rect(x-5,519,20,136,c);for(let i=0;i<4;i++){const a=x-6+i*7;poly(c,a-2,547,a,494,a+2,547)}poly(c,x-4,519,x+6,440,x+15,519);for(let i=0;i<4;i++)rect(x-1+i*4,539,1.8,15,'#dc8879');
  for(let i=0;i<600;i++){const a=rnd()*W,y=710-abs(a-W*.5)/W*64+gauss()*24;oval(a,y,5+rnd()*21,9+rnd()*43,'#382846')}rect(0,702,W,34,'#231d34');
  for(const s of[-1,1]){const a=W/2+s*W*.42;for(let i=0;i<18;i++){line('#35243eaa',1.5,a,150+9*i,a-s*i*W*.015,639);line('#35243eaa',1.4,a,151+i*8,a+s*i*W*.009,639)}poly('#241d38',a-9,734,a+s*11-5,129,a+s*11+4,129,a+17,734);line('#ffd39c',2,a-9,734,a+s*11-5,129)}
  for(let i=0;i<5;i++)line('#251d39',2.4,0,cable(i),W,cable(i));rect(0,639,W,13,'#1a172b');rect(0,625,W,3,'#34283d');for(let a=0;a<W;a+=8)rect(a,626,1.4,16,'#251b34');for(let a=0;a<W;a+=72){rect(a,599,2,42,'#372440');oval(a,599,3,3,'#fff0be');glow(a,599,13,16,'#ffae66',.8)}brushwork(.126,0,0,W,727);
});
function drawBridge(){E.drawImage(bridge(),0,0,W,900);water2D(727,'#b36c7b','#201e3a',W*.64);for(const x of[W*.08,W*.92])for(let i=0;i<70;i++)rect(x-14+sin(i+3*time)*i*.15,727+i*2.7,30,2,'#241e3799');brushwork(.126,0,727,W,173)}
function perched(x,y,c,k=1){E.save();E.translate(x,y);E.scale(k,k);oval(0,-11,9,10,'#1e172a');oval(4,-21,6.4,6,'#1e172a');poly('#19172c',9,-23,16,-20,8,-19,-5,-12,-14,1,-3,-4);poly(c,-8,-15,4,-14,-7,-7);rect(-1,-4,1,5,'#201b30');oval(6,-22,.85,.85,'#ffe4a9');E.restore()}
// Ventotene, where the idea was written down
function paintIsland(){
  const top=x=>-8-94*(1-(x/409)**2)-17*sin(x/76)-27*fbm(x/111,4);
  for(let k=0;k<3;k++){const p=[-415,8];for(let x=-405;x<409;x+=4)p.push(x,top(x)+k*22+gauss()*5);poly(['#263147','#19243a','#10182a'][k],...p,430,9)}
  const home=(x,y,w,h,plain=false)=>{const a=rnd(),r=x+w,t=y-h;rect(x,t,w,h,a>.55?'#344057':'#243048');rect(x+w*.64,t,w*.36,h,'#141c32');rect(x,t,2,h,'#635971');rect(x-1,t,w+2,3,'#111829');
    if(!plain){poly('#151b30',x-4,t,x+3,t-7,r-6,t-7,r+4,t);line('#a771683d',1,x-4,t,x+3,t-7,r-6,t-7);rect(x+3,t-12,3,8,'#1c2339')}
    for(let i=x+5;i<r-4;i+=9)for(let j=t+7;j<y-7;j+=13){rect(i,j,4,7,'#10172b');rect(i-1,j,1,7,'#596176')}for(let i=0;i<50;i++)rect(x+w*rnd(),t+rnd()*h,rnd()*4,.8,'#908d9b22')};
  for(let i=0;i<35;i++){const x=gauss()*244,y=top(x);home(x,y+13,18+rnd()*34,19+rnd()*33)}
  home(51,-64,26,133,true);rect(48,-196,32,5,'#172034');rect(48,-170,32,4,'#141a2f');for(const x of[55,64,72]){rect(x,-186,4,12,'#0d1628');oval(x+2,-186,2,3,'#0d1628')}
  poly('#121b2e',47,-196,58,-210,64,-229,70,-210,81,-196);line('#15192d',1.8,64,-224,64,-238);line('#15192d',1.8,60,-234,68,-234);
  for(let i=0;i<65;i++){const x=gauss()*264,y=top(x)+rnd()*72;if(abs(x)<345)home(x,y,18+rnd()*33,15+rnd()*31)}
  for(let i=0;i<90;i++){const x=rnd()*710-355,y=top(x)+rnd()*61,h=14+rnd()**4*72,w=4+rnd()*9;oval(x,y-h*.4,w,h*.62,'#0b1526');for(let j=0;j<15;j++)oval(x+gauss()*w*.63,y-rnd()*h,w*.55,5,'#0a1324')}
  home(94,-26,73,65);rect(112,-79,14,18,'#ffd169');rect(118,-79,2,18,'#9d5531');rect(112,-72,14,2,'#b56327');glow(119,-69,68,54,'#ffa130',.43);glow(119,-69,23,22,'#fff3b8',.58);
  for(let i=0;i<560;i++){const x=rnd()*824-412;let y=-rnd()*(6+29*(1-(x/412)**2));const w=4+rnd()*30;if(x>89&&x<170)y*=.44;poly(i%3?'#0b1222':'#101a2c',x-w,5,x-w*.47,y,x,y-rnd()*12,x+w*.6,y+4,x+w,7);line('#65607650',1,x-w*.47,y,x,y-rnd()*6)}
}
const rock=()=>once('island',1880,600,()=>{E.scale(2,2);E.translate(470,274);paintIsland()});
const SEA=681,islandSize=()=>min(.64,W/1120);
const evening=()=>once('wide-evening',W*fineness(),SEA*fineness(),()=>{E.scale(fineness(),fineness());const k=islandSize();
  rect(0,0,W,SEA,grad(0,560,'#00288d','#002e95','#003398','#083998'));   // the flag's blue, but painted: it only averages #003399
  fade(.22,()=>{E.drawImage(cloud('0a4fc0'),-W*.12,-60,W*.95,330);E.drawImage(cloud('001f6e'),W*.28,40,W*.95,360)});fade(.16,()=>{E.drawImage(cloud('4f86dc'),W*.10,250,W*1.0,210);E.drawImage(cloud('3a6fd0'),-W*.2,150,W*.9,170)});
  for(let i=0;i<5200*W/1600;i++){const x=rnd()*W,y=rnd()*560,l=8+rnd()**2*42;line(rnd()<.5?'#00206f24':'#2f6fe024',.8+rnd()*2.4,x,y,x+l,y-l*(.16+noise(x/110,y/110)*.5))}
  rect(0,522,W,200,grad(522,675,'#0a3f9d00','#3a57a4','#ed9b80'));fade(.25,()=>{E.drawImage(cloud('353352'),-225,525,W*1.42,178);E.drawImage(cloud('e59c87'),-W*.44,545,W*1.45,146)});
  for(let i=0;i<4;i++)hills2D(647+i*8,36-i*5,['#413e5d77','#32334caa','#1c273ecc','#121d34'][i],i+3);brushwork(.113,0,538,W,SEA-538);
  E.save();E.translate(W*.5,SEA);E.scale(k,k);E.drawImage(rock(),-470,-274,940,300);E.restore();
  for(let i=0;i<28;i++){const x=W*.5+gauss()*210*k,y=SEA-(26+rnd()*58)*k;glow(x,y,10,10,'#ffac43',.5);rect(x,y,3*k,4*k,'#ffe098')}
});
function island(dusk){                            // dusk: 1 while the red is still in the sky, 0 when it is the flag's blue
  const k=islandSize(),cx=W*.5,wx=cx+119*k,wy=SEA-69*k,keep=seed;seed=404;
  E.drawImage(evening(),0,0,W,SEA);fade(dusk*.8,()=>rect(0,0,W,SEA,grad(0,670,'#11132f','#354685','#bd808800')));
  water2D(SEA,'#273e70','#061539',wx,1);for(let i=0;i<520;i++){const x=gauss()*303*k,y=rnd()**2*100;if(abs(cx+x-wx)>12+y*.26)rect(cx+x,SEA+y,rnd()*40,3,'#050c1d88')}
  E.save();E.beginPath();E.rect(0,SEA,W,30*k);E.clip();E.translate(cx,SEA);E.scale(k,k);E.drawImage(rock(),-470,-274,940,300);E.restore();   // the rocks at the waterline
  glow(wx,wy,48,48,'#ffc460',.19+.06*sin(time*2));brushwork(.113,0,SEA,W,900-SEA);seed=keep;
}
// everything heavy is painted while the title is up, one sheet at a time, so nothing stutters later
const toPaint=[brushSheet,cloudShape,bridge,rock,evening];

// ───────────────────────── WebGL 2 ─────────────────────────
const gl=glCanvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:(devicePixelRatio||1)<1.6,powerPreference:'high-performance'});
if(!gl){                                          // a phone too old for the birds still gets the point, and the button
  setupWords();document.body.style.background='linear-gradient(#00174d,#003399 55%,#061539)';for(const id of['start','mute','again'])$(id).hidden=true;
  const mark=$('home').querySelector('svg').cloneNode(true),star=mark.querySelector('path');mark.style.cssText='position:absolute;left:0;top:5vh;width:100%;height:38vh;stroke:none';mark.querySelector('circle').setAttribute('stroke-width',1.8);
  for(const dot of mark.querySelectorAll('g circle')){const s=star.cloneNode();s.setAttribute('transform',`translate(${dot.getAttribute('cx')} ${dot.getAttribute('cy')}) scale(7)`);s.setAttribute('fill','#fff');dot.replaceWith(s)}
  $('end').prepend(mark);showEnd();return;
}
glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
const GLSL=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const NOISE=`
uniform sampler2D uNoise,uBrush;uniform float uT;uniform vec2 uView;
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uNoise,(i+f+.5)/256.).r;}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s*1.03;}
float fbm3(vec2 p){float s=0.,a=.55;for(int i=0;i<3;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s*1.04;}
`;
const RECTVS=GLSL+`layout(location=0)in vec2 a;uniform vec2 uView;uniform vec4 uRect;out vec2 v;out vec2 q;
void main(){q=a*.5+.5;q.y=1.-q.y;v=uRect.xy+uRect.zw*q;gl_Position=vec4(v.x/uView.x*2.-1.,1.-v.y/uView.y*2.,0.,1.);}`;
function program(vs,fs){
  const p=gl.createProgram();
  for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
    if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h)+'\n'+s.split('\n').map((l,i)=>i+1+': '+l).join('\n'));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc={};const at=n=>n in loc?loc[n]:loc[n]=gl.getUniformLocation(p,n);
  return{p,use(){gl.useProgram(p);this.f1('uT',time%3600);this.f2('uView',W,900);this.i('uNoise',0);this.i('uBrush',1);return this},
    i:(n,v)=>gl.uniform1i(at(n),v),f1:(n,v)=>gl.uniform1f(at(n),v),f2:(n,x,y)=>gl.uniform2f(at(n),x,y),
    f3:(n,v)=>gl.uniform3f(at(n),v[0],v[1],v[2]),f4:(n,x,y,z,w)=>gl.uniform4f(at(n),x,y,z,w),v4:(n,a)=>gl.uniform4fv(at(n),a)};
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const mixArr=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>mixArr(v,b[i],t)):lerp(a,b,t);

function texture(unit,{w,h,data=null,format=gl.RGBA8,src=gl.RGBA,type=gl.UNSIGNED_BYTE,wrap=gl.REPEAT,filter=gl.LINEAR}={}){
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,src,type,data);
  for(const[k,v]of[[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap],[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return t;
}
const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)};
function canvasTexture(c){
  const t=gl.createTexture();bind(4,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}
const noiseTex=texture(0,{w:256,h:256,data:seeded(911,()=>Uint8Array.from({length:262144},()=>rnd()*256))});
// a sheet of overlapping brush strokes; its three channels are three independent paintings
const brushTex=(()=>{const c=sheet(512,512),e=E;E=c.getContext('2d');seeded(52,()=>{rect(0,0,512,512,'#808080');
  for(let i=0;i<17000;i++){const x=rnd()*512,y=rnd()*512,l=8+rnd()**2*44,w=1+rnd()*rnd()*7,a=-.32+(noise(x/90,y/90)-.5)*1.1,k=`rgba(${rnd()*256|0},${rnd()*256|0},${rnd()*256|0},.42)`;
    for(const ox of[0,-512,512])for(const oy of[0,-512,512])if(x+ox>-60&&x+ox<572&&y+oy>-60&&y+oy<572)line(k,w,x+ox,y+oy,x+ox+cos(a)*l,y+oy+sin(a)*l)}});E=e;
  const t=canvasTexture(c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);return t})();
const quadVAO=gl.createVertexArray();gl.bindVertexArray(quadVAO);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
const quad=()=>{gl.bindVertexArray(quadVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
const OVER=()=>gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA),ADD=()=>gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ZERO,gl.ONE);   // screen: light never burns out
function beginGL(){gl.viewport(0,0,glCanvas.width,glCanvas.height);gl.enable(gl.BLEND);OVER();gl.disable(gl.DEPTH_TEST);bind(0,noiseTex);bind(1,brushTex);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}

// ── sky: gradient, sun and two banks of lit cloud are worked out on a small canvas, then laid down at full size with a brush ──
const skyProg=program(RECTVS,GLSL+NOISE+`in vec2 v;out vec4 o;
uniform vec3 uS0,uS1,uS2,uS3,uSunC,uCl,uCd;uniform vec4 uSun,uCloud;uniform float uScroll,uHz,uFlash;
vec4 bank(vec2 p,float k){
  vec2 q=vec2((p.x+uScroll*(.045+.05*k)+uT*(5.+5.*k))/(430.*uCloud.z),p.y/(170.*uCloud.z));
  q+=.42*(vec2(fbm3(q*.8+3.+k),fbm3(q*.8+19.))-.5);
  float n=fbm(q*1.35+k*11.3),prof=exp(-pow((p.y-uCloud.y-k*92.)/uCloud.w,2.)),th=mix(.86,.33,uCloud.x*prof);
  float a=smoothstep(th,th+.17,n);if(a<.004)return vec4(0.);
  vec2 D=uSun.xy-p,L=D/(length(D)+90.);float n2=fbm(q*1.35+k*11.3+L*vec2(.20,.27)),li=clamp(.50+(n-n2)*3.4+(1.-a)*.35,0.,1.);
  vec3 c=mix(uCd,uCl,li);vec3 e=uSunC*exp(-distance(p,uSun.xy)/250.)*.50*uSun.w*(.25+li);c=1.-(1.-min(c,vec3(1.)))*(1.-clamp(e,0.,1.));
  return vec4(c,a*.95);}
void main(){
  float y=clamp(v.y/uHz,0.,1.);vec3 c=y<.42?mix(uS0,uS1,smoothstep(0.,.42,y)):y<.78?mix(uS1,uS2,smoothstep(.42,.78,y)):mix(uS2,uS3,smoothstep(.78,1.,y));
  float d=distance(v,uSun.xy);vec3 sg=uSunC*uSun.w*(.44*exp(-d/290.)+.50*exp(-d*d/11000.));c=1.-(1.-min(c,vec3(1.)))*(1.-clamp(sg,0.,1.)*mix(1.,.72,dot(c,vec3(.33))));
  vec4 k=bank(v,0.),k2=bank(v+vec2(210.,0.),1.);c=mix(c,k.rgb,k.a);c=mix(c,k2.rgb,k2.a*.9);
  c+=uFlash*vec3(.52,.58,.78)*(.25+.75*max(k.a,k2.a))*exp(-abs(v.x-uSun.x)/520.);
  o=vec4(c,(1.-k.a)*(1.-k2.a*.9));}`);          // alpha: how much of the sun the clouds let through
const paintSky=program(RECTVS,GLSL+NOISE+`in vec2 v;out vec4 o;uniform sampler2D uSky;uniform vec4 uSun;uniform vec3 uSunC;uniform float uScroll;
void main(){vec3 br=texture(uBrush,(v+vec2(uScroll*.03,0.))/610.).rgb-.5;vec2 p=v+br.xy*vec2(46.,30.);vec4 s=texture(uSky,vec2(p.x/uView.x,1.-p.y/uView.y));
  float disc=smoothstep(uSun.z+1.6,uSun.z-1.6,distance(v,uSun.xy)+br.x*2.5);vec3 c=mix(s.rgb,mix(uSunC,vec3(1.,.99,.95),.84),disc*min(1.,uSun.w*1.6)*s.a);
  o=vec4(c*(1.+br.z*.10),1.);}`);
let skyTex=null,skyFrame=null,skyW=0,skyH=0;
function skyBuffer(){
  skyW=max(64,ceil(glCanvas.width/3.5));skyH=max(64,ceil(glCanvas.height/3.5));if(skyTex)gl.deleteTexture(skyTex);skyTex=texture(4,{w:skyW,h:skyH,wrap:gl.CLAMP_TO_EDGE});
  skyFrame??=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,skyFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,skyTex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}

// ── ranks of far waves: a painted strip that scrolls and repeats ──
const stripProg=program(RECTVS,GLSL+NOISE+`in vec2 v;in vec2 q;out vec4 o;uniform sampler2D uTex;uniform vec3 uUV;uniform float uAlpha,uFlash;
void main(){float x=q.x*uUV.x+uUV.y;vec4 t=texture(uTex,vec2(x/uUV.z,q.y));if(t.a<.004)discard;vec3 c=t.rgb/t.a;
  c=c*(1.+(texture(uBrush,vec2(x,v.y)/520.).b-.5)*.16)+uFlash*vec3(.10,.12,.17);o=vec4(c*t.a,t.a)*uAlpha;}`);

// ── open water between the horizon and the first wave ──
const waterProg=program(RECTVS,GLSL+NOISE+`in vec2 v;in vec2 q;out vec4 o;uniform vec3 uW0,uW1,uWd,uWl,uSunC;uniform vec4 uSun;uniform float uScroll,uGl;
void main(){float d=q.y,r=sqrt(d),x=v.x+uScroll;vec3 c=mix(uW0,uW1,pow(d,.75));
  float fx=mix(.10,.013,r),fy=mix(1.15,.17,r);
  float a=ns(vec2(x*fx+sin(uT*.6+v.y*.21)*.7,v.y*fy+uT*.33)),b=ns(vec2(x*fx*1.9-uT*.45+31.,v.y*fy*1.75-uT*.2));
  c=mix(c,uWd,smoothstep(.58,.80,a)*.42);c=mix(c,uWl,smoothstep(.64,.84,b)*.36*(.4+d));
  float g=(v.x-uSun.x)/(15.+d*210.);c+=uSunC*exp(-g*g)*smoothstep(.46,.70,a*.55+b*.5)*uGl*(1.1-d*.5);
  float br=texture(uBrush,vec2(x,v.y*2.)/480.).g-.5;c*=1.+br*.14;float al=smoothstep(0.,.16,d+(ns(vec2(x*.012,3.))-.5)*.05);o=vec4(c*al,al);}`);

// ── light pouring out from behind ──
const raysProg=program(RECTVS,GLSL+NOISE+`in vec2 v;out vec4 o;uniform vec4 uFrom;uniform vec3 uSunC;uniform float uPow;
void main(){vec2 d=v-uFrom.xy;float r=length(d),a=atan(d.y,d.x);float k=ns(vec2(a*6.+uT*.05,1.5))*.62+ns(vec2(a*15.-uT*.07,7.))*.38;
  float s=smoothstep(.40,.92,k)*exp(-r/uFrom.z)*smoothstep(30.,330.,r);s*=.75+.25*ns(vec2(r*.006-uT*.2,a*3.));o=vec4(uSunC*(s*.60+.24*exp(-r*r/(uFrom.z*uFrom.z*.12)))*uPow,0.);}`);

// ── the wave under your wings: a mesh that follows its crest ──
const CAMGLSL=`uniform vec4 uCam;uniform float uAy;uniform vec2 uView;vec2 cam(vec2 p){return vec2((p.x-uCam.x)*uCam.z+uCam.w,(p.y-uCam.y)*uCam.z+uAy);}
vec4 clip(vec2 s){return vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.);}`;
const seaProg=program(GLSL+CAMGLSL+`layout(location=0)in vec4 a;out float vX,vD,vS;out vec2 vP;const float DEEP=1500.;
void main(){vX=a.x;vS=a.z;vD=mix(-16.,DEEP,a.w);vP=cam(vec2(a.x,a.y+vD));gl_Position=clip(vP);}`,
GLSL+NOISE+`in float vX,vD,vS;in vec2 vP;out vec4 o;uniform vec4 uSun;uniform vec3 uSunC,uHaze,uSea0,uSea1,uSea2;uniform float uFlash,uDrift,uFoam,uGold;
void main(){
  vec2 n=normalize(vec2(vS,-1.)),L=normalize(uSun.xy-vP);float li=dot(n,L);
  float X=vX+uDrift,edge=2.+7.*ns(vec2(X*.05+uT*.7,3.));if(vD<-edge)discard;
  float warp=ns(vec2(X*.006,vD*.010))*3.,st=ns(vec2(X*.0105+warp,vD*.052-uT*.35)),fine=ns(vec2(X*.043+uT*.25+warp,vD*.17)),br=texture(uBrush,vec2(X,vD*2.2)/470.).r-.5;
  vec3 c=mix(uSea0,uSea1,exp(-vD/230.));float face=clamp(li*.6+.45,0.,1.);
  c=mix(c,uSea2,exp(-vD/58.)*(.30+.55*face));c*=.72+.55*st;c+=uSea2*.35*smoothstep(.60,.86,fine)*exp(-vD/330.);
  float cap=smoothstep(9.+34.*ns(vec2(X*.022+uT*.5,2.))*uFoam,0.,vD)+smoothstep(.70,.82,st)*exp(-vD/150.)*.65*uFoam;
  c=mix(c,vec3(.80,.86,.90)*(.55+.45*face)+uSunC*.12,clamp(cap,0.,1.)*.80);c*=1.+br*.30;
  c+=uFlash*vec3(.36,.42,.58)*(exp(-vD/90.)*face+.12);
  float gx=(vP.x-uView.x*.5)/(uView.x*.40);c+=vec3(1.,.70,.26)*uGold*exp(-gx*gx)*(.16+.95*smoothstep(.50,.84,fine)+.5*clamp(cap,0.,1.))*exp(-vD/300.);   // gold light from the great bird
  c=mix(c,uHaze,.05);o=vec4(c,1.);}`);
const GN=240,groundData=new Float32Array((GN+1)*8),groundVAO=gl.createVertexArray(),groundBuf=gl.createBuffer();
gl.bindVertexArray(groundVAO);gl.bindBuffer(gl.ARRAY_BUFFER,groundBuf);gl.bufferData(gl.ARRAY_BUFFER,groundData.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);

// ── rain ──
const rainProg=program(GLSL+`layout(location=0)in vec2 a;uniform vec2 uView;uniform sampler2D uNoise;uniform float uT,uScroll,uAmt;out float vA;out vec2 q;
void main(){int id=gl_InstanceID;vec4 h=texelFetch(uNoise,ivec2(id%256,17+id/256),0),g=texelFetch(uNoise,ivec2(id%256,91+id/256),0);q=a;float W=uView.x+200.,dep=.4+.6*h.z,sp=1500.*dep;
  vec2 p=vec2(mod(h.x*W-uScroll*dep*.7-uT*330.*dep,W)-100.,mod(h.y*1000.+uT*sp,1000.)-50.),ay=normalize(vec2(-.24,1.)),ax=vec2(ay.y,-ay.x);vA=.30*dep;
  p+=a.x*(.75*dep+.2)*ax+a.y*(17.+20.*h.w)*dep*ay;if(g.x>uAmt)p=vec2(-999.);gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);}`,
GLSL+`in vec2 q;in float vA;out vec4 o;uniform vec3 uC0,uC1;void main(){float a=vA*(1.-q.y*q.y);o=vec4(mix(uC0,uC1,.5+.5*q.y)*a,a);}`);
const dimProg=program(RECTVS,GLSL+`out vec4 o;uniform float uA;void main(){o=vec4(0.,0.,0.,uA);}`);

// ───────────────────────── one great bird ─────────────────────────
// When the twenty-seven close ranks they make a single bird, and every flock has a place of its own in it:
// the body first, then both wings from the shoulder outwards, and the tip of the near wing last of all.
const N=27,PER=1024,BIRDS=N*PER,ELBOW=.40,SPAN=1.55,PARTS=[8,11,8];                 // flocks in the body, the near wing and the far wing
const wingDepth=s=>{const tip=s>ELBOW?1-((s-ELBOW)/(1-ELBOW))**1.55:1,k=clamp((s-.30)/.15),finger=.5-.5*cos((s-.36)*TAU*8.5);return(.47*(1-.16*s)-.035*sin(PI*clamp(s/.42)))*tip*(1-.17*k*finger)};
const sweep=s=>s<ELBOW?.13*sin(PI/2*s/ELBOW):.13-.52*((s-ELBOW)/(1-ELBOW))**1.45;
function inBody(x,y){
  const t=(x+.60)/1.16;if(t>0&&t<1&&abs(y+.03*sin(PI*t))<.185*sin(PI*t**.8)**.8)return true;       // breast and back
  if(((x-.545)/.135)**2+((y+.055)/.112)**2<1)return true;                                            // head
  if(x>.62&&x<.87&&abs(y+.045-.02*(x-.62))<.062*(1-(x-.62)/.25))return true;                         // beak
  const u=(-x-.42)/.56,w=.05+.125*clamp(u);return u>0&&u<1-.16*abs(cos(y/w*PI*1.5))&&abs(y-.01)<w;   // tail
}
const places=seeded(77,()=>{                       // flock by flock: a place for each of its birds
  const all=[],cut=(p,n,out)=>{                    // share a shape out into n compact patches of the same size
    if(n===1){out.push(p);return}const lo=[9,9],hi=[-9,-9];for(const q of p)for(const i of[0,1]){lo[i]=min(lo[i],q[i]);hi[i]=max(hi[i],q[i])}
    const i=(hi[0]-lo[0])*1.2>hi[1]-lo[1]?0:1,a=n>>1,m=round(p.length*a/n);p.sort((u,v)=>u[i]-v[i]);cut(p.slice(0,m),a,out);cut(p.slice(m),n-a,out)};
  for(const[part,n]of PARTS.entries()){const p=[],out=[];
    while(p.length<n*PER){const x=rnd(),y=rnd();if(part){const c=y*.5;if(c<wingDepth(x))p.push([x*SPAN,c,x])}else if(inBody(x*2-1.1,y*.5-.25))p.push([x*2-1.1,y*.5-.25])}
    cut(p,n,out);
    for(const g of out){let far=0;for(const q of g)far+=(part?.26+q[2]*1.15+(part-1)*.03:abs(q[0]-.10)*.95)/PER;all.push({far,birds:shuffle(g,rnd).map(q=>part?[q[2],sweep(q[2])-q[1],q[1],part]:[q[0],q[1],0,0])})}
  }
  const tip=all.filter(g=>g.birds[0][3]===1).sort((a,b)=>b.far-a.far)[0];tip.far=9;return all.sort((a,b)=>a.far-b.far);
});
const middle=places.map(g=>g.birds.reduce((s,b)=>s.map((v,i)=>v+b[i]/PER),[0,0,0,0]));
const NEAR=[.27,-.02],FAR=[.33,-.09];              // the shoulders
const WING=new Float32Array(8);                    // for each wing: where the arm points and where the hand points
const one={x:0,y:0,size:200,lean:-.16,ph:1.2,k:0,burst:0,calm:0};
function beatWings(){
  one.ph+=dt*lerp(2.5,1.7,one.calm);const beat=p=>cos(p-.45*sin(p)),q=one.calm,arm=lerp(.66,.44,q)+lerp(.46,.20,q)*beat(one.ph),hand=lerp(.66,.44,q)+lerp(.70,.27,q)*beat(one.ph-.75),yaw=.30,up=.20,dir=(side,a)=>[-side*cos(a)*yaw*SPAN,(-sin(a)*cos(up)-side*cos(a)*sin(up))*SPAN];
  WING.set([...dir(1,arm),...dir(1,hand),...dir(-1,arm+.10),...dir(-1,hand+.10)]);
}
// where a point of the great bird is on the screen right now (the shader does the same for every bird)
function placeAt([x,y,z,part]){
  if(part>.5){const o=part<1.5?0:4,[sx,sy]=part<1.5?NEAR:FAR,a=min(x,ELBOW),h=max(x-ELBOW,0);[x,y]=[sx+WING[o]*a+WING[o+2]*h+y,sy+WING[o+1]*a+WING[o+3]*h+z*.10]}
  const c=cos(one.lean),s=sin(one.lean);return[one.x+(x*c-y*s)*one.size,one.y+(x*s+y*c)*one.size];
}
// its outline: what they could be together
const outline=(()=>{const top=[],low=[],wing=part=>{const lead=[],trail=[];for(let i=0;i<=44;i++){const s=i/44,c=wingDepth(s);lead.push([s,sweep(s),0,part]);trail.push([s,sweep(s)-c,c,part])}return[...lead,...trail.reverse()]};
  for(let x=-.98;x<.875;x+=.0185){let a=9,b=-9;for(let y=-.25;y<.25;y+=.004)if(inBody(x,y)){a=min(a,y);b=max(b,y)}if(b>a){top.push([x,a,0,0]);low.push([x,b,0,0])}}
  return[wing(2),[...top,...low.reverse()],wing(1)]})();
function drawOutline(a){if(a<.01)return;E=O;fade(a,()=>{E.setLineDash([1.5,7]);E.lineCap='round';for(const p of outline){trace(p.flatMap(placeAt));E.closePath();E.strokeStyle='#ffe7ae';E.lineWidth=2.4;E.stroke()}E.setLineDash([]);E.lineCap='butt'})}
const slotAt=j=>placeAt(middle[j]),eyeAt=()=>placeAt([.585,-.085,0,0]);

// ── every bird ──
// Loose, each one follows the lead's path a moment later and keeps its place in a cloud that is always folding.
// Close ranks, and it flies to its own place in the great bird. At the very end the great bird turns into the campaign's mark.
const TRAIL=640,TRAIL_DT=1/60;
const birdProg=program(GLSL+CAMGLSL+`
layout(location=0)in vec2 aV;layout(location=1)in vec4 aS;layout(location=2)in vec2 aF;layout(location=3)in vec3 aStar;layout(location=4)in vec4 aOne;out vec3 vC;
uniform sampler2D uPath,uHill;uniform vec4 uHI,uF0[${N}],uF1[${N}],uF2[${N}],uF3[${N}],uWing[2],uOne,uRing,uMark;uniform vec3 uInk;uniform float uT,uSheen,uSize,uCount,uBurst,uStar;
vec2 wing(float flap,float roll){float c=.24+.52*flap,h=.18+c*.28;float up=aV.y<.5?c:aV.y<1.5?h:-.20;return vec2(aV.x*roll,-up);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
vec4 path(float t){float k=clamp(t*60.,0.,${TRAIL-2}.);int i=int(k);return mix(texelFetch(uPath,ivec2(i,0),0),texelFetch(uPath,ivec2(i+1,0),0),fract(k));}
float hill(float x){float k=clamp((x-uHI.x)*uHI.y,0.,uHI.z-2.);int i=int(k);return mix(texelFetch(uHill,ivec2(i,0),0).r,texelFetch(uHill,ivec2(i+1,0),0).r,fract(k));}
vec2 place(){vec2 p=aOne.xy;
  if(aOne.w>.5){bool near=aOne.w<1.5;vec4 w=near?uWing[0]:uWing[1];p=(near?vec2(${NEAR}):vec2(${FAR}))+w.xy*min(aOne.x,${ELBOW})+w.zw*max(aOne.x-${ELBOW},0.)+vec2(aOne.y,aOne.z*.10);}
  p+=.016*vec2(sin(p.y*7.+uT*1.9),cos(p.x*6.-uT*1.5));return uOne.xy+rot(p,uOne.w)*uOne.z;}
vec3 onRing(float w,float R){float x=R*sin(w),y=-R*cos(w),z=y*sin(uMark.y),d=3.4*uRing.z/(3.4*uRing.z-x*sin(uMark.x)+z*cos(uMark.x));return vec3(uRing.xy+vec2(x*cos(uMark.x)+z*sin(uMark.x),y*cos(uMark.y))*d,d);}
void main(){
  int f=int(aF.x+.5);vec4 A=uF0[f],B=uF1[f],C=uF2[f],D=uF3[f];
  if(aF.y>A.w*uCount){gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);return;}
  float ff=float(f),m=aS.z,ph=aS.w*6.283,bigger=4.3*pow(fract(aS.w*7.31),4.);
  float lag=A.x+A.y*m*m;vec4 P=path(lag);vec2 ctr=mix(P.xy,B.xy,B.w);float hd=mix(P.z,B.z,B.w),T=uT*.62+ff*1.9;
  vec2 q=aS.xy;
  q+=.44*vec2(sin(q.y*1.9+T*1.1),cos(q.x*1.6-T*.9+ff));
  q+=.27*vec2(sin(q.y*3.7-T*1.7+1.3),cos(q.x*3.1+T*1.4));
  q+=.10*vec2(sin(q.y*7.9+T*2.3),cos(q.x*8.3-T*2.1));
  vec2 pos=ctr+rot(vec2(q.x*1.30,q.y*.60)*A.z,hd*.75);
  if(uHI.w>0.){float gy=hill(pos.x)-14.-30.*m,k=(gy-pos.y)/26.;pos.y=k>6.?pos.y:gy-26.*log(1.+exp(clamp(k,-20.,20.)));}
  vec2 s=cam(pos)+D.zw,fly=vec2(cos(uT*1.2+ph),sin(uT*1.55+ph*1.7));
  float k=smoothstep(0.,1.,D.x*1.7-.7*m);
  if(k>0.){vec2 g=place()+1.5*fly,w=g-s;s=mix(s,g,k)+vec2(-w.y,w.x)*(aS.w-.5)*1.3*k*(1.-k);}
  if(uBurst>.01){vec2 r=s-uOne.xy;s+=normalize(r+.01)*uBurst*(20.+210.*m)*exp(-dot(r,r)/90000.);}
  // on the ring they stream round it; inside a star every bird keeps flying too, round and round, always filling the same five points
  float b=0.,big=step(uCount*.970,aF.y),thread=step(12.5,aStar.z),gold=step(11.5,aStar.z),seen=1.;
  if(uStar>0.){float i=aStar.z,turn=thread>.5?fract(aStar.x/6.28318):gold>.5?1.:i/12.;vec2 h;b=smoothstep(0.,1.,uStar*2.1-.6*m-.5*turn);
    if(thread>.5){float w=aStar.x+uMark.z+uT*(.09+.06*m);h=onRing(w,uRing.z*(1.+.017*aStar.y)+1.1*sin(w*5.+uT*1.3)).xy+.7*fly;seen=mix(1.,smoothstep(.34,.58,(.2618-abs(mod(w-uMark.z,.5236)-.2618))*uRing.z/uRing.w),b);}   // it passes behind each star
    else{float a0=atan(aStar.y,aStar.x),a1=a0+uT*(.20+.26*m)*(mod(i,2.)<.5?1.:-1.),k1=abs(mod(a0+1.5707963,1.2566371)-.62831853),k5=abs(mod(a1+1.5707963,1.2566371)-.62831853);
      float rim0=.22451/(.22451*cos(.62831853-k1)+.69098*sin(.62831853-k1)),rim=.22451/(.22451*cos(.62831853-k5)+.69098*sin(.62831853-k5)),rho=min(1.,length(aStar.xy)/rim0)*mix(1.,.93,big);
      vec3 c=gold>.5?vec3(uRing.xy,1.):onRing(6.28318*i/12.+uMark.z,uRing.z);h=c.xy+vec2(cos(a1)*cos(uMark.x),sin(a1))*rho*rim*(gold>.5?uMark.w:uRing.w*c.z)*.955+1.2*fly;}
    vec2 w=h-s;s=mix(s,h,b)+vec2(-w.y,w.x)*(.30+.55*m)*b*(1.-b);}
  float wave=sin(q.x*2.7+q.y*1.9-uT*2.9+ff*.7),roll=mix(.50,1.,smoothstep(-.7,.8,wave)),phase=ph+uT*(9.+5.*m),flap=sin(phase);
  float sz=(1.55+bigger)*uSize*mix(1.,1.70,k);sz=mix(sz,big>.5?(3.5+1.3*fract(aS.w*7.31))*uSize*mix(1.,.62,thread):sz*.51,b)*seen;
  gl_Position=clip(s+rot(wing(flap,roll)*sz,mix(hd*.6+.42*sin(phase*.23+q.x*3.),uOne.w+.6*sin(phase*.21+m*9.),k)));
  vec3 c=mix(uInk*(.78+.44*roll),C.rgb,smoothstep(.35,.95,flap)*uSheen);c+=C.rgb*smoothstep(.55,.95,wave)*.22*uSheen;
  float shade=aOne.w<.5?.86:aOne.w<1.5?1.:.62;       // the far wing lies in its own shade
  vec3 lit=mix(C.rgb*1.15,mix(vec3(.96,.62,.16),vec3(1.,.93,.66),smoothstep(-.35,.95,wave)),.46+.40*fract(aS.w*13.7))*mix(shade,1.,b)*mix(.78,1.06,roll);
  c=mix(c,lit,clamp(D.y,0.,1.));c+=max(0.,D.y-1.)*vec3(.50,.42,.26);
  c=mix(c,vec3(.13,.03,.07)+vec3(.62,.12,.07)*smoothstep(.5,1.,flap)*.7,C.a);
  if(b>0.){vec3 au=mix(vec3(1.,.81,0.),vec3(1.,.88,.30),smoothstep(.4,1.,wave)*.7)*mix(.94,1.,roll);au=mix(au,mix(vec3(.90,.60,0.),vec3(1.,.96,.42),smoothstep(-.30,.55,flap)),big);
    vec3 wh=mix(vec3(.87,.915,1.),vec3(1.),smoothstep(-.35,.6,wave))*mix(.96,1.,roll);wh=mix(wh,mix(vec3(.72,.81,1.),vec3(1.),smoothstep(-.35,.45,flap)),big);au=mix(wh,au,gold);
    float own=step(mix(.965,.84,big),fract(aS.w*13.7+floor(uT*.7+aS.w*9.)*.37));au=mix(au,C.rgb*1.15,own*smoothstep(.1,.9,flap)*.9);c=mix(c,au,b);}
  vC=c*(aV.y>1.5?mix(.66,.96,b):1.);}`,GLSL+`in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`);
const birdVAO=gl.createVertexArray();{
  const s=new Float32Array(BIRDS*4),f=new Float32Array(BIRDS*2),st=new Float32Array(BIRDS*3),on=new Float32Array(BIRDS*4);
  seeded(147,()=>{for(let i=0;i<BIRDS;i++){const j=i%N,n=floor(i/N);      // interleave flocks so any prefix is a fair mix
    s.set([gauss(),gauss(),rnd(),rnd()],i*4);f.set([j,(n+.5)/PER],i*2);on.set(places[j].birds[n],i*4);
    let k=floor(rnd()*10)*PI/5-PI/2,k2=k+PI/5,inner=round((k+PI/2)/(PI/5))%2,r=inner?.381966:1,r2=1.381966-r,a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b}
    const u=(n*.6180339887+j*.37)%1;      // every flock gives a fair share to each part: twelve stars, the one in the middle, the ring
    st.set(u<.77?[r*a*cos(k)+r2*b*cos(k2),r*a*sin(k)+r2*b*sin(k2),u<.57?(j*5+n*7)%12:12]:[rnd()*TAU,gauss(),13],i*3)}});
  gl.bindVertexArray(birdVAO);
  const attr=(l,n,d,div)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(l,div)};
  const v=[[-1,0],[-.29,1],[0,2],[.29,1],[1,0]];attr(0,2,new Float32Array([0,1,2,2,1,3,2,3,4].flatMap(i=>v[i])),0);attr(1,4,s,1);attr(2,2,f,1);attr(3,3,st,1);attr(4,4,on,1);gl.bindVertexArray(null);
}
const trailData=new Float32Array(TRAIL*4),trailTex=texture(2,{w:TRAIL,h:1,data:trailData,format:gl.RGBA32F,src:gl.RGBA,type:gl.FLOAT,wrap:gl.CLAMP_TO_EDGE,filter:gl.NEAREST});
const HILLN=384,hillData=new Float32Array(HILLN),hillTex=texture(3,{w:HILLN,h:1,data:hillData,format:gl.R32F,src:gl.RED,type:gl.FLOAT,wrap:gl.CLAMP_TO_EDGE,filter:gl.NEAREST});

// ───────────────────────── the storm, and the morning after it ─────────────────────────
const inks=R=>{for(const k of['sunC','cl','cd','haze'])R[k]=rgb(R[k]);for(const k of['sky','wc','rain'])R[k]=R[k].map(rgb);return R};
const STORM=inks({sky:['#080c18','#141a2b','#2a3148','#5a5570'],hz:540,sun:[.64,250,1,.04],sunC:'#a9bcf0',cloud:[1.36,190,2.3,330],cl:'#4e5872',cd:'#0b0f1c',haze:'#4a4a64',wc:['#454860','#0f1f2d','#0a1420','#7f93a8'],wg:.10,rain:['#cfd8ee','#aab6d0'],wet:.95});
const MORNING=inks({sky:['#0e1b50','#36407f','#9b6284','#ffbd84'],hz:540,sun:[.64,520,30,1.5],sunC:'#ffc890',cloud:[.92,170,1.7,240],cl:'#c98795',cd:'#28305f',haze:'#a8788c',wc:['#eaa695','#33356a','#262a58','#ffdcc0'],wg:.95,rain:['#ffe0d0','#ffd0c0'],wet:0});
const SEAS=[[[.022,.052,.085],[.05,.135,.18],[.15,.36,.39]],[[.045,.07,.17],[.13,.19,.36],[.70,.45,.50]]];
const between=(a,b,t)=>{const o={};for(const k in a)o[k]=mixArr(a[k],b[k],t);return o};
const NEARW=2048,NEARH=350,looped=(f,w)=>x=>{const t=x/w;return lerp(f(x),f(x-w),smooth((t-.86)/.14))};
let wavesTex=null;
function paintWaves(){                             // rank upon rank of dark swells, larger as they come closer
  const d=innerWidth*(devicePixelRatio||1)<700?1.2:1.8,c=sheet(NEARW*d,NEARH*d),e=E,w=NEARW;E=c.getContext('2d');E.scale(d,d);seeded(5150,()=>{
    for(const[j,[y0,h,len,top,low]]of[[40,7,210,'#504e68','#2a3148'],[66,14,330,'#343f57','#1b273a'],[112,26,520,'#26364b','#121f30'],[176,38,760,'#1b2c40','#0a1522']].entries()){
      const n=round(w/len),wave=x=>sin(TAU*n*x/w+2.6*fbm(x/420,j+60)*3+j*2),crest=[],y=looped(x=>y0-h*(.75*wave(x)+.25*pow(max(0,wave(x)),3))+fbm(x/120,j+70)*h*.7,w);
      for(let x=0;x<w;x+=2){const t=y(x);rect(x,t,2.8,350-t,grad(t,t+130,top,low));const up=(y0-t)/h;crest.push([x,t,noise(x/37,j+4)>.38?clamp(up*1.6-.5)*(.7+2*noise(x/19,j)*(1+j*.35)):0])}
      E.lineCap='round';for(let i=2;i<crest.length;i++){const[x0,y0]=crest[i-2],[x,y,h]=crest[i];if(h>.12&&x-x0<9)line('#a9b8cd8c',h,x0,y0+h*.4,x,y+h*.4)}E.lineCap='butt';
      for(let i=0;i<w/7;i++){const x=rnd()*w,q=rnd()**1.5*110,yy=y(x)+5+q,l=10+rnd()*40*(1+j*.5);rect(x,yy,l,.8+rnd()*1.5,rnd()<.3?'#8d9fb730':'#060d1748')}}});E=e;wavesTex=canvasTexture(c);
}
// World units: the screen is 900 units high at zoom 1. y grows downwards.
class Waves{
  constructor(s=1){this.s=s;this.X=[-3000,-2400];this.Y=[770,540];this.i=0;this.down=true}
  r(){this.s=Math.imul(this.s,1664525)+1013904223>>>0;return this.s/4294967296}
  grow(to){
    while(this.X[this.X.length-1]<to+3000){this.X.push(this.X[this.X.length-1]+lerp(500,720,this.r()));this.Y.push(this.down?770-this.r()*34:770-lerp(230,330,this.r()));this.down=!this.down}
    while(this.X.length>8&&this.X[4]<to-9000){this.X.shift();this.Y.shift();this.i=max(0,this.i-1)}
  }
  seg(x){let i=this.i;if(i>this.X.length-2)i=0;while(i>0&&x<this.X[i])i--;while(i<this.X.length-2&&x>=this.X[i+1])i++;return this.i=i}
  y(x){const i=this.seg(x),t=(x-this.X[i])/(this.X[i+1]-this.X[i]);return lerp(this.Y[i],this.Y[i+1],(1-cos(PI*clamp(t)))/2)}
  slope(x){const i=this.seg(x),w=this.X[i+1]-this.X[i],t=(x-this.X[i])/w;return t<0||t>1?0:(this.Y[i+1]-this.Y[i])*PI/2*sin(PI*t)/w}
}
const FLY={diveG:3200,soarG:430,liftG:210,clear:24,cruise:262,maxV:1260,airDrag:.13,groundDrag:.14,parachute:390};
function flyStep(p,sea,hold,dt,shift){            // one physics step over the swell. hold = wings folded, diving
  const f=FLY,lift=p.touch?0:clamp((p.vx-520)/460);p.vy+=(hold?f.diveG:lerp(f.soarG,f.liftG,lift))*dt;
  if(!hold&&p.vy>f.parachute)p.vy+=(f.parachute-p.vy)*3.2*dt;
  const v=hypot(p.vx,p.vy);p.vx+=(f.cruise-p.vx)*(p.touch?f.groundDrag:f.airDrag)*dt;
  if(v>f.maxV){const k=lerp(1,f.maxV/v,1-exp(-6*dt));p.vx*=k;p.vy*=k}
  p.x+=p.vx*dt;p.y+=p.vy*dt;const floorY=sea.y(p.x+shift)-f.clear;p.touch=false;
  if(p.y>=floorY){const s=sea.slope(p.x+shift),n=hypot(1,s),tx=1/n,ty=s/n,vt=max(p.vx*tx+p.vy*ty,f.cruise*.8);p.y=floorY;p.vx=vt*tx;p.vy=vt*ty;p.touch=true}
  p.pace+=(hypot(p.vx,p.vy)-p.pace)*(1-exp(-dt/1.1));
}
const fly={p:null,sea:null,cam:{x:0,y:900,z:1,ax:300},mix:0,shift:0,flash:0,pour:0,gold:0};
const trail={acc:0,last:null};
function resetTrail(x,y,v=420){for(let i=0;i<TRAIL;i++)trailData.set([x-i*TRAIL_DT*v,y,0,0],i*4);trail.acc=0;trail.last=[x,y,0,0]}
function pushTrail(x,y,h){
  trail.acc+=dt;const n=min(40,floor(trail.acc/TRAIL_DT));if(!n)return;trail.acc-=n*TRAIL_DT;trailData.copyWithin(n*4,0,(TRAIL-n)*4);const l=trail.last;
  for(let i=0;i<n;i++){const t=1-i/n;trailData[i*4]=lerp(l[0],x,t);trailData[i*4+1]=lerp(l[1],y,t);trailData[i*4+2]=lerp(l[2],h,t)}trail.last=[x,y,h];
}
const zoomBase=()=>clamp(W/1180,.58,1);
function surf(){                                   // the flock rides the swell by itself: folding on the way down, sailing off the top
  const p=fly.p,n=max(1,ceil(dt*120)),h=dt/n,sh=fly.shift=time*70;fly.sea.grow(p.x+sh);for(let i=0;i<n;i++)flyStep(p,fly.sea,fly.sea.slope(p.x+sh+p.vx*.05)>.03,h,sh);
  pushTrail(p.x,p.y-16-(tall()?46:20),atan2(p.vy,p.vx));
  const c=fly.cam,zb=zoomBase(),y=min(p.y,p.y+p.vy*.22),goal=max(min(zb*(1-.10*clamp((p.pace-560)/520)),748/max(1,900-y)),zb*.6);c.z+=(goal-c.z)*ease(goal<c.z?3.4:1.5,dt);c.ax=W*(tall()?.70:.62);c.x=p.x;c.y=900;
}
const onScreen=(x,y)=>[(x-fly.cam.x)*fly.cam.z+fly.cam.ax,(y-fly.cam.y)*fly.cam.z+900],toWorld=(x,y)=>[(x-fly.cam.ax)/fly.cam.z+fly.cam.x,(y-900)/fly.cam.z+fly.cam.y];
function enterStorm(){fly.sea=new Waves(41);fly.sea.grow(3000);fly.p={x:0,y:fly.sea.y(0)-160,vx:450,vy:0,touch:false,pace:450};fly.cam.z=zoomBase();resetTrail(0,fly.p.y)}

let nextFlash=2.2,bolt=null;
function strikeLight(){                            // one fork of lightning, never a strobe
  nextFlash-=dt;fly.flash=max(0,fly.flash-dt*2.1);if(nextFlash<0){nextFlash=3.2+3.4*cell(time);lightning(.2+.65*cell(time*3),cell(time*7))}
}
function lightning(x,loud){fly.flash=gentle?.3:1;STORM.sun[0]=x;bolt=[x*W,floor(time*977)];boom(.30+.25*loud,2.2,.35+loud*.5)}
function drawBolt(){
  if(!bolt||fly.flash<.04||fly.mix>.3)return;E=O;const[x0,s]=bolt;seeded(s,()=>{
    const fork=(x,y,n,w,a)=>{const p=[x,y];for(let i=0;i<n;i++){x+=gauss()*34+a*9;y+=18+rnd()*24;if(y>574){p.push(x,574);break}p.push(x,y);if(rnd()<.22&&w>1.2)fork(x,y,5,w*.5,a+(rnd()<.5?-2:2))}line('#8fa6ff',w*5,...p);line('#ffffff',w*1.5,...p)};
    E.save();E.globalAlpha=smooth(fly.flash*1.5)*.9;E.shadowColor='#9fb4ff';E.shadowBlur=26;fork(x0,60,22,2.1,0);E.restore()})
}
// the world behind the birds
function drawBackdrop(){
  const t=smooth(fly.mix),pal=t>0?between(STORM,MORNING,t):STORM,cam=fly.cam,x=cam.x,zb=zoomBase(),sink=(1-cam.z/zb)*62,hz=pal.hz+sink,sun=['uSun',pal.sun[0]*W,pal.sun[1]+sink*.6,pal.sun[2],pal.sun[3]];
  gl.bindFramebuffer(gl.FRAMEBUFFER,skyFrame);gl.viewport(0,0,skyW,skyH);gl.disable(gl.BLEND);
  skyProg.use();skyProg.f4('uRect',0,0,W,900);pal.sky.forEach((c,i)=>skyProg.f3('uS'+i,c));skyProg.f3('uSunC',pal.sunC);skyProg.f3('uCl',pal.cl);skyProg.f3('uCd',pal.cd);skyProg.f4(...sun);skyProg.f4('uCloud',...pal.cloud);skyProg.f1('uScroll',x);skyProg.f1('uHz',hz);skyProg.f1('uFlash',fly.flash);quad();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glCanvas.width,glCanvas.height);gl.enable(gl.BLEND);bind(4,skyTex);
  paintSky.use();paintSky.i('uSky',4);paintSky.f4('uRect',0,0,W,hz+40);paintSky.f3('uSunC',pal.sunC);paintSky.f4(...sun);paintSky.f1('uScroll',x);quad();
  waterProg.use();waterProg.f4('uRect',0,hz-6,W,906-hz);['uW0','uW1','uWd','uWl'].forEach((n,i)=>waterProg.f3(n,pal.wc[i]));waterProg.f3('uSunC',pal.sunC);waterProg.f4(...sun);waterProg.f1('uScroll',x*.10);waterProg.f1('uGl',pal.wg);quad();
  if(t<1){const s=lerp(1,cam.z/zb,.62)*(tall()?.95:1);bind(4,wavesTex);stripProg.use();stripProg.i('uTex',4);stripProg.f4('uRect',0,hz+(tall()?-16:-30)*s,W,NEARH*s);stripProg.f3('uUV',[W/s,x*.36,NEARW]);stripProg.f1('uAlpha',1-smooth((t-.4)*2));stripProg.f1('uFlash',fly.flash);quad()}
  if(fly.pour>.004){ADD();raysProg.use();raysProg.f4('uRect',0,0,W,900);raysProg.f4('uFrom',one.x,one.y,lerp(420,900,clamp(fly.pour)),0);raysProg.f3('uSunC',[1,.80,.48]);raysProg.f1('uPow',fly.pour);quad();OVER()}
  const x0=cam.x-(cam.ax+140)/cam.z,x1=cam.x+(W-cam.ax+140)/cam.z,sh=fly.shift;
  for(let i=0;i<=GN;i++){const wx=lerp(x0,x1,i/GN),wy=fly.sea.y(wx+sh),sl=fly.sea.slope(wx+sh);groundData.set([wx,wy,sl,0,wx,wy,sl,1],i*8)}
  for(let i=0;i<HILLN;i++)hillData[i]=fly.sea.y(lerp(x0-1500,x1,i/(HILLN-1))+sh);fly.ground=[x0-1500,(HILLN-1)/(x1-x0+1500),HILLN,1];
  seaProg.use();gl.bindVertexArray(groundVAO);gl.bindBuffer(gl.ARRAY_BUFFER,groundBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,groundData);
  seaProg.f4('uCam',cam.x,cam.y,cam.z,cam.ax);seaProg.f1('uAy',900);seaProg.f4(...sun);seaProg.f3('uSunC',pal.sunC);seaProg.f3('uHaze',pal.haze);seaProg.f1('uDrift',sh);seaProg.f1('uFoam',lerp(1,.55,t));seaProg.f1('uFlash',fly.flash);seaProg.f1('uGold',fly.gold);
  mixArr(...SEAS,t).forEach((c,i)=>seaProg.f3('uSea'+i,c));gl.drawArrays(gl.TRIANGLE_STRIP,0,(GN+1)*2);fly.pal=pal;
}
function drawRain(){const r=fly.pal;if(r.wet<.01)return;rainProg.use();rainProg.f1('uAmt',r.wet);rainProg.f1('uScroll',fly.cam.x);rainProg.f3('uC0',r.rain[0]);rainProg.f3('uC1',r.rain[1]);gl.bindVertexArray(quadVAO);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,430)}

// ───────────────────────── the twenty-seven, and the tune they share ─────────────────────────
const members='cf774c 8594dc 82bfa8 bd7550 7fadd7 8fb6c5 73bf9c d69d69 69c5cd eeba60 3281db 93c3d7 a8d5df 87bdb2 c97d48 9ac2da 8bcab8 c76655 9a7aaf ffae32 cba876 e7be73 91aad6 6ac1ac e66d91 728ad1 d6a384'.split(' ').map((h,i)=>({i,hex:'#'+h,rgb:rgb('#'+h),pan:[-.02,-.44,.02,-.36,-.34,-.29,-.63,0,.44,-.63,-.63,.14,.20,.50,.63,.06,.49,.25,.47,.51,.06,.33,.17,.06,.43,.54,.12][i]}));
let order=[...members];                            // who has which place in the great bird: drawn by lot each time, so nobody is cast as the one who says no
const tune=[];{                                    // degree, length in beats · Beethoven, 1824
  const A=o=>[3,3,4,5,5,4,3,2,1,1,2,3,o?2:3,o?1:2,o?1:2].map((n,i)=>[n,i===12?1.5:i===13?.5:i===14?2:1]);
  const all=[...A(0),...A(1),[2,1],[2,1],[3,1],[1,1],[2,1],[3,.5],[4,.5],[3,1],[1,1],[2,1],[3,.5],[4,.5],[3,1],[2,1],[1,1],[2,1],[-2,2],...A(1)];let beat=0;
  all.forEach(([n,length])=>{tune.push({n,length,beat});beat+=length});
}
const view=places.map(()=>({delay:.1,tail:.2,spread:40,count:1,full:1,held:false,mix:0,x:0,y:0,h:0,dark:0,into:0,lit:0,ox:0,oy:0}));
const F0=new Float32Array(N*4),F1=new Float32Array(N*4),F2=new Float32Array(N*4),F3=new Float32Array(N*4);
let birdShare=1;
function drawBirds({world=true,ink=[.045,.055,.10],sheen=1,size=1.12,stars=null}={}){
  for(const[j,v]of view.entries()){F0.set([v.delay,v.tail,v.spread,v.count],j*4);F1.set([v.x,v.y,v.h,v.mix],j*4);F2.set([...order[j].rgb,v.dark],j*4);F3.set([v.into,v.lit,v.ox,v.oy],j*4)}
  birdProg.use();bind(2,trailTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TRAIL,1,gl.RGBA,gl.FLOAT,trailData);birdProg.i('uPath',2);bind(3,hillTex);if(world)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,HILLN,1,gl.RED,gl.FLOAT,hillData);birdProg.i('uHill',3);
  const c=fly.cam;birdProg.f4('uHI',...(world?fly.ground:[0,1,HILLN,0]));if(world)birdProg.f4('uCam',c.x,c.y,c.z,c.ax);else birdProg.f4('uCam',0,0,1,0);birdProg.f1('uAy',world?900:0);
  birdProg.v4('uF0',F0);birdProg.v4('uF1',F1);birdProg.v4('uF2',F2);birdProg.v4('uF3',F3);birdProg.v4('uWing',WING);birdProg.f4('uOne',one.x,one.y,one.size,one.lean);birdProg.f1('uBurst',one.burst);
  birdProg.f3('uInk',ink);birdProg.f1('uSheen',sheen);birdProg.f1('uSize',size*(world?pow(c.z,.45):1)*min(1.15,max(.80,S/760))*birdShare**-.4);birdProg.f1('uCount',birdShare);birdProg.f4('uRing',...(stars?stars.ring:[0,0,1,1]));birdProg.f4('uMark',...(stars?stars.mark:[0,0,0,0]));birdProg.f1('uStar',stars?stars.k:0);
  gl.bindVertexArray(birdVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,9,BIRDS);
}
// loose: a long line strung out behind the lead, each flock minding its own height · together: one body
function loose(apart,rate=2){
  const k=ease(rate,dt);for(const[j,v]of view.entries()){const r=j*11%N/(N-1),to=apart?{delay:.08+(tall()?.92:1.45)*r,tail:.10,spread:34,ox:26*sin(j*2.4+time*.5),oy:-(6+(tall()?120:100)*cell(j*3.3))+14*sin(time*.9+j*1.7)}:{delay:.02+.26*r,tail:.26,spread:88,ox:0,oy:-20};
    if(!v.held){v.spread+=(to.spread-v.spread)*k;v.count+=(v.full-v.count)*k;v.mix+=(0-v.mix)*ease(3,dt);v.dark+=(0-v.dark)*ease(2.4,dt)}v.delay+=(to.delay-v.delay)*k;v.tail+=(to.tail-v.tail)*k;v.ox+=((v.held?0:to.ox)-v.ox)*k;v.oy+=((v.held?0:to.oy)-v.oy)*k}
}
const flockAt=v=>{const[x,y]=onScreen(v.x,v.y);return[x+v.ox,y+v.oy]};
function holdAt(v,x,y,pull=5){const[wx,wy]=toWorld(x-v.ox,y-v.oy);v.held=true;v.x=wx;v.y=wy;v.h=0;v.mix+=(1-v.mix)*ease(pull,dt)}

let ac=null,master,room,wet,wind,windTone,rumble,voiceWave,nextNote=0,step=0,lastTick=0,finaleAt=0,finaleStep=0;
function wakeSound(){
  if(ac){if(ac.state!=='running'&&!document.hidden)ac.resume();return}
  try{ac=new AudioContext()}catch{return}
  master=ac.createGain();master.gain.value=muted?0:1.1;const lim=ac.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=4;lim.connect(ac.destination);master.connect(lim);room=ac.createGain();room.connect(master);
  const cv=ac.createConvolver(),ir=ac.createBuffer(2,ac.sampleRate*2.8,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*pow(1-i/d.length,3.8)}cv.buffer=ir;wet=ac.createGain();wet.gain.value=.36;room.connect(wet);wet.connect(cv);cv.connect(master);
  const nb=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const src=ac.createBufferSource();src.buffer=nb;src.loop=true;windTone=ac.createBiquadFilter();windTone.type='bandpass';windTone.frequency.value=340;windTone.Q.value=.61;wind=ac.createGain();wind.gain.value=0;src.connect(windTone);windTone.connect(wind);wind.connect(master);
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=105;rumble=ac.createGain();rumble.gain.value=0;src.connect(lp);lp.connect(rumble);rumble.connect(master);src.start();
  voiceWave=ac.createPeriodicWave(new Float32Array(12),Float32Array.from([0,1,.48,.13,.23,.08,.04,.09,.03,.012,.025,.01]));
}
const SCALE={1:0,2:2,3:4,4:5,5:7,'-2':-5},PARTIALS=[[[1,1],[.995,.46],[2.005,.21]],[[1,1],[2.008,.3],[3.017,.14],[4.23,.035]],[[1,1],[1.003,.44],[3,.083]],[[1,1],[2,.39],[3,.17],[4,.09],[5,.047]]];
// four kinds of voice: 0 choir, 1 bell, 2 glass, 3 plucked string
function note(f,n,at,len=1,vol=.12,kind=f.i%4,octave=1){
  if(!ac||muted)return;const hz=293.6648*2**((SCALE[n]||0)/12)*octave,g=ac.createGain(),pan=ac.createStereoPanner(),out=min(1.6,len*2.4);pan.pan.value=f.pan;g.connect(pan);pan.connect(room);
  g.gain.setValueAtTime(1e-4,at);g.gain.exponentialRampToValueAtTime(vol,at+min(len*.5,[.18,.009,.07,.014][kind]));g.gain.exponentialRampToValueAtTime(vol*(kind===0?.68:.19),at+max(.24,len*.82));g.gain.exponentialRampToValueAtTime(1e-4,at+max(.24,len)+out);
  for(const[m,a]of PARTIALS[kind]){const o=ac.createOscillator(),q=ac.createGain();if(kind===0)o.setPeriodicWave(voiceWave);o.frequency.value=hz*m;o.detune.value=sin(f.i*7)*2;q.gain.setValueAtTime(a,at);if(kind&&m>1.1)q.gain.exponentialRampToValueAtTime(.001,at+len*.64+.18);o.connect(q);q.connect(g);o.start(at);o.stop(at+max(.24,len)+out+.05)}
}
const soon=(d=0)=>ac?ac.currentTime+.012+d:0,sing=(j,vol=.12,len=.34)=>{if(ac)note(order[j%N],tune[j].n,soon(),len,vol,j%2?1:3)};
function thud(v){if(!ac||muted)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(92,t);o.frequency.exponentialRampToValueAtTime(44,t+.16);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(1e-4,t+.22);o.connect(g);g.connect(master);o.start(t);o.stop(t+.24)}
function sour(){if(!ac||muted)return;const t=soon();note(members[0],1,t,1,.10,0,.5);for(const[k,v]of[[1.0595,.075],[.5,.06]]){const o=ac.createOscillator(),g=ac.createGain();o.setPeriodicWave(voiceWave);o.frequency.value=293.66/2*k;g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(v,t+.12);g.gain.exponentialRampToValueAtTime(1e-4,t+1.7);o.connect(g);g.connect(room);o.start(t);o.stop(t+1.8)}}
function cry(vol=.05){if(!ac||muted)return;const t=ac.currentTime+.01;for(let k=0;k<3;k++){const a=t+k*.17,o=ac.createOscillator(),q=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(2050-k*90,a);o.frequency.exponentialRampToValueAtTime(1500-k*60,a+.13);q.type='bandpass';q.frequency.value=2300;q.Q.value=3;g.gain.setValueAtTime(1e-4,a);g.gain.exponentialRampToValueAtTime(vol,a+.02);g.gain.exponentialRampToValueAtTime(1e-4,a+.15);o.connect(q);q.connect(g);g.connect(room);o.start(a);o.stop(a+.17)}}   // a falcon, far off
function boom(v=.5,len=2.4,delay=0){if(!ac||muted)return;const t=ac.currentTime+delay;rumble.gain.cancelScheduledValues(t);rumble.gain.setValueAtTime(.0001,t);rumble.gain.exponentialRampToValueAtTime(v,t+.07);rumble.gain.exponentialRampToValueAtTime(.0001,t+len)}
function chord(vol=.08,root=0){if(!ac)return;const t=soon();for(const[f,n,o]of[[0,1,.5],[2,5,.5],[1,3,1],[4,1,2],[9,5,1]])note(members[f],root?({1:4,3:2,5:5}[n]):n,t,2.6,vol,f%2?0:2,o)}
// wind, and in the storm a low voice now and then, humming the first notes of something
function music({speed=0,gather=0,storm=0,hum=0}={}){
  if(!ac)return;const t=ac.currentTime;if(t-lastTick<.045)return;lastTick=t;
  master.gain.setTargetAtTime(muted?0:1.1,t,.077);wind.gain.setTargetAtTime(.04+.018*cos(time*.79)+.013*sin(11*time)+.10*speed+.035*gather+.15*storm,t,.06);windTone.frequency.setTargetAtTime(330+230*gather+430*speed+90*cos(time*.91),t,.12);
  if(hum&&t>nextNote){note(members[step%N],[1,3,1,-2][step++%4],t,2.4,hum,0,.5);nextNote=t+2.5}
}
function playFinale(){                             // everyone, all the way through, for the first time
  if(!ac)return;const t=ac.currentTime,b=.436,s=tune;if(!finaleAt){finaleAt=t+.15;finaleStep=0}
  const bass=[1,-2,1,-2,1,1,-2,-2,1,-2,1,-2,1,1,-2,1,-2,1,-2,1,-2,-2,1,-2,1,-2,1,-2,1,1,-2,1];
  while(finaleStep<s.length&&finaleAt+s[finaleStep].beat*b<t+.16){const{n,beat,length}=s[finaleStep],f=members[finaleStep++*10%N],at=finaleAt+beat*b,l=length*b;note(f,n,at,l,.117);note(f,n,at,l+.21,.078,0,.5);if(beat>=32)note(f,n,at,l,.026,2,2);if(beat%2===0){note(f,bass[beat/2],at,1.56,.104,0,.25);note(f,bass[beat/2],at,1,.061,3,.5)}}
}
const buzz=ms=>{try{navigator.vibrate?.(ms)}catch{}};

// ───────────────────────── the one button ─────────────────────────
let scene=-1,next=0,T=0,act=false,padWas=false,keys={};const fingers=new Set,HOLDKEYS=['Space','Enter','ArrowDown','KeyS'];
addEventListener('pointerdown',e=>{if(e.target.closest('nav,a,button'))return;fingers.add(e.pointerId)});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{fingers.delete(e.pointerId);if(n==='pointerup'&&!e.target.closest?.('nav,a')){if(scene===0)play();else if(scene>0)wakeSound()}});   // on a phone, sound may only start when a finger lifts
$('play').onclick=()=>play();
addEventListener('contextmenu',e=>{if(!e.target.closest?.('a'))e.preventDefault()});
addEventListener('keydown',e=>{if(e.code==='KeyM')$('mute').click();if(e.target.closest?.('nav,a,button')||!HOLDKEYS.includes(e.code))return;e.preventDefault();if(e.repeat)return;keys[e.code]=1;if(scene===0)play();else wakeSound()});
addEventListener('keyup',e=>keys[e.code]=0);const release=()=>{keys={};fingers.clear()};addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{release();if(document.hidden)ac?.suspend();else if(scene>0)ac?.resume()});
let gamepads=()=>{try{return navigator.getGamepads?.()||[]}catch{gamepads=()=>[];return[]}};   // some embedded pages forbid it
function readButton(){const g=gamepads()[0],b=!!g?.buttons.some((k,i)=>i<8&&k.pressed);if(b&&!padWas&&scene===0)play();padWas=b;act=scene>0&&(fingers.size>0||b||HOLDKEYS.some(k=>keys[k]))}

// a ring under the thumb, and the word above it when it matters
const thumb={a:0,p:0,w:0,word:'',want:''},say=t=>{thumb.want=t};
function drawThumb(show=true,y=802){
  E=O;const h=thumb,x=W/2;h.a+=((show?1:0)-h.a)*ease(4,rdt);h.p+=((act?1:0)-h.p)*ease(18,rdt);if(h.want)h.word=h.want;h.w+=((h.want?1:0)-h.w)*ease(h.want?7:10,rdt);h.want='';
  const r=lerp(38,32,h.p),q=clock*.85%1;
  fade(h.a,()=>{glow(x,y,r*2.6,r*2.6,'#0a1326',.5);glow(x,y,r*2.4,r*2.4,'#ffd98a',.12*h.w+.55*h.p);
    fade(.40+.6*max(h.p,h.w),()=>ring(x,y,r,2.6,hexMix('#eef1fb','#ffd45e',h.p)));fade(h.p*.62,()=>oval(x,y,r-6,r-6,'#ffd45e'));
    fade(h.w*(1-h.p),()=>{const s=smooth(q*1.7);fade(q<.8?.9:(1-q)*4.5,()=>{ring(x,y,lerp(r*2.05,r,s),2,'#ffe7ae');fade(s*.55,()=>oval(x,y,lerp(r*1.4,r-7,s),lerp(r*1.4,r-7,s),'#ffe7ae'))})});
    words(h.word,y-78,h.w*(.86+.14*sin(clock*5)),min(50,W/8.4),7)});
}

// ───────────────────────── you, the falcons, and what flies off ─────────────────────────
// Your own bird always answers at once, whatever the others do. When they do close ranks, it is the eye of the great bird.
const own={x:0,y:0,k:0,a:0};
function moveOwn(on){
  own.k+=((on?1:0)-own.k)*ease(on?7.5:4.5,rdt);const[px,py]=onScreen(fly.p.x+(tall()?64:120),fly.p.y-40),[ex,ey]=eyeAt(),k=smooth(own.k),x=lerp(px,ex,k)+40*sin(PI*k),y=lerp(py,ey,k),vx=300+(x-own.x)/max(dt,.004),vy=(y-own.y)/max(dt,.004);
  own.a+=(clamp(atan2(vy,abs(vx))*.8,-1,1)-own.a)*ease(9,dt);own.x=x;own.y=y;
}
function drawOwn(){E=O;const k=smooth(own.k),s=lerp(clamp(S*.056,27,44),one.size*.095,k);glow(own.x,own.y,s*lerp(1.6,1.9,k),s*lerp(1.2,1.9,k),'#fff3c8',lerp(.35,.9,k));starling(own.x,own.y,s,own.a,act?.42:sin(clock*13)*.6,1.1,smooth(thumb.p)*.7)}

// It comes in high, circles, folds its wings and drops.
const STOOP=.95,newFalcon=(side,wait=0)=>({side,t:-wait,st:-1,out:-1,x:null,y:0,a:0,vx:0,vy:0,spin:0,fold:0});
function moveFalcon(f,tx,ty){
  f.t+=dt;const come=smooth(f.t/1.25),w=f.t*2.0*f.side+(f.side>0?PI:0),r=min(210,W*.29);let x=lerp(W*(f.side>0?-.25:1.25),W/2+cos(w)*r,come),y=lerp(-90,(tall()?232:190)+sin(w*2)*26,come),fold=0;
  if(f.out>=0){f.out+=dt;f.vy+=(-520-f.vy)*ease(1.1,dt);f.x+=f.vx*dt;f.y+=f.vy*dt;f.a+=f.spin*dt;f.spin*=1-ease(1.7,dt);f.fold*=1-ease(6,dt);return}
  if(f.st>=0){const s=clamp(f.st);x=lerp(x,tx,s*s);y=lerp(y,ty,s*s*s);fold=smooth(s*2.2)}
  if(f.x!==null&&dt>0){const vx=x-f.x,vy=y-f.y;if(hypot(vx,vy)>.2){let d=atan2(vx,-vy)-f.a;d=atan2(sin(d),cos(d));f.a+=d*ease(9,dt)}}f.x=x;f.y=y;f.fold=fold;
}
const drawFalcon=f=>{if(f.x===null||f.t<0)return;E=O;const s=clamp(S/800,.80,1.25)*1.2;glow(f.x,f.y,120*s,100*s,'#140a16',.42);falcon(f.x,f.y,s,f.a,f.fold)};
function throwOff(f,x,y){const d=f.side>0?-1:1;f.out=0;f.vx=d*lerp(300,520,cell(f.t))*max(.8,W/900);f.vy=-260;f.spin=d*9;ripple(x,y)}
const feathers=[],ripples=[];
function pluck(x,y,c,n=30){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=60+Math.random()*330;feathers.push({x,y,vx:cos(a)*v,vy:sin(a)*v-60,w:Math.random()*TAU,s:.7+Math.random()*.9,t:0,c:i%3?c:'#e9e2d6'})}}
function ripple(x,y,r=1,c='#ffe2a0'){ripples.push({x,y,r,c,t:0})}
function drawLoose(){                              // feathers falling, light spreading
  E=O;for(let i=feathers.length-1;i>=0;i--){const f=feathers[i];f.t+=dt;if(f.t>2.6){feathers.splice(i,1);continue}f.vx*=1-ease(1.9,dt);f.vy+=(78-f.vy)*ease(2.1,dt);f.x+=(f.vx+sin(f.t*3.1+f.w)*34)*dt;f.y+=f.vy*dt;
    fade(smooth((2.6-f.t)/1.1),()=>{E.translate(f.x,f.y);E.rotate(f.w+sin(f.t*2.6+f.w)*.9);E.scale(f.s,f.s);poly(f.c,-11,0,-4,-3.4,6,-2.6,12,0,5,2.4,-5,2.8);line('#2a1c26aa',.8,-14,0,9,0)})}
  E.save();E.globalCompositeOperation='lighter';for(let i=ripples.length-1;i>=0;i--){const w=ripples[i];w.t+=rdt;const q=w.t/1.0;if(q>=1){ripples.splice(i,1);continue}const r=(30+560*(1-(1-q)**3))*w.r;fade((1-q)**1.5*.85,()=>{ring(w.x,w.y,r,lerp(30,1,q),w.c+'55');ring(w.x,w.y,r,lerp(6,1,q),w.c)});if(q<.35)glow(w.x,w.y,150*w.r,150*w.r,w.c,(1-q/.35)*.8)}E.restore();
}
// how many have said yes. All twenty-seven are needed, and nothing less counts
const count={n:0,a:0,pop:0};
function drawCount(n,show,y,s,dead=0){
  E=O;if(n>count.n)count.pop=1;if(n||!show)count.n=n||count.n;count.pop*=1-ease(9,rdt);count.a+=((show?1:0)-count.a)*ease(show?12:5,rdt);if(count.a<.02)return;
  const k=1+.13*count.pop,c=hexMix('#fff1c0','#8b8ea8',dead);fade(count.a,()=>{E.save();E.translate(W/2,y);E.scale(k,k);E.textBaseline='alphabetic';E.shadowColor='#0a1326';E.shadowBlur=20;E.fillStyle=c;E.textAlign='right';E.font=s+'px '+FONT;E.fillText(count.n,s*.36,s*.30);E.textAlign='left';E.font=s*.46+'px '+FONT;E.globalAlpha*=.8;E.fillText('/ '+N,s*.46,s*.30);E.restore()});
}
// one flock has said no
function drawRefusal(j,a,r){
  if(a<=.01)return;E=O;const k=clamp(S/700,.80,1.1),[x,y]=flockAt(view[j]),R=50*k*(1+.4*exp(-r*9)),tx=clamp(x,W*.17,W*.83),ty=y+(y<350?1:-1)*(R+46*k);
  fade(a,()=>{glow(x,y,R*3,R*2.8,'#ff4a34',.62);E.lineCap='round';ring(x,y,R,5.5*k,'#ff7a5e');const d=R*.71;line('#ff7a5e',5.5*k,x-d,y-d,x+d,y+d);E.lineCap='butt';
    glow(tx,ty,150*k,66*k,'#120d1e',.8);words(L[T_NO],ty,1,72*k,2,'#ffe1d6',tx)});
}

// ───────────────────────── the story ─────────────────────────
// 0 the title · 1 the storm, where everyone must agree first · 2 Strasbourg, the vote · 3 the same storm, as one · 4 the stars
const vista=on=>{const v=on?'visible':'hidden';if(paintCanvas.style.visibility!==v)paintCanvas.style.visibility=v};
let saved=null;                                    // the storm as it was when you first pressed play, down to the lightning
const keepStorm=()=>{const h=fly.sea;saved={time,p:{...fly.p},sea:{X:[...h.X],Y:[...h.Y],i:h.i,s:h.s,down:h.down},trail:trailData.slice(),last:[...trail.last],acc:trail.acc,nextFlash,sun:STORM.sun[0],z:fly.cam.z}};
function sameStorm(){const s=saved,h=new Waves;time=s.time;Object.assign(fly.p,s.p);Object.assign(h,s.sea,{X:[...s.sea.X],Y:[...s.sea.Y]});fly.sea=h;trailData.set(s.trail);trail.last=[...s.last];trail.acc=s.acc;nextFlash=s.nextFlash;STORM.sun[0]=s.sun;fly.cam.z=s.z;fly.mix=fly.flash=fly.pour=fly.gold=0;bolt=null}
function setOne(up=0){one.size=min(W*.90/1.92,tall()?245:225);one.x=W*(tall()?.525:.52);one.y=(tall()?455:470)-up-one.size*.05*cos(one.ph-1)}
let hunters=[];
const fresh=()=>{for(const v of view)Object.assign(v,{full:1,count:1,held:false,mix:0,dark:0,into:0,lit:0});one.k=one.burst=one.calm=own.k=count.a=feathers.length=ripples.length=0;hunters=[]};

function sceneTitle(){vista(false);surf();strikeLight();beatWings();setOne();loose(true);moveOwn(false);drawBackdrop();drawBirds();drawRain();drawBolt();drawOwn()}

// ── 1 · You close ranks at once. The others have to be asked first, one after another, and it takes a single No to stop them all. ──
const ROUND=[{yes:17,pace:.112,words:T_ENOUGH,prey:4,at:[.27,.66]},{yes:26,pace:.084,words:T_STOPS,prey:9,at:[.70,.65]}];
let ask=null;
function enterVeto(){ask={n:0,at:'calm',t:0,r:0,q:0,idle:0,plan:0};shuffle(order);fresh()}
function sceneVeto(){
  const a=ask,R=ROUND[a.n],no=R.yes,f=hunters[0],prey=view[R.prey],them=view[no];a.t+=dt;a.r+=rdt;a.idle=act?0:a.idle+rdt;const on=act||a.idle>9||a.at==='ask'&&a.t>13;   // nobody gets stuck here: left alone, or only tapped, they gather by themselves
  if(a.at==='calm'||a.at==='ask'&&a.q<.05&&!on)one.ph=-.6;
  vista(false);surf();strikeLight();beatWings();setOne();loose(true);one.burst*=1-ease(2.8,dt);
  if(a.at==='calm'){if(!f&&a.t>(a.n?0:.5)){hunters=[newFalcon(a.n?-1:1)];cry(.035)}if(a.t>(a.n?1.0:1.5)){a.at='ask';a.t=a.q=0}}
  else if(a.at==='ask'){
    const was=floor(a.q);if(on)a.q=min(no,a.q+dt/(R.pace*(a.q>no-1?a.n?7:3:1)));else{if(a.idle>.4)a.q=max(0,a.q-dt*3);say(L[T_HOLD])}
    for(let j=was;j<floor(a.q);j++)sing(j);if(a.q>=no){a.at='no';a.r=0;sour();boom(.5,1.6);thud(.35);buzz(70)}
  }else if(a.at==='no'){const held=a.n?1.5:1.8;breath=lerp(1,.13,smooth(a.r/.12)*smooth((held-a.r)/.3));if(a.r>held){a.at='hit';a.t=0;a.struck=false;one.burst=1;f.st=0;cry()}}
  else if(a.at==='hit'){
    if(f.st>=0&&f.out<0){f.st+=dt/.72;if(f.st>=1){a.struck=true;const[x,y]=flockAt(prey);pluck(x,y,order[R.prey].hex);boom(.6,1.6);thud(.5);sour();shake=1;buzz([40,30,90]);f.out=0;f.vx=f.side*W*.55;f.vy=120;f.spin=0}}
    if(a.t>3.1){prey.held=them.held=false;prey.full=.35;prey.count=0;if(a.n){a.at='end';a.t=0;lightning(.5,1);fly.flash=gentle?.4:1.5}else{a.n=1;a.at='calm';a.t=0;a.q=0;hunters=[]}}
  }else{                                           // everybody for themselves
    for(const[j,v]of view.entries()){const w=j*2.32,q=smooth(a.t/1.5);holdAt(v,W*.5+cos(w)*W*1.1*q+(1-q)*W*.1*cos(j),560+sin(w)*760*q-60,3);v.spread=lerp(34,70,q)}
    if(a.t>1.35)next=2;
  }
  const asked=a.at==='ask'||a.at==='no';
  for(const[j,v]of view.entries()){                // the light goes round with the question, and goes out from the one that refused
    const yes=asked&&j<a.q&&j<no,out=a.at==='no'&&a.r>.30+.6*hypot(slotAt(j)[0]-slotAt(no)[0],slotAt(j)[1]-slotAt(no)[1])/one.size;
    v.into+=((yes?1:0)-v.into)*ease(yes?5.5:a.at==='hit'?8:5,dt);v.lit+=((yes?out?.12:.92:0)-v.lit)*ease(out?9:yes?6:5,rdt);
  }
  if(asked&&a.q>no-(a.n?3.2:2.6)||a.at==='hit'&&a.t<.5){const[x,y]=slotAt(no),d=hypot(x-one.x,y-one.y)||1,far=a.at==='hit'?150:74;holdAt(them,clamp(x+(x-one.x)/d*far,W*.15,W*.85),clamp(y+(y-one.y)/d*far-16,250,640),a.at==='ask'?3.4:7);them.spread+=(30-them.spread)*ease(4,rdt);if(a.at==='no')them.dark+=(1-them.dark)*ease(12,rdt)}
  else if(a.at==='hit')them.held=false;
  if(a.at==='hit'){                                // the falcon takes from a flock that never had a say
    if(!a.struck){holdAt(prey,W*R.at[0],900*R.at[1],8);prey.spread+=(26-prey.spread)*ease(5,dt);prey.lit*=1-ease(6,dt)}
    else{const t=f.out;prey.dark+=(1-prey.dark)*ease(9,dt);prey.mix=1;prey.y+=(60+330*t)*dt/fly.cam.z;prey.x+=fly.p.vx*.8*dt;prey.spread+=120*dt;prey.count*=1-ease(t>.5?1.8:.4,dt)}
  }
  moveOwn(act&&a.at!=='hit'&&a.at!=='end');const[hx,hy]=flockAt(prey);for(const h of hunters)moveFalcon(h,hx,hy);
  tell('line',a.at==='hit'&&a.t>.95||a.at==='end'&&a.t<.5?L[R.words]:'');music({speed:.25,storm:.85,hum:.045});
  drawBackdrop();drawBirds();drawRain();drawBolt();a.plan+=((asked&&on?a.at==='no'?.0:.55:0)-a.plan)*ease(a.at==='no'?9:4,rdt);drawOutline(a.plan);if(a.at!=='end')drawOwn();E=O;fade(a.at==='no'?1-.75*smooth(a.r/.2):1,()=>hunters.forEach(drawFalcon));drawLoose();
  if(a.at==='no'||a.at==='hit'&&a.t<.4)drawRefusal(no,a.at==='no'?smooth(a.r/.12):1-a.t/.4,a.r);drawCount(floor(a.q),asked&&a.q>=1,tall()?150:105,min(86,W/4.6),a.at==='no'?smooth((a.r-.3)/.5):0);drawThumb(a.at!=='end');
}

// ── 2 · Strasbourg, tomorrow: the last unanimous vote. The birds on the cables are the notes, and it takes all of them to finish the line ──
let vote=null;
const perchAt=k=>[W*(.13+.74*k/26),cable(5-tune[k].n)];
function enterVote(){vote={at:'land',t:0,yes:0,no:0,idle:0,tried:false,first:true};fresh();for(const v of view)Object.assign(v,{held:true,mix:1,delay:0,tail:.02,ox:0,oy:0,spread:50,perch:false});resetTrail(W/2,430)}
function sceneVote(){
  const v=vote;v.t+=dt;vista(true);E=P;drawBridge();const away=v.at==='rise'?smooth(v.t/1.5):v.at==='leave'?smooth(v.t/1.6):0;if(v.at==='land'&&v.t>1.95){v.at='ask';v.t=0}
  for(const[k,w]of view.entries()){
    const[x,y]=perchAt(k),r=v.at==='land'?smooth((v.t-(k*7%N)*.028)/1.15):1;
    if(away>0){w.perch=false;const a=k*2.4,go=v.at==='rise'?[W*(.5+.20*sin(a)),lerp(y,120-90*sin(a),away)]:[W*(k%2?1.3:-.3),y-200*away*sin(a)];Object.assign(w,{x:lerp(x,go[0],away),y:lerp(y,go[1],away),spread:lerp(8,v.at==='rise'?84:50,away),count:1,lit:v.at==='rise'?1:0});continue}
    const sx=W*(.5+.75*sin(k*8)),sy=-110+sin(k)*105;Object.assign(w,{x:lerp(sx,x,r),y:lerp(sy,y-12,r),spread:lerp(50,5,r),count:1-smooth((r-.86)/.13),lit:0});
    if(r>.90){if(!w.perch){w.perch=true;if(k%4===0)note(order[k],tune[k].n,soon(),.6,.03,2)}E=P;const aye=clamp(v.yes*N-k),nay=clamp(v.no*N-(k*8+3)%N);if(aye>0)glow(x,y-13,34+12*aye,34+12*aye,'#fff2b8',.85*aye);fade(smooth((r-.90)/.09)*(1-.9*nay),()=>perched(x,y-14*nay-3*sin(PI*aye),order[k].hex,min(1,W/870)*(1+.16*aye)*(tall()?1.35:1)))}
  }
  drawBirds({world:false,ink:[.11,.08,.16],sheen:.85,size:1.05});E=O;let line=v.at==='land'&&v.t>.5||v.at==='ask'?L[T_MOTION]:'';
  if(v.at==='ask'){                                // both words, the same size, from the first moment
    // Every bird has to say yes, so HOLD has to be held; a slip of the finger only makes them hesitate. LET GO means it too:
    // you took hold and heard them, you let go, and you stay away while they leave one by one. They will ask again.
    const was=floor(v.yes*N+1e-6),on=act&&v.t>(v.first?.35:.15);if(on){v.yes=min(1,v.yes+dt/lerp(5.2,2.6,smooth(v.yes*1.3)));v.no=max(0,v.no-dt/.5);v.idle=0;if(v.yes>.45)v.tried=true}else{v.idle+=dt;if(v.idle>1.2)v.yes=max(0,v.yes-dt/5);if(v.tried&&v.idle>2.4)v.no=min(1,v.no+dt/3.4)}
    for(let k=was;k<floor(v.yes*N+1e-6);k++){sing(k,.15,.5);note(order[k],tune[k].n,soon(),.5,.05,0,.5)}
    const h=v.yes,m=v.no,show=smooth(v.t/.45),narrow=tall(),dx=narrow?0:min(210,W*.2),y=narrow?770:796,y2=narrow?y+72:y,size=min(46,W/10.4),beat=.86+.14*sin(clock*3),back=(x,yy,a)=>glow(x,yy,size*4.6,size*1.5,'#140f28',a);
    if(h>0)glow(W/2,390,W*(.10+.5*h),190,'#fff0b8',h*.5);back(W/2-dx,y,.62*show);back(W/2+dx,y2,.62*show);
    words(L[T_HOLD],y,show*(on?1:lerp(beat,.45,m)),size,7,h?hexMix('#fff8e5','#ffd45e',h*1.6):'#fff8e5',W/2-dx);words(L[T_LETGO],y2,show*(on?.42:m?1:beat),size,7,m?hexMix('#fff8e5','#a9b8dd',m*1.6):'#fff8e5',W/2+dx);
    const w=size*4.2,bar=(x,yy,q,c)=>{if(q>0){rect(x-w/2,yy+size*.78,w,3,'#fff8e544');rect(x-w/2,yy+size*.78,w*q,3,c)}};bar(W/2-dx,y,h,'#ffd45e');bar(W/2+dx,y2,m,'#a9b8dd');
    if(h>=1){v.at='rise';v.t=0;boom(.35,3);chord(.11);const t=soon(.16);for(const[n,d]of[[2,0],[1,.24],[1,.36]])for(const o of[.5,1,2])note(members[o*4],n,t+d,n===1?1:.24,.11,o===1?1:0,o);ripple(W/2,390,1.2);buzz(40)}else if(m>=1){v.at='leave';v.t=0;sour()}
  }
  drawCount(round(v.yes*N),v.yes>.02&&v.at!=='leave',underLine()+26,min(52,W/7));
  if(v.at==='leave'){if(v.t>.7)line=L[T_NOTYET];if(v.t>3.2)Object.assign(v,{at:'land',t:0,yes:0,no:0,idle:0,tried:false,first:false})}
  tell('where',v.at==='rise'?'':L[T_WHERE]);tell('line',line);music({speed:.02});drawLoose();if(v.at==='rise'&&v.t>1.35)next=3;
}

// ── 3 · The same storm, the same falcons. This time nobody has to be asked ──
const STRIKES=[[[1,0]],[[-1,0]],[[1,0],[-1,.16],[1,.34]]];
let both=null;
function enterTogether(){both={n:0,at:'watch',t:0,wait:0,force:0,free:false,dawn:0,on:false};fresh();loose(false,1e6)}
function sceneTogether(){
  const a=both;a.t+=dt;a.force=max(0,a.force-rdt);const on=act||a.free||a.force>0;vista(false);surf();if(!a.dawn)strikeLight();else fly.flash=max(0,fly.flash-dt*2);
  beatWings();one.k+=((on?1:0)-one.k)*ease(on?12:4,rdt);if(on&&!a.on){a.on=true;ripple(one.x,one.y,1.1);fly.pour=1.1;chord(.10,a.n%2);boom(.3,1.2);buzz(25);one.ph=-.6}if(!on&&one.k<.45)a.on=false;
  if(a.at==='watch'){if(!hunters.length&&a.t>(a.n?.35:.5)){hunters=STRIKES[a.n].map(s=>newFalcon(...s));cry(.035)}
    let near=0;for(const h of hunters){if(h.out>=0)continue;if(h.t>(a.n?1.35:1.7)){if(h.st<0){h.st=0;cry()}h.st+=dt/STOOP}if(h.st>.93&&one.k<.8)h.st=.93;near=max(near,h.st)}
    if(near>.40&&!on){breath=lerp(1,.05,smooth((near-.40)/.22));say(L[T_HOLD]);a.wait+=rdt;if(a.wait>5){a.force=1.4;a.wait=0}}else if(!on&&a.t>.6&&(a.n<1||near>0))say(L[T_HOLD]);
    for(const h of hunters)if(h.out<0&&h.st>=1){a.wait=0;throwOff(h,h.x,h.y);fly.pour=1.3;thud(.4);chord(.075,1);shake=max(shake,.35);buzz(30);for(const v of view)v.lit=max(v.lit,1.5)}
    if(hunters.length&&hunters.every(h=>h.out>.55)){if(a.n<2){a.n++;a.t=0;hunters=[]}else{a.at='dawn';a.t=0;a.free=true;fly.pour=1.6;finaleAt=0}}
  }else{a.dawn+=dt;one.calm=smooth(a.dawn/1.6);fly.mix=min(1,a.dawn/2.3);playFinale();if(a.dawn>3.5)next=4}
  setOne(40*smooth(a.dawn/3.5));loose(false,2.4);const gold=smooth(one.k);
  for(const[j,v]of view.entries()){v.into=clamp(one.k*1.3-.3*(j/N));v.lit+=((gold*.95+(1-gold)*.10)-v.lit)*ease(5,rdt)}
  fly.pour+=((.34*gold+(a.dawn?.3:0))-fly.pour)*ease(1.9,rdt);fly.gold+=(gold*(a.dawn?.7:1)-fly.gold)*ease(5,rdt);
  moveOwn(on);for(const h of hunters){const d=hypot((h.x??0)-one.x,h.y-one.y)||1;moveFalcon(h,lerp(W*.46,one.x+((h.x??0)-one.x)/d*one.size*.55,gold),lerp(650,one.y+(h.y-one.y)/d*one.size*.55,gold))}
  tell('line',a.dawn>.5?L[T_ACT]:!a.n&&a.t>.15&&a.t<2.3?L[T_SAME]:'');music({speed:.2,gather:gold,storm:.8*(1-smooth(a.dawn/2))});
  drawBackdrop();drawBirds({ink:mixArr([.045,.055,.10],[.09,.06,.14],fly.mix)});drawRain();drawBolt();drawOwn();for(const h of hunters)drawFalcon(h);drawLoose();drawThumb(!a.dawn);
}

// ── 4 · The great bird stays where it is while the world behind it turns to evening, and then it becomes the campaign's mark:
// twelve white stars threaded on a gold ring, and the gold one in the middle, which is you. Never a bare circle of gold stars
// on blue: that is the EU flag, and this must not look like an official page (see the design notes in the README).
let stars=null;
function enterStars(){stars={k:0,shown:false,ring:[0,0,1,1],mark:[0,0,0,0],sway:0,spin:0};$('sky').style.opacity=1}
// where a point of the ring is as it sways, and how near (the shader does the same for the birds)
function onRing(w){const[cx,cy,R]=stars.ring,[yaw,pitch]=stars.mark,x=R*sin(w),y=-R*cos(w),z=y*sin(pitch),d=3.4*R/(3.4*R-x*sin(yaw)+z*cos(yaw));return[cx+(x*cos(yaw)+z*sin(yaw))*d,cy+y*cos(pitch)*d,d]}
function sceneStars(){
  const a=stars,q=smooth(T/1.5);vista(true);E=P;island(1-smooth((T-.6)/3));
  const R=min(150,W*.345),cx=W/2,cy=226,r=R*.180,core=R*.37,b=smooth((a.k-.72)/.25);a.ring=[cx,cy,R,r];
  a.k=T>1.05?clamp(a.k+(a.shown&&act?-1.5:1)*rdt/(a.shown?1.7:3.9),0,1):0;
  a.sway+=((a.shown&&!gentle?1:0)-a.sway)*ease(.5,rdt);a.spin+=.045*a.sway*rdt;a.mark=[.40*a.sway*sin(T*.45),.24*a.sway*sin(T*.33),a.spin,core];
  if(b>0){                                         // light held between the wings, and on the water
    const star=(x,y,r,c)=>{const p=[];for(let k=0;k<10;k++){const w=PI*k/5,m=r*(k%2?.38:.92);p.push(x+sin(w)*m*cos(a.mark[0]),y-cos(w)*m)}poly(c,...p)},
      shine=(x,near,n,s,c,c2)=>seeded(s,()=>{for(let k=0;k<n;k++){const d=rnd(),yy=688+d*d*200+near,w=4+rnd()*16+d*14,xx=lerp(x,cx,.10)+gauss()*(5+d*22)+sin(time*1.7+k)*4*d;fade(b*(.86-.55*d)*(.6+.4*sin(time*2.3+k*2)),()=>rect(xx-w/2,yy,w,1.2+rnd()*1.3,k%4?c:c2))}}),p=[];
    for(let i=0;i<=72;i++)p.push(...onRing(TAU*i/72).slice(0,2));fade(b*.9,()=>line('#ffcc00',R*.024,...p));
    for(let i=0;i<12;i++){const[x,y,d]=onRing(TAU*i/12+a.spin);fade(b*.85,()=>star(x,y,r*d,'#eef2ff'));shine(x,y<cy?0:18,13,60+i,'#dfe8ff','#ffffff')}
    fade(b*.85,()=>star(cx,cy,core,'#ffcb08'));shine(cx,6,46,90,'#ffcc00','#ffe98a');
  }
  rect(0,690,W,210,grad(690,900,'#010c2200','#010618c8'));
  beatWings();setOne(40);one.k=1;if(q<1){surf();fly.gold=.7*(1-q);fly.pour*=1-ease(1.5,dt);drawBackdrop();gl.blendFunc(gl.ZERO,gl.SRC_ALPHA);dimProg.use();dimProg.f4('uRect',0,0,W,900);dimProg.f1('uA',1-q);quad();OVER()}
  for(const v of view){v.into=1;v.lit+=(.95-v.lit)*ease(4,rdt)}drawBirds({world:q<1,stars:a});playFinale();music({speed:.02,hum:ac&&finaleAt&&ac.currentTime>finaleAt+31?.05:0});
  moveOwn(true);E=O;const go=smooth(a.k*1.45);fade(1-smooth((a.k-.50)/.28),()=>{E.save();E.translate((cx-own.x)*go,(cy-own.y)*go);drawOwn();E.restore()});drawLoose();   // your own bird leads the way to the middle
  if(!a.shown&&a.k>.80){a.shown=true;showEnd();track('Game complete')}if(a.shown)$('sky').style.opacity=smooth((a.k-.55)/.25);
}
const SCENES=[sceneTitle,sceneVeto,sceneVote,sceneTogether,sceneStars];
function begin(n){                                 // always called when a frame has just been drawn, so there is something to fade from
  tell('where','');tell('line','');
  if(n===1){track(scene===0?'Game start':'Game replay');if(scene===0)keepStorm();else{crossfade(1.1);sameStorm()}enterVeto();if(scene)loose(true,1e6)}
  if(n===2){crossfade(1.2);enterVote()}
  if(n===3){crossfade(1.1);sameStorm();enterTogether()}
  if(n===4)enterStars();
  scene=n;T=0;document.body.classList.toggle('playing',n>0&&n<4);
}
function play(){if(scene!==0||next)return;wakeSound();$('start').classList.add('gone');release();next=1}
$('again').onclick=()=>{hideEnd();finaleAt=0;wakeSound();next=1};

// ───────────────────────── every frame ─────────────────────────
let last=0,slow=0,frames=0;
function adapt(ms){                                // keep it smooth: first fewer pixels, then fewer birds
  if(ms>100||toPaint.length)return;slow+=ms;if(++frames<50)return;const a=slow/frames;slow=frames=0;const q=quality;
  if(a>21){quality=max(.55,quality-.14);birdShare=max(.42,birdShare-.12)}else if(a<17.4){quality=min(1,quality+.03);birdShare=min(1,birdShare+.05)}if(abs(q-quality)>.01)resize();
}
function tick(now){
  if(document.hidden){last=now;return}adapt(now-last);rdt=clamp((now-last)*.001,0,.05);last=now;dt=rdt*breath;breath=1;time+=dt;clock+=rdt;T+=rdt;readButton();beginGL();O.clearRect(0,0,W,900);SCENES[scene]();shakeView();if(next){begin(next);next=0}runCrossfade();
  if(toPaint.length&&(scene===0||T<1.2)&&clock>.25)toPaint.shift()();
}
function loop(now){requestAnimationFrame(loop);tick(now)}
function start(){
  resize();addEventListener('resize',resize);paintWaves();enterStorm();scene=0;dt=1/60;for(let i=0;i<90;i++){time+=dt;surf();loose(true,9)}
  requestAnimationFrame(n=>{last=n;loop(n);document.body.classList.add('awake')});
}
setupWords();
(document.fonts?.load?Promise.race([document.fonts.load('40px '+FONT,L.join('')),new Promise(r=>setTimeout(r,900))]):Promise.resolve()).then(start,start);
// shared and bookmarked addresses shouldn't carry a campaign tag (the statistics, loaded first, have read it by now)
try{const u=new URL(location.href),t=[...u.searchParams.keys()].filter(k=>/^(utm_|fbclid$|gclid$|gbraid$|wbraid$|msclkid$|igshid$|igsh$|mc_[ce]id$|_ga$|ref$|ref_src$)/i.test(k));if(t.length){t.forEach(k=>u.searchParams.delete(k));history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}catch{}

})();
