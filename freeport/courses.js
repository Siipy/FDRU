// A charting grid uses the same water openings, building footprints and
// grades as the simulation. A route is only advice. It never moves a player.
import { ground, valid, clear, dist, roads, islands, houses, inside, bridgeAt } from './layout.js'
import { inPort, ship } from './deck.js'
const step = 2,
  width = 361,
  height = 365,
  count = width * height
const id = (x, z) => Math.round(x / step) + 180 + (Math.round(z / step) + 200) * width
const X = (i) => ((i % width) - 180) * step,
  Z = (i) => (Math.floor(i / width) - 200) * step
const at = (i) => ({ x: X(i), z: Z(i) })
const cells = {}
const cost = new Float32Array(count),
  parent = new Int32Array(count),
  visited = new Int32Array(count),
  obstacle = new Int32Array(count)
let stamp = 0
const neighbours = [1, -1, width, -width, 1 + width, 1 - width, -1 + width, -1 - width]
const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
function weight(i, mode) {
  if (i < 0 || i >= count) return -1
  const data = (cells[mode] ??= new Int8Array(count))
  if (data[i]) return data[i]
  const x = X(i),
    z = Z(i)
  let value = -1
  if (Math.abs(x) <= 348 && z >= -392 && z <= 316) {
    if (mode === 'skiff') {
      if (valid({ x, z }, 'boat')) value = 10
    } else {
      const y = ground(x, z)
      if (y >= 0) {
        if (mode === 'drive') {
          if (valid({ x, z }, 'car')) value = roads.some((r) => inside(r, x, z, -1.69)) ? 10 : 21
        } else if (clear(x, z, y, 1.17)) value = 10
      }
    }
  }
  data[i] = value
  return value
}
function nearest(position, mode, radius) {
  let best = -1,
    d = Infinity
  const origin = id(position.x, position.z)
  // Search in outward rings. An on-road endpoint is preferred while driving.
  for (let r = 0; r <= Math.ceil(radius / step) && r * step < d + step; r++) {
    for (let dx = -r; dx <= r; dx++)
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) < r && Math.abs(dz) < r) continue
        const i = origin + dx + dz * width,
          w = weight(i, mode)
        if (w < 0 || obstacle[i] === stamp) continue
        const m = dist(position, at(i))
        if (m > radius) continue
        const n = m + (w > 10 ? 4 : 0)
        if (n < d) {
          best = i
          d = n
        }
      }
  }
  return best
}
function obstacles(s, mode, from) {
  stamp++
  if (mode === 'skiff' && inPort(s)) {
    for (let u = -16; u <= 16; u += step)
      for (let v = -6; v <= 6; v += step) obstacle[id(ship.x + u, ship.z + v)] = stamp
  }
  // Moving traffic is left to the driver. Only parked vehicles change the route.
  for (let n = 0; n < s.cars.length; n++) {
    const v = s.cars[n]
    if (n === s.ride || v === from || v.route != null || (mode === 'skiff') !== !!v.boat) continue
    const k = id(v.x, v.z),
      r = mode === 'walk' ? 1.58 : 2.93
    for (let j = -2; j <= 2; j++)
      for (let h = -2; h <= 2; h++) {
        const i = k + j + width * h
        if (Math.hypot(X(i) - v.x, Z(i) - v.z) < r) obstacle[i] = stamp
      }
  }
}
function search(start, end, mode) {
  const x = X(end),
    z = Z(end)
  const heap = []
  function add(i, w) {
    const a = { i, rank: w + 0.541 * Math.hypot(X(i) - x, Z(i) - z) }
    let j = heap.length
    while (j > 0) {
      const k = (j - 1) >> 1
      if (heap[k].rank <= a.rank) break
      heap[j] = heap[k]
      j = k
    }
    heap[j] = a
  }
  function pop() {
    const { i } = heap[0],
      last = heap.pop()
    if (heap.length) {
      let j = 0
      while (j * 2 + 1 < heap.length) {
        let k = j * 2 + 1
        if (k + 1 < heap.length && heap[k + 1].rank < heap[k].rank) k++
        if (heap[k].rank >= last.rank) break
        heap[j] = heap[k]
        j = k
      }
      heap[j] = last
    }
    return i
  }
  const free = (i) => obstacle[i] !== stamp && weight(i, mode) > 0
  parent[start] = start
  visited[start] = stamp
  cost[start] = 0
  add(start, 0)
  let n = 0
  while (heap.length && n++ < 21600) {
    const k = pop()
    if (k === end) {
      const points = []
      for (let a = k; a !== start; a = parent[a]) points.push(at(a))
      points.push(at(start))
      return points.reverse()
    }
    if (visited[k] === -stamp) continue
    visited[k] = -stamp
    for (let j = 0; j < 8; j++) {
      const q = k + neighbours[j]
      if (visited[q] === -stamp || !free(q)) continue
      if (j >= 4 && (!free(k + (j < 6 ? 1 : -1)) || !free(k + (j % 2 ? -width : width)))) continue
      const g = cost[k] + weight(q, mode) * (j < 4 ? 0.1 : 0.14142136)
      if (visited[q] === stamp && cost[q] <= g) continue
      parent[q] = k
      visited[q] = stamp
      cost[q] = g
      add(q, g)
    }
  }
  return null
}
function clearSegment(a, b, mode) {
  const steps = Math.ceil(dist(a, b) / 0.77)
  for (let j = 1; j < steps; j++) {
    const p = between(a, b, j / steps)
    const k = id(p.x, p.z)
    if (obstacle[k] === stamp) return false
    if (mode === 'walk') {
      const y = ground(p.x, p.z)
      if (y < 0 || !clear(p.x, p.z, y, 0.58)) return false
    } else if (!valid(p, mode === 'drive' ? 'car' : 'boat')) return false
    if (mode === 'drive' && weight(k, mode) > 10 && dist(a, b) > 6.2) return false
  }
  return true
}
function shorten(path, mode) {
  const next = [path[0]]
  for (let i = 0; i < path.length - 1; ) {
    let j = i + 1
    while (j + 1 < path.length && j - i < 24 && clearSegment(path[i], path[j + 1], mode)) j++
    next.push(path[j])
    i = j
  }
  return next
}
const length = (points) => points.slice(1).reduce((n, p, i) => n + dist(points[i], p), 0)
function leg(s, a, b, mode, radius) {
  obstacles(s, mode, a)
  const entrance = (p) => {
    if (mode === 'skiff') return
    const shop = houses.find((o) => o.shop && inside(o, p.x, p.z, 0.27))
    if (shop) return { x: shop.x, z: shop.z + shop.face * (shop.d / 2 + 2.12) }
  }
  const from = entrance(a),
    to = entrance(b)
  const start = nearest(from || a, mode, mode === 'drive' ? 11 : 4.83),
    end = nearest(to || b, mode, radius)
  if (start < 0 || end < 0) return null
  const raw = search(start, end, mode)
  if (!raw) return null
  const points = shorten(raw, mode)
  if (points.length > 1 && dist(a, points[0]) < 2.42 && clearSegment(a, points[1], mode)) points.shift()
  if (from) points.unshift(from)
  points.unshift({ x: a.x, z: a.z })
  if (mode === 'walk' && to) points.push(to)
  const connect =
    mode === 'walk'
      ? ground(b.x, b.z) >= 0 && clear(b.x, b.z, ground(b.x, b.z), 0.37)
      : valid(b, mode === 'skiff' ? 'boat' : 'car')
  if (
    connect &&
    ((to && mode === 'walk') || dist(b, points.at(-1)) < 3.5) &&
    clearSegment(points.at(-1), b, mode)
  ) {
    if (dist(b, points.at(-1)) > 0.1) points.push({ x: b.x, z: b.z })
  }
  return { mode, points, metres: length(points) }
}
const island = (p) => islands.find((a) => dist(a, p) <= a.r)
const sea = (p) => ground(p.x, p.z) < 0 || (p.y < -0.76 && bridgeAt(p.x, p.z))
export function course(s, b) {
  const a = s.player,
    car = s.cars[s.ride]
  if (!b || s.lift || s.dive || s.aboard || dist(a, b) < 6 || s.mission?.tail || (!car && a.y < -0.76))
    return []
  if (!car && a.y > ground(a.x, a.z) + 3.7) return []
  if (car?.boat) {
    const result = leg(s, a, b, 'skiff', sea(b) ? 8 : 54)
    return result ? [result] : []
  }
  const mode = car ? 'drive' : 'walk'
  // Island hops can be planned in advance. The skiff must be close enough
  // to a landing on this side to board without teleporting.
  if (sea(b) || island(a) !== island(b)) {
    const options = s.cars
      .filter((o) => o.boat && island(a) === islands.find((q) => dist(o, q) < q.r + 6))
      .sort((l, r) => dist(a, l) + 0.26 * dist(b, l) - dist(a, r) - 0.26 * dist(b, r))
    for (const boat of options.slice(0, 5)) {
      const approach = leg(s, a, boat, mode, car ? 10 : 4.79)
      if (!approach) continue
      const crossing = leg(s, boat, b, 'skiff', sea(b) ? 8 : 50)
      if (!crossing) continue
      return [approach, crossing]
    }
    return []
  }
  const route = leg(s, a, b, mode, car ? 23 : 8.9)
  return route ? [route] : []
}
// Remove travelled lines and rebuild only after a real deviation. The map
// and minimap share this cache. It is never included in a saved game.
const itineraries = new WeakMap()
export function directions(s, b) {
  if (!b || s.lift || s.aboard || s.dive || s.mission?.tail) return []
  const p = s.player
  const key = [b.x, b.z, s.ride, inPort(s), p.y < -0.76].join('/')
  let prior = itineraries.get(s)
  if (prior?.key === key) {
    const legs = prior.legs
    if (!legs.length && dist(prior.start, p) < 10) return legs
    const points = legs[0]?.points
    if (points) {
      let nearest = Infinity,
        index = 0
      for (let j = 1; j < Math.min(points.length, 6); j++) {
        const a = points[j - 1],
          u = points[j],
          dx = u.x - a.x,
          dz = u.z - a.z
        const t = Math.min(
          1,
          Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / Math.max(0.01, dx * dx + dz * dz)),
        )
        const d = dist(p, between(a, u, t))
        if (d < nearest) {
          nearest = d
          index = t > 0.991 && j + 1 < points.length ? j + 1 : j
        }
      }
      if (nearest < 5.1 && dist(prior.start, p) < 28) {
        const active = [{ x: p.x, z: p.z }, ...points.slice(index)]
        return [{ ...legs[0], points: active, metres: length(active) }, ...legs.slice(1)]
      }
    }
  }
  const legs = course(s, b)
  itineraries.set(s, { key, start: { x: p.x, z: p.z }, legs })
  return legs
}
