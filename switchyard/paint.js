import {clamp,dice,mix,HEIGHT} from './lines.js'
export const PI=Math.PI, TAU=PI*2
export const paper='#fff2cf',ink='#112f37',ruby='#d7472c',gold='#ffa72e'
export function layer(w,h,dpr=1){
  const el=document.createElement('canvas')
  el.width=Math.ceil(w*dpr);el.height=Math.ceil(h*dpr)
  const g=el.getContext('2d')
  g.scale(dpr,dpr)
  return g
}
export function box(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
export function panel(g,c,x,y,w,h,r=5){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
export function dot(g,c,x,y,r,k=r,ang=0){
  if(r<=0||k<=0)return
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,k,ang,0,TAU);g.fill()
}
export function loop(g,c,x,y,r,t=2){
  g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()
}
export function path(g,coords,close=false){
  g.beginPath()
  g.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1])
  if(close)g.closePath()
}
export function shape(g,c,...coords){path(g,coords,true);g.fillStyle=c;g.fill()}
export function stroke(g,c,w,...coords){path(g,coords);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
export function wash(g,x,y,u,v,...colors){
  const grad=g.createLinearGradient(x,y,u,v)
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
  return grad
}
export function halo(g,x,y,r,...colors){
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
  dot(g,grad,x,y,r)
}
export function label(g,txt,x,y,size,col=ink,weight=800,align='center',family='Arial, sans-serif'){
  g.fillStyle=col;g.font=weight+' '+size+'px '+family
  g.textBaseline='middle';g.textAlign=align;g.fillText(txt,x,y)
}
export function withPlace(g,x,y,scale,drawer,...args){
  g.save();g.translate(x,y);g.scale(scale,scale);drawer(g,...args);g.restore()
}
export function pick(rng,items){return items[Math.floor(rng()*items.length)]}
export function texture(g,w,h,intensity=18){
  const r=dice(771),n=191,patch=layer(n,n)
  const pixels=patch.createImageData(n,n)
  for(let i=0;i<n*n;i++){
    const v=r()
    pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=v<.5?0:255
    pixels.data[i*4+3]=Math.abs(v-.5)*intensity*2
  }
  patch.putImageData(pixels,0,0)
  box(g,g.createPattern(patch.canvas,'repeat'),0,0,w,h)
}
// Flip the railway plan into a portrait valley for phones, while drawing
// signs, scenery and the UI upright. Simulation distances are unchanged.
export function projection(map,w,h,portrait=false){
  const width=map.width,sx=(portrait?.662*h:.857*w)/width,sy=(portrait?.746*w:.647*h)/HEIGHT
  const ox=portrait?w*.127:w*.056,oy=portrait?h*.163:h*.248
  const at=(x,y)=>portrait?{x:ox+y*sy,y:oy+x*sx}:{x:ox+x*sx,y:oy+y*sy}
  const to=p=>at(p.x,p.y)
  const scale=clamp(Math.sqrt(sx*sy)*1.04,.775,1.17)
  const paths={}
  for(const e of Object.values(map.tracks)){
    const list=e.pts.map(to)
    const path=new Path2D()
    path.moveTo(list[0].x,list[0].y)
    for(let i=1;i<list.length;i++)path.lineTo(list[i].x,list[i].y)
    paths[e.key]={list,path}
  }
  return {w,h,portrait,at,to,paths,scale,sx,sy}
}
