import {dice,clamp,mix,stations} from './lines.js'
import {PI,TAU,ink,paper,gold,panel,shape,dot,loop,box,stroke,halo,wash,label,withPlace,pick} from './paint.js'
import {house,tree} from './land.js'
import {envelope} from './stock.js'
// Dress a row of arches with recessed voussoirs, rough stone courses,
// alternating masonry and a band of front-facing edge blocks.
export function viaduct(g,sample,count,step,h,large=false){
  const span=step*.766,rad=span*.5,r=dice(380)
  for(let i=0;i<count;i++){
    const a=sample(i),b=sample(i+1)
    const dx=b.x-a.x,dy=b.y-a.y
    const d=Math.hypot(dx,dy),k=d/step
    g.save();g.translate((a.x+b.x)*.5,(a.y+b.y)*.5)
    g.transform(dx/d,dy/d,0,1,0,0);g.scale(k,1)
    const bottom=typeof h==='function'?h(i):h
    const spring=Math.min(.61*bottom,step*.71)
    for(let layer=0;layer<2;layer++){
      const offset=layer===0?step*.123:0
      const w=rad*(layer===0?.89:1)
      g.beginPath()
      g.moveTo(-step*.5-.6,0);g.lineTo(step*.5+.6,0)
      g.lineTo(step*.5+.6,bottom-offset);g.lineTo(w,bottom-offset)
      g.lineTo(w,spring+offset)
      g.ellipse(0,spring+offset,w,Math.min(rad,spring*.65),0,0,PI,true)
      g.lineTo(-w,bottom-offset);g.lineTo(-step*.5-.6,bottom-offset)
      g.closePath();g.fillStyle=layer===0?'#5c5250':wash(g,0,0,0,bottom,'#c19b71','#dfbc90','#b4906d')
      g.fill()
      if(layer===1&&large){
        g.save();g.clip()
        for(let row=0;row<bottom/11;row++){
          const y=row*11
          stroke(g,'#694d4b47',.79,-step/2,y,step/2,y)
          for(let x=-step/2+18*(row%2);x<step/2;x+=36){
            box(g,r()<.55?'#683b2317':'#ffe5b223',x,y,36,11)
            stroke(g,'#674a4159',.7,x,y,x,y+11)
          }
        }
        g.restore()
      }
    }
    for(let s of [-1,1]){
      box(g,'#645555',s*rad-(s>0?0:step*.046),spring,step*.046,bottom-spring)
      box(g,'#e6c69b',s>0?rad-.045*step:-step*.5,spring,step*.16,step*.056)
    }
    const pieces=large?15:9
    for(let j=0;j<pieces;j++){
      const theta=PI+(j+.04)*PI/pieces,phi=PI+(j+.976)*PI/pieces
      const pt=(a,w)=>[Math.cos(a)*(rad+w),spring+Math.sin(a)*(Math.min(rad,spring*.65)+w)]
      const thickness=step*(j===Math.floor(pieces/2)?.129:.083)
      shape(g,j%2?'#cda87e':'#f3d9aa',...pt(theta,0),...pt(phi,0),...pt(phi,thickness),...pt(theta,thickness))
    }
    box(g,'#9f7b5d',-step*.506,2,step*1.016,step*.067)
    box(g,'#ffe1b2',-step*.506,0,step*1.016,step*.037)
    g.restore()
  }
}
function nearTunnel(g,p,x,y,portrait,k){
  g.save();g.translate(x,y)
  g.scale(k,k)
  if(portrait)g.translate(10,0)
  // Rock-cut entry, trim and outer coping.
  if(portrait){
    shape(g,p.pine[1],-56,14,-58,-27,-34,-57,-16,-49,12,-69,38,-40,47,-2,29,12)
    shape(g,p.pine[0],-47,8,-46,-19,-33,-50,-19,-41,5,-58,36,-22,39,8)
  }else{
  shape(g,p.pine[1],-154,-34,-75,-47,-56,-76,-18,-55,1,-60,26,-32,18,19,-67,26,-159,29)
  shape(g,p.pine[0],-178,-19,-71,-34,-46,-54,-22,-35,18,-39,16,24,-183,25)
  }
  shape(g,'#595657',-47,-43,18,-42,26,16,9,26,-40,23)
  shape(g,'#af916b',-36,-44,12,-44,15,21,-36,21)
  panel(g,'#d7b180',-41,-48,58,6,1)
  panel(g,'#ffdfad',-42,-49,59,3,1)
  panel(g,'#171f28',-27,-31,34,48,[15,15,0,0])
  for(let j=0;j<11;j++){
    const a=PI+(j+.5)*PI/11
    g.save();g.translate(-10+20*Math.cos(a),-14+20*Math.sin(a));g.rotate(a+PI*.5)
    box(g,j%2?'#ffddad':'#dfb686',-2.6,-3.98,5.2,j===5?10:7.72)
    g.restore()
  }
  for(let x of [-31,11])box(g,'#e6c398',x-3,-14,6,28)
  box(g,'#6e5844',-39,14,56,5)
  g.restore()
}
export function infrastructure(g,map,v,art){
  const r=dice(map.line.seed+31),{p,river}=art,{scale:k,portrait}=v
  for(const key of map.origins){
    const n=v.to(map.nodes[key])
    nearTunnel(g,p,n.x,n.y,portrait,k)
  }
  for(const {list} of Object.values(v.paths)){
    let j=0
    while(j<list.length){
      if(!river.inside(list[j].x,list[j].y,13)){j++;continue}
      let start=Math.max(0,j-1)
      while(j<list.length&&river.inside(list[j].x,list[j].y,13))j++
      const end=Math.min(list.length-1,j+1)
      let a=list[start],b=list[end]
      const d=Math.hypot(b.x-a.x,b.y-a.y)
      const count=Math.max(1,Math.round(d/43))
      if(d>17&&Math.abs(b.x-a.x)>d*.31){
        viaduct(g,u=>{
          let s=mix(start,end,u/count),f=Math.floor(s),j=Math.min(f+1,end)
          return {x:mix(list[f].x,list[j].x,s-f),y:mix(list[f].y,list[j].y,s-f)}
        },count,d/count,36*k)
      }else{
        for(let i=start;i<=end;i+=4){
          dot(g,'#3c4242',list[i].x+2,list[i].y+3,15*k)
          dot(g,'#dbc197',list[i].x,list[i].y,14*k)
        }
      }
    }
  }
  for(const id of map.ends){
    const t=v.to(map.nodes[id])
    const x=t.x,y=t.y
    g.save();g.translate(x,y);g.scale(k,k)
    if(portrait){
      panel(g,'#464737',-32,-17,66,54,3)
      box(g,'#bfa781',-29,-15,58,49)
      box(g,'#f2cd8b',-16,-15,3,49)
      box(g,'#f2cd8b',13,-15,3,49)
    }else{
      panel(g,'#4b4e38',-43,-32,109,67,5)
      panel(g,'#c3a780',-41,-30,105,59,3)
      box(g,'#fbd68e',-40,14,104,3)
      box(g,'#fbd68e',-40,-18,104,3)
    }
    const accent=stations[id].color
    const base=portrait?25:-16
    const wing=portrait?-.8:-1.28
    withPlace(g,portrait?7:13,base,portrait?1.13:1.49,house,p,r,false,true,accent)
    // Silhouettes identify the termini even without colour.
    if(id==='A'){
      withPlace(g,wing*18,base-1,.95,house,p,r,true,false)
    }else if(id==='B'){
      const s=portrait?.72:1
      for(let j=-3;j<=3;j++){
        const dx=4+j*s*7.9
        box(g,j%2?accent:paper,dx,base-8,8*s,6)
        dot(g,j%2?accent:paper,dx+4*s,base-2,4*s,2.23)
      }
    }else if(id==='C'){
      const u=wing*19
      for(let f of [-7,7])box(g,'#564431',u+f-1,base-22,2.3,22)
      stroke(g,ink,2,u-7,base,u+7,base-19,u-7,base-19,u+7,base)
      box(g,accent,u-12,base-38,24,20)
      for(let a of [0,1,2])box(g,ink,u-13,base-38+9*a,26,2)
      shape(g,'#575440',u-15,base-38,u,base-51,u+15,base-38)
    }else{
      for(let j of [0,1])withPlace(g,wing*18+j*16,base,.82+j*.19,house,p,r,true,false)
    }
    box(g,ink,16,base-60,1.7,26)
    shape(g,accent,17,base-60,32,base-55,17,base-50)
    // Platform clock
    const cx=portrait?-28:46,cy=portrait?13:-45
    box(g,ink,cx-1,cy,2,31)
    dot(g,'#16323b',cx,cy,10.45)
    dot(g,paper,cx,cy,8)
    stroke(g,ink,1.47,cx-3.75,cy+2.19,cx,cy,cx+1,cy-5.7)
    if(p.night)halo(g,cx,cy,27,'#ffdb7b75','#ffdb7b00')
    g.restore()
  }
  for(const n of Object.values(map.nodes)){
    if(n.type!=='post'&&n.type!=='gate')continue
    const {x,y}=v.to(n)
    g.save();g.translate(x,y);g.scale(k,k)
    if(n.type==='post'){
      withPlace(g,0,-15,1.51,house,p,r,false,true)
      const u=-11
      box(g,'#503c36',u-2,-75,4,54)
      box(g,'#d47522',u,-75,34,23)
      envelope(g,u+16,-64,26)
    }else{
      if(portrait)g.rotate(PI/2)
      panel(g,'#576064',-17,-64,34,128,3)
      box(g,'#79796c',-15,-63,30,126)
      for(let j=-4;j<=4;j++)box(g,paper,-1,j*14,2,7)
      for(let s of [-1,1])box(g,'#e6d1a1',s*13,-61,1.45,122)
    }
    g.restore()
  }
}
export function rails(g,map,v){
  const k=v.scale
  g.save();g.lineJoin='round';g.lineCap='round'
  const all=Object.values(v.paths)
  const draw=(c,w,dy=0)=>{
    g.save();g.translate(0,dy*k);g.strokeStyle=c;g.lineWidth=w*k
    for(const a of all)g.stroke(a.path)
    g.restore()
  }
  draw('#172f3557',25,4);draw('#454a42',24);draw('#877667',20.6);draw('#ac9b7a',17.8)
  for(const {list} of all){
    for(let side of [-1,1]){
      const coords=[]
      for(let j=0;j<list.length;j++){
        const b=list[j],p=list[Math.min(j+1,list.length-1)],q=list[Math.max(0,j-1)]
        const a=Math.atan2(p.y-q.y,p.x-q.x)
        coords.push(b.x-side*5.3*k*Math.sin(a),b.y+side*5.3*k*Math.cos(a))
      }
      if(side===-1){
        let rest=0
        for(let j=1;j<list.length;j++){
          const a=list[j-1],b=list[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
          while(rest<len){
            const x=a.x+dx*rest/len,y=a.y+dy*rest/len,tx=-dy/len*8.74*k,ty=dx/len*8.74*k
            stroke(g,'#3e3933',4.4*k,x-tx,y-ty,x+tx,y+ty)
            stroke(g,'#79533a',2.85*k,x-tx,y-ty-.68,x+tx,y+ty-.68)
            rest+=8.9*k
          }
          rest-=len
        }
      }
      stroke(g,'#222c2e',3.98*k,...coords)
      stroke(g,'#bcc4bc',2.21*k,...coords)
      stroke(g,'#fff1d5',.844*k,...coords)
    }
  }
  g.restore()
}
