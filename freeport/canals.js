// Eight crossings. Profile vertices, vehicle heights and tunnel clearances
// use the same span definitions. The central piers are open to navigation.
import { banks } from './banks.js'
import { pi, bridges, roads, roadArch, soffit } from './layout.js'
import { at, sideProfile, grid, turn, rim } from './craft.js'
import { arch, crest, lantern } from './masonry.js'
import { sign } from './mesh.js'
const cream = 0xf6e3c7,
  stone = 0xe4ceb0,
  dust = 0xb19b7b,
  metal = 0x253c3d,
  verdigris = 0x46766c,
  brass = 0xc79345,
  wood = 0x896037,
  white = 0xfff4db,
  sienna = 0xb53227,
  blue = 0x1c5367
const sides = [-1, 1]
const names = [
  'SAN ROCCO',
  'PONTE DEL SALE',
  'SAN GIUSTO',
  'DELLE VELE',
  'ALTOBELLO',
  'IL FARO',
  'PONTE ROSSO',
  'MERCATO',
]
export function roadSections() {
  const pieces = []
  for (const r of roads) {
    const vertical = r.d > r.w
    const along = vertical ? 'z' : 'x',
      length = vertical ? 'd' : 'w',
      axis = vertical ? 'x' : 'z'
    let start = r[along] - r[length] / 2,
      end = start + r[length]
    const add = (v) => {
      if (v > start) pieces.push({ ...r, [length]: v - start, [along]: (start + v) / 2 })
    }
    for (const b of bridges) {
      if (b.vertical !== vertical || b[axis] !== r[axis] || b[along] < start || b[along] > end) continue
      add(b[along] - b.half)
      start = b[along] + b.half
    }
    add(end)
  }
  return pieces
}
const pole = turn(
  [
    [0.23, 0],
    [0.236, 0.083],
    [0.18, 0.128],
    [0.162, 0.47],
    [0.184, 0.531],
    [0.127, 0.684],
    [0.096, 0.704],
    [0.071, 2.181],
    [0.09, 2.196],
    [0.085, 2.396],
    [0.16, 2.453],
  ],
  10,
)
const rosette = rim(0.196, 0.022, 12, 4)
function rail(b, mats, bridge, signum) {
  const { x, z, base, half, index, vertical } = bridge
  const g = at(b, x, 0, z, (vertical ? -pi / 2 : 0) + (signum < 0 ? pi : 0))
  const h = (u) => roadArch(bridge, u)
  const count = 2 * half
  for (let j = 0; j < count; j++) {
    const u = j - half,
      v = u + 1
    const y = h(u),
      w = h(v)
    const seam = (y + w) / 2,
      slope = Math.atan2(w - y, 1)
    const distance = Math.hypot(w - y, 1)
    g.box(u + 0.5, seam + 0.127, 6.822, distance + 0.011, 0.301, 0.518, stone, 'render', 0, 0, slope)
    g.box(u + 0.5, seam + 0.284, 6.82, distance + 0.025, 0.111, 0.552, cream, 'render', 0, 0, slope)
    g.rod([u, y + 0.961, 6.827], [v, w + 0.961, 6.827], 0.067, metal, 'paint', 0.072)
    g.rod([u, y + 1.086, 6.827], [v, w + 1.086, 6.827], 0.078, metal, 'paint', 0.113)
    g.rod([u, y + 0.367, 6.827], [v, w + 0.367, 6.827], 0.059, metal, 'paint', 0.083)
    const post = j % 5 === 0 || u === 0
    if (post) {
      g.box(u, y + 0.491, 6.817, 0.43, 1.022, 0.537, stone, 'ashlar', 0, 0, 0, 3.4)
      g.box(u, y + 1.051, 6.828, 0.514, 0.151, 0.661, cream, 'render')
      g.box(u, y + 0.929, 6.828, 0.464, 0.055, 0.587, dust)
      if (u !== -half) {
        g.cyl(u, y + 1.18, 6.822, 0.218, 0.118, 0.218, metal)
        g.add('bud', u, y + 1.324, 6.819, 0.234, 0.251, 0.234, brass)
      }
    } else g.box(u, y + 0.708, 6.823, 0.057, 0.798, 0.078, metal)
    for (const dx of [0.264, 0.754]) {
      g.box(u + dx, y + dx * (w - y) + 0.697, 6.828, 0.033, 0.756, 0.04, metal)
    }
    g.draw(rosette, u + 0.5, seam + 0.666, 6.832, j % 3 ? metal : verdigris)
    g.box(u + 0.5, seam + 0.656, 6.828, 0.087, 0.087, 0.074, brass, 'paint', 0, 0, pi / 4)
    if (j % 2 === 1) g.box(u + 0.484, seam - 0.316, 7.07, 0.264, 0.448, 0.331, cream, 'render')
  }
  for (let u of [-half, half]) {
    g.box(u, base + 0.522, 6.829, 0.782, 1.168, 0.752, cream, 'ashlar')
    g.box(u, base + 1.12, 6.829, 0.879, 0.178, 0.872, stone, 'render')
    g.draw(pole, u, base + 1.171, 6.829, metal)
    g.cyl(u, base + 1.818, 6.829, 0.322, 0.072, 0.322, brass)
    g.cyl(u, base + 3.404, 6.829, 0.234, 0.131, 0.234, brass)
    lantern(g, u, base + 4.011, 6.829, 1.234)
    for (const s of sides) g.rod([u, base + 3.038, 6.834], [u + s * 0.35, base + 3.63, 6.834], 0.044, metal)
    g.box(u, base + 3.649, 6.834, 0.852, 0.069, 0.092, metal)
  }
  const y = h(0)
  g.box(0, y + 0.277, 6.963, 3.297, 0.613, 0.396, stone, 'render')
  g.box(0, y + 0.624, 6.965, 3.425, 0.099, 0.471, cream, 'render')
  g.add('pane', 0, y + 0.291, 7.171, 3.114, 0.507, 1, 0xffffff, sign(mats, names[index], '#24545b'))
  g.box(0, y + 0.728, 6.739, 0.462, 0.877, 0.213, stone, 'render')
  crest(g, 0, y + 0.812, 7.067, 0.542)
}
function span(b, mats, bridge) {
  const { x, z, half, base, vertical } = bridge
  const q = at(b, x, 0, z, vertical ? -pi / 2 : 0)
  const h = (u) => roadArch(bridge, u)
  const points = []
  for (let i = 0; i <= 44; i++) {
    const u = half * (1 - (2 * i) / 44)
    points.push([u, h(u) - 0.011])
  }
  points.push([-half, -3], [-half * 0.78, -3])
  const spring = base ? 10.58 : -1.45
  for (let j = 0; j <= 40; j++) {
    const u = -Math.cos((j * pi) / 40) * half * 0.78
    points.push([u, Math.max(spring, soffit(bridge, u))])
  }
  points.push([half * 0.78, -3], [half, -3])
  const face = sideProfile(points, 13.99, 0)
  const uv = face.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5.15, uv.getY(i) / 5.15)
  q.draw(face, 0, 0, 0, white, 'ashlar')
  const layer = (offset, center, w, begin, end, material, tint, tile = 4) => {
    const band = grid(
      Math.max(3, Math.ceil((end - begin) * 1.8)),
      1,
      (u, v) => {
        const p = begin + (end - begin) * u
        return [p, h(p) + offset, center + w * (0.5 - v)]
      },
      (end - begin) / tile,
      w / tile,
    )
    q.draw(band, 0, 0, 0, tint, material)
  }
  layer(0.036, 0, 9, -half, half, 'street', 0xc8c3ba, 5)
  for (let i = -half + 1; i < half - 1; i += 6) layer(0.062, 0, 0.116, i, i + 2, 'paint', cream)
  for (const s of sides) {
    layer(0.065, 5.668 * s, 2.62, -half, half, 'pavement', 0xebe1d0, 2.3)
    layer(0.055, 3.97 * s, 0.081, -half, half, 'paint', 0xe2d7c7)
    const g = at(b, x, 0, z, (vertical ? -pi / 2 : 0) + (s < 0 ? pi : 0))
    const rise = h(0) - spring - (base ? 0.64 : 0.517)
    arch(g, 0, spring, 7.084, rise, half * 0.78, 0.377, 0.299, base ? 31 : 25, [
      cream,
      stone,
      0xe2cbaa,
      0xfcead1,
      0xe7d1af,
    ])
    for (const t of sides) {
      g.box(
        t * (half - 0.58),
        (base - 2.33) * 0.5,
        7.021,
        1.116,
        base + 2.36,
        0.62,
        white,
        'ashlar',
        0,
        0,
        0,
        4.69,
      )
      for (const y of [-0.256, -0.936, base ? 5.122 : -1.282])
        g.box(t * (half - 0.589), y, 7.036, 1.398, 0.226, 0.861, stone, 'render')
      if (base) {
        g.box(t * (half * 0.78 + 0.095), 4.69, 7.055, 0.644, 12.12, 0.443, cream, 'ashlar')
        g.box(t * (half * 0.78 + 0.095), spring, 7.085, 1.178, 0.381, 0.65, stone, 'render')
      }
    }
    rail(b, mats, bridge, s)
  }
}
export function waterways(b, mats) {
  banks(b)
  for (const bridge of bridges) span(b, mats, bridge)
}
