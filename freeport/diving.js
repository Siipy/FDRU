// Underwater movement uses the same harbour coordinates as navigation above
// water. No resets between sites. The depth profile also generates the sand.
import { clamp, dist, moored, bridgeAt, vaultAt, lands, islands, inside } from './layout.js'
import { inPort, ship } from './deck.js'
export const waterLine = -1.35
export function bottom(x, z) {
  const c = Math.sin(x * 0.079 + z * 0.11) + 0.42 * Math.sin(z * 0.19 - x * 0.04)
  const ripple = 0.18 * Math.cos(x * 0.25 - z * 0.43) + 0.226 * Math.cos(x * 0.13 + z * 0.32)
  const open = clamp((z - 45) / 146, 0, 1)
  return -9.29 - 7.41 * open + c + ripple + 2.14 * Math.sin(0.021 * z + 0.028 * x) * open
}
const sites = [
  [
    'jetty',
    -39,
    92,
    'Lost jetty',
    'Copper fare token',
    'A token worth one night crossing. The back carries a little fish stamped by the divers who used the old landing. Pia remembers that fish on her father’s lamp.',
  ],
  [
    'lock',
    -112,
    -118,
    'Salt lock',
    'Sluice wheel',
    'A ceramic handle with notches in the glaze. It broke off the wheel that kept the salt boats level while the canal was being cut.',
  ],
  [
    'abbey',
    -145,
    177,
    'Drowned cloister',
    'Porcelain swallow',
    'A glazed swallow from the roof of a hospice. Before the waters rose, the sisters sent birds like this to families calling at the port.',
  ],
  [
    'amphora',
    23,
    215,
    'Luna reef',
    'Sealed amphora',
    'The stopper is still in place. A mark in the clay identifies the olive groves behind the present-day Hill Market.',
  ],
  [
    'cable',
    161,
    185,
    'Cable grounds',
    'Diver’s lamp',
    'A lead lamp with a number scratched around its lens. Pia recognises her father’s initials underneath the salt.',
  ],
  [
    'wreck',
    106,
    272,
    'Glass freighter',
    'Glass compass',
    'Suspended inside the compass is a paper boat folded from a timetable. Boatmen kept the old bus tickets to give to their children.',
  ],
  [
    'garden',
    -253,
    209,
    'Red garden',
    'Coral brooch',
    'In a garden of living red fans lies an imitation made from wire. A badge for the underwater survey, hand-made and worn smooth by the sea.',
  ],
]
export const survey = sites.map(([id, x, z, name, item, story], i) => ({
  id: 'dive-' + id,
  x,
  z,
  y: waterLine,
  kind: 'survey',
  name,
  item,
  story,
  site: id,
  index: i,
  bed: bottom(x, z),
  reward: [60, 95, 105, 105, 145, 175, 125][i],
}))
export const found = (s, o) => s.salvage.includes(o.id) || !!s.dive?.bag.includes(o.id)
export function wetPoint(x, z, margin = 0.88) {
  if (x < -349 + margin || x > 349 - margin || z < -393 + margin || z > 317 - margin) return false
  for (const l of lands) {
    if (l.w === 14 || l.d === 14) continue
    if (inside(l, x, z, margin)) return false
  }
  if (z > 191) for (const a of islands) if (Math.hypot(x - a.x, z - a.z) < a.r + margin + 1.31) return false
  return true
}
// Solids share the coordinates of the timbers, ironwork and arches in reef.js.
// A lintel has a lower face so a diver can pass both under it and over it.
export const obstructions = []
const pile = (o, x, z, r, top) => obstructions.push({ x: o.x + x, z: o.z + z, r, top, base: -Infinity })
const timber = (o, x, z, w, d, base, top) =>
  obstructions.push({ x: o.x + x, z: o.z + z, w, d, top: o.bed + top, base: o.bed + base })
for (const o of survey) {
  if (o.site === 'abbey') {
    for (const j of [-1, 1]) for (const i of [-1, 1]) pile(o, i * 3.3, j * 3.06, 0.56, o.bed + 4.15)
    for (const s of [-1, 1])
      for (const side of [0, 1]) {
        const r = side ? 2.886 : 3.147
        for (let j = -5; j <= 5; j++) {
          const x = (j * r) / 5
          const curve = r * 0.63 * Math.sqrt(1 - Math.min(1, (x / r) ** 2))
          timber(
            o,
            side ? s * 3.3 : x,
            side ? x : s * 3.06,
            side ? 0.74 : r * 0.22,
            side ? r * 0.22 : 0.74,
            4.02 + curve,
            4.91 + curve,
          )
        }
      }
  }
  if (o.site === 'jetty') {
    for (const x of [-3.47, 3.47]) {
      for (let j = 0; j < 3; j++) {
        const z = 1.33 - j * 3.28
        pile(o, x, z, 0.283, bottom(o.x + x, o.z + z) + 4.7 - j * 0.514)
      }
      for (let j = 0; j < 6; j++)
        timber(o, x, 0.78 - j * 1.09, 0.26, 1.13, 3.58 - j * 0.172, 3.97 - j * 0.172)
    }
    timber(o, 0, -4.287, 7.51, 1.733, 2.988, 3.497)
  }
  if (o.site === 'wreck') {
    for (const s of [-1, 1]) {
      timber(o, 2.953 * s, 0, 0.601, 11.49, -Infinity, 2.083)
      for (let j = 0; j <= 6; j++) pile(o, s * (3 - j * 0.471), -5.77 - j * 0.448, 0.357, o.bed + 2.41)
    }
    pile(o, 0.116, -8.381, 0.22, o.bed + 2.92)
  }
  if (o.site === 'lock') {
    for (const x of [-3.041, 3.041]) pile(o, x, -1.891, 0.824, bottom(o.x + x, o.z - 1.891) + 3.08)
    timber(o, 0.12, -2.28, 5.62, 0.36, -Infinity, 1.69)
  }
  if (o.site === 'cable') pile(o, -2.65, -1.33, 1.354, bottom(o.x - 2.65, o.z - 1.33) + 3.08)
}
function overlaps(a, x, z, r) {
  const u = x - a.x,
    v = z - a.z
  return a.r ? u * u + v * v < (a.r + r) ** 2 : Math.abs(u) < a.w * 0.5 + r && Math.abs(v) < a.d * 0.5 + r
}
function keel(s, x, z, r) {
  if (inPort(s) && Math.abs(x - ship.x) < 15.44 + r && Math.abs(z - ship.z) < 4.1 + r) return -3.494
  if (moored(x, z, r)) return -2.404
  return Infinity
}
export function inWater(s, x, y, z, r = 0.52) {
  if (!wetPoint(x, z, r) || vaultAt(x, z, 0.12) < -0.09 || y + r > keel(s, x, z, r)) return false
  if (y < bottom(x, z) + r) return false
  for (const a of obstructions) if (y < a.top + r && y > a.base - r && overlaps(a, x, z, r)) return false
  return true
}
function limits(s, x, y, z, r = 0.52) {
  let low = bottom(x, z) + 1.067,
    high = keel(s, x, z, r) - r
  for (const a of obstructions)
    if (overlaps(a, x, z, r)) {
      if (y < a.base) high = Math.min(high, a.base - r)
      else low = Math.max(low, a.top + r)
    }
  return { low, high }
}
// Pick a clear vertical route before an automatic ascent. Testing the
// horizontal swim too prevents a rescue from moving through stone columns.
function openShaft(s, p) {
  const { x, y, z } = p
  if (limits(s, x, y, z).high >= -2.31) return null
  for (let i = 1; i <= 22; i++)
    for (let j = 0; j < 24; j++) {
      const phi = (j * Math.PI) / 12
      const dx = 0.3 * Math.sin(phi),
        dz = 0.3 * Math.cos(phi)
      const u = x + i * dx,
        v = z + i * dz
      if (limits(s, u, y, v).high < -2.31) continue
      let safe = true
      for (let k = 1; k <= i && safe; k++) safe = inWater(s, x + dx * k, y, z + dz * k, 0.48)
      if (safe) return { x: u, z: v }
    }
  // A legacy save may have been inside a structure which did not yet exist.
  return null
}
export function diveEntry(s) {
  if (s.aboard) return 'Use the port ladder to reach the water.'
  const p = s.player,
    v = s.cars[s.ride]
  if ((v && !v.boat) || (!v && (p.y > -1.93 || !p.grounded))) return 'Swim out or stop a skiff to dive.'
  if (v && Math.abs(v.speed) > 1.616) return 'Brake the skiff before diving.'
  if (s.mission?.tail || s.mission?.sneak) return 'Finish the pursuit or leave the patrol zone first.'
  if (bridgeAt(p.x, p.z, 1) || keel(s, p.x, p.z, 0.75) < 0 || !inWater(s, p.x, -3.51, p.z, 0.55))
    return 'Move clear of the quay, bridge or boats to dive.'
  return ''
}
export function changeDepth(s) {
  if (s.dive) {
    s.dive.rising = true
    return 'Returning to the surface'
  }
  const why = diveEntry(s)
  if (why) return why
  const p = s.player,
    v = s.cars[s.ride]
  const air = s.gear.includes('air') ? 160 : 89
  s.dive = {
    air,
    capacity: air,
    entry: { x: p.x, z: p.z, ride: s.ride },
    bag: [],
    rising: false,
    emergency: false,
    stroke: 0,
    pulse: 0,
    echo: null,
    age: 0,
    torch: true,
  }
  if (v) v.speed = 0
  s.ride = -1
  Object.assign(p, {
    speed: 0,
    gait: 0,
    y: -3.51,
    floor: bottom(p.x, p.z),
    vy: -1.82,
    pitch: 0.312,
    face: p.yaw,
    grounded: false,
  })
  return 'Dive · R sends sonar. Space rises and C descends.'
}
export function nearSite(s, limit = Infinity) {
  let best = null
  for (const a of survey) {
    const d = dist(s.player, a)
    if (!found(s, a) && d < limit) {
      best = a
      limit = d
    }
  }
  return best
}
export function sonar(s) {
  const d = s.dive
  if (!d || d.rising) return ''
  if (d.pulse > 0.02) return 'Charging sonar · ' + Math.ceil(d.pulse) + ' s'
  d.pulse = 6
  const aim = survey.find((a) => a.id === s.waypoint?.id && !found(s, a)) ?? nearSite(s)
  d.echo = { x: s.player.x, z: s.player.z, y: s.player.y, site: aim?.id || null }
  if (!aim) return 'All seven sites surveyed'
  return aim.name + ' · ' + Math.round(dist(s.player, aim)) + ' m'
}
export function canTake(s) {
  if (!s.dive || s.dive.rising) return null
  const a = nearSite(s, 2.39)
  return a && Math.abs(s.player.y - a.bed - 0.91) < 1.775 ? a : null
}
export function takeFind(s) {
  const a = canTake(s)
  if (!a) return null
  s.dive.bag.push(a.id)
  return a
}
export function rise(s, events) {
  const p = s.player,
    d = s.dive
  let reward = 0
  if (!d.emergency) {
    for (const id of d.bag) {
      if (s.salvage.includes(id)) continue
      const relic = survey.find((a) => a.id === id)
      if (!relic) continue
      s.salvage.push(id)
      reward += relic.reward
    }
  }
  const complete = !!reward && s.salvage.length === survey.length
  if (complete) reward += 380
  s.cash += reward
  const entry = d.entry,
    boat = s.cars[entry.ride]
  const auto = boat?.boat && dist(boat, p) < 5
  if (auto) {
    s.ride = entry.ride
    p.x = boat.x
    p.z = boat.z
    p.yaw = p.face = boat.yaw
    p.y = -1.35
  } else {
    p.y = -2
    if (bridgeAt(p.x, p.z) && vaultAt(p.x, p.z) < -0.09) {
      // Stay below the bridge and outside the stonework at either spring.
      const b = bridgeAt(p.x, p.z),
        u = b.vertical ? 'z' : 'x'
      p[u] = b[u] + clamp(p[u] - b[u], -b.half * 0.52, b.half * 0.52)
    }
  }
  Object.assign(p, { floor: -2, speed: 0, gait: 0, vy: 0, grounded: true, pitch: 0.194 })
  s.dive = null
  events.push({
    type: reward ? 'recovered' : 'splash',
    text: d.emergency
      ? 'Air reserve used · Unsecured finds stayed below. Try the site again.'
      : reward
        ? (complete
            ? 'Survey complete · Pia’s bonus included'
            : 'Finds catalogued · ' + s.salvage.length + ' / ' + survey.length) +
          ' · +€' +
          reward
        : auto
          ? 'Back in the skiff'
          : 'At the surface · F boards a nearby skiff',
    items: reward ? d.bag : [],
    complete,
  })
}
export function swimDeep(s, input, dt, events) {
  const d = s.dive,
    p = s.player
  d.age += dt
  d.pulse = Math.max(0, d.pulse - dt)
  const fin = !!(input.ShiftLeft || input.ShiftRight)
  const u = +!!input.KeyD - !!input.KeyA,
    v = +!!input.KeyW - !!input.KeyS
  const vertical = +!!input.Space - !!input.KeyC
  const move = Math.min(1, Math.hypot(u, v))
  const velocity = d.rising ? 0 : (fin ? 5.6 : 3.076) * move
  p.speed += (velocity - p.speed) * (1 - Math.exp(-dt * 4.8))
  const yaw = p.yaw - Math.atan2(u, v)
  if (move && !d.rising) {
    p.face += Math.atan2(Math.sin(yaw - p.face), Math.cos(yaw - p.face)) * (1 - Math.exp(-dt * 5.88))
  }
  d.stroke += dt * (1.427 + p.speed * 1.41)
  if (d.rising && d.path === undefined) d.path = openShaft(s, p)
  if (d.path) {
    const ahead = dist(d.path, p),
      step = Math.min(1, (dt * 3.37) / Math.max(0.001, ahead))
    if (ahead < 0.091) {
      p.x = d.path.x
      p.z = d.path.z
      d.path = null
    } else {
      p.face = Math.atan2(p.x - d.path.x, p.z - d.path.z)
      p.x += (d.path.x - p.x) * step
      p.z += (d.path.z - p.z) * step
    }
    p.vy = 0
    return
  }
  const climb = vertical ? vertical * 3.117 : -Math.sin(p.pitch) * v * p.speed
  p.vy += ((d.rising ? 4.8 : clamp(climb, -3.76, 3.76)) - p.vy) * (1 - Math.exp(-dt * 7.1))
  const velocityPlanar = dt * p.speed * (v ? Math.cos(p.pitch) : 1)
  const dx = -Math.sin(p.face) * velocityPlanar,
    dz = -Math.cos(p.face) * velocityPlanar
  if (!d.rising) {
    if (inWater(s, p.x + dx, p.y, p.z)) p.x += dx
    if (inWater(s, p.x, p.y, p.z + dz)) p.z += dz
  }
  const { low, high } = limits(s, p.x, p.y, p.z)
  p.floor = low - 1.067
  const ceiling = d.rising ? Infinity : Math.min(-2.761, high)
  const base = Math.min(low, ceiling)
  p.y = clamp(p.y + dt * p.vy, base, ceiling)
  if ((p.y <= base && p.vy < 0) || (p.y >= ceiling && p.vy > 0)) p.vy = 0
  if (!d.rising) {
    const old = d.air
    d.air = Math.max(0, d.air - dt * (1 + (fin && move ? 0.85 : 0)))
    if (old > 19 && d.air <= 19)
      events.push({ type: 'air', text: '19 seconds of air · Q to secure your finds' })
    if (d.air <= 0) {
      d.emergency = d.rising = true
      events.push({ type: 'air', text: 'Reserve active · Rising now' })
    }
    if (d.age > 0.83 && p.y >= -2.765 && vertical > 0) d.rising = true
  }
  if (d.rising && p.y >= -2.316) rise(s, events)
}
