import {lines,stations,services,buildMap,dd,prettyTime,clamp} from './lines.js'
import {newRun,step,dt,change,hold,preview,guidance,queue,fastest,endRun,dateKey} from './dispatch.js'
import {Renderer} from './render.js'
import {sound,activate} from './sound.js'

const $=id=>document.getElementById(id)
const modal=$('modal'),world=$('world'),renderer=new Renderer(world)
const key='switchyard-dispatch-v1'
let profile={career:{},endless:{},daily:{},mail:0,streak:0,sound:true,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,slot:null}
let durable=true
try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved?.career&&saved.endless&&saved.daily)Object.assign(profile,saved)
  localStorage.setItem(key,JSON.stringify(profile))
}catch{durable=false}
let map=null,s=null,lineNo=0,paused=false,speed=1,prefId=null,hint=false,screen='',lastSource=null
let created=performance.now(),now=0,prev=performance.now(),acc=0,lastPaint=-100,lastSave=-100
let menuMode='career',messageEnd=0,rebuild=true
const settingsTitle=()=>profile.sound?'Sound on':'Sound off'
const stop=id=>'<span class="stop" style="background:'+stations[id].color+';color:'+stations[id].ink+'">'+id+'</span>'
const stars=n=>'<span class="stars" aria-label="'+n+' medals">'+'★'.repeat(n)+'<span>'+'☆'.repeat(3-n)+'</span></span>'
const button=(act,label,val='',kind='')=>'<button type="button" class="'+kind+'" data-act="'+act+'" data-val="'+val+'">'+label+'</button>'
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const totalMedals=()=>Object.values(profile.career).reduce((n,o)=>n+(o.medals||0),0)
const nextLine=()=>{const i=lines.findIndex((_,j)=>!profile.career[j]?.medals);return i===-1?lines.length-1:i}
function profileWrite(){
  if(!durable)return
  try{localStorage.setItem(key,JSON.stringify(profile))}
  catch{durable=false;flash('Storage is unavailable. Progress stays in this tab.',4)}
}
function store(){
  if(s&&!s.complete)profile.slot={lineNo,s,speed,prefId}
  profileWrite();lastSave=now
}
function validate(slot){
  try{
    if(!slot||!Number.isInteger(slot.lineNo)||!lines[slot.lineNo])return false
    const state=slot.s,g=buildMap(lines[slot.lineNo])
    if(!state||state.rev!==1||state.complete||!['career','daily','sandbox','endless'].includes(state.mode))return false
    if(![1,.5,2].includes(slot.speed)||!Number.isFinite(state.time)||state.time<0)return false
    for(const t of [...state.trains,...state.queue]){
      if(!g.origins.includes(t.origin)||!g.ends.includes(t.dest)||!Object.hasOwn(services,t.service))return false
      if(!Number.isInteger(t.id)||!Number.isFinite(t.at)||!Number.isFinite(t.due))return false
    }
    if(state.trains.some(t=>!t.path.length||t.path.some(k=>!g.tracks[k])||!Number.isFinite(t.distance)))return false
    if(g.forks.some(id=>![0,1].includes(state.switches[id])))return false
    return state.locks&&Object.keys(state.locks).every(id=>g.nodes[id]&&state.trains.some(t=>state.locks[id].owner===t.id))
  }catch{return false}
}
if(!validate(profile.slot))profile.slot=null
function flash(text,seconds=2.3){
  $('flash').textContent=text;$('flash').hidden=false;messageEnd=now+seconds
}
function speak(text){$('spoken').textContent=text}
function mount(home){
  $('app').classList.toggle('at-home',home)
  $('app').classList.toggle('sandbox',s?.mode==='sandbox')
  $('home').hidden=!home;$('bar').hidden=home;$('dock').hidden=home
  $('newTrain').hidden=s?.mode!=='sandbox'
  $('guide').hidden=true;$('clockStop').hidden=true;$('flash').hidden=true
  renderer.flashes=[];renderer.resize(map)
  world.style.cursor='default'
  lastPaint=-1e3;created=performance.now();acc=0
}
function homeControls(){
  $('go').textContent=profile.slot?'Resume · '+lines[profile.slot.lineNo].name:totalMedals()&&nextLine()===9&&profile.career[9]?.medals?'Choose a route':totalMedals()?'Continue · '+lines[nextLine()].name:'Start dispatch'
  $('audio').title=settingsTitle()+' (M)'
  $('audio').setAttribute('aria-pressed',profile.sound)
  $('audio').innerHTML=icon('M3 9h4l5-4v14l-5-4H3Z '+(profile.sound?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m-6 0 6-6'))
  $('medals').textContent='★ '+totalMedals()+' / '+lines.length*3
}
function exitHome(){
  if(s&&!s.complete)store()
  closePanel();map=null;s=null;hint=false;prefId=null;paused=false
  homeControls();mount(true)
  if(!durable)flash('Storage unavailable. This session will stay in memory.',4)
}
function resume(){
  const slot=profile.slot
  if(!validate(slot)){profile.slot=null;start(nextLine());return}
  lineNo=slot.lineNo;map=buildMap(lines[lineNo]);s=slot.s
  speed=slot.speed;prefId=slot.prefId;hint=false;paused=true
  closePanel();mount(false);setupDesk();refreshDesk()
  flash('Clock stopped. Press play to continue.',2)
}
function start(index,mode='career',seed){
  closePanel();lineNo=index;map=buildMap(lines[index])
  s=newRun(map,mode,seed??(mode==='endless'?Math.floor(Math.random()*0x7fffffff):map.line.seed))
  speed=1;paused=false;prefId=null;hint=false
  mount(false);setupDesk();refreshDesk();store()
  if(mode==='sandbox')compose()
  else if(!s.guide)briefing()
}
function requestRun(index,mode='career',seed){
  if(!s&&profile.slot){
    lastSource={index,mode,seed}
    panel('replace','Saved shift','Start a new shift?',
      '<p>This replaces the suspended run at '+lines[profile.slot.lineNo].name+'. Your medals and best scores are safe.</p>'+
      '<div class="actions">'+button('resume','Resume saved run')+button('confirm','Start new run','','hot')+'</div>')
    return
  }
  start(index,mode,seed)
}
function record(){
  const current={medals:s.medals,score:s.score,delivered:s.delivered}
  if(s.mode==='career'||s.mode==='daily'){
    const list=s.mode==='career'?profile.career:profile.daily,k=s.mode==='career'?lineNo:s.seed
    const old=list[k]
    if(old){
      current.medals=Math.max(old.medals,current.medals)
      current.score=Math.max(old.score,current.score)
      current.delivered=Math.max(old.delivered,current.delivered)
    }
    list[k]=current
  }else if(s.mode==='endless'){
    const old=profile.endless[lineNo]
    if(old){
      current.score=Math.max(old.score,current.score)
      current.delivered=Math.max(old.delivered,current.delivered)
    }
    profile.endless[lineNo]=current
  }
  if(s.mode!=='sandbox')profile.streak=Math.max(profile.streak,s.longest)
  profile.slot=null
  profileWrite()
}
function panel(id,kicker,title,body,wide=false,closable=true){
  screen=id
  modal.classList.toggle('wide',wide)
  modal.innerHTML='<header class="heading"><div><div class="eyebrow">'+kicker+'</div><h2>'+title+'</h2></div>'+
   (closable?'<button type="button" class="icon close" aria-label="Back" data-act="back">×</button>':'')+
   '</header><div class="dialog-body">'+body+'</div>'
  modal.setAttribute('aria-label',title)
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  const target=modal.querySelector('.hot')||modal.querySelector('button:not(.close):enabled')||modal.querySelector('button')
  target?.focus({preventScroll:true})
}
function closePanel(){
  if(modal.open)modal.close()
  modal.replaceChildren()
  screen='';prev=performance.now();acc=0
}
function back(){
  if(screen==='result'){exitHome();return}
  if(screen==='replace'){showRoutes(menuMode);return}
  if(screen==='chooseMode'){closePanel();return}
  if(screen==='settings'||screen==='guide'||screen==='awards'){
    if(s){dispatchMenu();return}
  }
  if(screen==='routes'&&menuMode!=='career'){chooseMode();return}
  if(screen==='create'&&s.count===0){exitHome();return}
  if(screen==='brief'){exitHome();return}
  if(screen==='abandon'){dispatchMenu();return}
  closePanel()
}
function briefing(){
  const {line:l}=map
  const goal=s.mode==='endless'?'Keep the line open. A third incorrect delivery ends the run. Trains arrive closer together as traffic grows.':'Deliver <b>'+s.minimum+' of '+s.count+'</b> correctly to pass. A late delivery still counts.'
  const name=s.mode==='career'?'Line '+dd(lineNo+1):s.mode==='daily'?'Daily dispatch':'Endless service'
  panel('brief',name+' · '+l.season+' · '+l.feature,l.name,
    '<div class="brief"><div class="caps">'+l.feature+'</div><p>'+l.brief+'</p><div class="station-list">'+
    map.ends.map(id=>'<span>'+stop(id)+stations[id].name+'</span>').join('')+'</div></div>'+
    '<p>'+goal+'</p><p class="note">'+l.tip+'</p>'+
    '<div class="actions">'+button('inspect','Inspect first')+button('launch','Start shift','','hot')+'</div>',false,false)
}
function showRoutes(mode='career'){
  menuMode=mode
  const challenge=mode==='endless'
  const list=lines.map((line,n)=>{
    const open=mode!=='career'||n===0||profile.career[n-1]?.medals
    const record=profile.career[n]
    const desc=mode==='career'?line.feature:(line.rows.filter(row=>row.length===5).length+' points · '+line.season)
    return '<button type="button" data-act="chooseLine" data-val="'+n+'" '+(open?'':'disabled')+'>'+
     '<span class="number">'+dd(n+1)+'</span><span class="metas"><strong>'+line.name+'</strong><small>'+desc+'</small></span>'+
     (!open?'<span class="lock">Locked</span>':mode==='career'?stars(record?.medals||0):challenge?'<span>'+(profile.endless[n]?.score||'—')+'</span>':'›')+'</button>'
  }).join('')
  const title=mode==='career'?'Choose a route':challenge?'Endless service':'Free dispatch'
  const note=mode==='career'?'Pass a shift to unlock the next line. Earn two medals for every route correct and three for at least 90% on time.':challenge?'All districts are available. The number on the right is your best score on each line.':'Build your own timetable on any line. Send trains when you like, with no failure limit.'
  panel('routes','Alpine railway · '+(mode==='career'?totalMedals()+' / 30 medals':'Free play'),title,
    '<div class="list route-list">'+list+'</div><p class="note">'+note+'</p>',true)
}
function chooseMode(){
  panel('chooseMode','All ten lines open','Free play',
    '<h3>Endless service</h3><p>Work a growing timetable. Three mistakes end the shift. Try to beat your best score on each line.</p>'+
    '<div class="actions">'+button('endless','Choose an endless line','','hot')+'</div><hr>'+
    '<h3>Free dispatch</h3><p>Plan a route, set points, and call in your own local, express or mail train. Add as many as you like.</p>'+
    '<div class="actions">'+button('sandbox','Build a timetable')+'</div>')
}
function daily(){
  const seed=dateKey(),index=2+((Math.imul(seed,7919)>>>0)%(lines.length-2))
  const best=profile.daily[seed]
  panel('daily',String(seed).replace(/(....)(..)(..)/,'$3 · $2 · $1')+' UTC','The daily dispatch',
    '<h3>'+lines[index].name+'</h3><p>All dispatchers get the same 18 trains today. Deliver 16 or more to pass. The next timetable arrives at midnight UTC.</p>'+
    '<div class="brief"><div class="caps">Today’s personal best</div><div class="big">'+(best?best.score.toLocaleString():'—')+'</div></div>'+
    '<div class="actions">'+button('dailyPlay','Open today’s line',index+','+seed,'hot')+'</div>')
}
function settings(){
  panel('settings','Dispatch desk','Preferences',
    '<div class="list">'+button('sound',settingsTitle())+button('motion',profile.reduced?'Motion reduced':'Full motion')+'</div>'+
    '<p class="note">Reduced motion stops passing birds, steam and weather. Train positions, track settings and signals still update.</p>'+
    '<p class="note">'+(durable?'This browser keeps your medals and one suspended shift on this device.':'Browser storage is blocked. Progress lasts until this tab is closed.')+'</p>'+
    '<div class="actions">'+button('back','Done','','hot')+'</div>')
}
function howTo(){
  panel('guide','Field manual','How to dispatch',
    '<dl class="help">'+
    '<dt><span class="point">1</span></dt><dd><b>Set the points.</b> Tap a number on the track or on the desk. The brass arrow shows the selected direction. You can plan with the clock stopped.</dd>'+
    '<dt><span class="stop">A</span></dt><dd><b>Match letters.</b> Deliver A to Arosa, B to Belluno, and so on. A green tick predicts a correct route. A red ! warns of a wrong destination or missed mail.</dd>'+
    '<dt><span class="symbol">⊕</span></dt><dd><b>Wait for clearance.</b> Trains lock their route on approach. A blue setting is queued for the next train. Red signals hold traffic automatically.</dd>'+
    '<dt><span class="symbol">Ⅱ</span></dt><dd><b>Make space.</b> Tap a train or departure to hold it at its next signal. Tap again to release it. A train already committed to a point will clear it first.</dd>'+
    '<dt><span class="symbol">✉</span></dt><dd><b>Carry the mail.</b> Send envelope trains via the gold post house before their lettered station. Other trains lose time there. The » symbol means a fast express.</dd>'+
    '<dt><span class="symbol">T</span></dt><dd><b>Read the timetable.</b> Tap the line name at the top to see every active and queued train. Check the predicted terminus, hold a departure or trace its route.</dd>'+
    '<dt><span class="symbol">?</span></dt><dd><b>Trace a path.</b> Use › to select a train. Press ? on its ticket to see a suggested route. The timer on its card shows seconds to its deadline.</dd>'+
    '</dl><hr><p class="note"><kbd>1–6</kbd> points · <kbd>Space</kbd> pause · <kbd>←</kbd> <kbd>→</kbd> select · <kbd>H</kbd> hold · <kbd>A</kbd> advice · <kbd>T</kbd> timetable · <kbd>+</kbd> <kbd>−</kbd> speed · <kbd>Esc</kbd> menu · <kbd>M</kbd> sound</p>'+
    '<p class="note">A local pays 100 points, mail 150 and an express 180. Earn up to 24 extra for an early arrival and up to 80 for a streak. Late trains earn 55% and end the streak.</p>'+
    '<div class="actions">'+button('back','Got it','','hot')+'</div>',true)
}
function awards(){
  const career=Object.values(profile.career)
  const passed=career.filter(t=>t.medals).length
  const top=Math.max(0,...Object.values(profile.endless).map(r=>r.delivered))
  const collection=[
    ['First whistle','Complete your first route.',passed>0],
    ['Branch manager','Complete five railway routes.',passed>=5],
    ['Alpine chief','Finish all ten campaign lines.',passed===10],
    ['Gold service','Earn every campaign medal.',totalMedals()===30],
    ['Postmaster','Collect mail on 12 trains.',profile.mail>=12],
    ['On the minute','Deliver ten on time in a row.',profile.streak>=10],
    ['Daily driver','Pass a daily dispatch.',Object.values(profile.daily).some(o=>o.medals)],
    ['Night and day','Deliver 30 in one endless run.',top>=30]
  ]
  const html=collection.map(([title,desc,earned])=>'<div class="award '+(earned?'earned':'')+'"><span class="seal">'+(earned?'★':'·')+'</span><div><strong>'+title+'</strong><small>'+desc+'</small></div></div>').join('')
  const body='<div class="split"><div><div class="caps">Route medals</div><b class="big">'+totalMedals()+' / 30</b></div>'+
   '<div><div class="caps">Service pins</div><b class="big">'+collection.filter(c=>c[2]).length+' / 8</b></div></div><hr>'+
   '<div class="card-list">'+html+'</div><p class="note">Best on-time streak · '+profile.streak+' &nbsp; Mail bags collected · '+profile.mail+'</p>'
  panel('awards','Personal record','Your service book',body,true)
}
function timetable(focus){
  const running=s.trains.filter(t=>!t.done)
  const pos=focus?modal.scrollTop:0
  function ticket(t){
    const remaining=Math.ceil(t.due-s.time)
    const {actual,ok,post}=preview(map,s,t)
    const where='P'+(map.origins.indexOf(t.origin)+1)
    const when=!t.path?t.at<=s.time?'Ready':'In '+Math.ceil(t.at-s.time)+'s':
      t.wait==='traffic'?'Signal':t.wait==='gate'?'Crossing':t.wait==='post'?'Post stop':t.wait==='guide'?'Lesson':'On line'
    const status=t.hold?'Hold set':when
    const deadline=remaining<0?'Late':remaining+'s left'
    const text=dd(t.id)+' · '+stations[t.dest].name
    const predicted=ok?'✓ '+stations[actual].name:!post?'! Needs mail':'! To '+stations[actual].name
    return '<li class="entry">'+button('trace',stop(t.dest)+
     '<span><b>'+text+'</b><small>'+where+' · '+services[t.service].label+' · '+status+'</small></span>',t.id,'trace')+
     '<div class="forecast'+(ok?' clear':'')+'"><b>'+predicted+'</b><small>'+deadline+'</small></div>'+
     button('boardHold',t.hold?'Release':'Hold',t.id,t.hold?'release':'')+'</li>'
  }
  const stamp=map.line.name+' · '+prettyTime(s.time)
  const details='<div class="summary"><span>'+s.delivered+' delivered</span><span>'+s.late+' late</span><span>'+s.errors+' missed</span><span>★ '+s.score+'</span></div>'
  const body=details+'<p class="note">Select a ticket to trace its route with the clock stopped. The prediction follows the current points. P marks the portal.</p>'+
    (running.length?'<h3>On the line</h3><ul class="tickets">'+running.map(ticket).join('')+'</ul>':'')+
    (s.queue.length?'<h3>Departures</h3><ul class="tickets">'+s.queue.map(ticket).join('')+'</ul>':'')+
    (!running.length&&!s.queue.length?'<h3>Line clear</h3>':'')+
    '<div class="actions">'+button('auto','Auto-select trains')+button('close','Back to the line','','hot')+'</div>'
  panel('board',stamp,'Timetable',body,true)
  modal.scrollTop=pos
  const b=focus?modal.querySelector('button[data-act="boardHold"][data-val="'+focus+'"]'):modal.querySelector('.trace')
  b?.focus({preventScroll:true})
}
function dispatchMenu(){
  store()
  panel('menu',map.line.name+' · '+prettyTime(s.time),'Dispatch desk',
    '<div class="split"><div><div class="caps">Score</div><b class="big">'+s.score+'</b></div><div><div class="caps">Best streak</div><b class="big">'+s.longest+'</b></div></div>'+
    '<div class="actions">'+button('close','Back to the line','','hot')+'</div><hr><div class="list">'+
    button('board','Timetable')+button('help','How to play')+button('settings','Preferences')+button('awards','Service book')+
    (s.mode==='sandbox'?button('finish','End shift'):button('retryCheck','Restart shift'))+'</div>'+
    '<div class="actions">'+button('home','Save & return to title')+'</div>')
}
function results(){
  record()
  const career=s.mode==='career',medals=career||s.mode==='daily',next=career&&s.passed&&lineNo<lines.length-1
  const title=s.mode==='endless'?'End of the line':s.mode==='sandbox'?'Last departure':!s.passed?'Try this line again':s.medals===3?'Gold service':'Shift complete'
  const breakdown='<div class="results">'+(medals?stars(s.medals):'<b>Final score</b>')+'<div class="score">'+s.score+'</div></div><hr>'+
  '<div class="split"><div><div class="caps">Delivered</div><b class="big">'+s.delivered+' / '+(s.delivered+s.errors)+'</b></div><div><div class="caps">On time</div><b class="big">'+(s.delivered-s.late)+'</b></div>'+
  '<div><div class="caps">Routing errors</div><b class="big">'+s.errors+'</b></div><div><div class="caps">Longest streak</div><b class="big">'+s.longest+'</b></div></div>'
  const desc=next?'Unlocked · '+lines[lineNo+1].name:career&&s.passed&&lineNo===9?'All campaign lines served. Your service book has more pins to earn.':!s.passed?'The service needed '+s.minimum+' correct deliveries. Pause to plan before a point locks.':s.mode==='endless'?'Best on this line · '+profile.endless[lineNo].score:''
  panel('result',map.line.name+' · '+prettyTime(s.time),title,
    breakdown+(desc?'<p class="note">'+desc+'</p>':'')+
    '<div class="actions">'+button('home','Title')+button('retry','Replay','',next?'':'hot')+
    (next?button('advance','Next route','','hot'):'')+'</div>',false,false)
}
function compose(){
  const origins=map.origins.map((id,i)=>'<option value="'+id+'">Portal '+(i+1)+'</option>').join('')
  const servicesHtml=Object.entries(services).map(([id,v])=>'<option value="'+id+'">'+v.label+'</option>').join('')
  const body='<label class="field">Portal<select id="sendFrom">'+origins+'</select></label>'+
    '<label class="field">Service<select id="sendType">'+servicesHtml+'</select></label>'+
    '<label class="field">Destination<select id="sendTo"></select></label>'+
    '<p class="note">Dispatches can be queued during a pause. The timetable accepts reachable stations. Use + Train to add more.</p>'+
    '<div class="actions">'+button('back',s.count?'Cancel':'Title')+button('send','Send train','','hot')+'</div>'
  panel('create','Free dispatch · '+map.line.name,'Send a train',body)
  function refresh(){
    const from=$('sendFrom').value,service=$('sendType')
    const mailAvailable=map.choices[from].some(route=>route.mail)
    service.querySelector('[value=post]').disabled=!mailAvailable
    if(!mailAvailable&&service.value==='post')service.value='local'
    $('sendTo').innerHTML=map.ends.filter(id=>fastest(map,from,id,service.value))
      .map(id=>'<option value="'+id+'">'+id+' · '+stations[id].name+'</option>').join('')
  }
  $('sendFrom').onchange=refresh;$('sendType').onchange=refresh;refresh()
}
function send(){
  const at=Math.max(s.time+.15,(s.queue.at(-1)?.at??-1)+.25)
  if(queue(map,s,$('sendFrom').value,$('sendTo').value,$('sendType').value,at)){
    closePanel();refreshDesk();store()
  }
}
function selected(){
  if(!s)return null
  const list=s.trains.filter(t=>!t.done)
  if(prefId){
    const t=list.find(t=>t.id===prefId)||s.queue.find(t=>t.id===prefId)
    if(t)return t
  }
  // Focus the first decision still in play. A committed train may continue
  // to its platform while the next arrival needs the dispatcher's attention.
  return list.find(t=>!preview(map,s,t).ok)||list.find(t=>{
    const end=map.nodes[map.tracks[t.path.at(-1)].to]
    return end.type!=='end'
  })||list[0]||s.queue[0]
}
function setupDesk(){
  $('lineId').textContent=s.mode==='career'?'Line '+dd(lineNo+1)+' / 10':s.mode==='sandbox'?'Free dispatch':s.mode==='daily'?'Daily':'Endless'
  $('lineName').textContent=map.line.name
  $('points').innerHTML=map.forks.map(id=>button('point',id,id,'point')).join('')
  $('next').innerHTML=''
  $('train').innerHTML=''
  $('guide').textContent=''
  $('next').dataset.keys=''
  rebuild=true
}
function statusText(t){
  const seconds=Math.ceil(t.due-s.time),deadline=seconds<0?'Late':seconds+'s'
  if(t.hold)return t.wait==='hold'?'Held · Release':'Hold set · Release'
  if(t.wait==='post')return 'Post stop · '+Math.ceil(t.dwell)+'s'
  if(t.wait==='traffic')return 'Signal · '+deadline
  if(t.wait==='gate')return 'Crossing · '+deadline
  if(!t.path)return 'Due in '+Math.max(0,Math.ceil(t.at-s.time))+'s'
  if(t.service==='post'&&!t.collected)return 'Collect mail · '+deadline
  return services[t.service].label+' · '+deadline
}
function guideWords(t){
  if(!t)return ''
  if(hint){
    const opt=guidance(map,s,t)
    if(!opt)return 'The line to '+stations[t.dest].name+' is already behind you. Plan the next train.'
    return opt.changes.length?'For '+stations[t.dest].name+', change '+(opt.changes.length===1?'point ':'points ')+opt.changes.join(' → ')+'.':'The route to '+stations[t.dest].name+' is set.'
  }
  if(s.guide&&t.id===1){
    if(s.locks['1']?.owner===1||t.path?.length>1)return 'A green tick means Belluno is set. Next, send A to Arosa.'
    if(t.hold)return 'Train B is held. Tap it again to release it.'
    return preview(map,s,t).ok?'Belluno is set. Let B pass the point before you route the next train.':'First train to Belluno. Tap point 1 to send B along the brass rail.'
  }
  if(s.guide&&t.id===2&&!s.delivered){
    return preview(map,s,t).ok?'Arosa is set. A green tick means the intended route is clear.':'Next train to Arosa. Set point 1 back to A.'
  }
  if(s.mode==='career'&&lineNo===1&&s.time<6)return 'Point numbers follow the track. Tap ? to trace a route.'
  if(s.mode==='career'&&lineNo===2&&s.time<6)return 'Tap a train to hold it at the next signal. Tap again to release.'
  return ''
}
function showGuide(words){
  if($('guide').textContent!==words)$('guide').textContent=words
  $('guide').hidden=!words||!$('flash').hidden
}
function text(id,value){
  const e=$(id)
  if(e.textContent!==String(value))e.textContent=value
}
function html(id,value){
  const e=$(id)
  if(e.dataset.content!==value){e.innerHTML=value;e.dataset.content=value}
}
function refreshDesk(){
  if(!s)return
  text('clock',prettyTime(s.time))
  text('score',s.score)
  text('correct',s.delivered+(s.mode==='career'||s.mode==='daily'?'/'+s.count:''))
  text('errors',s.errors+(s.mode==='endless'?'/3':''))
  $('clockStop').hidden=!paused
  $('pause').title=paused?'Resume (Space)':'Pause (Space)'
  $('pause').setAttribute('aria-label',paused?'Resume':'Pause')
  $('pause').setAttribute('aria-pressed',paused)
  html('pause',icon(paused?'M6 4 20 12 6 20Z':'M6 4h4v16H6ZM14 4h4v16h-4Z'))
  for(const b of $('speeds').children)b.setAttribute('aria-pressed',+b.dataset.val===speed)
  for(const b of $('points').children){
    const id=b.dataset.val,lock=s.locks[id],leg=s.switches[id]
    const queued=lock&&lock.leg!==leg
    const dir=renderer.view.portrait?['left','right'][leg]:['upper','lower'][leg]
    b.className='point'+(leg?' lower':'')+(lock?' locked':'')+(queued?' queued':'')
    b.title='Point '+id+' · '+dir+(queued?' queued':lock?' locked':'')
    b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(!!leg))
  }
  const t=selected()
  const n=s.trains.filter(t=>!t.done).length
  $('cycle').disabled=n<(t?.path?2:1);$('hint').disabled=!t
  $('hint').setAttribute('aria-pressed',hint)
  if(t){
    html('train',stop(t.dest)+'<div><strong>'+dd(t.id)+' · '+stations[t.dest].name+'</strong><span>'+statusText(t)+'</span></div>')
    $('train').disabled=false
    $('train').setAttribute('aria-pressed',t.hold)
    const title=(t.hold?'Release':'Hold')+' train '+t.id+' to '+stations[t.dest].name+' (H)'
    $('train').setAttribute('aria-label',title)
    $('train').title=title
  }else{
    html('train','<div><strong>'+(s.mode==='sandbox'?'Line clear':'Finishing shift')+'</strong><span>'+(s.mode==='sandbox'?'Send another train':'Last train arriving')+'</span></div>')
    $('train').disabled=true;$('train').setAttribute('aria-pressed',false)
    $('train').setAttribute('aria-label','No active train');$('train').title=''
  }
  const upcoming=s.queue.slice(0,3)
  const strip=$('next'),ids=upcoming.map(t=>t.id).join('-')||'empty'
  if(ids!==strip.dataset.keys){
    strip.innerHTML=upcoming.map(t=>button('reserve',stop(t.dest)+
      '<span class="eta"><b>'+(map.origins.length>1?'P'+(map.origins.indexOf(t.origin)+1)+' ':'')+
      (t.service==='post'?'Mail':t.service==='express'?'Exp':'Loc')+'</b><span></span></span>',t.id,'departure')).join('')||'<span class="silent">Clear</span>'
    strip.dataset.keys=ids
  }
  for(const [j,q] of upcoming.entries()){
    const b=strip.children[j]
    b.setAttribute('aria-pressed',q.hold)
    b.title=(q.hold?'Release':'Hold')+' departure '+q.id+' · '+services[q.service].label+' to '+stations[q.dest].name
    b.setAttribute('aria-label',b.title)
    const eta=b.querySelector('.eta span')
    const value=q.hold?'Held':q.at<=s.time?'Wait':Math.ceil(q.at-s.time)+'s'
    if(eta.textContent!==value)eta.textContent=value
  }
  showGuide(guideWords(t))
  rebuild=false
}
function cycle(d=1){
  const trains=s.trains.filter(t=>!t.done)
  if(!trains.length)return
  const k=trains.indexOf(selected())
  prefId=trains[k<0?(d<0?trains.length-1:0):(k+d+trains.length)%trains.length].id
  const t=selected()
  speak('Train '+t.id+' to '+stations[t.dest].name+'. '+statusText(t))
}
function setPoint(id){
  if(!change(s,id))return
  sound('point')
  const lock=s.locks[id]
  const msg=lock?'Point '+id+(lock.leg===s.switches[id]?' · Change cleared':' · Change queued'):'Point '+id+' changed'
  if(lock)flash(msg,1.35)
  speak(msg)
}
function toggleHold(id){
  if(!hold(s,id))return
  sound('hold')
  const t=s.trains.find(t=>t.id===id)||s.queue.find(t=>t.id===id)
  if(t.path)prefId=t.id
  flash('Train '+dd(id)+(t.hold?(t.path?' · Holding at next signal':' · Held at portal'):' · Released'),1.55)
}
function toggleClock(){
  paused=!paused;acc=0
  if(paused)store()
  speak(paused?'Paused. Points can still be changed.':'Clock running.')
}
function events(e){
  rebuild=true
  if(e.kind==='arrival'){
    const t=s.trains.find(t=>t.id===e.id)
    if(s.mode!=='sandbox')profile.streak=Math.max(profile.streak,s.longest)
    if(prefId===t.id){prefId=null;hint=false}
    renderer.flash(e.actual,'+'+e.points+(e.late?' late':''),e.late?'#ffc67b':'#a3f3b7',now)
    speak('Train '+e.id+' arrived at '+stations[e.actual].name+(e.late?' late.':' on time.'))
  }else if(e.kind==='missed'){
    if(prefId===e.id){prefId=null;hint=false}
    renderer.flash(e.actual,e.missed?'No mail':'Wrong stop','#ff9675',now)
    flash(e.missed?'Train '+dd(e.id)+' missed the post house.':'Train '+dd(e.id)+' reached '+stations[e.actual].name+'. It needed '+stations[e.dest].name+'.',2.6)
  }else if(e.kind==='stamp'){
    if(s.mode!=='sandbox')profile.mail++
    renderer.flash('P','Mail aboard','#ffcf6b',now)
  }else if(e.kind==='complete'){results();return}
  sound(e.kind)
}
function action(name,val=''){
  if(name==='sound'){
    profile.sound=!profile.sound;activate(profile.sound);profileWrite();homeControls()
    if(screen==='settings')settings()
    if(s&&!modal.open)flash(settingsTitle(),1.3)
    if(profile.sound)sound('click')
    return
  }
  activate(profile.sound)
  if(!['hold','point','reserve'].includes(name))sound('click')
  switch(name){
    case 'continue':
      if(profile.slot)resume()
      else if(profile.career[9]?.medals)showRoutes()
      else start(nextLine())
      break
    case 'resume':resume();break
    case 'confirm':start(lastSource.index,lastSource.mode,lastSource.seed);break
    case 'home':exitHome();break
    case 'routes':showRoutes();break
    case 'chooseLine':requestRun(+val,menuMode);break
    case 'modes':chooseMode();break
    case 'sandbox':showRoutes('sandbox');break
    case 'endless':showRoutes('endless');break
    case 'daily':daily();break
    case 'dailyPlay':{
      const [index,seed]=val.split(',').map(Number)
      requestRun(index,'daily',seed);break
    }
    case 'settings':settings();break
    case 'help':howTo();break
    case 'motion':profile.reduced=!profile.reduced;profileWrite();settings();break
    case 'awards':awards();break
    case 'menu':dispatchMenu();break
    case 'board':timetable();break
    case 'boardHold':
      if(hold(s,+val)){
        const train=s.trains.find(q=>q.id===+val)||s.queue.find(q=>q.id===+val)
        sound('hold');store();timetable(val)
        speak('Train '+val+(train.hold?' held.':' released.'))
      }
      break
    case 'trace':
      paused=true;prefId=+val;hint=true;closePanel();store()
      $('flash').hidden=true
      speak(guideWords(selected()))
      break
    case 'auto':prefId=null;hint=false;closePanel();store();break
    case 'back':back();break
    case 'close':case 'launch':closePanel();break
    case 'inspect':closePanel();paused=true;break
    case 'finish':endRun(s);results();break
    case 'retryCheck':
      panel('abandon','Current shift','Restart this line?',
      '<p>The current trains will be cleared. Your previous best score is safe.</p><div class="actions">'+
      button('back','Keep playing')+button('retry','Restart','','hot')+'</div>');break
    case 'retry':start(lineNo,s.mode,s.seed);break
    case 'advance':start(lineNo+1);break
    case 'send':send();break
    case 'create':compose();break
    case 'cycle':cycle(+val||1);break
    case 'hint':{
      const t=selected()
      if(t){
        hint=!hint
        if(hint){prefId=t.id;speak(guideWords(t))}
      }
      break
    }
    case 'hold':{
      const t=selected()
      if(t)toggleHold(t.id)
      break
    }
    case 'reserve':toggleHold(+val);break
    case 'point':setPoint(val);break
    case 'speed':speed=+val;break
    case 'pause':toggleClock();break
  }
  if(s&&!s.complete){
    refreshDesk()
    if(['reserve','hold','point','speed','send'].includes(name))store()
  }
  lastPaint=-100
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]')
  if(!b||b.disabled)return
  action(b.dataset.act,b.dataset.val)
  if(e.detail)b.blur()
})
modal.addEventListener('cancel',e=>{e.preventDefault();back()})
world.addEventListener('pointermove',e=>{
  if(!s||modal.open||e.pointerType==='touch')return
  const hit=renderer.hit(e.clientX,e.clientY)
  world.style.cursor=hit?'pointer':'default'
  world.title=!hit?'':hit.kind==='point'?'Change point '+hit.id:'Hold or release train '+hit.id
})
world.addEventListener('click',e=>{
  if(!s||modal.open||s.complete)return
  const hit=renderer.hit(e.clientX,e.clientY)
  if(hit)action(hit.kind==='point'?'point':'reserve',hit.id)
})
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||modal.open)return
  if(e.code==='KeyM'){action('sound');return}
  if(e.key==='?'||e.code==='Slash'){action('help');return}
  if(!s){
    if((e.key==='Enter'||e.code==='Space')&&e.target.tagName!=='BUTTON'){e.preventDefault();action('continue')}
    return
  }
  if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
  if(e.key==='Escape'){e.preventDefault();action('menu');return}
  if(e.code==='Space'||e.code==='KeyP'){e.preventDefault();action('pause');return}
  if(map.forks.includes(e.key)){action('point',e.key);return}
  if(e.code==='KeyH'){action('hold');return}
  if(e.code==='KeyA'){action('hint');return}
  if(e.code==='KeyT'){action('board');return}
  if(e.code==='KeyN'&&s.mode==='sandbox'){action('create');return}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();action('cycle',e.code==='ArrowLeft'?-1:1);return
  }
  if(['=','+','-','_'].includes(e.key))action('speed',clamp(speed*('=+'.includes(e.key)?2:.5),.5,2))
})
function sustain(){
  if(!s||s.complete)return
  paused=true;store();refreshDesk()
}
window.addEventListener('pagehide',sustain)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)sustain()
  prev=performance.now()
})
let resizeToken=0
function fit(){
  cancelAnimationFrame(resizeToken)
  resizeToken=requestAnimationFrame(()=>{
    renderer.resize(map);lastPaint=-100
    if(s)refreshDesk()
  })
}
new ResizeObserver(fit).observe($('stage'))
function frame(stamp){
  const elapsed=clamp((stamp-prev)/1000,0,.18)
  prev=stamp
  now+=elapsed
  if(!$('flash').hidden&&now>messageEnd){
    $('flash').hidden=true
    if(s)showGuide(guideWords(selected()))
  }
  if(s&&!s.complete&&!paused&&!modal.open){
    acc+=elapsed*speed
    while(acc>=dt&&!s.complete){step(map,s,events);acc-=dt}
    if(!s.complete&&now-lastSave>=4)store()
  }
  if(s&&(rebuild||Math.floor((now-elapsed)*6)!==Math.floor(now*6)))refreshDesk()
  const rate=modal.open||profile.reduced&&(!s||paused)?8:s?60:30
  if(now-lastPaint>=1/rate-.001){
    renderer.frame(s,s?now:Math.max(0,(stamp-created)/1000),{focus:selected(),hint,reduced:profile.reduced})
    lastPaint=now
  }
  requestAnimationFrame(frame)
}
exitHome()
requestAnimationFrame(frame)
