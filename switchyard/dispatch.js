import {dice,services,locate} from './lines.js'
// Trains move along directed tracks. A reserved route stays physically set
// until the entire train has left the switch. Subsequent input is banked.
export const APPROACH=43,STOP=59,TAIL=78,SPACING=113
export const dt=1/60
export function gate(map,s){
  const t=(s.time+(map.line.gateOffset||0))%18
  return {open:t<12,remaining:(t<12?12:18)-t}
}
export function fastest(map,origin,dest,service){
  return map.choices[origin].filter(p=>p.dest===dest&&(service!=='post'||p.mail))
    .sort((a,b)=>a.length-b.length+((a.mail?1:0)-(b.mail?1:0))*190)[0]
}
const weatherFactor=map=>map.line.weather==='rain'?.87:map.line.weather==='snow'?.91:1
export function queue(map,s,origin,dest,service,at){
  const trip=fastest(map,origin,dest,service)
  if(!trip)return false
  const v=services[service],speed=v.speed*weatherFactor(map)
  const slack=v.slack+(map.origins.length-1)*1.55+(trip.route.includes('G')?2:0)
  s.queue.push({id:++s.count,origin,dest,service,at,speed,hold:false,due:at+trip.length/speed+(trip.mail?2:0)+slack})
  return true
}
function randomTrain(map,s){
  // Scramble the ticket number before generating a departure. Otherwise an
  // affine generator repeats the same portal in batches of eight or more.
  let draw=(s.seed+Math.imul(s.count+17,0x9e3779b9))>>>0
  draw=Math.imul(draw^(draw>>>16),0x7feb352d)
  draw=Math.imul(draw^(draw>>>15),0x846ca68b)
  const r=dice(draw^(draw>>>16))
  const origin=map.origins[Math.floor(r()*map.origins.length)]
  const options=map.ends.filter(id=>map.choices[origin].some(p=>p.dest===id))
  const dest=options[Math.floor(r()*options.length)]
  const service=fastest(map,origin,dest,'post')&&r()<.38?'post':r()<.35?'express':'local'
  const pace=s.mode==='daily'?3.16:Math.max(2.18,5.2-Math.floor(s.count/10)*.39)
  const at=s.count===0?.32:Math.max(s.time+.18,s.lastQueued+pace*(.65+r()*.73))
  s.lastQueued=at
  queue(map,s,origin,dest,service,at)
}
export function newRun(map,mode='career',seed=map.line.seed){
  const s={
    rev:1,time:0,count:0,mode,seed,queue:[],trains:[],locks:{},
    switches:Object.fromEntries(map.forks.map(id=>[id,0])),
    delivered:0,errors:0,late:0,streak:0,longest:0,score:0,
    complete:false,passed:false,medals:0,minimum:0,lastQueued:0,
    guide:mode==='career'&&map.line.name==='Lake Lusa',
  }
  if(mode==='career'){
    let at=.35
    const r=dice(seed)
    for(const code of map.line.pattern.split(' ')){
      const service=code.endsWith('+')?'post':code.endsWith('!')?'express':'local'
      const dest=code.replace(/[!+]/g,'').at(-1)
      const origin=map.origins.length===1?'S':code[0]
      if(!queue(map,s,origin,dest,service,at))throw Error(code+' unavailable')
      at+=map.line.gap*(.82+r()*.35)
    }
    s.minimum=map.line.minimum
  }else if(mode==='daily'){
    for(let j=0;j<18;j++)randomTrain(map,s)
    s.minimum=16
  }else if(mode==='endless'){
    while(s.queue.length<5)randomTrain(map,s)
  }
  return s
}
export function place(map,t,offset=0){
  let distance=t.distance+offset,k=t.path.length-1,track=map.tracks[t.path[k]]
  while(distance<0&&k>0)distance+=(track=map.tracks[t.path[--k]]).length
  return locate(track,distance)
}
export function change(s,id){
  if(!Object.hasOwn(s.switches,id)||s.complete)return false
  s.switches[id]=1-s.switches[id]
  return true
}
export function hold(s,id){
  const train=s.trains.find(t=>t.id===id&&!t.done)||s.queue.find(t=>t.id===id)
  if(!train||s.complete)return false
  train.hold=!train.hold
  if(!train.hold)train.wait=''
  return true
}
export function preview(map,s,t){
  const path=t.path?.slice()||[t.origin+map.nodes[t.origin].next[0]]
  let node=map.nodes[map.tracks[path.at(-1)].to]
  while(node.type!=='end'){
    const state=s.locks[node.id]
    const index=state?.owner===t.id?state.leg:s.switches[node.id]||0
    const next=node.next[index]
    path.push(node.id+next)
    node=map.nodes[next]
  }
  const post=t.service!=='post'||t.collected||path.some(k=>map.tracks[k].to==='P')
  return {path,actual:node.id,post,ok:node.id===t.dest&&post}
}
export function guidance(map,s,t){
  const prefix=t.path||[]
  const all=map.choices[t.origin].filter(trip=>trip.dest===t.dest&&(t.service!=='post'||trip.mail))
  let best=null
  for(const trip of all){
    const path=trip.route.slice(1).map((to,i)=>trip.route[i]+to)
    if(prefix.some((k,i)=>path[i]!==k))continue
    let cost=trip.length+(t.service!=='post'&&trip.mail?220:0),changes=[],blocked=false
    for(let i=Math.max(0,prefix.length-1);i<path.length-1;i++){
      const node=map.nodes[map.tracks[path[i]].to]
      if(node.type!=='fork')continue
      const leg=map.tracks[path[i+1]].leg,id=node.id
      if(s.locks[id]?.owner===t.id){
        if(s.locks[id].leg!==leg)blocked=true
      }else if(s.switches[id]!==leg){
        changes.push(id);cost+=72
      }
    }
    if(!blocked&&(!best||best.cost>cost))best={cost,path,changes}
  }
  return best
}
function arrive(map,s,t,emit){
  t.done=true
  const late=s.time>t.due
  const actual=map.tracks[t.path.at(-1)].to
  const missed=t.service==='post'&&!t.collected
  t.ok=actual===t.dest&&!missed
  if(t.ok){
    s.delivered++
    if(late){s.late++;s.streak=0}
    else s.streak++
    s.longest=Math.max(s.longest,s.streak)
    const points=Math.floor(services[t.service].price*(late?.55:1))+Math.min(s.streak-1,8)*10*(late?0:1)+Math.max(0,Math.min(24,Math.floor((t.due-s.time)*2)))
    s.score+=points
    emit({kind:'arrival',id:t.id,actual,points,late})
  }else{
    s.streak=0;s.errors++
    emit({kind:'missed',id:t.id,actual,missed,dest:t.dest})
  }
}
export function endRun(s){
  s.complete=true
  s.passed=s.mode==='endless'||s.mode==='sandbox'||s.delivered>=s.minimum
  s.medals=s.passed?1+(s.errors===0?1:0)+(s.errors===0&&s.late<=Math.floor(s.count*.1)?1:0):0
}
export function step(map,s,emit=()=>{}){
  if(s.complete)return
  // During the first lesson the dispatch clock waits at the signal.
  const first=s.trains.find(t=>t.id===1)
  if(s.guide&&first?.wait==='guide'&&!s.switches['1']&&!first.hold)return
  s.time+=dt
  const seen=new Set()
  for(let j=0;j<s.queue.length;j++){
    const q=s.queue[j]
    if(q.at>s.time)break
    if(seen.has(q.origin))continue
    seen.add(q.origin)
    if(q.hold||s.trains.some(t=>t.origin===q.origin&&t.total<SPACING+1))continue
    s.queue.splice(j--,1)
    const t={...q,path:[q.origin+map.nodes[q.origin].next[0]],distance:0,total:0,velocity:0,dwell:0,wait:'',done:false,collected:false}
    s.trains.push(t)
    emit({kind:'departure',id:q.id,origin:q.origin})
  }
  if(s.mode==='endless')while(s.queue.length<5)randomTrain(map,s)
  for(const t of s.trains){
    t.wait=''
    if(t.dwell>0){
      t.dwell-=dt;t.velocity=0;t.wait='post'
      if(t.dwell<=0&&t.service==='post'){t.collected=true;emit({kind:'stamp',id:t.id})}
      continue
    }
    const track=map.tracks[t.path.at(-1)]
    const target=map.nodes[track.to]
    const rem=track.length-t.distance
    const lock=s.locks[target.id],own=lock?.owner===t.id
    let limit=1e9,reason=''
    if(!t.done){
      for(const other of s.trains){
        if(other===t||other.path.at(-1)!==track.key||other.distance<=t.distance)continue
        const room=other.distance-t.distance-SPACING
        if(room<limit){limit=room;reason='traffic'}
      }
      if(!own){
        let stop=''
        if(t.hold)stop='hold'
        else if(s.guide&&t.id===1&&target.id==='1'&&!s.switches['1'])stop='guide'
        else if(target.type==='gate'&&!gate(map,s).open)stop='gate'
        else if(lock)stop='traffic'
        else if(rem<=APPROACH+t.speed*dt){
          const leg=s.switches[target.id]||0
          s.locks[target.id]={owner:t.id,leg,clear:t.total+rem+TAIL}
          if(target.type==='fork')emit({kind:'click',id:t.id,node:target.id})
        }
        if(stop&&rem-STOP<limit){limit=rem-STOP;reason=stop}
      }
      // A previous train can clear a switch but stop just beyond it in
      // dense traffic. Look into our reserved exit before crossing the
      // joint so a coach never catches up with that stationary tail.
      const reservation=s.locks[target.id]
      if(reservation?.owner===t.id&&target.next.length){
        const exit=target.id+target.next[reservation.leg]
        for(const other of s.trains){
          if(other===t||other.path.at(-1)!==exit)continue
          const room=rem+other.distance-SPACING
          if(room<limit){limit=room;reason='traffic'}
        }
      }
    }
    const acceleration=70
    const safe=Math.sqrt(2*acceleration*Math.max(0,limit))
    t.velocity=Math.min(t.speed,t.velocity+dt*acceleration,safe)
    const movement=Math.max(0,Math.min(t.velocity*dt,limit))
    if(limit<.06)t.wait=reason
    t.distance+=movement;t.total+=movement
    if(t.distance>=track.length&&!t.done){
      if(target.type==='end')arrive(map,s,t,emit)
      else{
        const next=target.next[s.locks[target.id].leg]
        t.path.push(target.id+next)
        t.distance-=track.length
        if(target.type==='post')t.dwell=t.service==='post'?2.1:3.4
      }
    }
    for(const key in s.locks){
      const q=s.locks[key]
      if(t.id===q.owner&&t.total>=q.clear)delete s.locks[key]
    }
  }
  s.trains=s.trains.filter(t=>!t.done||t.distance<map.tracks[t.path.at(-1)].length+109)
  const routine=s.mode==='career'||s.mode==='daily'
  if((routine&&!s.queue.length&&!s.trains.length)||(s.mode==='endless'&&s.errors>=3)){
    endRun(s)
    emit({kind:'complete'})
  }
}
export function dateKey(d=new Date()){
  return Number(d.toISOString().slice(0,10).replaceAll('-',''))
}
