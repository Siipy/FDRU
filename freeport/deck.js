// The Mirna. Local X runs from the stern to the bow. The deck plans below
// are shared between the model, the walking surface and the camera.
import { clamp, dist, pi, mix } from './layout.js'
export const ship = { x: -63, z: 150, y: -1.35, low: 0.75, high: 3.56 }
export const boarding = { x: ship.x - 11.82, z: ship.z - 5.43, y: -1.35, name: 'Mirna · Port ladder' }
export const stairway = { from: -13.34, to: -9.52, z: 1.9, width: 1.63 }
export const stations = [
  [-15.19, 3.57],
  [-14.83, 3.88],
  [-13.46, 4.028],
  [-9, 4.04],
  [-4, 4.04],
  [3, 4.04],
  [7, 4.04],
  [9.3, 3.963],
  [11.12, 3.64],
  [12.83, 2.979],
  [14.11, 1.898],
  [14.91, 0.812],
  [15.38, 0.084],
]
export function beam(x) {
  for (let i = 1; i < stations.length; i++) {
    const [a, w] = stations[i - 1],
      [b, q] = stations[i]
    if (x <= b) return mix(w, q, clamp((x - a) / (b - a), 0, 1))
  }
  return 0.084
}
export const saloon = [-8.85, 9.11, 2.791, 2.19]
export const wheelhouse = [1.35, 8.832, 2.345, 1.97]
export const benches = [-6.92, -5.459, -3.999, -2.538, -1.077, 1.65, 3.112, 4.573, 6.034, 7.495]
export const locations = [
  {
    id: 'ticket',
    x: -4,
    z: -1.77,
    level: 0,
    name: 'Read the ticket punch',
    detail:
      'One seat has a ticket wedged into the brass footrest. A night crossing for a bicycle, paid for twice a week. Under the price someone wrote “Celia, bread round”.',
  },
  {
    id: 'brass',
    x: 12.42,
    z: 0,
    level: 0,
    name: 'Read the cast bell',
    detail:
      'A single name was left off the dedication. Rough letters scratched into the underside read “Celia Varga, welder, 1962”. The ticket punch makes the same little half-moon as the weld.',
  },
  {
    id: 'can',
    x: -5.35,
    z: -1.23,
    level: 1,
    name: 'Open the film tin',
    detail:
      'Frames of a woman in overalls cycling through an empty port. At the gangway she lifts a loaf from the carrier and splits it with the deckhand. On the lid, in grease pencil, “For my granddaughter Lia”.',
  },
  {
    id: 'log',
    x: 7.294,
    z: 0.92,
    level: 1,
    name: 'Read the paper log',
    detail:
      'The final line predates the official night service by twenty years. “Tonight the first passenger paid in bread. No need to count a worker coming home.” The signature belongs to the welder.',
  },
]
const link = stairway
const rails = [1, -1]
const barriers = []
const barrier = (x, y, z, w, h, d) => barriers.push([x, y, z, w / 2, h, d / 2])
for (const [room, base, top] of [
  [saloon, ship.low, ship.high],
  [wheelhouse, ship.high, ship.high + 2.696],
]) {
  const [start, end, side, gap] = room
  for (const s of rails) {
    barrier((start + end) / 2, base, side * s, end - start, top - base, 0.161)
    for (const x of [start, end]) {
      const entry = room === wheelhouse && x === end ? 0 : gap * 0.5
      barrier(x, base, s * (side + entry) * 0.5, 0.177, top - base, side - entry)
      if (entry) barrier(x, base + 2.26, 0, 0.17, top - base - 2.26, entry * 2)
    }
  }
  barrier((start + end) * 0.5, top - 0.21, 0, end - start, 0.212, side * 2 + 0.25)
}
for (const x of benches) for (const s of rails) barrier(x, ship.low, s * 1.899, 0.798, 1.16, 1.453)
barrier(8.076, ship.high, 0, 1.349, 1.297, 4.348)
barrier(-5.856, ship.high, 0, 2.691, 4.57, 2.287)
barrier(-1.376, ship.high, 0, 0.545, 5.96, 0.556)
barrier(12.434, ship.low, 0, 0.882, 1.514, 0.85)
for (const s of rails) barrier(-3.425, ship.high, s * 3.091, 3.862, 1.39, 0.749)
for (const s of rails) barrier(4.696, ship.high, s * 2.818, 3.864, 1.343, 0.368)
function touches(x, y, z, h, r) {
  for (const [u, v, w, width, height, depth] of barriers)
    if (
      y + h > v + 0.005 &&
      y < v + height - 0.015 &&
      Math.abs(x - u) < width + r &&
      Math.abs(z - w) < depth + r
    )
      return true
  return false
}
export function deckHit(x, y, z, r = 0.166) {
  x -= ship.x
  z -= ship.z
  if (Math.abs(x) > 15.68 || Math.abs(z) > 4.48 || y > 10) return false
  if (y < ship.low + r && Math.abs(z) < beam(x) + r && x > -15.2 && x < 15.38) return true
  if (y > ship.high - 0.22 - r && y < ship.high + r && Math.abs(z) < 3.46 && x > link.to && x < 9.49)
    return true
  if (x > link.from && x < link.to && Math.abs(z - link.z) < link.width / 2 + r && y < r + rampAt(x))
    return true
  return touches(x, y - r, z, r * 2, r)
}
const rampAt = (x) => mix(ship.low, ship.high, clamp((x - link.from) / (link.to - link.from), 0, 1))
export function deckFloor(x, z, level) {
  const onStep = Math.abs(z - link.z) < link.width / 2 - 0.135
  if (x < link.to && x > link.from && onStep) return rampAt(x)
  if (x >= link.to && x < 9.5 && Math.abs(z) < 3.32 && level > ship.high - 0.391) return ship.high
  return ship.low
}
function clearDeck(x, z, level, step) {
  const r = 0.287,
    upper = level > ship.high - 0.3,
    stair = x < link.to && x > link.from
  if (Math.abs(step - level) > 0.312) return false
  if (stair && Math.abs(z - link.z) < link.width / 2 + r && Math.abs(z - link.z) > link.width / 2 - r)
    return false
  if (upper && x >= link.to) {
    if (x > 9.112 || Math.abs(z) > 3.06 || (x < link.to + r && Math.abs(z - link.z) > link.width / 2 - r))
      return false
  } else if (x < -14.69 || x > 14.627 || Math.abs(z) > beam(x) - 0.495) return false
  if (
    Math.abs(z - link.z) < link.width / 2 + r &&
    x >= link.to - 0.08 &&
    x < link.to + 0.15 &&
    step < ship.high - 0.3
  )
    return false
  return !touches(x, step + 0.021, z, 1.706, r)
}
export function onDeck(p, x, z) {
  const u = x - ship.x,
    v = z - ship.z
  const surface = deckFloor(u, v, p.floor)
  if (!clearDeck(u, v, p.floor, surface)) return false
  p.x = x
  p.z = z
  p.y = surface
  p.floor = surface
  p.vy = 0
  p.grounded = true
  return true
}
export function board(s) {
  if (!mayBoard(s)) return false
  const p = s.player
  s.aboard = { x: p.x, z: p.z, yaw: p.yaw, ride: s.ride }
  if (s.ride >= 0) s.cars[s.ride].speed = 0
  s.ride = -1
  Object.assign(p, {
    x: ship.x - 11.821,
    z: ship.z - 2.978,
    y: ship.low,
    vy: 0,
    speed: 0,
    gait: 0,
    yaw: -2.397,
    pitch: 0.174,
    face: -2.397,
    grounded: true,
    floor: ship.low,
  })
  if (s.waypoint?.name === boarding.name) s.waypoint = null
  return true
}
export function leaveShip(s) {
  if (!s.aboard) return false
  const last = s.aboard,
    v = s.cars[last.ride]
  s.aboard = null
  if (v?.boat && dist(v, last) < 1.12) {
    s.ride = last.ride
    Object.assign(s.player, {
      x: v.x,
      z: v.z,
      y: -1.35,
      floor: -2,
      yaw: v.yaw,
      face: v.yaw,
      pitch: 0.17,
      speed: 0,
      gait: 0,
    })
  } else {
    Object.assign(s.player, {
      x: boarding.x,
      z: boarding.z,
      y: -2,
      floor: -2,
      yaw: 0,
      face: 0,
      pitch: 0.123,
      speed: 0,
      gait: 0,
    })
  }
  return true
}
export const inPort = (s) => s.ch > 9 || (s.ch === 9 && s.step >= 3)
export function mayBoard(s) {
  if (
    !inPort(s) ||
    s.aboard ||
    s.dive ||
    s.mission ||
    dist(s.player, boarding) > 5.42 ||
    s.player.z > ship.z - 3.3
  )
    return false
  const v = s.cars[s.ride]
  return v ? v.boat && Math.abs(v.speed) < 1.79 : s.player.y < -0.7
}
export function deckAction(s) {
  if (mayBoard(s)) return { kind: 'deck', id: 'enter', name: 'Board the Mirna' }
  if (!s.aboard) return null
  const x = s.player.x - ship.x,
    z = s.player.z - ship.z,
    upper = s.player.y > ship.high - 0.13
  if (!upper && z < -1.52 && Math.abs(x + 11.82) < 1.88)
    return { kind: 'deck', id: 'exit', name: 'Climb down the port ladder' }
  for (const l of locations)
    if (!!l.level === upper && Math.hypot(l.x - x, l.z - z) < 1.99)
      return { kind: 'deck', ...l, name: s.shipNotes.includes(l.id) ? 'Revisit · ' + l.name : l.name }
  return null
}
export function readNote(s, id) {
  if (
    !s.aboard ||
    !locations.some((l) => l.id === id) ||
    deckAction(s)?.id !== id ||
    s.shipNotes.includes(id)
  )
    return 0
  s.shipNotes.push(id)
  const fee = s.shipNotes.length === locations.length ? 175 : 25
  s.cash += fee
  return fee
}
