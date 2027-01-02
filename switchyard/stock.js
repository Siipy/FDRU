import {clamp,dice} from './lines.js'
import {PI,TAU,shape,box,panel,stroke,dot,loop,label,halo,paper,ink,gold,withPlace} from './paint.js'
const tyre='#172b35',steel='#789194',black='#102531',red='#c93c24',golden='#efae4e'
function wheel(g,x,y,r,phase,large){
  dot(g,tyre,x,y,r+.16)
  dot(g,large?'#a42f20':'#47616c',x,y,r*.78)
  if(large){
    loop(g,'#dfae62',x,y,r*.82,.265)
    for(let j=0;j<6;j++){
      const a=j*PI/6+phase,c=Math.cos(a)*r*.818,s=Math.sin(a)*r*.818
      stroke(g,'#711e1c',.43,x-c,y-s,x+c,y+s)
    }
  }
  dot(g,'#e9c18c',x,y,r*.268)
}
function lamp(g,x,y,k,night){
  if(night){
    halo(g,x,y,k*8,'#ffdb7b9b','#ffb33a39','#ffb33a00')
    shape(g,'#ffefa944',x,y-k*.8,x+k*14,y-4*k,x+k*14,y+4*k,x,y+k*.8)
  }
  dot(g,'#ff9e26',x,y,k)
  dot(g,'#fff7c5',x,y,k*.74)
}
// Locomotive and coaches are modelled about the rails at local Y=0.
// The same silhouettes are used for the cabinet illustration and the map.
export function engine(g,body,phase,night,large=false){
  const brass='#edb552',shadow='#652821'
  // Chassis, pilot frame and running boards
  box(g,black,-18,-5.6,37,2.7)
  shape(g,red,16.8,-4.3,19.4,-4.3,22.4,-.09,16.8,-.09)
  for(let j=0;j<3;j++)stroke(g,shadow,.41,17+j*.76,-3.72,17.4+j*1.49,-.23)
  box(g,'#901a17',-19.8,-6,39.6,1.05)
  box(g,tyre,-20.2,-5.5,2.24,1.1)
  dot(g,black,-20.15,-5,.69,1.35)
  box(g,tyre,17,-5.5,3.2,1.06)
  // Red cab, deep overhanging soot roof and warm windows
  box(g,body,-17.6,-17.5,12.6,11.32)
  box(g,'#792522',-17.5,-16.95,1.12,10.92)
  shape(g,'#3b5157',-19,-17,-16.6,-19.42,-6.18,-19.42,-3.74,-17)
  box(g,tyre,-19.34,-17.78,15.74,1.08)
  box(g,'#71888b',-17,-19.21,10.85,.526)
  for(let j of [-15.38,-10.6]){
    panel(g,black,j,-16.27,3.64,5.3,.57)
    panel(g,night?'#ffdd7b':'#80c4c5',j+.38,-15.86,2.9,4.37,.46)
    shape(g,'#ffefd979',j+.64,-15.52,j+2.77,-15.52,j+.61,-12.3)
    box(g,brass,j-.16,-11.27,4.01,.49)
  }
  box(g,brass,-17.7,-9.49,12.3,.57)
  box(g,tyre,-16.27,-8.12,7.7,1.14)
  if(large)label(g,'F E   1 9',-12.46,-7.55,1.1,paper)
  // Boiler, polished bands and smokebox
  panel(g,tyre,-5.8,-14.49,21.46,8.24,1.87)
  panel(g,body,-5.96,-14.47,17.3,8.17,1.17)
  box(g,'#172d3b58',-5.48,-9.45,16.9,2.83)
  box(g,'#f5e0aa66',-5.15,-13.32,15.73,.75)
  for(let x of [-4.16,2.12,8.56,11.1,15.36]){
    box(g,'#46291e',x-.5,-14.45,1.25,8.25)
    box(g,brass,x-.21,-14.57,.66,8.44)
    box(g,paper,x-.21,-13.4,.66,.85)
  }
  box(g,brass,-5.6,-9.36,21.3,.52)
  for(let x of [-1.5,5.2]){
    panel(g,brass,x-1.62,-16.9,3.24,3.18,1.41)
    box(g,shadow,x-1.85,-14.93,3.7,.81)
    dot(g,paper,x-.61,-16.15,.43,.38)
  }
  shape(g,black,10.33,-14,9.42,-18.66,13.93,-18.66,13.05,-14)
  box(g,brass,9.74,-18.68,3.96,.58)
  panel(g,tyre,8.8,-19.92,5.82,1.44,.36)
  box(g,steel,9.1,-19.79,5.33,.36)
  panel(g,black,15.38,-12.92,2.3,5.9,.8)
  lamp(g,17.72,-10.3,1.294,night)
  box(g,black,-18.52,-6.78,37.18,.97)
  box(g,brass,-18.56,-6.87,36.8,.36)
  const big=[-7.47,-.59,6.31]
  for(let x of [-15.27,12.08,16.42])wheel(g,x,-2.05,1.83,phase,false)
  for(let x of big)wheel(g,x,-3.37,3.36,phase,large)
  const dx=1.67*Math.cos(phase),dy=1.67*Math.sin(phase)
  stroke(g,'#3d221c',1.29,big[0]+dx,-3.19+dy,big[2]+dx,-3.19+dy,11.92,-4.9)
  stroke(g,'#e2c697',.82,big[0]+dx,-3.42+dy,big[2]+dx,-3.42+dy,11.92,-5.14)
  for(let x of big)dot(g,'#ffedc4',x+dx,-3.42+dy,.643)
  box(g,'#635649',10.52,-5.32,3.62,.82)
  if(large)for(let j=0;j<15;j++)dot(g,'#fff1bc',-16+j*2.02,-6.34,.149)
}
export function coach(g,body,night,mail=false,large=false){
  box(g,tyre,-16.8,-4.72,33.6,1.02)
  for(let s of [-1,1]){
    for(let j=0;j<2;j++)wheel(g,s*(7.61+j*3.6),-1.817,1.81,0,false)
    box(g,tyre,s>0?5.7:-13.2,-4.27,7.56,1.32)
  }
  panel(g,body,-14.7,-13.68,29.4,9.94,.75)
  box(g,mail?golden:'#f7dbab',-14.56,-13.39,29.12,6.5)
  box(g,'#602820',-14.63,-5.23,29.26,.69)
  box(g,golden,-14.32,-6.8,28.64,.38)
  panel(g,tyre,-15.48,-15.33,30.96,2.28,.86)
  box(g,steel,-14.53,-15.33,29.06,.656)
  if(mail){
    for(let s of [-1,1]){
      box(g,body,s*9-4,-12.61,8.04,8.3)
      for(let j=0;j<3;j++)box(g,'#1419245c',s*9-2.91+j*2.4,-12.61,.46,8.3)
    }
    box(g,paper,-3.81,-12.43,7.62,4.87)
    stroke(g,'#7c4524',.53,-3.81,-12.34,0,-9.54,3.81,-12.34)
  }else{
    for(let j=0;j<7;j++){
      const x=-13.11+j*3.81
      panel(g,tyre,x,-12.36,3.1,4.21,.38)
      panel(g,night?'#ffdb7e':'#73a9ad',x+.32,-12.01,2.46,3.52,.35)
      if(large){
        box(g,'#2644508a',x+.32,-9.34,2.46,.93)
        shape(g,'#fffad68c',x+.32,-12,x+2.24,-12,x+.32,-10)
      }
    }
  }
}
export function steam(g,x,y,vx,vy,age,k,r,large=false){
  const a=clamp(age)
  if(a>.998)return
  g.save()
  g.globalAlpha=(1-a)*.88
  const size=(.32+Math.pow(a,.73)*2.56)*k
  let u=x+vx*a+Math.sin(a*8.3+r)*size*.44,z=y+vy*Math.pow(a,.7)
  dot(g,'#c3d3cc',u,z,size,size*.77)
  dot(g,'#fff5d8',u-size*.22,z-size*.32,size*.85,size*.7)
  if(large){
    dot(g,'#fffcde',u+size*.45,z-size*.1,size*.73,size*.57)
    dot(g,'#fffade',u+size*.17,z-size*.68,size*.52,size*.34)
  }
  g.restore()
}
export function envelope(g,x,y,w,c=gold){
  const h=w*.67
  panel(g,c,x-w*.5,y-h*.5,w,h,w*.09)
  stroke(g,'#5d3717',w*.078,x-w*.476,y-h*.42,x,y+h*.108,x+w*.476,y-h*.42)
}

// In tall valleys the train runs toward the viewer. Use a separate roof
// view so the cab, chimney, running boards and mail coach read upright.
export function roofEngine(g,body,night){
  box(g,tyre,-20,-1.6,40,3.2)
  panel(g,black,-18.9,-8.7,37.6,17.4,2)
  shape(g,'#92341d',17.1,-8.4,21.9,0,17.1,8.4)
  for(const side of [-1,1]){
    const y=side*7.6
    box(g,steel,-4,y-.64,19.8,1.28)
    for(const x of [-2.8,3.2,9.2])box(g,tyre,x,y-.77,1.51,1.54)
    box(g,golden,-18.4,y-.4,12.5,.8)
  }
  panel(g,body,-6,-6.2,22.1,12.4,3.1)
  box(g,'#ffe6a485',-5.4,-4.4,19.4,1.65)
  box(g,'#1c152166',-5.4,2.8,19.5,2.4)
  for(const x of [-3.2,2.6,8.5,14.2]){
    box(g,'#62341f',x-1,-6.4,2.3,12.8)
    box(g,'#f6bd57',x-.6,-6.4,1.14,12.8)
  }
  panel(g,body,-18.7,-8.4,13,16.8,1.3)
  panel(g,tyre,-18.1,-7.8,10.4,15.6,1.2)
  for(let i=0;i<3;i++)box(g,'#5c7272',-16.87+i*2.5,-7,.71,14)
  for(const side of [-1,1])box(g,night?'#ffdf7d':'#87d2db',-7.2,side*4.65-1.92,1.51,3.84)
  dot(g,'#67402d',.3,0,2.45)
  dot(g,golden,.1,-.32,1.96)
  dot(g,black,11.61,0,3.93)
  loop(g,golden,11.61,0,3.33,.82)
  lamp(g,17.5,0,1.73,night)
}
export function roofCoach(g,body,night,mail){
  box(g,tyre,-16.8,-1.47,33.6,2.94)
  panel(g,black,-15,-8.4,30,16.8,1.9)
  panel(g,body,-14.25,-7.72,28.5,15.44,1.52)
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=-11.81+j*4.12
      box(g,night?'#ffe68f':'#9bdede',x,side*6.37-.77,2.86,1.54)
    }
  }
  panel(g,mail?'#b56923':'#304953',-12.79,-5.1,25.58,10.2,2.63)
  box(g,mail?'#ffd071':'#829b98',-10.3,-4.06,20.6,1.32)
  if(mail)envelope(g,0,0,10.65,paper)
  else for(const x of [-7.2,0,7.2]){
    panel(g,ink,x-1.69,-1.99,3.38,3.98,.65)
    box(g,steel,x-1.26,-1.52,2.53,2.17)
  }
}
