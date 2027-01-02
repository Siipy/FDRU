// A stone revetment follows the changing grade of the canal banks.
// +Z faces the water. All fittings are kept outside the navigable channel.
import { at, grid, turn, rim, line, sideProfile } from './craft.js'
import { pi, altitude, bridgeAt, dice } from './layout.js'
import { clump } from './flora.js'
import { buoy } from './quays.js'
const iron = 0x34423d,
  copper = 0xae7939,
  chalk = 0xf8edd2,
  stone = 0xe5d6bf,
  rope = 0xc39c64,
  sienna = 0xb8301a,
  teal = 0x1b6071,
  spruce = 0x246050
const colors = [sienna, teal, spruce, sienna, 0x21517a]
const helix = grid(48, 1, (u, v) => {
  const rad = 0.122,
    a = u * 8 * pi
  return [rad * Math.sin(a), u * 2.72 + v * 0.321, rad * Math.cos(a)]
})
const handle = line(
  [
    [0, 0.04, -0.23],
    [0, 0.46, -0.22],
    [0, 0.56, 0.048],
    [0, 0.43, 0.276],
    [0, 0.072, 0.305],
    [0, -1.57, 0.305],
  ],
  0.037,
  12,
  5,
)
const cable = line(
  [
    [-1.77, 0.555, 0.304],
    [-0.93, 0.358, 0.395],
    [0.07, 0.29, 0.47],
    [0.97, 0.368, 0.411],
    [1.77, 0.568, 0.314],
  ],
  0.018,
  14,
  4,
)
const crown = turn(
  [
    [0.12, 0],
    [0.165, 0.024],
    [0.165, 0.07],
    [0.11, 0.123],
    [0.104, 0.19],
    [0.061, 0.21],
    [0.007, 0.334],
  ],
  10,
)
const eye = rim(0.129, 0.024, 10, 4)
const cap = turn(
  [
    [0.242, 0],
    [0.237, 0.061],
    [0.113, 0.09],
    [0.097, 0.271],
    [0.17, 0.301],
    [0.18, 0.364],
    [0.144, 0.393],
    [0.002, 0.398],
  ],
  9,
)
function mooring(g, color) {
  for (const x of [-1.77, 1.77]) {
    g.cyl(x, 0.027, 0.285, 0.231, 3.421, 0.231, chalk)
    g.draw(helix, x, -1.336, 0.285, color)
    g.draw(crown, x, 1.706, 0.285, copper)
    g.cyl(x, -1.308, 0.285, 0.25, 0.565, 0.25, 0x4b4933)
    g.cyl(x, 1.623, 0.285, 0.247, 0.134, 0.247, color)
    g.cyl(x, 0.55, 0.285, 0.272, 0.133, 0.272, rope)
    g.box(x, -0.114, 0.121, 0.311, 0.082, 0.389, iron)
  }
  g.draw(cable, 0, 0, 0, rope)
}
const portico = sideProfile(
  [
    [-1.74, -2.65],
    [1.74, -2.65],
    ...Array.from({ length: 13 }, (_, k) => [1.74 * Math.cos((k * pi) / 12), 1.74 * Math.sin((k * pi) / 12)]),
  ],
  0.053,
  0,
)
const ring = rim(1.778, 0.109, 14, 5, pi)
function weir(g, h, w, i, r) {
  const high = h > 8
  if (high) {
    const y = 2.22
    g.draw(portico, 0, y, 0.061, i % 3 ? 0x382e2a : 0x182326, 'ashlar')
    g.draw(ring, 0, y, 0.152, stone)
    for (const s of [-1, 1]) {
      g.box(1.78 * s, y - 1.335, 0.162, 0.211, 2.71, 0.153, chalk, 'render')
      g.box(1.78 * s, y, 0.167, 0.365, 0.242, 0.322, stone, 'render')
    }
    g.box(0, y + 1.77, 0.185, 0.376, 0.482, 0.319, stone, 'render')
    for (let k = -4; k <= 4; k++) {
      const x = 0.338 * k,
        t = Math.sqrt(1.767 ** 2 - x * x) + 2.61
      g.box(x, y + t / 2 - 2.61, 0.152, 0.071, t, 0.076, iron)
    }
    for (let t of [0.51, 1.66, 2.81]) g.box(0, t, 0.178, 3.42, 0.082, 0.104, iron)
    g.box(0, -0.39, 0.189, 3.87, 0.269, 0.461, stone, 'render')
    g.box(0, 5.15, 0.103, w + 0.02, 0.3, 0.359, stone, 'render')
    if (h > 14) g.box(0, 10.56, 0.14, w + 0.02, 0.23, 0.293, stone, 'render')
  }
  if (h > 3) {
    const u = w * 0.5,
      top = h - 0.82
    g.box(u, top / 2 - 0.902, 0.12, 0.665, top + 1.81, 0.448, chalk, 'ashlar', 0, 0, 0, 4.57)
    g.box(u, top - 0.38, 0.12, 0.836, 0.31, 0.609, stone, 'render')
    g.box(u, -0.632, 0.196, 0.882, 0.43, 0.57, stone, 'ashlar')
    if (r() > 0.19) {
      const x = 1 + r() - 0.5
      for (let j = 0; j < 4; j++) {
        const height = 2.4 + r() * 2.42
        g.add(
          'pane',
          x - j * 0.57,
          h - height * 0.51 - 0.304,
          0.258,
          1.9 + r(),
          height,
          1,
          j % 3 ? 0xa7b47d : 0xf5dab8,
          j % 3 ? 'canopy' : 'roses',
          -0.027,
          r() * 0.12 - 0.06,
          pi + 0.08 * r(),
        )
      }
    }
  }
}
function embankment(b, x, z, a, length, r, seed) {
  const origin = at(b, x, 0, z, a)
  // Split exactly at the ramp and bridge boundaries, and balance the
  // number of panels between them so no stonework crosses a road.
  const start = origin.point(0, 0, 0),
    end = origin.point(length, 0, 0)
  const cuts = [0, length]
  if (Math.abs(start[2] - end[2]) > 1)
    for (const v of [-242, -172]) {
      const d = (v - z) / -Math.sin(a)
      if (d > 0 && d < length) cuts.push(d)
    }
  let before = false
  for (let i = 0.5; i < length; i++) {
    const [u, , v] = origin.point(i, 0, 0)
    const crossing = !!bridgeAt(u, v)
    if (before !== crossing && i > 0.5) cuts.push(i - 0.5)
    before = crossing
  }
  cuts.sort((u, v) => u - v)
  let k = seed
  for (let j = 1; j < cuts.length; j++) {
    const first = cuts[j - 1],
      last = cuts[j],
      L = last - first
    if (L < 0.001) continue
    const [mid, , deep] = origin.point(first + L * 0.5, 0, 0)
    if (bridgeAt(mid, deep)) continue
    const count = Math.ceil(L / 6.89),
      w = L / count
    const gradient = (altitude(origin.point(last, 0, 0)[2]) - altitude(origin.point(first, 0, 0)[2])) / L
    const tilt = Math.atan(gradient),
      wide = w * Math.hypot(1, gradient)
    for (let i = 0; i < count; i++, k++) {
      const [u, , v] = origin.point(first + (i + 0.5) * w, 0, 0)
      const g = at(b, u, 0, v, a)
      const h = altitude(v)
      const tone = [0xe8d8c1, 0xffeed5, 0xf5e6cc, 0xe7d6bf, 0xf8e2c1][k % 5]
      // Keep each course horizontal on a sloping bank.
      const wall = grid(1, 1, (s, t) => [
        (s - 0.5) * w,
        -1.38 + (h + (s - 0.5) * w * gradient + 1.31) * t,
        0.036,
      ])
      const uv = wall.attributes.uv,
        pos = wall.attributes.position
      for (let j = 0; j < uv.count; j++) uv.setXY(j, (i * w + pos.getX(j) + w / 2) / 4.65, pos.getY(j) / 4.65)
      g.draw(wall, 0, 0, 0, tone, 'ashlar')
      g.box(0, -1.244, 0.048, w, 0.49, 0.126, 0x827c53, 'quay', 0, 0, 0, 1.64)
      g.box(0, -0.972, 0.074, w, 0.068, 0.074, 0xa59778, 'quay')
      g.box(0, h - 0.181, 0.041, wide + 0.005, 0.215, 0.175, stone, 'render', 0, 0, tilt)
      g.box(0, h - 0.046, -0.188, wide + 0.024, 0.167, 0.731, tone, 'ashlar', 0, 0, tilt, 3.8)
      if (h > 0) {
        weir(g, h, w, k, r)
        continue
      }
      const t = k % 7
      if ((t === 0 || t === 3) && w > 4.6) mooring(g, colors[(seed + k) % colors.length])
      if (t === 2) {
        for (let s of [-1, 1]) g.draw(handle, s * 0.336, 0, 0, iron)
        for (let j = 0; j < 6; j++)
          g.box(0, 0.151 - j * 0.304, 0.297, 0.706, 0.049, 0.099, j === 0 ? copper : iron)
        if (w > 4.6) buoy(g, 1.76, -0.493, 0.205)
      }
      if (t === 4 || t === 6) {
        g.draw(cap, 0.2, 0.034, -0.191, iron)
        g.add('pane', 0.2, 0.042, -0.191, 1.17, 0.664, 1, 0xffffff, 'shade', -pi / 2)
        if (t === 4) {
          g.cyl(0.206, 0.35, -0.191, 0.36, 0.054, 0.36, 0xeebc59)
          g.draw(eye, 0.212, -0.54, 0.202, iron)
        }
      }
      if (t === 5 || t === 1) {
        for (let k = 0; k < 6; k++) {
          const [x, , z] = g.point(w * (r() - 0.5), 0, -0.61 - 0.095 * r())
          clump(b, x, 0.014, z, r, 0.159 + r() * 0.295, k === 2)
        }
      }
    }
  }
}
export function banks(b) {
  const r = dice(471)
  embankment(b, -270, -128, 0, 340, r, 1)
  embankment(b, 70, -108, pi, 340, r, 4)
  embankment(b, 70, -128, pi / 2, 186, r, 8)
  embankment(b, 70, 42, pi / 2, 150, r, 11)
  embankment(b, 94, -314, -pi / 2, 434, r, 15)
}
