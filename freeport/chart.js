import { survey, found, nearSite } from './diving.js'
import { inPort, boarding } from './deck.js'
import { islands, spots, dist, pi, clamp, ground, region } from './layout.js'
import { target, current } from './sim.js'
import { baseMap } from './cartography.js'
import { directions } from './courses.js'
export const icons = {
  person: '●',
  bus: 'B',
  lift: '▲',
  market: '€',
  home: 'H',
  shop: '+',
  café: 'C',
  radio: 'R',
  records: 'A',
  cab: 'T',
  race: '⚑',
  sail: '⚑',
  run: '⚑',
  job: 'P',
  taxi: 'T',
  fish: 'F',
  card: '✦',
  lamp: 'L',
  vault: 'V',
  coop: '★',
}
const gold = '#ffd162',
  aqua = '#6ef3d9',
  sky = '#7fddff',
  red = '#ff735e',
  white = '#fff9e8',
  ink = '#0d2a35'
export function visiblePOI(s, a) {
  return icons[a.kind] && (a.kind !== 'card' || (!s.cards.includes(a.id) && s.gear.includes('lens')))
}
export function chartCamera(canvas, s, big, zoom = 1, origin = null) {
  const w = canvas.width,
    h = canvas.height,
    player = s.player
  const cx = big ? (origin?.x ?? (zoom === 1 ? 0 : player.x)) : player.x
  const cz = big ? (origin?.z ?? (zoom === 1 ? -33 : player.z)) : player.z
  const k = big
    ? Math.min((w - 66) / 708, (h - 64) / 708) * zoom
    : w / (s.dive ? 82 : s.ride >= 0 ? 146 : 104)
  const x = (u) => w * 0.5 + (u - cx) * k,
    y = (v) => h * 0.5 + (v - cz) * k
  const point = (px, py) => ({ x: cx + (px - w * 0.5) / k, z: cz + (py - h * 0.5) / k })
  return { x, y, k, w, h, point, big, zoom, cx, cz }
}
const nearest = (list, p, limit) => {
  let best = null
  for (const a of list) {
    const d = dist(a, p)
    if (d < limit) {
      best = a
      limit = d
    }
  }
  return best
}
export function drawChart(canvas, s, big = false, zoom = 1, origin = null) {
  const c = canvas.getContext('2d'),
    p = s.player,
    cam = chartCamera(canvas, s, big, zoom, origin)
  const { x, y, k, w, h, point } = cam
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  baseMap(c, cam)
  const dot = (u, v, r, col, stroke, width = 2) => {
    c.beginPath()
    c.arc(u, v, r, 0, 2 * pi)
    c.fillStyle = col
    c.fill()
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  const text = (label, u, v, size, color = white, outline = false) => {
    c.font = 'bold ' + size + 'px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (outline) {
      c.lineWidth = 6
      c.strokeStyle = '#0d2a35e6'
      c.strokeText(label, u, v)
    }
    c.fillStyle = color
    c.fillText(label, u, v)
  }
  const q = s.dive ? survey.find((a) => a.id === s.waypoint?.id && !found(s, a)) || nearSite(s) : target(s)
  const a = s.dive ? null : current(s)
  const route = q && s.guidance !== false ? directions(s, q) : []
  const primary = s.waypoint || s.dive ? aqua : gold
  const track = (points, col, dash = false) => {
    let start = points[0]
    c.beginPath()
    c.moveTo(x(start.x), y(start.z))
    for (const pt of points.slice(1)) c.lineTo(x(pt.x), y(pt.z))
    if (dash) c.setLineDash([7, 11])
    c.lineWidth = big ? 8 : 10
    c.strokeStyle = '#102b38bd'
    c.stroke()
    c.lineWidth = big ? 4 : 6
    c.strokeStyle = col
    c.stroke()
    c.setLineDash([])
  }
  if (q) {
    let from = p
    for (const leg of route) {
      const col = leg.mode === 'skiff' ? sky : primary
      if (dist(from, leg.points[0]) > 1.4) track([from, leg.points[0]], col, true)
      track(leg.points, col)
      from = leg.points.at(-1)
    }
    if (!route.length || dist(q, from) > 2.41) track([from, q], primary, true)
  }
  const targets = [],
    used = []
  const mark = (o, char, col, size = 16) => {
    const u = x(o.x),
      v = y(o.z),
      r = big ? clamp(size * (zoom < 1.2 ? 0.92 : 1.06), 11, 19) : 16
    if (u < -30 || u > w + 30 || v < -30 || v > h + 30) return
    if (big) used.push([u, v, r])
    dot(u, v + 2, r + 1, '#051e297d')
    dot(u, v, r, ink, col, 1.85)
    text(char, u, v + 1, r * 1.26, col)
  }
  for (const v of s.cars) {
    if (v.route != null || v === s.cars[s.ride]) continue
    const u = x(v.x),
      z = y(v.z)
    if (u < -20 || u > w + 20 || z < -20 || z > h + 20) continue
    c.save()
    c.translate(u, z)
    c.rotate(-v.yaw)
    c.fillStyle = v.boat ? sky : white
    c.strokeStyle = ink
    c.lineWidth = 2
    c.beginPath()
    if (v.boat) {
      c.moveTo(0, -12)
      c.lineTo(7, -3)
      c.lineTo(6, 10)
      c.lineTo(-6, 10)
      c.lineTo(-7, -3)
      c.closePath()
    } else c.rect(-6, -10, 12, 20)
    c.fill()
    c.stroke()
    c.fillStyle = ink
    c.fillRect(-4, -4, 8, 5)
    c.restore()
    if (big)
      targets.push({
        ...v,
        name: v.boat ? 'Moored skiff' : 'Parked car',
        y: v.boat ? -1.35 : ground(v.x, v.z),
      })
  }
  if (!s.dive || big) {
    for (const o of spots) {
      if (!visiblePOI(s, o) && o !== a) continue
      targets.push(o)
      if (o === a && s.focus) continue
      const col =
        o.kind === 'person'
          ? white
          : o.kind === 'card' || s.lamps.includes(o.id)
            ? gold
            : o.kind === 'bus' || o.kind === 'lift'
              ? sky
              : aqua
      if (o.kind === 'person') {
        const u = x(o.x),
          v = y(o.z)
        dot(u, v, 10.6, ink)
        dot(u, v - 3.6, 3.29, col)
        c.beginPath()
        c.arc(u, v + 5.1, 5.46, pi, 2 * pi)
        c.fill()
        continue
      }
      mark(o, icons[o.kind] || '·', col, 14.7)
    }
    if (inPort(s)) {
      mark(boarding, 'M', gold, 16.2)
      targets.push(boarding)
    }
  }
  for (const o of survey) {
    targets.push(o)
    const got = found(s, o)
    mark(o, got ? '✓' : '≈', got ? '#94aca9' : '#77eaf1', 15.8)
  }
  if (big) {
    const place = (o, name, font = 22) => {
      let u = x(o.x),
        v = y(o.z)
      if (u < 40 || v < 14 || u > w - 40 || v > h - 14) return
      const size = name.length * font * 0.32
      for (const off of [0, -22, 24, -42, 48]) {
        if (v + off < 13 || v + off > h - 13) continue
        if (used.some(([px, py, r]) => Math.abs(px - u) < size + r && Math.abs(py - v - off) < r + 11))
          continue
        text(name, u, v + off, font, white, true)
        return
      }
    }
    for (const [u, v, n] of [
      [-36, 36, 'PORTA MARE'],
      [188, -189, 'ARSENALE'],
      [-194, -115, 'CANAL GRANDE'],
      [-101, -332, 'ALTABELLA'],
    ])
      place({ x: u, z: v }, n, zoom > 1.5 ? 25 : 22)
    for (const o of islands) place({ x: o.x, z: o.z + o.r + 21 }, o.name.toUpperCase(), 19)
  }
  for (const g of s.guards) {
    dot(x(g.x), y(g.z), g.r * k, '#e544346b')
    dot(x(g.x), y(g.z), 7, red)
  }
  if (s.dive) {
    if (s.dive.pulse > 1) {
      const pulse = s.dive.echo
      if (pulse) dot(x(pulse.x), y(pulse.z), (6 - s.dive.pulse) * 8.5 * k, '#71ffed07', '#76eddc96', 3)
    }
    if (s.dive.entry.ride >= 0) dot(x(s.dive.entry.x), y(s.dive.entry.z), 9, sky, ink, 4)
  }
  if (!big) {
    c.save()
    c.translate(w * 0.5, h * 0.5)
    c.rotate(-p.yaw)
    const haze = c.createRadialGradient(0, 0, 2, 0, 0, w * 0.39)
    haze.addColorStop(0, '#ffffe878')
    haze.addColorStop(1, '#ffffdf00')
    c.fillStyle = haze
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, w * 0.39, -2.219, -0.922)
    c.closePath()
    c.fill()
    c.restore()
  }
  for (const o of s.dive ? [q] : [s.focus && a, s.job?.stops[s.job.index], s.waypoint]) {
    if (!o) continue
    let u = x(o.x),
      v = y(o.z)
    const dx = u - w * 0.5,
      dz = v - h * 0.5,
      d = Math.hypot(dx, dz)
    const col = o === s.waypoint || s.dive ? aqua : gold
    if (!big && d > w * 0.427) {
      u = w * 0.5 + (dx * w * 0.427) / d
      v = h * 0.5 + (dz * w * 0.427) / d
    }
    c.save()
    c.translate(u, v)
    c.rotate(pi / 4)
    c.fillStyle = ink
    c.fillRect(-15, -15, 30, 30)
    c.fillStyle = col
    c.fillRect(-10.5, -10.5, 21, 21)
    c.restore()
    if (big) targets.push(o)
  }
  c.save()
  c.translate(x(p.x), y(p.z))
  c.rotate(-p.yaw)
  c.beginPath()
  c.moveTo(0, -21)
  c.lineTo(14, 16)
  c.lineTo(0, 10)
  c.lineTo(-14, 16)
  c.closePath()
  c.lineWidth = 6
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = white
  c.fill()
  c.restore()
  const north = big ? w - 48 : w / 2
  dot(north, big ? 48 : 26, big ? 31 : 21, ink, '#92b8b5', 1.5)
  if (big) {
    c.save()
    c.translate(north, 48)
    c.beginPath()
    c.moveTo(0, -23)
    c.lineTo(9, 8)
    c.lineTo(0, 2)
    c.lineTo(-9, 8)
    c.closePath()
    c.fillStyle = gold
    c.fill()
    text('N', 0, 17, 16)
    c.restore()
  } else text('N', north, 27, 22)
  c.restore()
  if (big) {
    const pick = (px, py) => {
      const coord = point(px, py)
      if (Math.abs(coord.x) > 350 || coord.z > 318 || coord.z < -394) return null
      const aim = nearest(targets, coord, 20 / k)
      return aim
        ? { ...aim, name: aim.name || 'Destination' }
        : { ...coord, y: ground(coord.x, coord.z), name: 'Map pin · ' + region(coord) }
    }
    return { ...cam, pick, route }
  }
}
