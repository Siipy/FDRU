// The cars counterbalance each other. Both the suspension model and the
// player follow a single sagged cable, including when resuming a saved ride.
import { cableStops, clamp, dist, find, pi } from './layout.js'
export const spans = [
  [0, 0.54],
  [31, 10.71],
  [89, 26.61],
  [108, 21.54],
]
export const trip = 22
const dwell = 6,
  half = dwell + trip,
  ramp = 2.15
const phase = (s) => (s.clock + (s.liftOffset || 0)) % (2 * half)
export const lane = (car) => (car ? 6.64 : 1.36)
export function deckAt(d) {
  const i = d < 31 ? 0 : d < 89 ? 1 : 2
  const [x, y] = spans[i],
    [u, v] = spans[i + 1]
  const t = clamp((d - x) / (u - x), 0, 1)
  return y + (v - y) * t - [0.388, 0.858, 0.223][i] * 4 * t * (1 - t)
}
// Constant speed through the long spans, with a short acceleration and
// braking ramp at the platforms. Both cars stop at exactly the same time.
function travel(t) {
  const r = Math.min(t, trip - t)
  const partial = (r < ramp ? (0.5 * r * r) / ramp : r - 0.5 * ramp) / (trip - ramp)
  return t < trip * 0.5 ? partial : 1 - partial
}
export function cabin(s, car) {
  const u = phase(s),
    t = clamp((u % half) - dwell, 0, trip)
  const d = 108 * travel(u >= half !== Boolean(car) ? trip - t : t)
  return { x: lane(car), y: deckAt(d), z: -141 - d }
}
export const terminal = (i) => cableStops[i].name.split(' · ')[1]
function position(s) {
  const p = cabin(s, s.lift.car)
  Object.assign(s.player, p, { floor: p.y, speed: 0, gait: 0, vy: 0, grounded: true })
}
export function boardLift(s, id) {
  const from = cableStops.findIndex((q) => q.id === id)
  if (from < 0 || s.mission || s.job || s.lift || s.aboard || s.dive || s.ride !== -1) return false
  const site = find(id)
  if (dist(s.player, site) > 2.74 || Math.abs(s.player.y - site.y) > 1.96) return false
  // Buy the next departure, including the wait at the platform. Leave the
  // world clock intact so a ticket cannot advance contracts or the market.
  const offset = phase(s) % half,
    wait = offset <= dwell ? dwell - offset : half + dwell - offset
  s.liftOffset = ((s.liftOffset || 0) + wait) % (2 * half)
  const car = phase(s) < half ? from : 1 - from
  s.lift = { car, to: 1 - from, elapsed: 0 }
  s.cash = Math.max(0, s.cash - 3)
  if (s.waypoint?.id === id) s.waypoint = null
  position(s)
  s.player.yaw = pi + (car ? -0.336 : 0.336)
  s.player.face = pi
  s.player.pitch = 0.188
  return true
}
export function arrive(s) {
  if (!s.lift) return
  const { to, elapsed } = s.lift
  s.liftOffset = ((s.liftOffset || 0) + Math.max(0, trip - elapsed)) % (2 * half)
  s.lift = null
  const site = find(cableStops[to].id)
  const { x, y, z } = site,
    yaw = to ? 0 : pi
  Object.assign(s.player, {
    x,
    y,
    z,
    floor: y,
    yaw,
    face: yaw,
    pitch: 0.146,
    speed: 0,
    gait: 0,
    vy: 0,
    grounded: true,
  })
  if (s.waypoint && dist(s.waypoint, s.player) < 3) s.waypoint = null
  return { type: 'station', text: 'Funivia · ' + terminal(to) }
}
export function travelLift(s, dt, events) {
  s.lift.elapsed += dt
  if (s.lift.elapsed >= trip - 1e-8) events.push(arrive(s))
  else position(s)
}
