// A shallow-draft passenger ferry with a sheltered saloon, an open promenade
// deck and a working wheelhouse. All heights in this file are above the keel
// waterline. Movement and deck fittings use the common plan in deck.js.
import * as T from './vendor/three.module.min.js'
import { at, loft, grid, turn, rim, line, fillet } from './craft.js'
import { Batch, sign } from './mesh.js'
import { pi } from './layout.js'
import { ship, stations, stairway, beam, benches, saloon, wheelhouse } from './deck.js'
import { buoy } from './quays.js'
const deck = ship.low - ship.y,
  top = ship.high - ship.y
const ivory = 0xf9f4df,
  white = 0xfffcf5,
  boat = 0x115165,
  navy = 0x0b3547,
  steel = 0x849697,
  ink = 0x1a2935,
  teak = 0xa86a36,
  oak = 0x6f4227,
  brass = 0xd69e41,
  coral = 0xc5381c,
  flame = 0xf26024,
  rope = 0xc99e69,
  blue = 0x2889ce,
  glass = 0x234251,
  leather = 0x155258,
  velvet = 0x963932
const sides = [-1, 1]
const port = rim(0.204, 0.029, 14, 5),
  tyre = rim(0.431, 0.139, 20, 6),
  spokes = rim(0.447, 0.039, 22, 5)
function hull(b, g, mats) {
  const keel = at(b, 0, 0, 0, pi / 2)
  // Sheer rises forward in the bulwarks, leaving a level plank floor.
  const band = (a, d, u, v, col, vertical = 0) => {
    const rows = stations.map(([x, w]) => {
      const stem = x > 9 ? ((x - 9) / 6.38) ** 2 : 0
      const f = x - vertical * stem
      return [
        [-u * w, a, f],
        [u * w, a, f],
        [v * w, d, x],
        [-v * w, d, x],
      ]
    })
    keel.draw(loft(rows), 0, 0, 0, col)
  }
  band(-1.55, -0.43, 0.396, 0.806, 0x582825, 2.74)
  band(-0.44, 0.169, 0.81, 0.934, coral, 1.24)
  band(0.16, 1.166, 0.935, 0.994, navy, 0.93)
  band(1.148, 1.827, 0.993, 1, boat, 0.28)
  band(1.608, 1.727, 1.006, 1.008, ivory)
  band(1.808, 1.899, 1.021, 1.021, ink)
  band(1.892, deck - 0.055, 1.004, 1.004, ivory)
  band(deck - 0.06, deck, 0.985, 0.985, teak)
  for (let j = -10; j <= 10; j++) {
    g.box(0, deck + 0.002, j * 0.328, 22.347, 0.009, 0.012, oak)
    g.box(-12.746, deck + 0.002, j * 0.328, 3.072, 0.009, 0.012, oak)
  }
  for (const s of sides) {
    const wall = at(b, 0, 0, s * 4.086, s < 0 ? pi : 0)
    for (let j = 0; j < 13; j++) {
      const x = -12.5 + j * 1.542
      g.cyl(x, 1.287, s * 4.04, 0.432, 0.061, 0.432, ink, 'paint', pi / 2)
      g.cyl(
        x,
        1.29,
        s * 4.078,
        0.361,
        0.027,
        0.36,
        j % 4 === 1 ? 0xf6b66a : glass,
        j % 4 === 1 ? 'glow' : 'paint',
        pi / 2,
      )
      g.draw(port, x, 1.284, s * 4.095, steel)
    }
    wall.add(
      'pane',
      -1.485 * s,
      0.824,
      0.045,
      5.48,
      0.817,
      1,
      white,
      sign(mats, 'M  I  R  N  A', '#103649', '#faedd1'),
    )
    wall.add(
      'pane',
      6.863 * s,
      0.998,
      0.069,
      2.457,
      0.481,
      1,
      white,
      sign(mats, 'FP   0412', '#103649', '#faedd1'),
    )
    for (const x of [-8.65, -5.73, 2.58, 5.31]) {
      const z = s * 4.183
      g.draw(tyre, x, 1.156, z, ink)
      for (let u of sides)
        g.rod([x + u * 0.231, 1.58, z], [x + u * 0.19, deck + 0.225, z * 0.921], 0.041, rope)
    }
    for (const x of [-13.88, 10.64]) {
      const z = s * (beam(x) - 0.584)
      g.cyl(x, deck + 0.25, z, 0.368, 0.5, 0.368, navy)
      g.cyl(x, deck + 0.521, z, 0.493, 0.081, 0.493, ink)
      for (let i = 0; i < 3; i++)
        g.draw(rim(0.228 + 0.028 * i, 0.034, 11, 4), x, deck + 0.137 + i * 0.065, z, rope, 'paint', pi / 2)
    }
    const path = []
    for (const [x, w] of stations) {
      path.push([x, deck + 0.344 + 0.513 * Math.max(0, (x - 10) / 5.4), s * (w - 0.052)])
    }
    for (let j = 1; j < path.length; j++) {
      const [a, y, z] = path[j - 1],
        [c, d, v] = path[j]
      const count = Math.ceil((c - a) / 1.39)
      for (let i = 0; i < count; i++) {
        const dx = (c - a) / count,
          x = a + i * dx
        const along = (t) => [x + t * dx, y + ((d - y) * (i + t)) / count, z + ((v - z) * (i + t)) / count]
        const [u, height, p] = along(0)
        if (s < 0 && u < -11.29 && u + dx > -12.36) continue
        const [x1, y1, z1] = along(1)
        g.rod([u, deck + 0.105, p], [x1, deck + 0.105, z1], 0.221, ivory, 'paint', 0.142)
        for (const offset of [0.083, 0.383, 0.687])
          g.rod(
            [u, height + offset, p],
            [x1, y1 + offset, z1],
            offset > 0.5 ? 0.071 : 0.037,
            offset > 0.5 ? teak : ivory,
          )
        g.cyl(u, (height + deck + 0.69) * 0.5, p, 0.062, height - deck + 0.76, 0.062, ivory)
        if (i === count - 1) g.cyl(x1, (y1 + deck + 0.69) * 0.5, z1, 0.065, y1 - deck + 0.76, 0.065, ivory)
      }
    }
  }
  const stern = at(b, -15.205, 0, 0, -pi / 2)
  stern.add('pane', 0, 1.249, 0.059, 4.129, 0.732, 1, white, sign(mats, 'MIRNA   ·   FP', '#1b4852'))
  for (let h of [0.153, 0.521, 0.86, 1.037])
    stern.box(0, deck + h, 0, 7.084, h < 0.18 ? 0.297 : 0.071, 0.093, h > 1 ? teak : ivory)
  for (let t = -3; t <= 3; t++) stern.box(t * 1.081, deck + 0.536, 0, 0.074, 1.077, 0.072, ivory)
  for (let s of sides) {
    g.cyl(-11.82 + s * 0.574, 1.976, -4.177, 0.105, 2.68, 0.105, blue)
    g.draw(
      line(
        [
          [-11.82 + s * 0.574, 3.249, -4.179],
          [-11.82 + s * 0.574, 3.368, -3.98],
          [-11.82 + s * 0.574, 3.126, -3.815],
          [-11.82 + s * 0.574, deck, -3.815],
        ],
        0.054,
        7,
        5,
      ),
      0,
      0,
      0,
      blue,
    )
  }
  for (let i = 0; i < 5; i++)
    g.box(-11.82, deck - 0.296 * i, -4.204, 1.278, 0.081, 0.204, i === 0 ? 0xffc251 : blue)
  g.box(-11.82, 0.671, -4.388, 1.502, 0.143, 0.792, blue)
  buoy(g, -10.23, deck + 0.648, -4.057)
  g.box(-10.24, deck + 1.168, -3.987, 0.112, 2.212, 0.117, navy)
  g.add('pane', -10.248, deck + 1.83, -4.08, 2.36, 0.55, 1, white, sign(mats, 'IMBARCO', '#166e98'), 0, pi)
  g.box(-10.24, deck + 2.176, -4.037, 0.837, 0.066, 0.283, 0xffbd68, 'glow')
}
const brassBell = turn(
  [
    [0.382, 0],
    [0.38, 0.061],
    [0.316, 0.104],
    [0.238, 0.295],
    [0.214, 0.502],
    [0.166, 0.582],
    [0.046, 0.642],
  ],
  14,
)
function foredeck(g) {
  g.cyl(12.415, deck + 0.78, 0, 0.122, 1.569, 0.122, boat)
  g.box(12.289, deck + 0.043, 0, 0.741, 0.11, 0.826, steel)
  g.box(12.195, deck + 1.553, 0, 0.559, 0.127, 0.146, boat)
  g.draw(brassBell, 11.978, deck + 0.923, 0, brass, 'trim')
  g.cyl(11.978, deck + 0.85, 0, 0.064, 0.224, 0.064, ink)
  g.add('bud', 11.978, deck + 0.691, 0, 0.132, 0.15, 0.132, brass)
  g.draw(
    line(
      [
        [11.978, deck + 0.681, 0],
        [11.923, deck + 0.491, 0.059],
        [11.953, deck + 0.227, 0.008],
      ],
      0.021,
      5,
    ),
    0,
    0,
    0,
    rope,
  )
  for (const s of sides) {
    g.box(13.344, deck + 0.121, s * 0.984, 0.915, 0.251, 0.491, boat)
    g.cyl(13.35, deck + 0.347, s * 0.984, 0.392, 0.51, 0.392, steel, 'paint', pi / 2)
    for (let j = 0; j < 12; j++)
      g.draw(
        rim(0.108, 0.026, 9, 4),
        13.48 + 0.106 * j,
        deck + 0.049,
        s * (0.918 - 0.051 * j),
        ink,
        'paint',
        (pi / 2) * (j % 2),
        0.37 * s,
      )
  }
}
const bench = fillet(0.719, 0.192, 1.477, 0.082, 2),
  back = fillet(0.161, 0.747, 1.484, 0.073, 2)
function cabin(b, g, mats, room, y, bridge) {
  const [u, v, w, gap] = room,
    length = v - u
  const h = bridge ? 2.691 : top - deck,
    mid = (u + v) / 2
  const panes = bridge ? 6 : 14
  function panel(q, n, width) {
    const sill = bridge ? 0.923 : 1.036,
      stop = bridge ? 2.226 : 2.171
    q.box(0, sill * 0.5, 0, width, sill, 0.144, ivory)
    q.box(0, sill - 0.125, 0.083, width, 0.178, 0.052, bridge ? navy : coral)
    q.box(0, sill + 0.029, 0, width, 0.074, 0.224, teak)
    q.box(0, (h + stop) * 0.5, 0, width, h - stop, 0.149, white)
    q.box(0, (stop + sill) * 0.5, 0, width, stop - sill, 0.041, 0x1e4b60, 'shopGlass')
    q.box(0, stop - 0.033, 0, width, 0.073, 0.178, navy)
    q.box(0, sill + 0.111, 0, width, 0.086, 0.173, navy)
    q.box(0, 0.137, -0.081, width, 0.233, 0.064, navy)
    q.box(0, sill - 0.076, -0.092, width, 0.117, 0.099, oak)
    for (let j = 0; j <= n; j++) {
      const x = (j * width) / n - width / 2
      q.box(x, (sill + stop) * 0.5, 0, bridge ? 0.078 : 0.113, stop - sill, 0.173, navy)
      if (j % 3 === 0) q.box(x, h * 0.5, 0.066, 0.155, h, 0.098, white)
      if (j === n || bridge) continue
      q.box(x + 0.105, 1.669, -0.103, 0.164, 1.128, 0.114, j % 4 < 2 ? leather : velvet)
      q.box(x + 0.147, 1.565, -0.18, 0.211, 0.053, 0.044, brass)
    }
  }
  for (let s of sides) {
    const q = at(b, mid, y, w * s, s < 0 ? pi : 0)
    panel(q, panes, length)
    const x = s === 1 ? v : u
    const e = at(b, x, y, 0, (s * pi) / 2)
    if (bridge && s === 1) panel(e, 5, w * 2)
    else {
      for (let t of sides) {
        const wall = w - gap / 2
        e.box(t * (gap / 2 + wall / 2), h / 2, 0, wall, h, 0.176, ivory)
        e.box(t * (gap / 2 + 0.026), 1.149, 0.034, 0.143, 2.296, 0.23, navy)
        e.box(t * (gap / 2 + 0.055), 1.134, -0.073, 0.053, 2.27, 0.148, brass)
        e.box(t * (gap * 0.5 + wall / 2), 1.517, 0.16, wall * 0.58, 0.927, 0.068, boat)
        e.box(t * (gap * 0.5 + wall / 2), 1.518, 0.202, wall * 0.47, 0.798, 0.036, glass)
        e.box(t * (gap * 0.5 + wall / 2), 0.49, 0.102, wall * 0.685, 0.671, 0.046, boat)
      }
      e.box(0, 2.55, 0, gap + 0.1, 0.58, 0.182, navy)
      e.box(0, 2.282, 0.135, gap + 0.161, 0.107, 0.063, brass)
      e.add(
        'pane',
        0,
        2.417,
        0.106,
        gap - 0.08,
        0.285,
        1,
        white,
        sign(mats, bridge ? 'PLANCIA' : 'SALONE', '#19424c'),
      )
      e.box(0, 2.414, -0.143, 1.29, 0.06, 0.054, 0xffd190, 'glow')
      e.box(0, 0.011, 0.015, gap, 0.026, 0.632, boat)
    }
    for (let j = 0; j < (bridge ? 2 : 6); j++) {
      const x = u + (length * (j + 0.5)) / (bridge ? 2 : 6)
      g.box(x, y + h - 0.279, s * 1.512, 1.232, 0.13, 0.472, brass)
      g.box(x, y + h - 0.347, s * 1.512, 1.083, 0.052, 0.361, 0xffdf95, 'glow')
    }
    if (bridge) continue
    for (const [j, x] of benches.entries()) {
      const z = s * 1.895,
        c = j < 5 ? velvet : leather
      g.box(x, y + 0.221, z, 0.499, 0.42, 1.181, oak)
      g.box(x - 0.026, y + 0.39, z, 0.718, 0.074, 1.528, brass)
      g.draw(bench, x, y + 0.522, z, c)
      g.draw(back, x - 0.311, y + 0.88, z, c, 'paint', 0, 0, 0.092)
      g.box(x - 0.362, y + 1.262, z, 0.192, 0.072, 1.462, teak)
      g.box(x + 0.067, y + 0.789, z - s * 0.66, 0.656, 0.07, 0.084, teak)
      g.box(x + 0.232, y + 0.593, z - s * 0.661, 0.065, 0.341, 0.082, brass)
      if (j === 2 && s === -1) {
        g.box(x, y + 0.651, z + 0.402, 0.256, 0.104, 0.369, brass, 'paint', 0, 0.29)
        g.box(x + 0.044, y + 0.72, z + 0.397, 0.151, 0.038, 0.303, ivory, 'paint', 0, 0.29)
        g.box(x + 0.082, y + 0.753, z + 0.399, 0.071, 0.021, 0.199, coral, 'paint', 0, 0.29)
      }
    }
    g.box(0, y + 0.013, s * 0.642, length, 0.017, 0.054, brass)
    g.box(0, y + 0.018, s * 0.571, length, 0.011, 0.016, cream)
  }
  if (!bridge) {
    g.box(mid, y + 0.006, 0, length, 0.013, 1.374, 0x872e20)
    g.box(0, top - 0.106, 0, 19.04, 0.211, 6.927, ivory)
    g.box(0, top - 0.024, 0, 18.997, 0.053, 6.801, 0x93633a)
    for (let s of sides) {
      g.box(0, top - 0.166, s * 3.471, 19, 0.131, 0.046, navy)
      g.box(0, top - 0.037, s * 3.492, 19, 0.089, 0.039, flame)
    }
  } else {
    g.box(mid, y + h - 0.073, 0, length + 0.648, 0.22, 2 * w + 0.79, ivory)
    g.box(mid, y + h + 0.053, 0, length + 0.51, 0.093, 2 * w + 0.61, navy)
    for (let s of sides) {
      const q = at(b, mid, y, w * s, s < 0 ? pi : 0)
      q.add('pane', 0, 0.527, 0.121, 3.168, 0.531, 1, white, sign(mats, 'M I R N A', '#1c4350'))
      q.box(0, 0.607, 0.71, 3.8, 0.981, 0.301, boat)
      q.box(0, 1.12, 0.708, 3.942, 0.071, 0.342, ivory)
    }
  }
}
const cream = 0xf6e5b8
function bridgeInstruments(b, g, y) {
  // Readable helm in the open wheelhouse. The panel faces aft.
  const q = at(b, 7.967, y, 0, -pi / 2)
  q.box(0, 0.427, 0, 4.128, 0.834, 1.029, oak)
  q.box(0, 0.821, 0, 4.216, 0.104, 1.086, teak)
  q.box(0, 1.034, -0.112, 4.14, 0.505, 0.396, navy, 'paint', -0.26)
  q.box(0, 1.243, -0.236, 4.223, 0.093, 0.412, brass, 'paint', -0.26)
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.365
    q.cyl(x, 1.013, 0.117, 0.284, 0.091, 0.287, brass, 'trim', pi / 2 - 0.26)
    q.cyl(x, 1.033, 0.158, 0.213, 0.035, 0.213, j % 2 ? ivory : ink, 'paint', pi / 2 - 0.26)
    for (let k = 0; k < 12; k++) {
      const a = (k * pi) / 6
      const dy = 0.087 * Math.cos(a)
      q.box(
        x + 0.087 * Math.sin(a),
        1.033 + dy,
        0.18 - dy * 0.266,
        0.008,
        k % 3 ? 0.018 : 0.031,
        0.012,
        j % 2 ? ink : cream,
        'paint',
        -0.26,
        0,
        -a,
      )
    }
    q.box(x, 1.055, 0.194, 0.022, 0.149, 0.021, j % 2 ? coral : 0xffb450, 'glow', -0.26, 0, 0.67 * j)
  }
  q.cyl(0, 1.054, 0.488, 0.144, 0.651, 0.144, brass, 'trim', pi / 2)
  q.draw(spokes, 0, 1.068, 0.786, teak)
  for (let j = 0; j < 8; j++) {
    let a = (j * pi) / 4
    const x = Math.sin(a),
      t = Math.cos(a)
    q.rod([0, 1.068, 0.789], [0.533 * x, 1.068 + 0.533 * t, 0.789], 0.041, brass)
    q.add('bud', 0.567 * x, 1.068 + 0.567 * t, 0.789, 0.108, 0.124, 0.119, teak)
  }
  q.cyl(0, 1.068, 0.812, 0.244, 0.145, 0.244, brass, 'trim', pi / 2)
  q.box(0.998, 0.914, 0.364, 0.834, 0.087, 0.526, 0x512c1c, 'paint', 0, 0.06)
  for (let s of sides) {
    q.box(1 + s * 0.173, 0.963, 0.361, 0.339, 0.043, 0.476, ivory, 'paint', 0, 0.06, -s * 0.09)
    for (let j = 0; j < 6; j++)
      q.box(1 + s * 0.173, 0.992, 0.201 + j * 0.057, 0.232, 0.017, 0.009, ink, 'paint', 0, 0.044, -s * 0.114)
  }
  q.box(-1.386, 0.928, 0.321, 0.687, 0.17, 0.468, ink)
  for (let x of [-1.513, -1.321]) {
    q.cyl(x, 1.121, 0.494, 0.041, 0.36, 0.044, nickel, 'trim', 0.41)
    q.add('bud', x, 1.298, 0.568, 0.122, 0.128, 0.128, coral)
  }
}
const nickel = 0xacb9b8
function promenade(b, g, mats) {
  const { from, to, z, width } = stairway
  const rise = top - deck
  for (let j = 0; j < 16; j++) {
    const x = from + ((to - from) * (j + 0.5)) / 16,
      h = deck + (rise * (j + 1)) / 16
    g.box(x, h - 0.109, z, (to - from) / 16 + 0.03, 0.208, width, ivory)
    g.box(x, h + 0.005, z, (to - from) / 16, 0.031, width + 0.02, teak)
    g.box(x - 0.081, h + 0.019, z, 0.036, 0.021, width, 0xffcb63)
  }
  for (let s of sides) {
    const v = z + (width / 2) * s
    for (let d of [-0.159, 0.501, 1.024])
      g.rod([from, deck + d, v], [to, top + d, v], d < 0 ? 0.127 : 0.062, d < 1 ? ivory : teak)
    for (let j = 0; j <= 4; j++)
      g.box(from + ((to - from) * j) / 4, deck + 0.448 + (rise * j) / 4, v, 0.063, 1.161, 0.072, ivory)
    for (let j = 0; j <= 18; j++) {
      const x = -9.43 + j * 1.048
      g.box(x, top + 0.55, 3.374 * s, 0.051, 1.113, 0.057, ivory)
    }
    for (let h of [0.19, 0.647, 1.05])
      g.box(0, top + h, 3.377 * s, 18.97, h > 1 ? 0.077 : 0.042, 0.072, h > 1 ? teak : ivory)
    for (let j = 0; j < 2; j++) {
      const pos = s * (j ? -0.552 : -6.78)
      const q = at(b, 0, top, 3.454 * s, s < 0 ? pi : 0)
      buoy(q, pos, 0.66, 0)
    }
    for (const x of [-5.23, -1.635]) {
      g.rod([x, top, 2.768 * s], [x, top + 1.923, 2.768 * s], 0.094, ivory)
      g.rod([x, top + 1.908, 2.768 * s], [x, top + 1.987, 3.621 * s], 0.115, ivory)
      g.rod([x, top + 1.963, 3.441 * s], [x, top + 0.915, 3.382 * s], 0.023, ink)
    }
    const launch = at(b, -3.433, top + 0.975, s * 3.29, pi / 2)
    const r = Array.from({ length: 11 }, (_, j) => {
      const z = (j - 5) * 0.388,
        t = z / 1.94,
        r = 0.476 * (1 - 0.959 * t * t)
      return [
        [-r * 0.57, -0.396, z],
        [r * 0.57, -0.396, z],
        [r, 0.103, z],
        [-r, 0.103, z],
      ]
    })
    launch.draw(loft(r), 0, 0, 0, flame)
    launch.add('ball', 0, 0.116, 0, 0.952, 0.628, 3.838, 0xf88628)
    for (let j = 0; j < 2; j++) launch.box(0, 0.208, (j - 0.5) * 1.551, 0.852, 0.151, 0.086, cream)
  }
  function gate(x, a, b) {
    for (let h of [0.321, 0.64, 1.05])
      g.box(x, top + h, (a + b) / 2, 0.087, 0.057, b - a, h > 1 ? teak : ivory)
    for (let i = 0; i <= Math.ceil(b - a); i++)
      g.box(x, top + 0.531, a + (i * (b - a)) / Math.ceil(b - a), 0.055, 1.092, 0.055, ivory)
  }
  gate(to, -3.37, z - width * 0.5)
  gate(to, z + width * 0.5, 3.37)
  gate(9.464, -3.37, 3.37)
  for (let i = -11; i <= 11; i++) g.box(0, top + 0.007, i * 0.274, 18.88, 0.009, 0.014, oak)
  const funnel = at(b, -5.875, top, 0)
  funnel.box(0, 0.25, 0, 2.688, 0.521, 2.28, navy)
  const skin = (y, h, r, color) => {
    funnel.add(
      turn(
        [
          [1, 0],
          [1, h],
        ],
        21,
      ),
      0,
      y,
      0,
      r * 1.314,
      1,
      r,
      color,
    )
  }
  skin(0.44, 2.213, 1.057, flame)
  skin(2.641, 0.731, 1.083, ivory)
  skin(3.365, 0.207, 1.078, coral)
  skin(3.554, 0.847, 1.082, navy)
  funnel.cyl(0, 4.39, 0, 2.881, 0.119, 2.222, ink)
  for (let s of sides) {
    funnel.cyl(0.511 * s, 4.596, 0, 0.61, 0.4, 0.694, ink)
    funnel.draw(rim(0.332, 0.043, 14), 0, 3.012, s * 1.091, navy)
    funnel.box(0, 3.009, s * 1.127, 0.427, 0.091, 0.041, coral)
  }
  g.cyl(-5.346, top + 0.289, -1.161, 0.56, 0.57, 0.565, teak)
  g.cyl(-5.346, top + 0.637, -1.161, 0.479, 0.127, 0.485, nickel, 'trim')
  g.cyl(-5.346, top + 0.707, -1.161, 0.369, 0.03, 0.369, redTicket)
  const mast = at(b, -1.376, top, 0)
  mast.cyl(0, 2.951, 0, 0.227, 5.939, 0.231, ivory)
  mast.cyl(0, 0.425, 0, 0.481, 0.864, 0.491, boat)
  for (let h of [3.623, 5.327]) {
    mast.box(0, h, 0, 0.127, 0.115, 4.31, ivory)
    for (let s of sides) {
      mast.rod([0, h - 0.956, 0], [0, h, s * 1.453], 0.063, ivory)
      mast.cyl(0, h + 0.189, 1.956 * s, 0.147, 0.242, 0.147, s < 0 ? 0xff2412 : 0x12ee98, 'glow')
    }
  }
  mast.cyl(0, 6.12, 0, 0.18, 0.269, 0.18, 0xfff3b4, 'glow')
  mast.rod([-4.17, 3.74, 0], [0, 5.67, 0], 0.023, ink)
  mast.rod([0, 5.67, 0], [6.877, 2.939, 0], 0.024, ink)
  mast.draw(
    grid(9, 3, (u, v) => [
      -0.11 - 2.131 * u,
      5.616 - v * 1.056 - u * 0.18,
      0.016 + u * 0.114 * Math.sin(10 * u + 2 * v),
    ]),
    0,
    0,
    0,
    coral,
    'canvas',
  )
  mast.draw(
    grid(9, 1, (u, v) => [
      -0.11 - 2.131 * u,
      5.218 - v * 0.24 - u * 0.18,
      0.024 + u * 0.114 * Math.sin(10 * u + 2 * v),
    ]),
    0,
    0,
    0,
    ivory,
    'canvas',
  )
  for (let s of sides) {
    g.cyl(6.66, top + 2.936, s * 1.674, 0.491, 0.361, 0.491, steel)
    g.add('ball', 6.659, top + 3.33, s * 1.674, 0.868, 0.834, 0.854, ivory)
    g.cyl(2.532, top + 3.579, s * 0.991, 0.033, 1.769, 0.033, ink)
    g.cyl(8.399, top + 2.911, s * 2.263, 0.194, 0.261, 0.19, s > 0 ? 0x65ff99 : 0xff351c, 'glow')
  }
}
const redTicket = 0xb73a1e
export function ferry(mats) {
  const root = new T.Group()
  root.name = 'Mirna'
  const b = new Batch(mats, Infinity),
    g = at(b, 0, 0, 0)
  hull(b, g, mats)
  foredeck(g)
  cabin(b, g, mats, saloon, deck, false)
  cabin(b, g, mats, wheelhouse, top, true)
  bridgeInstruments(b, g, top)
  promenade(b, g, mats)
  g.cyl(4.773, top + 3.317, 0, 0.244, 1.117, 0.246, steel)
  b.finish(root)
  const radar = new T.Group()
  const scan = new Batch(mats, Infinity)
  scan.box(0, 0, 0, 2.497, 0.271, 0.28, ivory)
  scan.box(0, 0, 0.149, 1.834, 0.083, 0.035, navy)
  scan.finish(radar)
  radar.position.set(4.773, top + 3.917, 0)
  root.add(radar)
  root.userData.tick = (t) => (radar.rotation.y = t * 1.76)
  return root
}
