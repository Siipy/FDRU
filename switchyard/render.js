import {lines,buildMap,clamp,dice,mix,stations,services} from './lines.js'
import {place,preview,gate,guidance,STOP} from './dispatch.js'
import {scenery,tree} from './land.js'
import {viaduct,infrastructure,rails} from './structures.js'
import {engine,coach,roofEngine,roofCoach,steam,envelope} from './stock.js'
import {PI,TAU,box,dot,panel,loop,shape,stroke,label,layer,withPlace,wash,halo,projection,texture,ink,paper,gold,ruby} from './paint.js'
const green='#19865a',sea='#195d76'
const coverMap=buildMap({...lines[0],sun:.838,river:.57,seed:523})
function cover(g,v){
  const {w,h,portrait:upright}=v
  const a=scenery(g,coverMap,{...v,portrait:false},true)
  const sample=u=>({x:u*w,y:h*((upright?.777:.928)-(upright?.094:.201)*u-.081*Math.sin(PI*u))})
  const n=Math.max(5,Math.round(w/(h*.12)))
  viaduct(g,i=>sample(i/n),n,w/n,h*.364,true)
  const k=clamp(h/796,.78,1.6)
  g.save()
  const along=(colour,weight,offset)=>{
    g.beginPath()
    for(let j=0;j<=120;j++){
      const p=sample(j/120)
      g.lineTo(p.x,p.y+offset*k)
    }
    g.lineWidth=weight*k;g.strokeStyle=colour;g.stroke()
  }
  along('#654f43',10,-2.6)
  along('#806c52',7,-6.2)
  along('#2e3b3d',3.5,-9.6)
  along('#e6b579',1.6,-10.8)
  along('#f1c38b',3,.676)
  for(let i=0;i<w;i+=13*k){
    const {x,y}=sample(i/w)
    box(g,'#282f33',x,y-8.6*k,8*k,2.8*k)
  }
  g.restore()
  texture(g,w,h,8)
  // The foreground stays in front of the moving train.
  const front=layer(w,h,v.resolution)
  const r=dice(985)
  for(let side of [-1,1]){
    for(let j=0;j<26;j++){
      const u=j/26
      const x=(side<0?u:1-u)*w*.21+(side>0?w*.79:0)
      const y=h*(.833+r()*.31)
      const height=h*(.1+.26*r())*(1-u*.81)
      tree(front,x,y,height,a.p,r)
    }
  }
  for(let j=0;j<125;j++){
    const x=w*r(),y=h*(1.08+r()*.105)
    tree(front,x,y,(r()*.19+.125)*h,a.p,r)
  }
  return {...a,front:front.canvas,sample,k}
}
function posterTrain(g,v,art,t){
  const {w,h,portrait}=v
  const {sample,k}=art
  const size=Math.min(w/(portrait?108:204),h/(portrait?220:157))
  const progress=clamp(t/3.4),position=(portrait?.69:.712)-.17*Math.pow(1-progress,3)
  const pos=u=>{
    const q=sample(u)
    return {x:q.x,y:q.y-11.3*k}
  }
  const chimney=pos(position+size*11.17/w)
  for(let j=0;j<23;j++){
    const age=(j/23+t*.208)%1
    steam(g,chimney.x,chimney.y-19.7*size,-size*63,-size*33,age,size*5.4,j*2.44,true)
  }
  const stock=[]
  for(let j=0;j<=7;j++){
    let u=position
    if(j){
      const next=stock[j-1],distance=(j===1?37.6:33.65)*size
      u=next.u-distance/w
      for(let i=0;i<3;i++){
        const a=pos(u)
        u=next.u+(u-next.u)*distance/Math.hypot(a.x-next.x,a.y-next.y)
      }
    }
    const a=pos(u-.016),b=pos(u+.016)
    stock.push({...pos(u),u,angle:Math.atan2(b.y-a.y,b.x-a.x)})
  }
  const coupling=({x,y,angle},a)=>[x+size*(a*Math.cos(angle)+4.3*Math.sin(angle)),y+size*(a*Math.sin(angle)-4.3*Math.cos(angle))]
  for(let j=7;j>=0;j--){
    const point=stock[j]
    if(j)stroke(g,ink,1.18*size,...coupling(point,14),...coupling(stock[j-1],j===1?-17:-14))
    g.save();g.translate(point.x,point.y);g.rotate(point.angle);g.scale(size,size)
    if(j===0)engine(g,'#be3021',w*position/size/3.36,false,true)
    else coach(g,j===1?'#1c5b59':'#ae3020',false,j===4,true)
    g.restore()
  }
  g.drawImage(art.front,0,0,w,h)
}
function atmosphere(g,v,art,line,t,titulo){
  const {w,h}=v,{p,horizonH}=art
  g.save()
  g.fillStyle='#fff4cc'
  for(const {x,y,a} of art.ripples){
    const intensity=Math.sin(t*1.92+x*.3+y)
    g.globalAlpha=.58*Math.max(0,intensity)
    if(intensity>0)g.fillRect(x+Math.sin(t+x)*2,y+.83*Math.cos(t+y),a*intensity,.986)
  }
  g.globalAlpha=.82
  if(!p.night){
    for(let i=0;i<5;i++){
      const x=(w*.628+t*18+i*27)%(w+340)-141
      const y=horizonH*(.248+.13*Math.cos(i*.76)+.035*Math.cos(t*.63+i))
      const wing=Math.sin(t*5+i*2.53)*(titulo?5.6:3.1),l=titulo?11:6
      stroke(g,'#153943',titulo?1.9:1.35,x-l,y-wing*.38,x-l*.4,y-wing,x,y,x+l*.45,y-wing,x+l,y-wing*.38)
    }
  }else{
    for(let i=0;i<15;i++){
      const x=(w*.13+i*.61*w)%w,y=horizonH*(.09+.32*(i%5)/5)
      dot(g,paper,x,y,1.11+.647*Math.cos(t*1.21+i))
    }
  }
  const snow=line.weather==='snow',rain=line.weather==='rain'
  if(snow||rain||line.weather==='sunshower'){
    g.strokeStyle='#e1f3ff';g.lineWidth=1.28;g.fillStyle='#fff9ec'
    g.globalAlpha=snow?.85:rain?.48:.34
    g.beginPath()
    for(let i=0;i<(snow?227:rain?344:116);i++){
      const m=(i%9)*.078+.62
      const x=((i*287.5+t*(snow?-7:-67)*m)%(w+52)+w+52)%(w+52)-26
      const y=(i*729.44+t*(snow?54:383)*m)%(h+28)-14
      if(snow){
        const px=x+9*Math.cos(t+i)
        g.moveTo(px,y);g.arc(px,y,1.68*m,0,TAU)
      }else{
        g.moveTo(x,y);g.lineTo(x-2.25*m,y+11.28*m)
      }
    }
    if(snow)g.fill();else g.stroke()
  }
  g.restore()
}
function route(g,v,map,s,t,focus,hint){
  g.save();g.lineJoin='round';g.lineCap='round'
  const k=v.scale
  const opt=focus&&(hint?guidance(map,s,focus):preview(map,s,focus))
  if(opt){
    for(const key of opt.path.slice(Math.max(0,(focus.path?.length||0)-1))){
      let {path}=v.paths[key]
      g.strokeStyle=hint?'#fff09c77':opt.ok?'#9af8d555':'#ff825444'
      g.lineWidth=(hint?33:29)*k;g.stroke(path)
      g.setLineDash([8*k,11*k]);g.lineDashOffset=-18*t*k
      g.strokeStyle=hint?'#ffdf50':opt.ok?'#b4ffbc':'#ff9865'
      g.lineWidth=3.81*k;g.stroke(path)
      g.setLineDash([])
    }
  }
  for(const id of map.forks){
    const n=map.nodes[id]
    const leg=s.locks[id]?.leg??s.switches[id]
    for(let j=0;j<2;j++){
      const edge=v.paths[id+n.next[j]],active=j===leg,queued=j===s.switches[id]&&!active
      if(!active&&!queued)continue
      const path=new Path2D()
      const length=map.tracks[id+n.next[j]].length
      let prev=0
      for(let i=0;i<edge.list.length;i++){
        const p=edge.list[i]
        path.lineTo(p.x,p.y)
        prev=i
        if(i>10&&map.tracks[id+n.next[j]].pts[i].d>Math.min(length*.687,123))break
      }
      if(queued)g.setLineDash([6*k,7*k])
      g.strokeStyle='#2d241ec4';g.lineWidth=7.1*k;g.stroke(path)
      g.strokeStyle=queued?'#90f2ff':'#ffbd35';g.lineWidth=4.25*k;g.stroke(path)
      g.setLineDash([])
      const q=edge.list[prev],p=edge.list[prev-1]
      g.save();g.translate(q.x,q.y);g.rotate(Math.atan2(q.y-p.y,q.x-p.x));g.scale(k,k)
      shape(g,'#49351b',-6,-11.5,14,0,-6,11.5)
      shape(g,queued?'#76f0ed':'#ffbf39',-4,-8,10,0,-4,8)
      g.restore()
    }
  }
  g.restore()
}
function signal(g,x,y,k,color){
  g.save();g.translate(x,y);g.scale(k,k)
  box(g,ink,-2,-16,4,18)
  box(g,paper,-.88,-13,1.75,8)
  panel(g,ink,-7.3,-29,14.6,19.1,5.7)
  dot(g,color,0,-20,4.45)
  dot(g,'#ffffffbd',-1.39,-21.26,1.41)
  g.restore()
}
function trackControls(g,map,v,s,t,focus,hint,hits){
  const {portrait,ui:u}=v,k=v.scale
  for(const n of Object.values(map.nodes)){
    const q=v.to(n),{x,y}=q,lock=s.locks[n.id]
    const m=map.origins.indexOf(n.id)
    if(n.type==='source'&&map.origins.length>1){
      const dx=x+(portrait?-39:0)*k,dy=y-(portrait?21:62)*k
      panel(g,ink,dx-16*u,dy-12*u,32*u,24*u)
      label(g,String(m+1),dx,dy+1,16*u,paper,900)
    }
    if(n.type==='end'){
      const u=v.ui*(v.ui>1.26?1.11:1)
      const st=stations[n.id],wide=(portrait?96:119)*u,high=31*u
      const a=clamp(x+(portrait?0:8),wide/2+4,v.w-wide/2-4)
      const z=clamp(y+(portrait?46:38)*k,high,v.h-high*.5-5)
      panel(g,'#0e262aa8',a-wide*.5-1,z-high*.5+3,wide+2,high+2,6)
      panel(g,paper,a-wide*.5-1,z-high*.5-1,wide+2,high+2,6)
      panel(g,st.color,a-wide*.5+1,z-high*.5+1,high-2,high-2,4)
      label(g,n.id,a-wide*.5+high/2,z+1,20*u,st.ink,900)
      label(g,st.name.toUpperCase(),a+high*.51,z+1,(portrait?11.55:14.55)*u,ink,900)
    }
    if(n.type==='gate'){
      const state=gate(map,s)
      g.save();g.translate(x,y)
      if(portrait)g.rotate(PI/2)
      g.scale(k,k)
      for(const dir of [-1,1]){
        g.save();if(dir<0)g.rotate(PI)
        g.translate(-23,-16);g.rotate(state.open?.03:PI*.5)
        box(g,paper,0,-2,31,4)
        for(let j=0;j<3;j++)box(g,ruby,3+9*j,-2,5,4)
        dot(g,ink,0,0,5)
        dot(g,state.open?'#b5ff99':'#ff5a22',0,0,3)
        g.restore()
      }
      g.restore()
      const u1=portrait?x+42*k:x,z1=portrait?y:y-39*k
      panel(g,ink,u1-19*u,z1-14*u,38*u,28*u)
      label(g,Math.ceil(state.remaining)+'s',u1,z1,15.2*u,state.open?'#affb9b':'#ff8666',900)
    }
    if(n.prev.length>1&&n.type!=='end'){
      for(const id of n.prev){
        const e=map.tracks[id+n.id],list=v.paths[e.key].list
        let j=e.pts.findIndex(p=>p.d>e.length-STOP)
        const base=list[j],a=list[j-1],b=list[j+1]
        let ang=Math.atan2(b.y-a.y,b.x-a.x)
        const side=map.nodes[id].y<n.y?-1:1
        const X=base.x-Math.sin(ang)*side*17*k,Y=base.y+Math.cos(ang)*side*17*k
        signal(g,X,Y,k*.84,lock?'#ff5842':'#80ffa3')
      }
    }
    if(n.type==='post'){
      panel(g,ink,x-13*u,y-14*u,26*u,28*u,6)
      envelope(g,x,y,22*u)
    }
  }
  for(const id of map.forks){
    const n=map.nodes[id],{x,y}=v.to(n),lock=s.locks[id]
    const pulse=(s.guide&&s.trains.some(q=>q.id===1&&q.wait==='guide'))||
      (hint&&focus&&guidance(map,s,focus)?.changes.includes(id))
    const size=Math.max(18*u,21*k),queued=lock&&lock.leg!==s.switches[id]
    if(pulse){
      loop(g,'#fff8c0',x,y,size+7+3*Math.sin(t*5),3*u)
      loop(g,'#ff962b',x,y,size+11+3*Math.sin(t*5),2*u)
    }
    dot(g,'#152a3096',x+1,y+3,size+5)
    dot(g,ink,x,y,size+4)
    dot(g,queued?'#69e4e9':lock?'#f3c077':'#ffbd41',x,y,size)
    loop(g,'#fff5cc',x,y,size-2,1.35*u)
    label(g,id,x,y+1,22*u,ink,900)
    if(lock){
      const px=x+size*.82,py=y-size*.8
      dot(g,ink,px,py,9.7*u)
      if(queued)label(g,'+',px,py+1,18*u,'#85ecf3',900)
      else{
        loop(g,paper,px,py-u,3.11*u,1.64*u)
        box(g,paper,px-4.51*u,py,9.02*u,5.12*u)
      }
    }
    hits.push({kind:'point',id,x,y,w:Math.max(size+5,24*u),h:Math.max(size+5,24*u)})
  }
}
// Use the true path length of each train segment to stay articulated on tight curves.
function rollingStock(g,map,v,art,t,s,train){
  const k=clamp(Math.min(v.sx,v.sy)*1.35,.83,1.53)
  const stretch=clamp(.713/v.sx,1,1.36)
  g.save()
  if(train.total<155||train.done){
    const start=v.to(map.nodes[train.origin]),stop=v.to(map.nodes[map.tracks[train.path.at(-1)].to])
    g.beginPath()
    if(v.portrait)g.rect(0,start.y-12,v.w,(train.done?stop.y+26:v.h)-start.y+12)
    else g.rect(start.x-13,0,(train.done?stop.x+39:v.w)-start.x+13,v.h)
    g.clip()
  }
  const pos=offset=>v.to(place(map,train,offset*stretch))
  const style=services[train.service].coat
  const along=(j,offset,length)=>{
    const a=pos(offset-length/2),b=pos(offset+length/2),r=pos(offset)
    const dx=b.x-a.x,dy=b.y-a.y
    const horizontal=!v.portrait
    const ang=Math.atan2(dy,dx)
    const sx=Math.hypot(dx,dy)/(j===0?41:32.2),sy=k*(horizontal?1.15:1.28)
    g.save();g.translate(r.x,r.y+(horizontal?5:0)*k);g.rotate(ang)
    g.scale(sx,sy)
    const mail=train.service==='post'&&j===2
    if(v.portrait){
      panel(g,'#142c3466',j?-14.3:-18,-9.8,j?29:37,18.3,2.97)
      if(!j)roofEngine(g,style,art.p.night)
      else roofCoach(g,style,art.p.night,mail)
    }else{
      dot(g,'#15263266',0,1,length*.58,4.03)
      if(!j)engine(g,style,train.total/3.4,art.p.night)
      else coach(g,style,art.p.night,mail)
    }
    g.restore()
  }
  for(let j=2;j>=1;j--)along(j,-18.8-j*23.1,22.77)
  along(0,-15,29.5)
  for(let j=0;j<7;j++){
    const z=(t*.72+j/7)%1
    const loc=pos(-6-z*45*clamp(train.velocity/43))
    if(v.portrait)steam(g,loc.x,loc.y,-25*k,-16*k,z,2.9*k,j)
    else steam(g,loc.x,loc.y-15*k,-10*k,-28*k,z,3.32*k,j)
  }
  g.restore()
}
function badge(g,map,v,s,train,focus,hits){
  const u=v.ui,k=v.scale
  const st=stations[train.dest],q=v.to(place(map,train,-13))
  const actual=preview(map,s,train)
  const active=train===focus
  const mail=train.service==='post',fast=train.service==='express'
  const held=train.hold
  const danger=actual.ok===false
  const w=(mail||fast||held?59:39)*u,h=33*u
  const dirs=v.portrait?[[1,0],[-1,0],[1,-.8],[-1,-.8],[0,-1.3],[1,1],[-1,1]]:[[0,-1],[0,1],[.85,-1],[-.85,-1],[1,1],[-1,1]]
  let x,y
  for(const [a,b] of dirs){
    x=clamp(q.x+a*(w*.52+24*k),w/2+4,v.w-w/2-4)
    y=clamp(q.y+b*(h*.52+28*k),h/2+4,v.h-h/2-4)
    if(hits.every(m=>m.kind==='stock'||Math.abs(m.x-x)>m.w+w/2||Math.abs(m.y-y)>m.h+h/2))break
  }
  stroke(g,'#0d202477',3.8,q.x,q.y,x,y)
  stroke(g,paper,1.45,q.x,q.y,x,y)
  const L=x-w/2,T=y-h/2
  panel(g,'#0921258f',L-2,T+2,w+4,h+3,7*u)
  panel(g,active?gold:paper,L-2,T-2,w+4,h+4,7*u)
  panel(g,ink,L,T,w,h,5*u)
  panel(g,st.color,L+1.5*u,T+1.5*u,31*u,30*u,4*u)
  label(g,train.dest,L+17*u,y+.8,21*u,st.ink,900)
  if(held){
    for(let i of [40,47])box(g,'#ffbd45',L+i*u,y-7*u,4*u,14*u)
  }else if(mail){
    if(train.collected)label(g,'✓',L+45*u,y,17*u,'#98f199')
    else envelope(g,L+45*u,y,17.6*u)
  }else if(fast){
    for(let i of [38,44])stroke(g,'#fae3a1',2.52*u,L+i*u,y-6*u,L+(i+6)*u,y,L+i*u,y+6*u)
  }
  const a=L+w-1,b=T+.36*u
  dot(g,paper,a,b,8.21*u)
  dot(g,danger?ruby:green,a,b,6.72*u)
  if(danger)label(g,'!',a,b+.52,11.6*u,'#fff',900)
  else stroke(g,paper,1.56*u,a-3.85*u,b,a-u,b+2.49*u,a+3.66*u,b-2.8*u)
  hits.push({kind:'ticket',id:train.id,x,y,w:w/2+4*u,h:h/2+6*u})
  hits.push({kind:'stock',id:train.id,x:q.x,y:q.y,w:18*u,h:16*u})
}
export class Renderer {
  constructor(canvas){
    this.canvas=canvas
    this.g=canvas.getContext('2d',{alpha:false})
    this.g.lineJoin='round'
    this.map=null;this.hits=[];this.flashes=[]
  }
  resize(map=this.map){
    const b=this.canvas.getBoundingClientRect()
    if(!b.width||!b.height)return
    const ratio=b.width/b.height
    const portrait=map?ratio<1.125:ratio<.95
    const w=map?(portrait?clamp(933*ratio,605,1008):clamp(842*ratio,1100,1620)):(portrait?760:1440)
    const h=w/ratio
    const resolution=Math.min(2.2,b.width/w*Math.min(2,devicePixelRatio),Math.sqrt(2900000/(w*h)))
    const ui=clamp(w/b.width,.963,portrait?1.3:1.57)
    this.canvas.width=Math.round(w*resolution)
    this.canvas.height=Math.round(h*resolution)
    this.g.setTransform(resolution,0,0,resolution,0,0)
    this.g.lineJoin='round'
    const back=layer(w,h,resolution)
    const v=this.view={...projection(map||coverMap,w,h,portrait),resolution,ui}
    this.map=map;this.hits=[]
    if(map){
      this.art=scenery(back,map,v)
      infrastructure(back,map,v,this.art)
      rails(back,map,v)
    }else this.art=cover(back,v)
    this.back=back.canvas
  }
  flash(id,words,color,t){
    this.flashes.push({id,words,color,t})
  }
  frame(s,t,{focus,hint=false,reduced=false}={}){
    if(!this.view)return
    const {g,view:v,art,map}=this
    const clock=reduced?5.1:t
    g.drawImage(this.back,0,0,v.w,v.h)
    this.hits=[]
    atmosphere(g,v,art,(map||coverMap).line,clock,!map)
    if(!map){
      posterTrain(g,v,art,clock)
      return
    }
    route(g,v,map,s,clock,focus,hint)
    for(const train of s.trains)rollingStock(g,map,v,art,clock,s,train)
    trackControls(g,map,v,s,clock,focus,hint,this.hits)
    for(const train of s.trains)if(!train.done)badge(g,map,v,s,train,focus,this.hits)
    this.flashes=this.flashes.filter(a=>t-a.t<1.85)
    for(const flash of this.flashes){
      if(!map.nodes[flash.id])continue
      const pos=v.to(map.nodes[flash.id])
      const x=clamp(pos.x,72*v.ui,v.w-72*v.ui),y=pos.y-(reduced?72:59+26*(t-flash.t))*v.scale
      const width=(flash.words.length*9.1+28)*v.ui
      g.save();g.globalAlpha=clamp((1.85-t+flash.t)*2.5)
      panel(g,ink,x-width/2,y-15*v.ui,width,30*v.ui,6)
      label(g,flash.words,x,y+1,15*v.ui,flash.color,800)
      g.restore()
    }
  }
  hit(clientX,clientY){
    const rect=this.canvas.getBoundingClientRect()
    const x=(clientX-rect.left)*this.view.w/rect.width,y=(clientY-rect.top)*this.view.h/rect.height
    return this.hits.find(q=>Math.abs(x-q.x)<=q.w&&Math.abs(y-q.y)<=q.h)
  }
}
