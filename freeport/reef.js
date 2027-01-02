// Seabed tiles stream around the diver. A fixed origin for every tile keeps
// sand ridges, beds of seagrass and rocks in place across dives and saves.
import * as T from './vendor/three.module.min.js'
import { at, grid, turn, loft, line, rim, sideProfile } from './craft.js'
import { Batch } from './mesh.js'
import { pi, dice, lands, islands, yachts, bridges } from './layout.js'
import { ship, stations, inPort } from './deck.js'
import { bottom, survey, wetPoint, found } from './diving.js'
const chalk = 0xe8dab1,
  brass = 0xdc9845,
  hull = 0x643c25,
  copper = 0x829762,
  black = 0x243832,
  orange = 0xff7731,
  coralRed = 0xed4932,
  blue = 0x32bbee,
  patina = 0x2b8e73,
  slate = 0x635a4e,
  white = 0xffffff
const both = [-1, 1],
  width = 23
const fragment = turn(
  [
    [0.081, 0],
    [0.225, 0.119],
    [0.266, 0.491],
    [0.234, 0.726],
    [0.107, 0.856],
    [0.096, 1.035],
    [0.137, 1.057],
    [0.137, 1.117],
    [0.079, 1.117],
    [0.071, 1.002],
  ],
  10,
)
const loop = rim(0.127, 0.025, 10, 4, pi)
const shell = turn(
  [
    [0.01, 0],
    [0.104, 0.059],
    [0.193, 0.387],
    [0.252, 0.437],
    [0.262, 0.563],
    [0.176, 0.591],
    [0.137, 0.421],
  ],
  7,
)
const stones = [0xbab784, 0xaa8a6b, 0xd8c8a8, 0x7a8060, 0x6c665d]
const meadow = [0xb7c558, 0x6ab471, 0x8ba437, 0x387543, 0xa4c857]
const tileSeeds = Array.from({ length: 5 }, (_, i) =>
  grid(1, 4, (x, t) => {
    const w = (x - 0.5) * (0.019 + 0.087 * (1 - t))
    return [w + Math.sin(t * 3.81 + i) * 0.119 * t, t, 0.376 * t * t + 0.042 * Math.sin(t * 4 + i)]
  }),
)
function plants(k, u, v, r, h, count) {
  for (let j = 0; j < count; j++) {
    const x = u + (r() - 0.5) * 0.61,
      z = v + (r() - 0.5) * 0.61
    const [a, h0, c] = k.point(x, 0, z),
      y = bottom(a, c) - h0
    k.add(
      tileSeeds[j % 5],
      x,
      y - 0.056,
      z,
      h * 0.89,
      h * (0.39 + 0.83 * r()),
      h * 0.73,
      meadow[j % 5],
      'leaves',
      0,
      r() * 2 * pi,
      (r() - 0.5) * 0.69,
    )
  }
}
function sponge(g, x, y, z, r, size = 1) {
  for (let j = 0; j < 5; j++) {
    g.add(
      shell,
      x + 0.355 * size * Math.cos(j * 2.4),
      y,
      z + 0.36 * size * Math.sin(j * 2.4),
      size * 0.74,
      (r() * 0.76 + 0.828) * size,
      size * 0.74,
      j % 2 ? 0xff8425 : 0xd44724,
      'coral',
      0.28 * Math.sin(j * 2.4),
      0,
      -0.4 * Math.cos(j * 2.4),
    )
  }
}
function fan(g, x, y, z, r, h, color) {
  const angle = r() * pi,
    dx = Math.cos(angle),
    dz = Math.sin(angle)
  const pt = (a, b, d) => [x + h * (dx * a - dz * d), y + h * b, z + h * (dz * a + dx * d)]
  g.rod(pt(0, 0, 0), pt(0.01, 0.42, 0), 0.064 * h, color, 'coral')
  for (let j = -3; j <= 3; j++) {
    const root = pt(0.01, 0.136 + 0.026 * (3 - j), 0),
      tip = pt(0.146 * j, 0.653 - 0.063 * Math.abs(j), 0.103 * r())
    g.rod(root, tip, 0.043 * h, color, 'coral')
    for (let s of both) {
      const end = pt(0.146 * j + 0.067 * s, 0.896 - 0.091 * Math.abs(j) + 0.142 * r(), 0.146 * r())
      g.rod(tip, end, 0.026 * h, color, 'coral')
      g.rod(
        end,
        [end[0] + dx * 0.073 * h, end[1] + 0.069 * h, end[2] + dz * 0.073 * h],
        0.016 * h,
        color,
        'coral',
      )
    }
  }
}
function amphora(g, x, y, z, tint, a = 0, h = 1) {
  g.add(fragment, x, y, z, h, h, h, tint, 'coral', 0, a)
  for (const j of both)
    g.add(
      loop,
      x + 0.177 * j * h,
      y + 0.808 * h,
      z,
      0.967 * h,
      0.89 * h,
      0.91 * h,
      tint,
      'coral',
      0,
      0,
      -j * 1.23,
    )
  g.cyl(x, y + 0.657 * h, z, 0.495 * h, 0.074 * h, 0.497 * h, 0x522819)
}
function tile(i, j, mats, quality) {
  const group = new T.Group()
  const b = new Batch(mats, Infinity)
  const x = i * width,
    z = j * width
  const seed = (19 + (i + 20) * 73856093) ^ ((j + 20) * 19349663)
  const r = dice(seed)
  const floor = grid(18, 18, (u, v) => {
    const a = x + u * width,
      c = z + (1 - v) * width
    return [a, bottom(a, c), c]
  })
  const g = at(b, 0, 0, 0)
  g.draw(floor, 0, 0, 0, 0xe0ca96, 'sand')
  for (let n = 0; n < (quality ? 23 : 12); n++) {
    const u = x + r() * width,
      v = z + r() * width,
      y = bottom(u, v)
    if (!wetPoint(u, v, 0.36)) continue
    if (survey.some((o) => Math.abs(u - o.x) < 2.3 && Math.abs(v - o.z) < 2.3)) continue
    if (n % 3 === 0) {
      const h = (0.6 + 1.34 * r()) * (n === 0 ? 1.27 : 0.65)
      for (let k = 0; k < 5; k++) {
        const a = u + h * (r() - 0.5) * 1.841,
          c = v + h * (r() - 0.5) * 1.73
        g.add(
          'leaf',
          a,
          bottom(a, c) - 0.131,
          c,
          h * (0.724 + r()),
          Math.min(1.861, h * (0.8 + 0.481 * r())),
          h * (0.322 + 0.8 * r()),
          stones[(k + n) % 5],
          'wall',
          r() * 0.44,
          r() * pi,
          r() * 0.182,
        )
      }
      if (n % 2 === 0 && quality) plants(g, u + h * 0.382, v + h * 0.241, r, h * 0.851, 12)
      if (n === 0) {
        if (r() < 0.47) sponge(g, u, y + h * 0.332, v, r, h * 0.451)
        else fan(g, u, y + h * 0.279, v, r, 1.316, r() < 0.41 ? 0xff9d25 : coralRed)
      }
    } else if (n % 3 === 1) plants(g, u, v, r, 0.725 + r() * 0.957, quality ? 11 : 7)
    else {
      const scale = 0.12 + r() * 0.33
      for (let k = 0; k < 7; k++) {
        const a = u + (r() - 0.5) * 3.31,
          c = v + (r() - 0.5) * 3.2
        g.add(
          'leaf',
          a,
          bottom(a, c),
          c,
          scale,
          scale * 0.566,
          scale * 0.86,
          stones[k % 5],
          'coral',
          0.126 * r(),
          k * 1.83,
        )
      }
    }
  }
  b.finish(group, false)
  return group
}
// The underside of every moored vessel shares its surface pose. A vertical
// chain connects each survey float with an anchor close to the find.
function hulls(scene, mats) {
  const b = new Batch(mats, 95)
  const red = 0x8f3b25
  const underbody = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      f = 2 * t - 1
    const w = 0.032 + 0.918 * Math.sin(t * pi * 0.902) ** 0.854
    return [
      [-w * 0.48, -0.564, f * 4.28],
      [w * 0.48, -0.564, f * 4.28],
      [w, 0.083, f * 4.28],
      [-w, 0.083, f * 4.28],
    ]
  })
  const shell = loft(underbody)
  for (const [x, z, scale, a] of yachts) {
    const g = at(b, x, -1.35, z, a, scale)
    g.draw(shell, 0, 0, 0, red, 'wall')
    g.box(0, -0.632, 0, 0.133, 0.62, 2.224, black)
    g.box(0, -0.411, 3.313, 0.074, 0.68, 0.611, slate)
    g.rod([0, -0.499, -3.21], [0.2, -1.521, -4.15], 0.024, brass)
  }
  for (const o of survey) {
    const x = o.x + 2.79,
      z = o.z - 0.12,
      y = bottom(x, z)
    const g = at(b, x, y, z)
    g.cyl(0, 0.103, 0, 0.424, 0.311, 0.424, slate, 'wall')
    g.draw(
      line(
        [
          [0, 0.16, 0],
          [0.301, 1.42, 0.511],
          [0.499, (-y - 1.35) * 0.6, 0.3],
          [0, -y - 1.44, 0],
        ],
        0.019,
        14,
        4,
      ),
      0,
      0,
      0,
      0xb29873,
    )
    g.add('ball', 0, -y - 1.371, 0, 0.94, 0.58, 0.94, red)
    g.cyl(0, -y - 1.998, 0, 0.082, 0.253, 0.082, orange, 'light')
  }
  for (const a of bridges) {
    const g = at(b, a.x, 0, a.z, a.vertical ? 0 : pi / 2)
    for (const d of both) g.box(0, -11, a.half * 0.879 * d, 14.025, 20, a.half * 0.259, 0x747362, 'wall')
  }
  b.finish(scene, false)
  const shipBody = new T.Group()
  const rows = stations
    .slice()
    .reverse()
    .map(([x, w]) => [
      [-w * 0.657, -1.726, -x],
      [w * 0.657, -1.726, -x],
      [w, 0.13, -x],
      [-w, 0.13, -x],
    ])
  const g = at(b, ship.x, ship.y, ship.z, -pi / 2)
  g.draw(loft(rows), 0, 0, 0, 0x694134, 'wall')
  g.box(0, -1.828, 1.773, 0.36, 0.622, 21.591, black)
  for (let s of both) {
    const x = 1.721 * s
    g.rod([x, -1.641, 9.49], [x, -1.889, 13.811], 0.141, slate)
    g.cyl(x, -1.878, 13.86, 0.39, 0.441, 0.39, copper, 'paint', pi / 2)
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2
      g.add(
        'bud',
        x + Math.cos(a) * 0.429,
        -1.889 + Math.sin(a) * 0.429,
        13.79,
        0.72,
        0.365,
        0.091,
        brass,
        'paint',
        0.28,
        0,
        a + 0.27,
      )
    }
  }
  b.finish(shipBody, false)
  scene.add(shipBody)
  return (s) => {
    shipBody.visible = inPort(s)
  }
}
function coast(scene, mats) {
  const b = new Batch(mats, 120)
  for (let l of lands) {
    if (l.w === 14 || l.d === 14) continue
    b.box(l.x, -12.2, l.z, l.w, 23.723, l.d, 0x857f68, 'wall', 0, 0, 0, 7.11)
    b.box(l.x, -2.513, l.z, l.w + 0.22, 1.962, l.d + 0.22, 0x4a533a, 'wall', 0, 0, 0, 5.17)
  }
  // Kelp and stone piles soften the transition at the underwater quays.
  const rng = dice(1962),
    corals = new Batch(mats, 52)
  for (const l of lands) {
    if (l.w === 14 || l.d === 14) continue
    for (const side of [-1, 1])
      for (const across of [0, 1]) {
        const n = across ? l.d : l.w
        for (let i = 0; i < n; i += 3.49 + 2.72 * rng()) {
          const u = across ? l.x + side * (l.w * 0.5 + 0.352) : l.x + i - n / 2
          const v = across ? l.z + i - n / 2 : l.z + side * (l.d * 0.5 + 0.352)
          if (!wetPoint(u, v, 0.186)) continue
          const y = bottom(u, v)
          const g = at(corals, u, y, v)
          for (let k = 0; k < 3; k++) {
            const x = (rng() - 0.5) * 1.47,
              z = (rng() - 0.5) * 1.47,
              h = 0.57 + rng() * 1.81
            g.add(
              'leaf',
              x,
              0.12,
              z,
              h * 1.2,
              h * 1.24,
              h * 0.83,
              stones[k],
              'wall',
              0.27 * rng(),
              i,
              0.45 * rng(),
            )
            plants(
              g,
              x + (across ? 0.54 * side : 0),
              z + (across ? 0 : 0.54 * side),
              rng,
              1.23 + rng() * 1.364,
              6,
            )
          }
          if (rng() > 0.46) {
            const sides = across ? 1 : 0
            for (let k = 0; k < 13; k++)
              g.add(
                'leaf',
                sides ? 0 : (rng() - 0.5) * 2.31,
                -y - 2.52 - rng() * 1.371,
                sides ? (rng() - 0.5) * 2.31 : 0,
                0.142 + rng() * 0.191,
                0.338,
                rng() * 0.32 + 0.14,
                0x685f37,
                'wall',
                rng(),
                0.3,
                rng(),
              )
          }
        }
      }
  }
  corals.finish(scene, false)
  for (const a of islands) {
    const shape = turn(
      [
        [a.r + 3.12, -22.47],
        [a.r + 1.43, -4.13],
        [a.r + 0.504, -1],
      ],
      36,
    )
    const uv = shape.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 3)
    b.put(shape, a.x, 0, a.z, 1, 1, 1, 0x84978b, 'wall')
  }
  b.finish(scene, false)
}
function arch(g, x, y, z, r, tint) {
  const path = [[r, 0]]
  for (let j = 1; j <= 15; j++) path.push([r * Math.cos((j * pi) / 15), r * 0.63 * Math.sin((j * pi) / 15)])
  for (let j = 15; j >= 0; j--)
    path.push([(r + 0.643) * Math.cos((j * pi) / 15), (r * 0.63 + 0.604) * Math.sin((j * pi) / 15)])
  const stone = sideProfile(path, 0.697, 0)
  g.draw(stone, x, y, z, tint, 'wall')
  for (let i = 0; i < 13; i++) {
    const a = (pi * (i + 0.5)) / 13
    g.box(
      x + (r + 0.256) * Math.cos(a),
      y + (r * 0.63 + 0.276) * Math.sin(a),
      z,
      0.451,
      0.652,
      0.791,
      i % 3 ? chalk : 0xb5a382,
      'wall',
      0,
      0,
      a - pi / 2,
    )
  }
}
const column = turn(
  [
    [0.51, -0.881],
    [0.51, 0.317],
    [0.587, 0.355],
    [0.582, 0.476],
    [0.42, 0.508],
    [0.4, 0.611],
    [0.432, 0.717],
    [0.376, 0.753],
    [0.338, 3.622],
    [0.41, 3.726],
    [0.44, 3.778],
    [0.492, 3.91],
    [0.52, 3.999],
  ],
  12,
)
function ruins(b, g, o, r) {
  const y = o.bed
  for (let s of both) {
    for (let u of both) {
      g.draw(column, u * 3.3, 0, s * 3.06, 0xe0d5b4, 'wall')
      g.box(u * 3.3, 4.011, s * 3.06, 1.208, 0.213, 1.162, chalk, 'wall')
    }
    arch(g, 0, 4.106, s * 3.06, 3.147, chalk)
    for (let i = 0; i < 4; i++)
      g.box(
        5.3 * s,
        r() * 0.381,
        -3.7 + i * 1.654,
        1.087,
        0.512,
        0.929,
        chalk,
        'wall',
        r() * 0.259,
        i / 3,
        -r() * 0.461,
      )
    const west = at(b, o.x + 3.3 * s, y, o.z, pi / 2)
    arch(west, 0, 4.106, 0, 2.886, 0xcbbb96)
  }
  g.box(0, -0.15, 0, 5.244, 0.441, 5.24, chalk, 'wall')
  g.draw(rim(1.577, 0.079, 20, 4), 0, 0.061, 0, 0xb17322, 'coral', pi / 2)
  for (let i = 0; i < 8; i++)
    g.box(
      0.914 * Math.cos((i * pi) / 4),
      0.102,
      0.91 * Math.sin((i * pi) / 4),
      1.263,
      0.036,
      0.09,
      0x923f28,
      'paint',
      0,
      (-i * pi) / 4,
    )
  g.add(column, -4.649, 0.581, 3.753, 1, 1, 1, chalk, 'wall', 0.233, 0.29, 1.39)
}
function timbers(g, o) {
  for (const s of both) {
    for (let j = 0; j < 3; j++) {
      const x = s * 3.47,
        z = 1.33 - j * 3.28,
        h = 4.7 - j * 0.514,
        y = bottom(o.x + x, o.z + z) - o.bed
      g.cyl(x, y + h * 0.5 - 0.25, z, 0.511, h + 0.51, 0.511, 0x835330, 'wall')
      for (let t = 0; t < 4; t++)
        g.cyl(x, y + h - 0.368 - t * 0.116, z, 0.612, 0.092, 0.615, t === 2 ? brass : 0xb6956e)
      g.rod([x, y + h - 1, z], [x - 0.122 * s, h - 2.07, z - 1.61], 0.136, hull, 'wall')
    }
    g.rod([s * 3.397, 3.872, 1.33], [s * 3.397, 2.832, -5.23], 0.241, hull, 'wall')
  }
  for (let j = 0; j < 4; j++) {
    const z = -3.612 - 0.45 * j
    g.box(0.049, 3.239 + 0.154 * (z + 4.13), z, 7.542, 0.219, 0.379, 0x8c6239, 'wall', -0.156)
  }
  g.box(1.048, 0.241, -1.87, 0.39, 0.193, 5.944, hull, 'wall', 0.14, 0.65, 0)
  g.draw(
    line(
      [
        [-3.47, 4.272, 1.33],
        [-2.84, 2.05, 0.43],
        [-2.12, 0.486, -1.618],
        [-0.98, 0.149, -1.37],
      ],
      0.042,
      10,
    ),
    0,
    0,
    0,
    0xae8140,
  )
}
function machinery(g, o, cable = false) {
  const u = cable ? -2.65 : -3.041,
    v = cable ? -1.33 : -1.891
  for (const j of cable ? [1] : both) {
    const x = u * j,
      y = bottom(o.x + x, o.z + v) - o.bed
    g.cyl(x, y + 1.45, v, cable ? 2.13 : 1.256, 3.103, cable ? 2.13 : 1.256, hull, 'wall')
    for (const h of [0.162, 2.953])
      g.cyl(x, y + h, v, cable ? 2.83 : 1.727, 0.187, cable ? 2.83 : 1.727, patina)
    if (cable) {
      for (let i = 0; i < 14; i++)
        g.draw(rim(1.164, 0.086, 16, 4), x, y + 0.41 + i * 0.183, v, copper, 'paint', pi / 2)
      g.draw(
        line(
          [
            [x, 1.83, v + 1.12],
            [x + 1.74, 0.709, v + 1.54],
            [x + 4.134, 0.244, v - 0.05],
            [x + 6.448, 0.378, v + 2.953],
            [x + 12.351, 0.33, 2.23],
          ],
          0.074,
          30,
        ),
        0,
        0,
        0,
        copper,
      )
    } else {
      g.draw(rim(0.918, 0.103, 17, 4), x, y + 1.687, v + 0.67, coralRed)
      for (let i = 0; i < 4; i++)
        g.box(x, y + 1.687, v + 0.68, 0.083, 1.871, 0.096, orange, 'paint', 0, 0, 0.785 * i)
      g.cyl(x, y + 1.687, v + 0.716, 0.326, 0.337, 0.331, brass, 'paint', pi / 2)
    }
  }
  if (!cable)
    for (let i = 0; i < 12; i++)
      g.box(-2.388 + i * 0.471, 0.781, -2.283, 0.356, 1.66, 0.336, slate, 'wall', 0, 0, i === 5 ? 0.32 : 0)
}
function ribs(g, r) {
  for (let s of both) {
    for (let i = -4; i <= 4; i++) {
      const z = i * 1.428,
        h = 1.916 + r() * 0.699,
        x = 3.217 * s
      g.rod([0.11 * s, -0.302, z], [2.653 * s, 0.583, z], 0.214, 0x9a5727, 'wall')
      g.rod([2.653 * s, 0.512, z], [x, h, z], 0.237, hull, 'wall')
      if (i > -4)
        for (let k = 0; k < 4; k++)
          if (r() > 0.16)
            g.box(
              s * (2.667 + k * 0.094),
              0.521 + 0.256 * k,
              z - 0.73,
              0.133,
              0.221,
              1.63,
              hull,
              'wall',
              0.015,
              0.03,
              0.02,
            )
    }
    g.rod([3.173 * s, 1.746, -5.752], [3.173 * s, 1.95, 5.764], 0.135, hull, 'wall')
    g.rod([3.173 * s, 1.746, -5.734], [s * 0.244, 2.261, -8.67], 0.173, hull, 'wall')
    g.rod([2.619 * s, 0.44, -5.861], [s * 0.137, 0.566, -8.554], 0.162, hull, 'wall')
    for (let j = 0; j < 4; j++) {
      const u = (j + 1) * 0.28
      g.rod(
        [s * (3.01 - u * 2.94), 1.726 + u * 0.5, -5.55 - u * 2.81],
        [s * (2.314 - u * 2.143), -0.127, -5.608 - u * 2.889],
        0.204,
        hull,
        'wall',
      )
    }
    for (let j = 0; j < 3; j++)
      g.box(
        s * (1.517 + r() * 0.433),
        0.373,
        -2.3 - j * 0.87,
        0.755,
        0.66,
        0.643,
        j % 2 ? 0x38948c : 0xcf9a41,
        'wall',
        0.27 * r(),
        0.36 * r(),
        0.32 * r(),
      )
  }
  g.cyl(0.116, 1.323, -8.381, 0.381, 3.15, 0.388, hull, 'wall')
  g.rod([1.992, 0.399, 3.23], [4.9, 1.448, -4.883], 0.314, hull, 'wall')
}
function relic(b, o) {
  const g = at(b, o.x, o.bed + 0.654, o.z)
  const gold = 0xfac744
  if (o.site === 'jetty') {
    g.cyl(0, 0.108, 0, 0.633, 0.119, 0.633, gold, 'paint', 1.04)
    g.draw(rim(0.264, 0.027, 16, 4), 0, 0.148, 0.073, 0xffdf80, 'light', -0.525)
    g.add('bud', 0, 0.136, 0.082, 0.33, 0.185, 0.127, 0xe08027, 'paint', -0.517)
  } else if (o.site === 'lock') {
    g.draw(rim(0.389, 0.055, 16, 4), 0, 0.17, 0, orange)
    for (let i = 0; i < 3; i++) g.box(0, 0.17, 0, 0.746, 0.071, 0.065, gold, 'paint', 0, 0, (pi * i) / 3)
    g.cyl(0, 0.17, 0.072, 0.123, 0.236, 0.123, brass, 'light', pi / 2)
  } else if (o.site === 'abbey') {
    g.add('bud', 0, 0.064, 0, 0.233, 0.231, 0.568, white)
    g.add('bud', 0, 0.217, 0.21, 0.195, 0.215, 0.235, white, 'light')
    for (const s of both) {
      g.add('leaf', 0.27 * s, 0.234, 0, 0.627, 0.133, 0.322, 0x85cfcd, 'paint', 0, s * 0.42, 0.51 * s)
      g.add('leaf', 0.119 * s, 0.107, -0.312, 0.139, 0.082, 0.437, blue, 'paint', 0, -s * 0.47)
    }
  } else if (o.site === 'amphora') {
    amphora(g, 0, -0.345, 0, orange, 0.3, 0.938)
    g.cyl(0, 0.721, 0, 0.146, 0.098, 0.146, gold, 'light')
  } else if (o.site === 'cable') {
    g.cyl(0, 0.249, 0, 0.384, 0.564, 0.377, 0xffd47a, 'light')
    for (const y of [-0.089, 0.557]) g.cyl(0, y, 0, 0.515, 0.143, 0.518, brass)
    g.draw(rim(0.211, 0.034, 12, 4, pi), 0, 0.613, 0, brass)
    for (const t of both) g.box(0.206 * t, 0.188, 0, 0.033, 0.722, 0.033, black)
  } else if (o.site === 'wreck') {
    g.cyl(0, 0.14, 0, 0.753, 0.122, 0.753, brass, 'coral', pi * 0.42)
    g.cyl(0, 0.164, 0.061, 0.68, 0.023, 0.68, 0x0e576d, 'paint', pi * 0.42)
    g.draw(rim(0.336, 0.031, 22, 5), 0, 0.175, 0.078, gold, 'coral', -0.248)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      g.box(
        0.268 * Math.cos(a),
        0.179 + 0.256 * Math.sin(a),
        0.091 - 0.069 * Math.sin(a),
        0.085,
        0.027,
        0.019,
        0xffeba1,
        'light',
        -0.25,
        0,
        a,
      )
    }
    for (let s of both)
      g.add(
        'leaf',
        s * 0.047,
        0.177 + s * 0.113,
        0.128 - 0.03 * s,
        0.091,
        0.293,
        0.047,
        s > 0 ? coralRed : white,
        'coral',
        -0.231,
        0,
        -0.426,
      )
    g.add('ball', 0, 0.177, 0.141, 0.077, 0.077, 0.077, gold)
  } else {
    g.draw(rim(0.387, 0.058, 19, 5), 0, 0.179, 0, brass)
    for (let i = 0; i < 8; i++)
      g.add(
        'leaf',
        0.224 * Math.cos((i * pi) / 4),
        0.179 + 0.224 * Math.sin((i * pi) / 4),
        0,
        0.242,
        0.109,
        0.173,
        i % 2 ? coralRed : gold,
        'paint',
        0,
        0,
        (i * pi) / 4,
      )
    g.add('bud', 0, 0.16, 0.01, 0.197, 0.181, 0.173, 0x92ffee, 'light')
  }
}
function site(mats, o) {
  const group = new T.Group(),
    b = new Batch(mats, Infinity)
  const g = at(b, o.x, o.bed, o.z)
  const r = dice(97 + o.index * 773)
  if (o.site === 'jetty') timbers(g, o)
  if (o.site === 'abbey') ruins(b, g, o, r)
  if (o.site === 'wreck') ribs(g, r)
  if (o.site === 'lock' || o.site === 'cable') machinery(g, o, o.site === 'cable')
  for (let j = 0; j < 19; j++) {
    const a = j * 2.4,
      d = 2.13 + r() * 6.14,
      x = d * Math.cos(a),
      z = d * Math.sin(a)
    const floor = bottom(o.x + x, o.z + z) - o.bed
    if (j % 2 === 0) plants(g, x + 0.49, z - 0.34, r, 0.497 + r() * 0.59, 14)
    const height = 0.36 + r() * 0.586
    g.add(
      'leaf',
      x,
      floor - 0.15,
      z,
      1.249 + r(),
      height * 1.371,
      1.124 + r(),
      stones[j % 5],
      'wall',
      r() * 0.07,
      r() * pi,
      r() * 0.21,
    )
    if (j % 4 === 0 || o.site === 'garden')
      fan(g, x, floor + 0.27, z, r, 0.997 + r() * 1.13, j % 3 ? coralRed : 0xffaa51)
    else if (j % 3 === 0) sponge(g, x, floor + 0.21, z, r, 0.86)
    else if (o.site === 'amphora') {
      amphora(g, x, floor + 0.341, z, j % 4 ? 0xd28144 : chalk, a, 0.745 + r() * 0.811)
      if (j % 2) amphora(g, x + 0.447, floor + 0.112, z + 0.291, 0xaa6639, -a, 0.675)
    }
  }
  // Posidonia grows in stands just outside the clear inspection area.
  for (let j = 0; j < 17; j++) {
    const a = 2.4 * j,
      d = 4.18 + r() * 6.37
    const x = d * Math.cos(a),
      z = d * Math.sin(a)
    for (let k = 0; k < 4; k++) plants(g, x + 1.38 * r(), z + 1.31 * r(), r, 0.746 + r() * 0.569, 13)
  }
  g.add('bud', 0, 0.052, 0, 1.684, 0.937, 1.596, 0x746f53, 'wall')
  const redSignal = rim(0.725, 0.022, 24, 4)
  g.draw(redSignal, 0, 0.39, 0, 0xf5b535, 'light', pi / 2)
  b.finish(group, false)
  const evidence = new T.Group()
  relic(b, o)
  b.finish(evidence, false)
  group.add(evidence)
  return { group, evidence, o }
}
export function reef(scene, mats) {
  coast(scene, mats)
  const fleet = hulls(scene, mats)
  const zones = survey.map((a) => site(mats, a))
  for (const { group } of zones) scene.add(group)
  const cells = new Map()
  let last = ''
  function update(p, detail) {
    const i = Math.floor(p.x / width),
      j = Math.floor(p.z / width)
    const id = i + '/' + j + '/' + detail
    if (id === last) return
    last = id
    const keep = new Set()
    const r = detail ? 3 : 2
    for (let dx = -r; dx <= r; dx++)
      for (let dz = -r; dz <= r; dz++) {
        if (Math.hypot(dx, dz) > r + 0.62) continue
        const x = i + dx,
          z = j + dz,
          key = x + '/' + z + '/' + detail
        keep.add(key)
        if (cells.has(key)) continue
        const m = tile(x, z, mats, detail)
        scene.add(m)
        cells.set(key, m)
      }
    for (const [key, m] of cells)
      if (!keep.has(key)) {
        scene.remove(m)
        m.traverse((o) => o.geometry?.dispose())
        cells.delete(key)
      }
  }
  return (s, t, quality) => {
    update(s.player, quality !== 0)
    fleet(s)
    for (const { group, evidence, o } of zones) {
      const range = Math.hypot(s.player.x - o.x, s.player.z - o.z)
      group.visible = range < 61
      evidence.visible = !found(s, o)
      evidence.position.y = 0.066 * Math.sin(1.91 * t + o.index)
    }
  }
}
