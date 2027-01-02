// Profile and sheet modelling tools used by the harbour, architecture and vehicles.
import * as T from './vendor/three.module.min.js'
import { pi, clamp } from './layout.js'
export function mesh(position, index, uv) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
export function grid(n, m, point, repeatU = 1, repeatV = 1) {
  let p = [],
    uv = [],
    index = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m
      p.push(...point(u, v))
      uv.push(u * repeatU, v * repeatV)
      if (i && j) {
        const k = j * (n + 1) + i
        index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  return mesh(p, index, uv)
}
// Each cross section is a counterclockwise XY loop, with rows in ascending Z.
// Separate end vertices preserve the sharp intersection with the end caps.
export function loft(rows) {
  let p = [],
    uv = [],
    index = []
  const n = rows[0].length
  rows.forEach((row, j) => {
    row.forEach((pos, i) => {
      p.push(...pos)
      uv.push(i / n, j / (rows.length - 1))
      if (j) {
        const k = j * n + i,
          l = j * n + ((i + 1) % n)
        index.push(k - n, l - n, k, l - n, l, k)
      }
    })
  })
  for (let end of [0, 1]) {
    const row = rows[end ? rows.length - 1 : 0]
    const k = p.length / 3
    for (let i = 0; i < n; i++) {
      p.push(...row[i])
      uv.push(row[i][0], row[i][1])
      if (i > 1) index.push(k, k + (end ? i - 1 : i), k + (end ? i : i - 1))
    }
  }
  return mesh(p, index, uv)
}
export const turn = (points, steps = 16) =>
  new T.LatheGeometry(
    points.map(([r, h]) => new T.Vector2(r, h)),
    steps,
  )
export const arc = (outer, inner, segments = 26, start = 0, end = pi * 2) =>
  new T.RingGeometry(inner, outer, segments, 1, start, end)
export const rim = (radius, thickness, segments = 24, sides = 6, length = pi * 2) =>
  new T.TorusGeometry(radius, thickness, sides, segments, length)
export function line(points, radius, n = 12, sides = 5, closed = false) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      closed,
    ),
    n,
    radius,
    sides,
    closed,
  )
}
export const sideProfile = (vertices, depth = 0.1, bevel = 0.012) => {
  const path = new T.Shape(vertices.map(([x, y]) => new T.Vector2(x, y)))
  return new T.ExtrudeGeometry(path, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  }).translate(0, 0, -depth / 2)
}
export function fillet(w, h, d, r = 0.03, n = 1) {
  const vertices = []
  r = Math.min(r, w * 0.47, h * 0.47, d * 0.47)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i <= n; i++) {
      const a = ((j + i / n) * pi) / 2
      const x = (j === 1 || j === 2 ? -1 : 1) * (w * 0.5 - r)
      const y = (j < 2 ? 1 : -1) * (h * 0.5 - r)
      vertices.push([x + r * 0.64 * Math.cos(a), y + r * 0.64 * Math.sin(a)])
    }
  return sideProfile(vertices, d - 2 * r * 0.36, r * 0.36)
}
// Rotate a modeller's local coordinate system as a unit and keep the batch
// geometry in world coordinates for frustum culling and shadow rendering.
export function at(b, x, y, z, a = 0, scale = 1) {
  const s = Math.sin(a),
    c = Math.cos(a)
  const point = (u, h, v) => [x + scale * (c * u + s * v), y + h * scale, z + scale * (c * v - s * u)]
  const add = (m, u, h, v, w, H, d, tint, material = 'paint', rx = 0, ry = 0, rz = 0, tile = 4) => {
    b.put(m, ...point(u, h, v), w * scale, H * scale, d * scale, tint, material, rx, ry + a, rz, tile)
  }
  return {
    point,
    add,
    box: (...args) => add('box', ...args),
    cyl: (...args) => add('cyl', ...args),
    draw: (m, u, h, v, col, material, rx = 0, ry = 0, rz = 0) =>
      add(m, u, h, v, 1, 1, 1, col, material, rx, ry, rz),
    rod: (u, v, d, tint, material = 'paint', width = d) =>
      b.rod(point(...u), point(...v), d * scale, tint, material, width * scale),
  }
}
