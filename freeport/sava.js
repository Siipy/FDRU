// Sava has a continuous wall walk, reached from the west side of the court.
// Keep the visual courses and the tread heights tied to the collision layout.
import { pi, dice, wallWalk } from './layout.js'
import { at, grid, sideProfile, line, rim, turn } from './craft.js'
import { arch, crest, lantern, ringWall } from './masonry.js'
import { sign } from './mesh.js'
const warm = 0xf3ddba,
  chalk = 0xfff1d2,
  stone = 0xe3c9ab,
  umber = 0xab8662,
  brass = 0xe0ad5d,
  metal = 0x283335,
  blue = 0x245365,
  paint = 0xfff7e1,
  wood = 0x684330,
  black = 0x171e23
const cutStones = [chalk, stone, 0xeed8b5, 0xe8cfad, warm, 0xffedce]
const both = [-1, 1]
const pennant = grid(7, 3, (u, v) => [
  u * 2.69,
  -0.321 * u + 0.07 * Math.sin(4 * u) + 1.43 * v,
  0.242 * Math.sin(u * 8.7 + v * 0.64) * u,
])
function turret(b, x, z, s, t) {
  const g = at(b, x, 0, z)
  const high = t > 0,
    H = high ? 8.35 : wallWalk
  const rad = high ? 2.21 : 2.098
  ringWall(g, rad, 0, H - 0.42, paint)
  g.draw(
    turn(
      [
        [rad + 0.24, 0],
        [rad + 0.24, 0.35],
        [rad + 0.13, 0.76],
        [rad, 0.98],
      ],
      32,
    ),
    0,
    0,
    0,
    umber,
    'render',
  )
  for (const [y, w, h, c] of [
    [0.21, 0.56, 0.27, stone],
    [1, 0.24, 0.16, stone],
    [H - 1.28, 0.16, 0.11, stone],
    [H - 0.524, 0.39, 0.192, umber],
    [H - 0.362, 0.54, 0.186, warm],
    [H - 0.156, 0.66, 0.21, chalk],
    [H - 0.011, 0.54, 0.042, stone],
  ]) {
    g.cyl(0, y, 0, 2 * rad + w, h, 2 * rad + w, c, 'render')
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i * pi) / 8
    const p = at(b, x + Math.sin(angle) * rad, H, z + Math.cos(angle) * rad, angle)
    p.box(0, -0.874, 0.04, 0.27, 0.741, 0.394, stone, 'render')
    p.box(0, -0.619, 0.125, 0.394, 0.212, 0.41, warm, 'render')
    const outward = Math.sin(angle) * s + Math.cos(angle) * t
    if (high || outward > 0.025) {
      p.box(0, 0.19, 0.009, 0.932, 0.41, 0.51, warm, 'ashlar')
      if (i % 2 === 0) {
        p.box(0, 0.622, 0.009, 0.873, 0.781, 0.561, paint, 'ashlar')
        p.box(0, 1.043, 0.01, 0.951, 0.122, 0.67, warm, 'render')
      }
    }
    if (i % 4 === 2 || (i % 4 === 0 && high)) {
      const y = high ? -3.18 : -2.46
      p.box(0, y, 0, 0.347, 1.116, 0.124, black)
      p.box(0, y + 0.147, 0.068, 0.615, 0.152, 0.076, black)
      for (const a of both) {
        p.box(a * 0.189, y, -0.019, 0.131, 1.158, 0.181, warm, 'render')
        p.box(0, y + a * 0.612, 0.008, 0.626, 0.174, 0.246, stone, 'render')
      }
    }
  }
  if (high) {
    const y = H + 0.51
    g.cyl(0, H + 0.16, 0, 4.23, 0.44, 4.23, 0xae9e83, 'pavement')
    g.draw(
      turn(
        [
          [0, 0],
          [1.94, 0],
          [1.94, 0.17],
          [0.36, 1.72],
          [0.21, 1.87],
          [0, 1.89],
        ],
        24,
      ),
      0,
      y,
      0,
      0xa35738,
      'roof',
    )
    g.cyl(0, H + 3.13, 0, 0.103, 4.34, 0.103, metal)
    g.add('bud', 0, H + 5.33, 0, 0.223, 0.252, 0.223, brass)
    g.draw(pennant, 0, H + 3.76, 0, s > 0 ? 0xb43228 : blue, 'signal')
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      g.box(1.45 * Math.sin(a), H + 0.015, 1.45 * Math.cos(a), 0.494, 0.038, 0.11, umber, 'paint', 0, a)
    }
  }
}
function wall(q, w, local, signum = 1) {
  const H = wallWalk
  q.box(0, H / 2, 0, w, H, 2, paint, 'ashlar', 0, 0, 0, 5.036)
  for (const s of both) {
    q.box(0, 0.257, s * 0.99, w, 0.531, 0.337, 0xa88768, 'ashlar')
    q.box(0, 0.586, s * 0.996, w, 0.13, 0.39, stone, 'render')
    q.box(0, H - 1.225, s * 1.002, w, 0.114, 0.179, stone, 'render')
    q.box(0, H - 0.326, s * 1.073, w, 0.264, 0.365, stone, 'render')
    q.box(0, H - 0.111, s * 1.082, w + 0.076, 0.211, 0.469, chalk, 'render')
  }
  q.box(0, H + 0.137, 0.834, w, 0.325, 0.444, stone, 'ashlar')
  q.box(0, H + 0.322, 0.834, w, 0.105, 0.542, warm, 'render')
  const count = Math.round(w / 1.946)
  for (let j = 0; j < count; j++) {
    const x = ((j + 0.5) / count - 0.5) * w
    if (Math.abs(x) > w / 2 - 1.76 && (!local || x * signum > 0)) continue
    q.box(x, H + 0.637, 0.817, 1.039, 0.777, 0.523, paint, 'ashlar')
    q.box(x, H + 1.086, 0.817, 1.126, 0.138, 0.612, chalk, 'render')
    q.box(x, H - 0.837, 1.048, 0.39, 0.84, 0.29, stone, 'render')
    q.box(x, H - 0.521, 1.131, 0.531, 0.21, 0.293, warm, 'render')
    if (!local && j % 2 === 1) {
      for (const s of both) {
        q.box(x, 2.96, s * 1.037, 0.257, 1.148, 0.103, black)
        q.box(x, 3.123, s * 1.061, 0.573, 0.21, 0.09, black)
        q.box(x, 2.31, s * 1.073, 0.62, 0.195, 0.39, stone, 'render')
        q.box(x, 3.59, s * 1.064, 0.55, 0.18, 0.31, stone, 'render')
      }
    }
  }
}
function gate(b, mats, x, z) {
  const h = wallWalk
  const g = at(b, x, 0, z, pi)
  const intrados = []
  const opening = 2.861,
    spring = 2.284,
    rise = 2.468
  for (let i = 0; i <= 24; i++) {
    const a = (pi * i) / 24
    intrados.push([opening * Math.cos(a), spring + rise * Math.sin(a)])
  }
  const roof = sideProfile([...intrados, [-opening, h], [opening, h]], 2.03, 0.005)
  const uv = roof.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.215, uv.getY(i) * 0.215)
  g.draw(roof, 0, 0, 0, paint, 'ashlar')
  g.box(0, h - 0.119, 0, 6.031, 0.23, 2.098, stone, 'render')
  g.box(0, h + 0.391, 0.873, 6.179, 0.793, 0.484, paint, 'ashlar')
  g.box(0, h + 0.819, 0.852, 6.214, 0.173, 0.587, chalk, 'render')
  g.box(0, h + 0.443, 1.387, 4.863, 0.914, 0.091, metal)
  g.add('pane', 0, h + 0.443, 1.443, 4.659, 0.794, 1, 0xffffff, sign(mats, 'F O R T E   S A V A', '#244452'))
  for (const t of both) {
    const q = at(b, x, 0, z + t * 0.785, t < 0 ? pi : 0)
    arch(q, 0, spring, 0.275, rise, opening, 0.466, 0.423, 17, cutStones)
    for (const s of both) {
      const u = s * 3.109
      for (let j = 0; j < 5; j++) {
        q.box(u, 0.212 + j * 0.45, 0.263, 0.56, 0.433, 0.494, cutStones[(j + 3) % 6], 'render')
      }
      q.box(u, 0.196, 0.27, 0.775, 0.399, 0.66, warm, 'render')
      q.box(u, 2.235, 0.307, 0.803, 0.262, 0.669, warm, 'render')
      q.box(u, 2.085, 0.284, 0.689, 0.131, 0.64, stone, 'render')
      q.box(u * 1.32, 2.614, 0.268, 0.34, 0.559, 0.149, metal)
      q.rod([u * 1.32, 2.749, 0.329], [u * 1.32, 3.135, 1.072], 0.06, metal)
      q.rod([u * 1.32, 3.135, 0.291], [u * 1.32, 3.135, 1.292], 0.065, metal)
      q.cyl(u * 1.32, 3.009, 1.138, 0.041, 0.328, 0.042, metal)
      lantern(q, u * 1.32, 2.405, 1.138, 0.929)
      if (t === -1) {
        const flagX = 6.49 * s
        q.rod([flagX - 1.214, 4.917, 0.619], [flagX + 1.214, 4.917, 0.619], 0.089, brass)
        q.rod([flagX, 4.79, 0.22], [flagX, 4.89, 0.63], 0.081, metal)
        const banner = sideProfile(
          [
            [-0.874, 0],
            [0.874, 0],
            [0.874, -2.925],
            [0, -3.52],
            [-0.874, -2.925],
          ],
          0.053,
          0.007,
        )
        q.draw(banner, flagX, 4.915, 0.625, blue)
        for (const j of both) {
          q.box(flagX + j * 0.783, 3.443, 0.66, 0.058, 2.937, 0.029, brass)
          q.rod([flagX + j * 0.79, 1.973, 0.661], [flagX, 1.493, 0.661], 0.05, brass)
        }
        crest(q, flagX, 3.331, 0.68, 1.19)
      }
    }
  }
  for (const s of both) {
    g.box(s * 2.912, 1.141, 0, 0.151, 2.295, 1.928, warm, 'ashlar')
    for (let j = 0; j < 4; j++) g.box(s * 2.812, 1.119, -0.775 + j * 0.46, 0.098, 2.199, 0.407, wood)
    for (let j = 0; j < 3; j++) g.box(s * 2.74, 0.377 + 0.744 * j, -0.079, 0.061, 0.12, 1.85, metal)
    g.draw(rim(0.131, 0.022, 16, 4), s * 2.697, 1.09, 0.451, brass, 'paint', 0, pi / 2)
    for (let i = 0; i < 2; i++) {
      g.box(s * (3.526 + i * 1.963), h + 0.629, 0.821, 1.023, 0.84, 0.519, paint, 'ashlar')
      g.box(s * (3.526 + i * 1.963), h + 1.084, 0.821, 1.14, 0.136, 0.613, chalk, 'render')
    }
  }
}
function court(b, x, z) {
  const g = at(b, x, 0, z)
  g.cyl(0, 0.03, 0, 14.1, 0.036, 14.1, 0xe5d5ba, 'pavement')
  g.cyl(0, 0.062, 0, 10.078, 0.027, 10.078, 0xd1b38b, 'render')
  g.cyl(0, 0.081, 0, 9.58, 0.022, 9.58, 0x807569, 'weathered')
  g.cyl(0, 0.101, 0, 9.225, 0.024, 9.225, warm, 'render')
  for (let i = 0; i < 16; i++) {
    const angle = (i * pi) / 8
    const tip = i % 2 ? 2.7 : 4.42
    for (const s of both) {
      const shape = sideProfile(
        [
          [0, 0],
          [s * 0.521, 1.215],
          [0, tip],
        ],
        0.012,
        0,
      )
      g.draw(shape, 0, 0.119, 0, s === 1 ? 0x9f6944 : 0x45565b, 'paint', -pi / 2, angle)
    }
  }
  g.cyl(0, 0.142, 0, 2.633, 0.032, 2.633, stone, 'pavement')
  for (const s of both) {
    for (let j = 0; j < 5; j++) {
      const h = 0.739 + 1.19 * j
      const v = 10.36 - j * 3.963
      const w = at(b, x + s * 10.84, 0, z + v, (-s * pi) / 2)
      if (s > 0 && j > 0) {
        w.box(0, 1.027, 0, 1.647, 1.972, 0.269, umber, 'render')
        w.draw(rim(0.685, 0.112, 16, 5, pi), 0, 1.861, 0.151, warm)
        w.box(0, 1.092, 0.131, 1.19, 1.738, 0.126, wood)
        w.cyl(0, 1.784, 0.123, 1.218, 0.144, 1.218, wood, 'paint', pi / 2)
        w.box(0, 0.098, 0.111, 1.695, 0.204, 0.562, stone, 'render')
        for (let k = 0; k < 3; k++) w.box(0, 0.426 + k * 0.66, 0.219, 1.219, 0.069, 0.052, metal)
      }
      if (s < 0) {
        const ledge = at(b, x - 10.931, 0, z + 7.022 - 4.23 * j)
        ledge.box(0, h, -0.2, 0.115, 0.478, 0.271, metal)
      }
    }
    const cx = s * 7.05
    g.box(cx, 0.248, 10.777, 3.63, 0.496, 0.59, stone, 'render')
    g.box(cx, 0.514, 10.777, 3.86, 0.088, 0.687, warm, 'render')
    for (let i = 0; i < 4; i++) {
      const u = cx - 1.47 + i * 0.943
      g.add(
        'pane',
        u,
        1.394 + 0.29 * Math.sin(i),
        10.694,
        2.89,
        3.199,
        1,
        0xadc794,
        'roses',
        0,
        pi - 0.39 + 0.29 * i,
      )
    }
  }
  // Inside handrail along the climb to the wall walk.
  for (let i = 0; i <= 9; i++) {
    const y = (wallWalk * i) / 9
    g.box(-8.439, y + 0.522, 7 - 2 * i, 0.087, 1.069, 0.087, metal)
    g.add('bud', -8.439, y + 1.039, 7 - 2 * i, 0.153, 0.126, 0.153, brass)
  }
  for (let h of [0.446, 1.023])
    g.rod([-8.439, h, 7], [-8.439, wallWalk + h, -11], 0.086, h > 1 ? wood : metal)
}
function gCorner(b, x, z) {
  const g = at(b, x, 0, z)
  g.box(0, wallWalk * 0.5, 0, 4.56, wallWalk, 4.56, paint, 'ashlar')
  g.box(0, wallWalk - 0.101, 0, 4.65, 0.197, 4.65, stone, 'render')
}
export function fortress(b, mats, x, z) {
  for (const s of both) {
    wall(at(b, x + s * 12, 0, z, (s * pi) / 2), 23, false)
    gCorner(b, x + s * 10.86, z + 10.86)
    wall(at(b, x + s * 8, 0, z - 12, pi), 10, true, -s)
    for (const t of both) turret(b, x + s * 12, z + t * 12, s, t)
  }
  wall(at(b, x, 0, z + 12), 26, false)
  gate(b, mats, x, z - 12)
  court(b, x, z)
  const random = dice(170)
  for (const s of both) {
    for (let j = 0; j < 17; j++) {
      const x1 = x + s * (4.8 + random() * 8)
      const h = 0.294 + random() * 1.134
      const z1 = z - 13.2 - random() * 0.957
      const g = at(b, x1, 0, z1, random() * pi)
      g.add('pane', 0, h * 0.461, 0, 2.48 * h, h * 1.51, 1, 0xe6e699, 'canopy')
      g.add('pane', 0, h * 0.541, 0, 1.78 * h, h * 1.736, 1, 0xbbc68b, 'canopy', 0.11, 1.45)
      if (j % 4 === 0) g.add('pane', 0, h * 0.641, 0, 2.411 * h, 1.553 * h, 1, 0xffeeec, 'roses', 0, 0.826)
    }
    for (let j = 0; j < 7; j++) {
      const g = at(b, x + s * (8.456 + 0.33 * j), 0, z - 13.27, 0.25 * Math.sin(j))
      g.add('pane', 0, 4.64, 0.154, 1.46, 2.151 + random() * 2.384, 1, 0xbcc582, 'canopy', -0.033, 0.073)
    }
    const g = at(b, x + 12 * s, 0, z - 12)
    g.cyl(0, 7.147, 0, 0.106, 3.656, 0.106, metal)
    g.add('bud', 0, 9.055, 0, 0.218, 0.256, 0.218, brass)
    g.draw(pennant, 0, 7.51, 0, s < 0 ? blue : 0xb63c27, 'signal')
  }
}
