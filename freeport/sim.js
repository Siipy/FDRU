import { travelLift } from './funivia.js'
import { swimDeep } from './diving.js'
import { onDeck, deckHit, ship, inPort, deckAction, leaveShip } from './deck.js'
import { cycleLength } from './gait.js'
import {
  pi,
  dist,
  dice,
  mix,
  clamp,
  altitude,
  roadHeight,
  bridgeAt,
  ground,
  floor,
  clear,
  valid,
  inside,
  nearby,
  pt,
  X,
  Z,
  vehicles,
  vehDefs,
  spots,
  find,
  start,
  region,
  ward,
  locals,
} from './layout.js'
import { campaign, getStep, finale } from './story.js'
export const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const bearing = (a, b) => Math.atan2(a.x - b.x, a.z - b.z)
const fmt = (n) => String(Math.floor(n + 1e-7)).padStart(2, '0')
export const clock = (s) => {
  let m = Math.floor(s.hour * 60 + 1e-7) % 1440
  return fmt(m / 60) + ':' + fmt(m % 60)
}
const roadloop = (x, z, u, v, off = 1.9) => [
  [x + off, v - off],
  [x + off, z + off],
  [u - off, z + off],
  [u - off, v - off],
]
function route(coords) {
  const points = coords.map(([x, z]) => pt(x, z)),
    segments = points.slice(1).map((p, i) => dist(p, points[i])),
    length = segments.reduce((x, y) => x + y, 0)
  return {
    length,
    sample(d) {
      let k = 0
      d = clamp(d, 0, length)
      while (k < segments.length - 1 && d > segments[k]) d -= segments[k++]
      let a = points[k],
        b = points[k + 1]
      return { x: mix(a.x, b.x, d / segments[k]), z: mix(a.z, b.z, d / segments[k]), yaw: bearing(a, b) }
    },
  }
}
const loop = (a) => route([...a, a[0]])
export const lanes = [
  loop(roadloop(-152, -66, 18, 14)),
  loop(roadloop(-238, -158, -66, 14)),
  loop(roadloop(18, -66, 218, 14)),
  loop(roadloop(126, -260, 218, 90)),
  loop(roadloop(-238, -260, 18, -158)),
  loop(roadloop(-238, 14, -152, 90)),
  loop(roadloop(-66, -158, 126, 14)),
]
const walkRoutes = [
  [
    [-60, 28],
    [18, 28],
  ],
  [
    [-16, 95],
    [-16, 48],
  ],
  [
    [2, 23],
    [60, 23],
  ],
  [
    [-61, 7],
    [16, 7],
  ],
  [
    [-107, 21],
    [-67, 21],
  ],
  [
    [-62, -74],
    [14, -74],
  ],
]
for (let x of X)
  walkRoutes.push([
    [x - 5.35, -285],
    [x - 5.35, x < -80 || x > 80 ? 91 : 32],
  ])
for (let z of Z)
  walkRoutes.push([
    [-248, z - 5.34],
    [240, z - 5.34],
  ])
const paths = walkRoutes.map(route)
const tail = route([
  [143, -26],
  [149, -29],
  [182, -29],
  [185, -54],
  [208, -54],
])
const guards = [
  route([
    [176, -53],
    [202, -53],
  ]),
  route([
    [182, -23],
    [209, -23],
  ]),
  route([
    [183, -36],
    [183, -52],
  ]),
]
const returnPath = (r, d) => {
  let u = (d / r.length) % 2,
    p = r.sample((1 - Math.abs(u - 1)) * r.length)
  if (u > 1) p.yaw += pi
  return p
}
export function newGame() {
  let cars = structuredClone(vehicles),
    walkers = [],
    r = dice(172)
  lanes.forEach((l, j) => {
    for (let i = 0; i < 4; i++) {
      let at = (l.length * (i + 0.33)) / 4
      cars.push({ ...l.sample(at), route: j, at, model: (i + j) % 3, speed: 6 + j * 0.43 })
    }
  })
  paths.forEach((l, j) => {
    for (let i = 0; i < Math.max(2, Math.ceil(l.length / 38)); i++) {
      let at = l.length * r() * 2
      walkers.push({ ...returnPath(l, at), path: j, at, pace: 1.08 + r() * 0.55, wait: 0 })
    }
  })
  return {
    version: 1,
    player: { ...start, face: 0, phase: 0, pitch: 0.115, speed: 0, vy: 0, floor: 0, grounded: true },
    cars,
    walkers,
    ride: -1,
    cash: 85,
    gear: [],
    cards: [],
    stock: [0, 0, 0],
    coat: 0,
    choices: {},
    ch: 0,
    step: 0,
    clock: 0,
    hour: 9.2,
    day: 1,
    weather: 'Clear',
    wx: 250,
    progress: [],
    record: {},
    aboard: null,
    shipNotes: [],
    dive: null,
    lift: null,
    liftOffset: 0,
    salvage: [],
    lamps: [],
    vault: false,
    favours: {},
    album: [],
    jobs: 0,
    mission: null,
    job: null,
    route: null,
    waypoint: null,
    focus: true,
    lastJob: 0,
    tail: null,
    guards: [],
    wanted: 0,
    fails: 0,
    travel: 0,
    fish: 0,
  }
}
export const gear = [
  ['boots', 'Running shoes', 90, 'Sustain a faster sprint and jump further.'],
  ['motor', 'Porter tuning', 210, 'Increase the top speed and acceleration of all cars.'],
  ['fin', 'Marine propeller', 185, 'Faster skiffs and sharper steering.'],
  ['lens', 'Survey lens', 120, 'Locate lost photographs on the city chart.'],
  ['rod', 'Braided line', 75, 'Widen the fishing window and double the sale price.'],
  ['radio', 'Dispatch radio', 170, 'Call in parcel jobs and a car or boat from your journal.'],
  ['air', 'Twin tank', 155, 'Carry 160 seconds of air on each survey dive.'],
]
export const goods = ['Coffee', 'Olives', 'Saffron']
export function price(s, id, i) {
  let v = { bakery: [9, 23, 38], exchange: [18, 14, 61], garden: [24, 29, 26] }[id][i]
  return v + Math.round(Math.sin(s.day * 3.21 + i * 5.1 + Math.floor(s.hour / 4)) * 3)
}
export function current(s) {
  const a = getStep(s)
  if (!a) return null
  if (a.id === 'tail') return s.tail
  return find(a.id)
}
export function target(s) {
  return s.waypoint || s.job?.stops[s.job.index] || (s.focus && current(s)) || null
}
export const stop = (x, z, name) => ({ x, z, y: ground(x, z), name })
export function jobSpec(kind, s) {
  const h = (x, z) => stop(x, z, 'Checkpoint'),
    p = (id) => ({ ...find(id) })
  const contracts = ['bakery', 'home', 'garden', 'works', 'archive', 'bar', 'press', 'exchange']
  const end = contracts[(s.jobs * 5 + s.day * 3) % contracts.length]
  const cab = [
    [-148, 84],
    [-70, -258],
    [218, -151],
    [128, 77],
    [-234, -59],
  ][s.jobs % 5]
  return {
    race: [
      'Coast Road',
      105,
      175,
      'car',
      [
        h(-152, 38),
        h(-152, 14),
        h(-235, 14),
        h(-238, -66),
        h(-152, -66),
        h(-66, -66),
        h(-66, 14),
        h(-152, 14),
        h(-152, 81),
      ],
    ],
    sail: [
      'Outer circuit',
      115,
      220,
      'boat',
      [
        h(55, 86),
        h(78, 119),
        h(129, 142),
        h(49, 168),
        h(-68, 154),
        h(-100, 95),
        h(-40, 76),
        h(-31, 117),
        h(26, 114),
        h(54, 71),
      ],
    ],
    job: ['Fragile parcel', 135, 85, 'foot', [p(end)]],
    taxi: ['Island charter', 100, 130, 'boat', [h(-8, 119), h(-137, 152), h(-205, 133), h(-277, 98)]],
    cab: ['City fare', 125, 105, 'car', [stop(...cab, 'Drop the passenger')]],
    run: ['Laundry line', 34, 95, 'foot', [{ ...p('panel'), name: 'First roof' }, p('card9'), p('panel2')]],
    errand: ['Neighbourhood favour', 170, 65, 'foot', [p(end)]],
  }[kind]
}
export function beginJob(s, kind) {
  let [name, time, pay, mode, stops] = jobSpec(kind, s)
  if (s.favours.garage) pay += 30
  s.job = { kind, name, time, pay, mode, stops, index: 0, limit: time }
  s.waypoint = null
}
export function weather(s) {
  s.weather = s.ch === 8 ? 'Rain' : Math.floor(s.clock / 240) % 4 === 2 ? 'Rain' : 'Clear'
}
export function rest(s, hours) {
  s.hour += hours
  s.day += Math.floor(s.hour / 24)
  s.hour %= 24
  weather(s)
}
export function jump(s) {
  const p = s.player
  if (!s.aboard && !s.lift && s.ride < 0 && p.grounded && p.y >= 0) {
    p.vy = s.gear.includes('boots') ? 7.8 : 7.25
    p.grounded = false
    return true
  }
  return false
}
export function teleport(s, a, yaw = 0) {
  s.lift = null
  s.aboard = null
  s.dive = null
  let p = s.player
  s.ride = -1
  Object.assign(p, {
    x: a.x,
    z: a.z,
    y: a.y ?? ground(a.x, a.z),
    vy: 0,
    face: yaw,
    yaw,
    pitch: 0.15,
    grounded: true,
    speed: 0,
    gait: 0,
  })
  p.floor = p.y
}
export function nearbyCar(s) {
  if (s.aboard || s.dive || s.lift) return -1
  let n = -1,
    min = 5
  s.cars.forEach((v, i) => {
    let d = dist(v, s.player)
    if (
      d < min &&
      v.route == null &&
      (!v.boat || !bridgeAt(v.x, v.z) || s.player.y < -0.76) &&
      Math.abs(s.player.y - (v.boat ? -1 : roadHeight(v.x, v.z))) < 3.5
    ) {
      n = i
      min = d
    }
  })
  return n
}
export function useVehicle(s) {
  if (s.lift) return 'Press E to skip to the next station.'
  if (s.dive) return 'Surface with Q before boarding.'
  if (s.aboard) {
    if (deckAction(s)?.id === 'exit') {
      leaveShip(s)
      return s.ride >= 0 ? 'Back aboard your skiff' : 'Back in the water'
    }
    return 'Use the blue ladder at the stern or open the ship’s papers in J.'
  }
  let p = s.player
  if (s.ride !== -1) {
    let v = s.cars[s.ride],
      best = null
    for (let len of [1.78, 2.58, 3.6])
      for (let i = 0; i < 10; i++) {
        let ang = v.yaw + pi / 2 + (i * pi) / 5,
          x = v.x + len * Math.sin(ang),
          z = v.z + len * Math.cos(ang),
          y = v.boat && bridgeAt(x, z) ? -2 : ground(x, z)
        if (
          !(inPort(s) && deckHit(x, y + 1, z, 0.35)) &&
          valid({ x, z, y }) &&
          (!best || (best.y < 0 && y >= 0))
        )
          best = { x, z, y }
      }
    if (!best) return 'Move away from the wall to get out.'
    v.speed = 0
    teleport(s, best, p.yaw)
    return best.y < 0 ? 'Swim to a quay to climb out.' : 'On foot'
  }
  let i = nearbyCar(s)
  if (i < 0) return 'Move closer to a parked car or skiff.'
  let v = s.cars[i]
  s.ride = i
  p.yaw = p.face = v.yaw
  p.pitch = 0.24
  v.speed = 0
  sync(s)
  return vehDefs[v.model][0] + '  ·  W accelerate   S reverse   Space brake'
}
function sync(s) {
  const v = s.cars[s.ride],
    p = s.player
  Object.assign(p, {
    x: v.x,
    z: v.z,
    y: v.boat ? -1.35 : roadHeight(v.x, v.z),
    speed: Math.abs(v.speed),
    face: v.yaw,
    grounded: true,
  })
}
export function moveCar(s, input, dt, events) {
  let v = s.cars[s.ride],
    p = s.player,
    [, max, acc, turn] = vehDefs[v.model],
    throttle = +!!input.KeyW - !!input.KeyS
  if (s.gear.includes(v.boat ? 'fin' : 'motor')) {
    max *= 1.28
    acc *= 1.36
    turn *= 1.06
  }
  let dir = Math.sign(v.speed),
    steer = +!!input.KeyA - !!input.KeyD
  if (input.Space || !throttle)
    v.speed = dir * Math.max(0, Math.abs(v.speed) - dt * (input.Space ? 25 : 2.85))
  else v.speed = clamp(v.speed + dt * throttle * (dir === -throttle ? 18 : acc), -max * 0.41, max)
  let a = turn * (1 - Math.min(1, Math.abs(v.speed) / max) * 0.48) * steer * dt * (v.speed < -0.2 ? -1 : 1)
  v.yaw += a
  p.yaw += a
  if (!input.free) p.yaw += delta(v.yaw, p.yaw) * dt * 3.6
  const d = v.speed * dt,
    trial = pt(v.x - Math.sin(v.yaw) * d, v.z - Math.cos(v.yaw) * d)
  if (
    !(v.boat && arrived(s) && Math.abs(trial.x + 63) < 15.5 && Math.abs(trial.z - 150) < 5.1) &&
    valid(trial, v.boat ? 'boat' : 'car') &&
    !s.cars.some(
      (c) => c !== v && !!c.boat === !!v.boat && dist(c, trial) < 2.65 && dist(c, v) > dist(c, trial),
    )
  ) {
    Object.assign(v, trial)
  } else {
    if (Math.abs(v.speed) > 4) events.push({ type: 'bump' })
    v.speed *= -0.1
  }
  sync(s)
}
function walk(s, input, dt, events) {
  let p = s.player,
    x = +!!input.KeyD - !!input.KeyA,
    z = +!!input.KeyS - !!input.KeyW,
    swim = p.y < -0.82
  let angle = p.yaw + Math.atan2(-x, -z)
  let desired =
    x || z
      ? swim
        ? 3.55
        : input.ShiftLeft || input.ShiftRight
          ? s.gear.includes('boots')
            ? 9.2
            : 7.3
          : input.KeyC
            ? 1.7
            : 3.75
      : 0
  p.speed = mix(p.speed, desired, Math.min(1, dt * (desired ? 13 : 21)))
  if (desired) p.face += delta(angle, p.face) * Math.min(1, dt * 16)
  else angle = p.face
  let d = dt * p.speed
  function shift(x, z) {
    if (s.aboard) {
      onDeck(p, x, z)
      return
    }
    if (swim && inPort(s) && deckHit(x, p.y + 1, z, 0.29) && dist(ship, p) <= dist(ship, { x, z })) return
    let y = swim && bridgeAt(x, z) ? -2 : ground(x, z),
      top = Math.max(y, p.y)
    if (!valid({ x, z, y: top })) return
    for (let c of s.cars) {
      if (
        c.boat ||
        c.route != null ||
        top < -0.76 ||
        top > roadHeight(c.x, c.z) + 1.25 ||
        dist(c, { x, z }) > 2.75
      )
        continue
      let dx = x - c.x,
        dz = z - c.z,
        h = Math.sin(c.yaw),
        w = Math.cos(c.yaw)
      if (
        Math.abs(dx * w - dz * h) < 1.12 &&
        Math.abs(dx * h + dz * w) < 2.09 &&
        Math.hypot(dx, dz) < dist(p, c)
      )
        return
    }
    p.x = x
    p.z = z
    if (p.y < 0 && y >= 0) {
      p.y = y
      p.vy = 0
      p.grounded = true
      events.push({ type: 'climb' })
    }
  }
  const startX = p.x,
    startZ = p.z
  shift(p.x - d * Math.sin(angle), p.z)
  shift(p.x, p.z - d * Math.cos(angle))
  let f = s.aboard ? p.floor : floor(p.x, p.z, p.y)
  p.vy -= 18.9 * dt
  p.y += p.vy * dt
  if (p.y <= f || (p.grounded && p.y - f < 0.46)) {
    if (!p.grounded && p.vy < -6) events.push({ type: f < 0 ? 'splash' : 'land' })
    p.y = f
    p.vy = 0
    p.grounded = true
  } else p.grounded = false
  p.floor = f
  const travelled = Math.hypot(p.x - startX, p.z - startZ)
  p.gait = mix(p.gait ?? p.speed, travelled / Math.max(dt, 0.00001), Math.min(1, dt * 26))
  p.phase += swim ? dt * 4.5 : (travelled * 2 * pi) / cycleLength(p.speed)
}
export function patrol(s) {
  s.guards = guards.map((a, i) => ({
    ...returnPath(a, s.clock * (2.2 + i * 0.3) + i * 14),
    y: 0,
    r: i === 2 ? 4.3 : 5.4,
  }))
}
export function fail(s, msg) {
  let m = s.mission
  if (!m) return
  s.step = m.reset
  s.progress = s.progress.filter(([c, i]) => c !== s.ch || i < m.reset)
  s.tail = null
  s.mission = null
  s.guards = []
  s.wanted = 0
  s.focus = true
  s.waypoint = null
  s.fails++
  return { type: 'fail', text: msg }
}
export function advance(s, choice) {
  let a = getStep(s),
    ch = campaign[s.ch]
  if (!a) return
  if (a.choice) s.choices[a.choice] = choice
  if (a.timer) s.mission = { timer: a.timer, reset: a.reset }
  if (a.startTail) {
    s.mission = { tail: true, reset: 1, at: 0 }
    s.tail = { ...tail.sample(0), y: 0, id: 'tail', name: 'Courier' }
  }
  if (a.sneak) {
    s.mission = { sneak: true, reset: 1 }
    patrol(s)
  }
  if (a.action === 'tail') {
    s.mission = null
    s.tail = null
    s.wanted = 0
  }
  if (s.ch === 7 && s.step === 3) {
    s.mission = null
    s.guards = []
    s.wanted = 0
  }
  s.progress.push([s.ch, s.step])
  s.step++
  s.focus = true
  s.waypoint = null
  if (s.step === ch.steps.length) {
    s.cash += ch.pay
    s.ch++
    s.step = 0
    s.mission = null
    weather(s)
    if (s.ch === campaign.length) return { type: 'ending', text: finale(s) }
    return { type: 'chapter', text: ch.name + '   ·   +€' + ch.pay }
  }
  return { type: 'advance', text: getStep(s).goal }
}
export function eligible(s, a = getStep(s)) {
  if (!a || s.aboard || s.dive || s.lift) return false
  let p = s.player,
    q = current(s),
    d = dist(p, q),
    v = s.cars[s.ride]
  if (a.action === 'tail') return s.mission.at >= tail.length && d < 4
  if (a.action === 'boat') return !!v?.boat && d < 8
  if (a.action === 'photo') {
    let diff = Math.abs(delta(bearing(p, q), p.yaw))
    return (
      !v &&
      d > 6 &&
      d < 38 &&
      diff < 0.23 &&
      Math.abs(p.pitch - Math.atan2(p.y + 1.41 - (q.y + (a.height || 1.2)), d)) < 0.33
    )
  }
  return (
    !v && d < (ground(q.x, q.z) < 0 ? 4.2 : 3.1) && Math.abs(p.y - q.y) < (ground(q.x, q.z) < 0 ? 3 : 2.26)
  )
}
export function stepSim(s, input, dt, events = []) {
  let p = s.player,
    before = pt(p.x, p.z)
  s.clock += dt
  rest(s, dt / 72)
  if (s.lift) travelLift(s, dt, events)
  else if (s.dive) swimDeep(s, input, dt, events)
  else if (s.ride >= 0) moveCar(s, input, dt, events)
  else walk(s, input, dt, events)
  s.travel += dist(before, p)
  for (let c of s.cars)
    if (c.route != null) {
      let a = lanes[c.route],
        next = (c.at + c.speed * dt) % a.length,
        v = a.sample(next)
      if (!s.lift && p.y > -0.76 && dist(v, p) < 4.3 && dist(c, p) > dist(v, p)) {
        if (!c.honk) {
          c.honk = true
          events.push({ type: 'horn' })
        }
        continue
      }
      c.honk = false
      Object.assign(c, v, { at: next })
    }
  for (let w of s.walkers) {
    const a = paths[w.path],
      d = dist(p, w)
    if (!s.lift && p.y > -0.76 && (d < 1.65 || (s.ride >= 0 && d < 5))) w.wait = 1.3
    if (w.wait > 0) {
      w.wait -= dt
      w.face = bearing(w, p)
      continue
    }
    w.at = (w.at + dt * w.pace) % (a.length * 2)
    const q = returnPath(a, w.at)
    Object.assign(w, q, { face: q.yaw })
  }
  if (!s.lift && s.waypoint && dist(s.waypoint, p) < 3) {
    s.waypoint = null
    events.push({ type: 'info', text: 'Waypoint reached' })
  }
  let m = s.mission
  if (m?.timer != null && (m.timer -= dt) <= 0)
    events.push(fail(s, 'Time ran out. Restart the timed section at the marked point.'))
  if (m?.tail) {
    m.at = Math.min(tail.length, m.at + dt * 2.12)
    Object.assign(s.tail, tail.sample(m.at))
    let d = dist(p, s.tail)
    s.wanted = clamp(
      s.wanted + dt * ((d < 5 && m.at < tail.length) || d > 30 || s.ride >= 0 ? 0.49 : -0.66),
      0,
      1,
    )
    if (s.wanted >= 1) events.push(fail(s, d > 30 ? 'You lost the courier.' : 'The courier spotted you.'))
  }
  if (m?.sneak) {
    patrol(s)
    let seen = s.guards.some((g) => dist(g, p) < g.r)
    s.wanted = clamp(s.wanted + dt * (seen ? 0.83 : -0.54), 0, 1)
    if (s.wanted >= 1)
      events.push(fail(s, 'A patrol caught you in the records yard. Your badge is waiting at the gate.'))
  }
  if (s.job) {
    let j = s.job,
      mode = s.ride < 0 ? 'foot' : s.cars[s.ride].boat ? 'boat' : 'car',
      q = j.stops[j.index]
    if ((j.time -= dt) <= 0) {
      s.job = null
      events.push({ type: 'info', text: 'Job expired · Return for another shift' })
    } else if (
      !s.aboard &&
      !s.dive &&
      !s.lift &&
      mode === j.mode &&
      dist(q, p) < (mode === 'foot' ? 3 : 8) &&
      Math.abs(p.y - q.y) < 3
    ) {
      if (++j.index === j.stops.length) {
        s.cash += j.pay
        s.jobs++
        let t = j.limit - j.time
        s.record[j.kind] = Math.min(t, s.record[j.kind] || Infinity)
        s.job = null
        events.push({ type: 'chapter', text: j.name + ' · ' + t.toFixed(1) + 's   +€' + j.pay })
      } else events.push({ type: 'advance', text: 'Checkpoint ' + j.index + ' / ' + j.stops.length })
    }
  }
  return events
}

export const arrived = inPort
