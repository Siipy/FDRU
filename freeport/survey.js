import { survey, found, nearSite, canTake, takeFind, waterLine } from './diving.js'
import { dist, pi } from './layout.js'
import { drawChart } from './chart.js'
import { fx } from './audio.js'

export function surveyLog(ui) {
  const s = ui.s
  ui.panel(
    'survey',
    'Pia’s collection   /   ' + s.salvage.length + ' of ' + survey.length,
    'Below the tide',
    s.salvage.length === survey.length
      ? 'The survey is complete. Pia has reopened the divers’ cabinet at the exchange. All the finds are recorded below.'
      : 'Bring seven lost objects back to the surface. Swim out or stop a skiff, then press Q. Use R to ping a find and C to descend. Approach the gold ring and press E. Surface with Q before your air runs out.',
  )
  ui.add(
    '<p class="detail">Shift swims faster and uses more air. Space rises. L toggles the torch. V opens the camera. Surface within 5 m of your original skiff to climb back in.</p>',
  )
  for (const a of [...survey].sort((a, b) => dist(s.player, a) - dist(s.player, b))) {
    const got = s.salvage.includes(a.id),
      packed = !got && found(s, a)
    ui.btn(
      a.name,
      () => {
        s.waypoint = { ...a }
        ui.close()
      },
      got ? 'Recovered' : packed ? 'In bag' : Math.round(dist(s.player, a)) + ' m · €' + a.reward,
      false,
      false,
    )
    if (got) ui.add('<h3>' + a.item + '</h3><p>' + a.story + '</p>')
  }
  ui.add(
    '<p class="detail">Pin any site to revisit it. The Officina sells a twin tank. Catalogue all seven objects for an extra €380.</p>',
  )
  ui.btn('Back to journal', () => ui.journal(), 'J')
}
export function surfaceReport(ui, e) {
  const s = ui.s
  ui.panel('surface', 'Dive report  /  ' + s.salvage.length + ' of ' + survey.length, e.text)
  for (const id of e.items) {
    const a = survey.find((l) => l.id === id)
    ui.add('<h3>' + a.name + ' · ' + a.item + '</h3><p>' + a.story + '</p>')
  }
  if (e.complete)
    ui.add(
      '<p>“My father lit a path home for everyone on this coast. When the exchange opens tomorrow, his lamp goes in the window.” — Pia</p>',
    )
  ui.btn('Back to the water', () => ui.close(), 'E', true)
  ui.btn('View survey log', () => surveyLog(ui))
  ui.g.save()
}
export function retrieve(ui, notify) {
  const a = takeFind(ui.s)
  if (!a) {
    notify('Swim closer to a find, or use R to send a pulse.')
    return
  }
  fx('advance')
  notify(a.item + ' recovered · Q to surface and claim €' + a.reward)
  ui.g.save()
}
const headings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
function compass(p, goal) {
  const heading = Math.atan2(goal.x - p.x, p.z - goal.z)
  const delta = heading + p.yaw
  const front = Math.cos(delta),
    side = Math.sin(delta)
  return [
    headings[(8 + Math.round((heading * 4) / pi)) % 8],
    front > 0.93 ? 'Ahead' : front < -0.81 ? 'Turn back' : side > 0 ? 'Right' : 'Left',
  ]
}
export function gauge(ui, msg, t) {
  const s = ui.s,
    d = s.dive,
    p = s.player
  const pinned = survey.find((a) => a.id === s.waypoint?.id && !found(s, a))
  const a = pinned ?? nearSite(s),
    take = canTake(s)
  const range = a ? dist(p, a) : 0
  const [north, turn] = a ? compass(p, a) : ['', '']
  const close = a && range < 27
  const low = d.air <= 19
  const water = Math.round((waterLine - p.y) * 10) / 10
  const gap = a ? p.y - a.bed - 0.91 : 0
  const depth =
    gap > 1.85
      ? 'Descend ' + Math.round(gap) + ' m'
      : gap < -1.85
        ? 'Rise ' + Math.round(-gap) + ' m'
        : 'Level'
  const scan = a ? (range < 2.39 ? depth : (close ? depth : north) + ' · ' + turn) : 'Explore the seabed'
  const echo = d.echo && d.pulse > 0
  const v = s.cars[d.entry.ride]
  msg(
    'mission',
    '<small>Below the tide  /  ' +
      s.salvage.length +
      ' of 7</small>' +
      (d.rising
        ? 'Ascending'
        : take
          ? take.item
          : a
            ? a.name + ' · ' + Math.round(range) + ' m'
            : 'Collection complete') +
      '<span>' +
      (d.rising ? 'Returning to the surface' : take ? 'Ready to retrieve' : scan) +
      (d.bag.length ? ' · ' + d.bag.length + ' in bag' : '') +
      '</span>',
  )
  msg(
    'money',
    '<span class="d-depth">' +
      water.toFixed(1) +
      ' m</span><span class="gas ' +
      (low ? 'critical' : '') +
      '">AIR &nbsp;' +
      Math.ceil(d.air) +
      ' s<i><em style="width:' +
      Math.round((100 * d.air) / d.capacity) +
      '%"></em></i></span>',
  )
  msg(
    'alert',
    d.emergency
      ? 'Air reserve · Emergency ascent'
      : low
        ? 'Low air · Q to surface'
        : s.job
          ? s.job.name + ' · ' + Math.ceil(s.job.time) + ' s'
          : s.mission?.timer
            ? 'Time left · ' + Math.ceil(s.mission.timer) + ' s'
            : '',
  )
  msg(
    'prompt',
    d.rising
      ? ''
      : take
        ? '<kbd>E</kbd> Collect ' + take.item
        : d.bag.length
          ? '<kbd>Q</kbd> Surface with finds'
          : '',
  )
  msg(
    'keys',
    '<kbd>C</kbd> Down <kbd>Space</kbd> Up <kbd>R</kbd> ' +
      (d.pulse > 0 ? Math.ceil(d.pulse) + 's' : 'Sonar') +
      ' <kbd>L</kbd> Torch <kbd>Q</kbd> Surface',
  )
  msg('place', v ? 'Skiff · ' + Math.round(dist(v, p)) + ' m' : 'Survey dive')
  document.getElementById('reticle').hidden = true
  if (t > ui.stamp + 0.075) {
    drawChart(document.getElementById('mini'), s)
    ui.stamp = t
  }
  const labels = []
  function pin(site, txt) {
    if (!site) return
    const { x, y, behind } = ui.g.view.project(site, 0)
    if (behind || x < 32 || y < 40 || x > innerWidth - 32 || y > innerHeight - 32) return
    labels.push(
      '<div class="pin side" style="left:' +
        Math.round(x) +
        'px;top:' +
        Math.round(y) +
        'px"><span>' +
        txt +
        '</span><em></em></div>',
    )
  }
  if (!d.rising && echo && !take) {
    const nearest = survey.find((l) => l.id === d.echo.site && !found(s, l))
    if (nearest)
      pin({ ...nearest, y: nearest.bed + 1.61 }, nearest.item + ' · ' + Math.round(dist(p, nearest)) + ' m')
    if (v && dist(p, v) > 4) pin({ ...v, y: -3.3 }, 'Skiff')
  }
  msg('labels', labels.join(''))
}
