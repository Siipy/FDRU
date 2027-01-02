// A small Alpine print workshop. Mountain ridges, fields, stone buildings,
// forests and the river are drawn at the current window resolution.
import {dice,clamp,mix} from './lines.js'
import {PI,TAU,box,dot,loop,path,shape,stroke,wash,halo,withPlace,pick,texture,paper,ink} from './paint.js'
const schemes={
 day:{
  sky:['#23679b','#67b8cc','#f8e9bd'],sun:'#ffefb6',cloud:'#fff3d7',far:'#668fa5',mid:'#35627d',ice:'#fffcde',frost:'#a5cbd7',
  hill1:'#51897f',hill2:'#517960',lake:'#60c5c0',fields:['#abbd69','#84a852','#91af53','#c8c66c','#75a466','#9cbf69'],pine:['#153f37','#216048','#49794a'],leaf:['#45723b','#6b993c','#a8bd50'],river:['#217e90','#3ab5af','#7be3c9']
 },
 sunset:{
  sky:['#685789','#f58b5c','#ffda88'],sun:'#fff3be',cloud:'#ffd58f',far:'#a66670',mid:'#644c67',ice:'#ffedb3',frost:'#c69091',
  hill1:'#9c6156',hill2:'#5e5552',lake:'#dd9070',fields:['#c48142','#ce9640','#b0843f','#e2ac57','#9a8544','#a39a50'],pine:['#1e3c3b','#394b3d','#6b623e'],leaf:['#8f4b2d','#ca612d','#eea12f'],river:['#386274','#848776','#efb674']
 },
 morning:{
  sky:['#4689aa','#edab87','#ffd568'],sun:'#fffbcc',cloud:'#fff1cf',far:'#818ca2',mid:'#56748b',ice:'#fff3d5',frost:'#a3bfd0',
  hill1:'#6e9391',hill2:'#65806d',lake:'#67b4b3',fields:['#c4bd71','#96ab55','#bac766','#c3bb72','#86a054','#a2b066'],pine:['#173d3c','#2e5b4b','#5b7842'],leaf:['#62793e','#9d9f42','#d3c73d'],river:['#347b8f','#5cb8bb','#95dccb']
 },
 rain:{
  sky:['#24425a','#6890a6','#e2dec4'],sun:'#ecded2',cloud:'#b1c3cf',far:'#658199',mid:'#435d76',ice:'#ebeff1',frost:'#91aabc',
  hill1:'#4c7174',hill2:'#426752',lake:'#46979e',fields:['#779158','#60834e','#839b5e','#a3a764','#518366','#71955e'],pine:['#143b40','#22584b','#447248'],leaf:['#326342','#568043','#91a357'],river:['#1c5267','#307c8b','#67b1b8']
 },
 night:{
  sky:['#0c1735','#183e65','#845e77'],sun:'#ffedc7',cloud:'#62718c',far:'#435172',mid:'#253558',ice:'#a3c4dd',frost:'#5b749b',
  hill1:'#344f70',hill2:'#1e3c53',lake:'#39617c',fields:['#325666','#35515b','#365a64','#496571','#284454','#375767'],pine:['#102936','#173543','#275057'],leaf:['#233949','#26505d','#416370'],river:['#122f4f','#225e7d','#5593b2']
 }
}
function colours(line){
  const p={...schemes[line.light],night:line.light==='night',winter:line.season==='Winter',rain:line.weather==='rain'}
  if(line.season==='Autumn'&&line.light==='day'){
    p.leaf=['#98492c','#d6702d','#ecad38']
    p.fields=['#c5b567','#bd9d4a','#b9a154','#c5c063','#7d9650','#a8b157']
  }
  if(p.winter){
    p.fields=p.night?['#5d7196','#56688a','#647c9a','#677f9d','#506488','#5e719a']:['#dfedef','#deedf1','#c6dce6','#f5f3ec','#d5e5ec','#c5dceb']
    p.leaf=p.pine
  }
  return p
}
function skyCloud(g,x,y,w,c,r){
  g.save();g.translate(x,y)
  g.globalAlpha=.94
  for(let j=0;j<14;j++){
    const t=(j+.5)/14
    const h=(.014+r()*.1)*Math.sin(t*PI)*w
    dot(g,c,w*t,-h*.48,w*.095,h)
  }
  box(g,c,0,-w*.008,w,w*.016)
  for(let j=0;j<4;j++){
    const u=r()*.65*w-.13*w
    box(g,c,u,(.012+j*.013)*w,w*(.13+.47*r()),.004*w)
  }
  g.restore()
}
function peak(g,p,r,x,y,half,h,sun){
  // A broken snowline follows the lit and shadowed faces separately.
  const edge=(dir,t)=>[x+dir*t*half,y+h*(t+.056*Math.sin(t*8)*Math.sin(t*PI))]
  const center=[[x,y]]
  for(let i=1;i<=8;i++){
    const v=i/8
    center.push([x+half*(.26*(v*v-v*.29)+(.28*r()-.11)*v),y+v*h])
  }
  for(const dir of [-1,1]){
    const lit=(sun-x)*dir>0
    const face=lit?p.far:p.mid,ice=lit?p.ice:p.frost
    let outline=[]
    for(let k=0;k<=35;k++){
      const t=k/35
      const [u,v]=edge(dir,t)
      outline.push(u,v+(r()-.55)*h*.041*Math.min(1,t*9))
    }
    const surface=[...outline,...center.slice().reverse().flat()]
    shape(g,face,...surface)
    g.save();path(g,surface,true);g.clip()
    // Facets of glacial rock split towards the valley floor.
    for(let k=0;k<10;k++){
      const t=.04+r()*.74
      const [u,v]=edge(dir,t)
      const d=half*(.05+r()*.23)
      shape(g,k%2?'#0c29462b':'#cbe4e941',u,v,u-dir*d,v+h*.34,u-dir*d*.46,v+h*.54,u+dir*d,v+h*.43)
    }
    const snow=[]
    for(let i=0;i<24;i++){
      const u=mix(x-dir*half*.22,x+dir*half*.85,i/23)
      const v=y+h*(.32+r()*.23+(i%4===2?r()*.17:0))
      snow.push(u,v)
    }
    shape(g,ice,x-dir*.22*half,y-h*.1,...snow,x+dir*.85*half,y-h*.1)
    for(let j=0;j<22;j++){
      const v=r()*.63+.09
      const [u,o]=edge(dir,v)
      let d=y+h*(r()*.32+.51),dx=dir*(.02+r()*.23)*half
      shape(g,j%3?face:ice,u+dir*4,o,u-dx,d,u-dx*.4-half*.034*dir,d-h*.093,u+dir*half*.098,o+h*.122)
    }
    for(let j=0;j<20;j++){
      const u=x+dir*(.12+r()*.71)*half,v=y+h*(.38+r()*.55),d=half*(.014+r()*.031)
      shape(g,'#fff0df90',u,v,u-d*.1*dir,v+h*.09,u-dir*d,v+h*.123)
    }
    g.restore()
  }
}
function skyline(g,c,r,w,y,h){
  const pts=[]
  for(let x=-5;x<=w+6;x+=2){
    const v=x/w
    const z=y-h*((.45+.18*Math.cos(10*v)+.23*Math.sin(v*17.5))*(.64+r()*.1)+Math.abs(v-.5)*1.73+.038*Math.sin(v*44))
    pts.push(x,z)
  }
  shape(g,c,-5,y+h,...pts,w+6,y+h)
}
function horizon(g,p,line,w,h,r,title){
  const sy=h*.49,sx=line.sun*w
  box(g,wash(g,0,0,0,h,...p.sky),0,0,w,h*1.15)
  if(p.night){
    for(let j=0;j<Math.round(w*h/1400);j++){
      const x=r()*w,y=r()*h*.64
      dot(g,j%5?'#ffedbdab':'#eefbff',x,y,.4+r())
      if(j%18===0){
        stroke(g,'#ffedd785',.8,x-3,y,x+3,y)
        stroke(g,'#ffedd785',.8,x,y-4,x,y+4)
      }
    }
  }
  halo(g,sx,sy,h*.71,p.night?'#fffee654':'#fff4ad9c','#fff1bf00')
  dot(g,p.sun,sx,sy,h*(title?.14:.106))
  for(let j=0;j<11;j++){
    skyCloud(g,r()*w-w*.09,h*(.11+r()*.57),w*(.05+r()*.18),p.cloud,r)
  }
  for(let i=0;i<11;i++){
    const x=(i+.18)*w/10,v=.39+r()*.33
    peak(g,p,r,x,v*h,w*(.14+r()*.095),h*(1.12-v),sx)
  }
  const count=title?(h>w*.7?3:4):6
  for(let j=0;j<count;j++){
    const x=(j+r()*.63+.18)*w/(count-.4)
    const y=title&&j===2?.11*h:(.27+r()*.28)*h
    peak(g,p,r,x,y,Math.max(w,h*1.88)*(.21+r()*.087),h*1.046-y,sx)
  }
  box(g,wash(g,0,h*.46,0,h,'#e7ece100',p.night?'#54637b83':'#ffeab76b'),0,h*.4,w,h*.63)
  skyline(g,p.hill1,r,w,h*.97,h*.21)
  skyline(g,p.hill2,r,w,h*1.036,h*.192)
  box(g,p.lake,0,h*1.024,w,h*.111)
  for(let i=0;i<380;i++){
    const x=w*r(),y=h*(1.026+r()*.127)
    box(g,Math.abs(x-sx)<w*.087?'#ffefafa8':'#dcfcef6a',x,y,1+r()*w*.042,.26+r()*.93)
  }
}
function pine(g,x,y,size,p,r){
  const w=size*(.126+r()*.122)
  const [dark,mid,light]=p.pine
  box(g,dark,x-size*.036,y-size*.35,size*.072,size*.36)
  for(let i=0;i<4;i++){
    const k=i/4,span=w*(1-k*.67),tip=y-size*(.49+.17*i)
    const base=y-size*(.09+k*.69)
    shape(g,dark,x,tip,x-span,base-size*.06,x-span*.54,base-size*.066,x-span*.7,base,x,base-size*.039,x+span*.91,base,x+span*.72,base-size*.082,x+span,base-size*.081)
    shape(g,mid,x,tip,x-span,base-size*.061,x-span*.37,base-size*.115,x-span*.54,base-size*.055,x-span*.17,base-size*.089,x-span*.25,base-size*.142)
    if(p.winter||i>=2)shape(g,p.winter?p.frost:light,x,tip,x-span*.674,mix(tip,base,.664),x-span*.2,mix(tip,base,.526),x+span*.24,mix(tip,base,.57))
  }
}
function maple(g,x,y,size,p,r){
  const [dark,mid,light]=p.leaf
  box(g,p.pine[0],x-size*.04,y-size*.38,size*.078,size*.395)
  dot(g,dark,x,y-size*.58,size*.37,size*.385)
  dot(g,mid,x-size*.077,y-size*.64,size*.326,size*.342)
  dot(g,p.winter?p.frost:light,x-size*.116,y-size*.858,size*.213,size*.145)
  for(let j=0;j<10;j++){
    const a=j*.61,d=size*(.216+r()*.164)
    dot(g,j<2||j>8?mid:j<5?dark:p.winter?p.frost:light,x+Math.cos(a)*d,y-size*.583+Math.sin(a)*d,size*(.09+r()*.045))
  }
}
export function tree(g,x,y,size,p,r){
  dot(g,'#143d3759',x+size*.172,y-.01*size,size*.31,size*.068,-.08)
  if(r()<.78)pine(g,x,y,size,p,r)
  else maple(g,x,y,size*.79,p,r)
}
export function house(g,p,r,tower=false,large=false,brand=''){
  const side=tower?8:large?15:11,w=tower?12:large?45:23,h=tower?34:large?20:13+r()*5
  const roof=brand||pick(r,p.night?['#262e43','#352e43','#443947']:['#944325','#ae4b2d','#c25730','#754239','#744e3b'])
  const wall=p.night?'#70808b':pick(r,['#f9ddb4','#fff0cf','#efcf91','#edbf8a'])
  dot(g,'#14312c54',w*.31,0,w*.8,4)
  shape(g,wall,-w/2,0,w/2,0,w/2,-h,0,-h-(tower?16:9),-w/2,-h)
  shape(g,p.night?'#3c455b':'#bd9167',w/2,0,w/2+side,-4,w/2+side,-h-4,w/2,-h)
  box(g,p.night?'#455569':'#ad7751',-w/2,-1.7,w,1.8)
  const win=p.night?'#ffdb74':'#2d4851'
  const n=tower?1:large?6:3
  for(let i=0;i<n;i++){
    let x=(i+.5)*w/n-w/2
    box(g,'#745344',x-1.73,-h+2,3.46,5.3)
    box(g,win,x-1.3,-h+2.4,2.6,4.4)
    if(!tower){
      box(g,p.night?'#ffe7a3':'#536755',x-2.5,-h+2.5,1.15,4.66)
      box(g,'#41645b',x+1.4,-h+2.5,1.15,4.66)
    }
    if(large||i!==1)box(g,win,x-1.42,-6.6,2.84,4.1)
  }
  box(g,'#654636',-2.1,-7,4.2,7)
  if(side>8)for(let i=0;i<2;i++)box(g,win,w/2+2+i*side*.45,-h+1.8-i*1.49,2.44,4.23)
  if(tower){
    box(g,'#755542',-7,-h+7,14,1.4)
    dot(g,'#905d40',0,-h+15,5.2)
    dot(g,paper,0,-h+15,4.26)
    stroke(g,ink,.83,-2.35,-h+15,0,-h+15,0,-h+11.8)
    shape(g,p.winter?p.ice:'#356956',-8,-h,3,-h-25,8,-h)
    shape(g,'#274a48',8,-h,3,-h-25,15,-h-4)
    stroke(g,'#5d4833',.75,3,-h-22,3,-h-31)
    dot(g,'#ffbf55',3,-h-26,1.15)
  }else{
    shape(g,p.winter?p.ice:roof,-w/2-2,-h,0,-h-10,w/2+2,-h,w/2+side+2,-h-3,side,-h-13,0,-h-10)
    shape(g,p.winter?p.frost:roof,0,-h-10,w/2+2,-h,w/2+side+2,-h-4,side,-h-14)
    stroke(g,p.winter?p.ice:'#623730',1.9,-w/2-2,-h,0,-h-10,w/2+1,-h,w/2+side+2,-h-3.7)
    stroke(g,p.night?'#6b6571':'#e58c51',1.32,0,-h-10,side,-h-14)
    for(let i=1;i<4;i++)stroke(g,'#4e2e272b',.75,w*i*.125,-h-10+2.52*i,w*i*.125+side,-h-14+2.52*i)
    box(g,p.night?'#484c62':'#e9c29a',w*.162+side*.35,-h-16,3,7.6)
    box(g,roof,w*.162+side*.35-.68,-h-16,4.36,1.66)
  }
}
function ground(g,p,r,w,h,y){
  box(g,wash(g,0,y,0,h,p.fields[2],p.fields[0],p.fields[1]),0,y,w,h-y)
  const band=(i,v)=>y+(h-y)*(i*.136+.041*Math.sin(v*6.5+.41*i)+.047*Math.cos(v*9+2.2*i))
  for(let i=0;i<9;i++){
    const a=i%2===0?.116:.176
    let x=-.2
    while(x<1){
      const end=x+a+r()*.134
      const coords=[]
      for(let k=0;k<=10;k++){
        let u=mix(x,end,k/10)
        coords.push(u*w,band(i,u))
      }
      for(let k=10;k>=0;k--){
        let u=mix(x,end,k/10)+.051*Math.sin(x*6.9+i*.74)
        coords.push(u*w,band(i+1,u)+5)
      }
      shape(g,pick(r,p.fields),...coords)
      if(i>0&&r()<.73){
        g.save();path(g,coords,true);g.clip()
        const rows=7+Math.floor(r()*8)
        for(let k=0;k<rows;k++){
          const a=mix(x-.08,end+.08,k/rows),b=band(i,a)
          stroke(g,r()<.6?'#faf5c525':'#24352e16',1+r()*4,a*w,b-80,a*w+(i%2?-.13:.14)*w,b+h*.34)
        }
        g.restore()
      }
      stroke(g,'#23473330',2,...coords.slice(0,22))
      x=end
    }
  }
  for(let i=0;i<2400;i++){
    const x=r()*w,t=r(),v=y+(h-y)*t
    box(g,i%3?'#fff3cd2b':'#18352723',x,v,1+r()*(3+t*11),.56+t*1.28)
  }
  // A worn dirt road follows the valley. Narrow cream edges pick up the light.
  for(let i=0;i<2;i++){
    const pts=[]
    for(let j=0;j<=104;j++){
      const u=j/104
      pts.push(w*u,y+(h-y)*(.22+.47*i+.14*Math.sin(9*u+i*4)+.055*Math.cos(17*u)))
    }
    stroke(g,'#132d3226',7,...pts)
    stroke(g,p.night?'#79829a':'#ead29a',4.88,...pts)
    stroke(g,'#f3ecbe8a',1,...pts)
  }
}
export function stream(view,line,title=false){
  const {w,h,portrait}=view
  const start=title?.568*h:portrait?0:.224*h,end=portrait?w:h
  const breadth=portrait?h:w
  const course=u=>{
    const t=(u-start)/(end-start)
    const phase=line.seed*.006
    const x=breadth*(line.river+(.068*Math.sin(t*5.47+phase)+.027*Math.cos(t*11+phase*.42))*(title?1.37:1))
    const r=(title?44:21)+Math.max(0,t)*(title?68:25)
    return {x,r}
  }
  const point=(u,v=0)=>{
    const {x,r}=course(u)
    return portrait?{x:u,y:x+r*v}:{x:x+r*v,y:u}
  }
  function inside(x,y,margin=0){
    const v=portrait?x:y
    if(v<start)return false
    const q=course(v)
    return Math.abs((portrait?y:x)-q.x)<q.r+margin
  }
  return {start,end,course,point,inside}
}
function paintRiver(g,p,r,river,ripples){
  const {start,end,point}=river
  const bank=(side,s,noise)=>{
    const arr=[]
    for(let i=0;i<=145;i++){
      const u=mix(start,end,i/145),q=point(u,side*(s+noise*(r()-.5)))
      arr.push([q.x,q.y])
    }
    return arr
  }
  for(const [v,c] of [[1.23,p.pine[1]],[1.116,p.night?'#466576':'#cbb77b'],[1,p.river[0]],[.86,p.river[1]],[.74,p.river[1]]]){
    shape(g,c,...bank(1,v,.098).flat(),...bank(-1,v,.081).reverse().flat())
  }
  for(const s of [-1,1]){
    const a=bank(s,.748,.13)
    stroke(g,'#f4ffde6b',1.25,...a.flat())
    for(let j=0;j<56;j++){
      const u=mix(start,end,r()),q=point(u,s*(.927+r()*.228)),t=1.3+r()*3.87
      dot(g,p.night?'#243552':'#73765d',q.x,q.y,t,t*.67)
      dot(g,p.night?'#5e7899':'#d7cda5',q.x-.59,q.y-.99,t*.88,t*.44)
    }
  }
  for(let i=0;i<295;i++){
    const q=point(mix(start,end,r()),r()*1.77-.89)
    const a=r()*7+1
    box(g,i%3?'#ffffff5a':p.river[2],q.x,q.y,a,.73+r()*.88)
    if(i%4===0)ripples.push({x:q.x,y:q.y,a})
  }
}
export function scenery(g,map,view,title=false){
  const line=map.line,p=colours(line)
  const r=dice(line.seed*11+37),{w,h,portrait}=view
  const horizonH=h*(title?.534:portrait?.128:.211)
  const river=stream(view,line,title)
  const ripples=[],villages=[]
  horizon(g,p,line,w,horizonH,r,title)
  ground(g,p,r,w,h,horizonH*1.1)
  paintRiver(g,p,r,river,ripples)
  const marks=[]
  const excluded=(x,y,margin)=>{
    if(river.inside(x,y,margin*.59))return true
    if(title)return false
    for(const list of Object.values(view.paths)){
      for(let i=0;i<list.list.length;i+=4){
        const q=list.list[i]
        if(Math.abs(x-q.x)<margin&&Math.abs(y-q.y)<margin)return true
      }
    }
    return false
  }
  // Villages grow in clusters, preserving a clear sight line along the track.
  for(let j=0;j<(title?5:9);j++){
    let x=title&&j===0?.781*w:w*(.07+r()*.89)
    let y=title&&j===0?.671*h:horizonH*1.19+r()*(h-horizonH)*(title?.73:.91)
    let s=title?(j===0?2.16:.88):.57+y/h*.46
    if(excluded(x,y,30*s))continue
    if(villages.some(v=>Math.abs(v.x-x)<w*.157&&Math.abs(v.y-y)<h*.16))continue
    villages.push({x,y})
    for(let i=0;i<12;i++){
      let u=i?x+((i%4)-1.5)*37*s+r()*9*s:x
      let v=i?y+(Math.floor(i/4)-1)*19*s+r()*11*s:y
      if(excluded(u,v,23*s))continue
      marks.push({x:u,y:v,s:s*(i===0?1.19:.58+r()*.43),house:true,tower:i===0})
    }
  }
  for(let i=0;i<(title?40:57);i++){
    const x=w*r(),y=horizonH*1.185+r()*(h-horizonH)
    const size=title?17+51*(y/h)**3:11+22*r()+16*(y/h)**2
    for(let k=0;k<15;k++){
      const u=x+(r()+r()-1)*111,v=y+(r()+r()-1)*66
      if(v<horizonH*1.104||excluded(u,v,size*.53+12))continue
      marks.push({x:u,y:v,s:size*(.45+r()*.87)})
    }
  }
  // Tiny trees along the distant shore and field boundaries.
  for(let i=0;i<260;i++){
    const x=w*r(),y=horizonH*(1.08+r()*.08)+h*.019*Math.sin(x*.015)
    if(!excluded(x,y,8))marks.push({x,y,s:4+r()*(title?21:16)})
  }
  for(const mark of marks.sort((a,b)=>a.y-b.y)){
    const {x,y,s,tower}=mark
    if(mark.house)withPlace(g,x,y,s,house,p,r,tower)
    else tree(g,x,y,s,p,r)
  }
  if(!title){
    for(let s of [-1,1]){
      for(let j=0;j<19;j++){
        const x=s<0?-4+r()*22:w+4-r()*22,y=horizonH+(h-horizonH)*(j/18),size=20+21*r()+45*(y/h)**2
        if(!excluded(x,y,21))tree(g,x,y,size,p,r)
      }
    }
    for(let i=0;i<91;i++){
      const x=r()*w,y=h+r()*23
      if(!excluded(x,y,39))tree(g,x,y,18+r()*65,p,r)
    }
  }
  if(p.night)box(g,'#03275221',0,0,w,h)
  if(p.rain)box(g,'#1235541a',0,0,w,h)
  texture(g,w,h,12)
  return {p,ripples,river,horizonH}
}
