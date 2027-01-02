// Each tuple places a signal box in metres and lists its outgoing tracks.
// Sources S, T and U feed the lettered termini. Numbers are player switches.
// P is a post exchange. G is a level crossing with a scheduled road closure.
export const stations={
 A:{name:'Arosa',color:'#1d6095',ink:'#f6ffff'},
 B:{name:'Belluno',color:'#c9452a',ink:'#fff6e1'},
 C:{name:'Cevio',color:'#dd9b25',ink:'#2a291b'},
 D:{name:'Davos',color:'#7a5793',ink:'#fff7ea'}
}
export const services={
 local:{label:'Local',speed:67,slack:11,price:100,coat:'#bd4027'},
 express:{label:'Express',speed:93,slack:5.1,price:180,coat:'#245e92'},
 post:{label:'Mail',speed:59,slack:9,price:150,coat:'#d09326'}
}
export const lines=[
 {
  name:'Lake Lusa',season:'Summer',light:'day',weather:'clear',sun:0.73,river:.522,
  feature:'First departure',brief:'Send each train to its lettered station. Change point 1 to choose a track. The brass rail shows your setting. The first train will wait for you.',
  tip:'Click the numbered point or press 1. You can change it while time is paused.',
  rows:[['S',0,260,'1'],['1',468,240,'A','B'],['A',1180,70],['B',1180,425]],
  pattern:'B A B B A',gap:6.6,minimum:4,seed:523
 },
 {
  name:'Monte Sola',season:'Summer',light:'morning',weather:'clear',sun:.21,river:.405,
  feature:'Read the line',brief:'There are two sets of points on this line. Follow the lit rails all the way to the platform. Set points in advance during a pause.',
  tip:'Tap a destination card to hold that train. Tap it again to release it.',
  rows:[['S',0,238,'1'],['1',306,257,'A','2'],['2',713,358,'B','C'],['A',1180,45],['B',1180,241],['C',1180,460]],
  pattern:'C A B C B A C B',gap:5.6,minimum:7,seed:781
 },
 {
  name:'Alba Junction',season:'Autumn',light:'day',weather:'clear',sun:.63,river:.352,
  feature:'Give way',brief:'Two lines merge. Blue express engines run on tight deadlines. Hold a local train to give an express clear passage, then release the local. Automatic signals prevent collisions.',
  tip:'A padlock means the train owns that point. Set the next route while it passes.',
  rows:[['S',0,50,'J'],['T',0,430,'J'],['J',373,250,'1'],['1',597,260,'2','C'],['2',892,142,'A','B'],['A',1180,33],['B',1180,252],['C',1180,466]],
  pattern:'SA TB! TC SB TA! SC TB SA! TC! SB',gap:4.0,minimum:8,seed:973
 },
 {
  name:'Postale',season:'Spring',light:'day',weather:'sunshower',sun:.32,river:.697,
  feature:'The mail run',brief:'A gold envelope requires a visit to the post house before delivery. Use the upper line to collect mail. The lower track keeps other trains moving.',
  tip:'After a train collects mail, the gold envelope becomes a tick. A missed pickup counts as a routing error.',
  rows:[['S',0,232,'1'],['1',235,226,'P','L'],['P',475,42,'J'],['L',475,428,'J'],['J',706,242,'2'],['2',902,243,'A','B'],['A',1180,53],['B',1180,420]],
  pattern:'A+ B A! B+ A B! A+ B+ A! B',gap:4.45,minimum:8,seed:337
 },
 {
  name:'Vento Viaduct',season:'Summer',light:'sunset',weather:'clear',sun:.71,river:.537,
  feature:'Twin branches',brief:'Arosa takes the high road and Davos sits below the river. The centre tracks share a stone viaduct to Belluno and Cevio. Keep an eye on the order at the merge.',
  tip:'The arrow on each train shows its current terminus. A crossed route indicates a missed delivery.',
  rows:[['S',0,102,'1'],['T',0,375,'2'],['1',304,106,'A','J'],['2',304,382,'J','D'],['J',534,240,'3'],['3',833,240,'B','C'],['A',1180,12],['B',1180,170],['C',1180,325],['D',1180,479]],
  pattern:'TD SB TC! SA TB SC TD! TB SC! SA! TC SB TD SC TB!',gap:3.43,minimum:12,seed:1678
 },
 {
  name:'L’Orsa',season:'Autumn',light:'night',weather:'clear',sun:.8,river:.227,
  feature:'Night crossing',brief:'The road gate closes for six seconds in every eighteen. Route express trains around it. Mail still needs the post house, and spare capacity on the direct line can rescue a late service.',
  tip:'A red count shows seconds until the road crossing opens. A green count shows the remaining open time.',
  rows:[['S',0,65,'J'],['T',0,418,'J'],['J',192,220,'1'],['1',370,236,'G','P'],['G',563,56,'K'],['P',563,427,'K'],['K',772,248,'2'],['2',957,240,'A','B'],['A',1180,65],['B',1180,408]],
  pattern:'SA TB+ TA SB! SA+ TB TA! SB+ TA SB! TB+ SA TA! SB',gap:3.95,minimum:12,seed:761,gateOffset:9
 },
 {
  name:'Pine Divide',season:'Winter',light:'morning',weather:'snow',sun:.47,river:.553,
  feature:'The snow turn',brief:'All four resorts are open. Local trains share the same approach as fast ski expresses. Watch for held signals and plan the following route before the first train clears.',
  tip:'Points stay locked until the last carriage clears. Tap a locked point once to queue a change.',
  rows:[['S',0,240,'1'],['1',276,245,'2','3'],['2',704,101,'A','B'],['3',704,380,'C','D'],['A',1180,8],['B',1180,166],['C',1180,322],['D',1180,480]],
  pattern:'D A! C B A D! B! C A! C B! D D A! C! B',gap:3.01,minimum:14,seed:496
 },
 {
  name:'San Remo Alto',season:'Spring',light:'rain',weather:'rain',sun:.26,river:.635,
  feature:'Rain on the rails',brief:'A post siding links the two main lines. Mail trains can run to any of the three villages after collection. With wet track, allow more time for the approach.',
  tip:'The boarding strip shows the next three trains. Read the origin number when planning a route.',
  rows:[['S',0,81,'1'],['T',0,408,'2'],['1',227,74,'J','P'],['2',227,420,'P','K'],['P',431,245,'3'],['3',625,246,'J','K'],['J',821,83,'4'],['K',821,406,'5'],['4',1004,74,'A','B'],['5',1004,407,'B','C'],['A',1180,30],['B',1180,240],['C',1180,462]],
  pattern:'SA TC! TC+ SB TA+ SC+ SB! TC SA+ TB TC+ SA! TB SB+ TC! SA',gap:3.66,minimum:14,seed:978
 },
 {
  name:'Three Rivers',season:'Autumn',light:'sunset',weather:'clear',sun:.835,river:.603,
  feature:'Three portals',brief:'Three incoming lines share a single span. The road gate is on the lower approach. Mail trains must cross the ridge. There are two possible routes to Belluno.',
  tip:'You can hold a train in the queue before it enters the map. Release it when the track opens.',
  rows:[['S',0,27,'I'],['T',0,232,'I'],['U',0,454,'H'],['I',188,103,'1'],['H',193,448,'1'],['1',387,229,'P','G'],['P',582,53,'2'],['G',582,420,'3'],['2',875,84,'A','B'],['3',875,400,'B','C'],['A',1180,35],['B',1180,240],['C',1180,456]],
  pattern:'SA UB TC! SB+ UA TA+ UC TB! SC SB UA+ TB UC! SA TA+ UB! SC TA UB+',gap:3.42,minimum:17,seed:910,gateOffset:6
 },
 {
  name:'Crown of the Alps',season:'Winter',light:'night',weather:'snow',sun:.22,river:.444,
  feature:'Chief dispatcher',brief:'Every branch is in service. Take a direct line to the outer resorts or transfer mail through the middle. Watch the crossing. The last four expresses travel close together.',
  tip:'When in doubt, stop the clock. Auto signals separate trains on occupied tracks.',
  rows:[['S',0,77,'1'],['T',0,408,'2'],['1',211,79,'4','P'],['2',211,410,'P','5'],['P',445,231,'3'],['3',638,244,'4','5'],['4',843,105,'A','G'],['5',843,378,'G','D'],['G',1008,239,'6'],['6',1138,240,'B','C'],['A',1376,11],['B',1376,170],['C',1376,322],['D',1376,480]],
  pattern:'SA TC! SB+ TD TA+ SC! SB TD! SA+ TB TA! SD+ TC SB! SA TD+ SC TC! SB! TD! SA!',gap:3.25,minimum:19,seed:1369,gateOffset:4
 }
]
export const WIDTH=1180,HEIGHT=490
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const mix=(a,b,t)=>a+(b-a)*t
export function dice(seed){
  let x=seed>>>0
  return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
}
export const dd=n=>String(Math.floor(n)).padStart(2,'0')
export const prettyTime=n=>dd(Math.max(n,0)/60)+':'+dd(Math.max(n,0)%60)
export function buildMap(line){
  const nodes={},tracks={},forks=[],origins=[],ends=[]
  const width=Math.max(...line.rows.map(n=>n[1]))
  for(const [id,x,y,...next] of line.rows){
    let type=next.length===0?'end':next.length===2?'fork':x===0?'source':id==='P'?'post':id==='G'?'gate':'merge'
    const n=nodes[id]={id,x,y,next,type,prev:[]}
    if(type==='source')origins.push(id)
    if(type==='fork')forks.push(id)
    if(type==='end')ends.push(id)
  }
  for(const a of Object.values(nodes)){
    a.next.forEach((id,i)=>{
      const b=nodes[id]
      b.prev.push(a.id)
      const key=a.id+id,pts=[]
      let length=0
      for(let j=0;j<=72;j++){
        const t=j/72,s=1-t
        const x=mix(a.x,b.x,t*(1.32+t*(-.96+.64*t)))
        const y=mix(a.y,b.y,t*t*(3-2*t))
        if(j>0){const p=pts[j-1];length+=Math.hypot(x-p.x,y-p.y)}
        pts.push({x,y,d:length})
      }
      tracks[key]={key,from:a.id,to:b.id,length,pts,leg:i}
    })
  }
  // Record all feasible journeys for timetable validation and live hints.
  const choices={}
  for(const origin of origins){
    choices[origin]=[]
    const walk=(node,route,length,mail)=>{
      const n=nodes[node]
      if(node==='P')mail=true
      if(!n.next.length){
        choices[origin].push({origin,route:[...route,node],dest:node,length,mail})
        return
      }
      for(const id of n.next)walk(id,[...route,node],length+tracks[node+id].length,mail)
    }
    walk(origin,[],0,false)
  }
  return {line,nodes,tracks,width,origins,ends,forks:forks.sort(),choices}
}
export function locate(track,d){
  const pts=track.pts
  if(d<=0)return {x:pts[0].x+d,y:pts[0].y}
  if(d>=track.length)return {x:pts.at(-1).x+d-track.length,y:pts.at(-1).y}
  let lo=0,hi=pts.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(pts[mid].d<d)lo=mid
    else hi=mid
  }
  const a=pts[lo],b=pts[hi],t=(d-a.d)/(b.d-a.d)
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)}
}
