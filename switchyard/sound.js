// Original short physical effects. No soundtrack or downloaded audio.
let ctx,level=0,air
export function activate(on){
  level=on?.26:0
  if(!on)return
  try{
    if(!ctx){
      ctx=new AudioContext()
      air=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.61),ctx.sampleRate)
      const samples=air.getChannelData(0)
      for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{ctx=null}
}
function impact(frequency,decay,volume,noise=false,bend=1){
  const t=ctx.currentTime,amp=ctx.createGain()
  const src=noise?ctx.createBufferSource():ctx.createOscillator()
  if(noise){
    src.buffer=air
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=frequency
    filter.Q.value=.73
    src.connect(filter).connect(amp)
  }else{
    src.frequency.setValueAtTime(frequency,t)
    src.frequency.exponentialRampToValueAtTime(frequency*bend,t+decay)
    src.connect(amp)
  }
  amp.gain.setValueAtTime(.0001,t)
  amp.gain.linearRampToValueAtTime(level*volume,t+(decay>.24?.024:.004))
  amp.gain.exponentialRampToValueAtTime(.0001,t+decay)
  amp.connect(ctx.destination)
  src.start(t);src.stop(t+decay)
}
export function sound(id){
  if(!ctx||!level)return
  if(id==='point'){
    impact(223,.154,.55,false,.32);impact(1705,.145,.81,true);impact(4600,.028,.46,true)
  }else if(id==='departure'){
    impact(2349,.586,.52,true)
    impact(194,.332,.21,false,.62)
  }else if(id==='arrival'||id==='stamp'){
    // Inharmonic steel bell with a damped clapper.
    for(const partial of [1,2.37,3.62,5.13])impact((id==='stamp'?873:1274)*partial,.83/Math.sqrt(partial),.31/partial)
    impact(1510,.064,.28,true)
  }else if(id==='missed'){
    impact(153,.45,.57,false,.34);impact(842,.348,.36,true)
  }else if(id==='hold'){
    impact(655,.132,.36,false,.5);impact(3570,.192,.4,true)
  }else if(id==='click'){
    impact(428,.074,.34,false,.46);impact(1860,.072,.42,true)
  }
}
