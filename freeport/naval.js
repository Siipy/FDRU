// Wooden launches share a continuous lofted hull with the yachts. The chine,
// boot stripe, gunwale and deck follow the same station offsets.
import * as T from './vendor/three.module.min.js'
import { Batch, canvasMap } from './mesh.js'
import { at, fillet, grid, loft, rim, line, turn } from './craft.js'
import { yachts, pi, dice } from './layout.js'
const chalk = 0xfcefd4,
  navy = 0x133340,
  teak = 0xa77547,
  brass = 0xc49053,
  white = 0xfff8ea,
  glass = 0x1e3c49,
  rubber = 0x28262b,
  steel = 0x8c9b9c,
  red = 0xde4223
export function marineMaterials(mats) {
  const random = dice(945)
  const weave = canvasMap(256, 256, (c, n) => {
    c.fillStyle = '#e9dfcc'
    c.fillRect(0, 0, n, n)
    for (let j = 0; j < 256; j++) {
      c.fillStyle = 'rgba(81,53,32,' + random() * 0.084 + ')'
      c.fillRect(j, 0, 1, n)
      c.fillRect(0, j, n, 1)
    }
    for (let i of [0, 4, 249, 252]) {
      c.fillStyle = '#69553599'
      c.fillRect(0, i, n, 1)
    }
    for (let j = 0; j < 9; j++) {
      c.fillStyle = '#37281138'
      c.fillRect(j * 31, 7, 16, 1)
    }
  })
  weave.wrapT = weave.wrapS = T.RepeatWrapping
  mats.sail = new T.MeshStandardMaterial({
    vertexColors: true,
    map: weave,
    side: T.DoubleSide,
    roughness: 0.78,
    emissive: 0x111621,
  })
  mats.trim = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.21, roughness: 0.32 })
}
// Stations defined front to back. The same profile is used to locate the
// toerail and deck furniture, so they follow the sheer.
function hull(b, size, beam, color, launch = false) {
  const c = at(b, 0, 0, 0)
  const stations = launch ? 16 : 22
  const a = launch ? 0.38 : 0.49
  const sections = Array.from({ length: stations + 1 }, (_, i) => {
    const t = i / stations,
      f = 2 * t - 1
    const w =
      beam *
      (launch
        ? 0.7 + 0.3 * Math.sin(pi * (0.23 + 0.9 * t)) - 0.57 * Math.exp(-t * 8)
        : 0.08 + 1.04 * Math.sin(t * pi * 0.843) ** 0.77 - 0.084 * t)
    const y = a + (launch ? 0.22 : 0.32) * Math.pow(1 - t, 5) + 0.068 * t * t
    return { w, z: size * f, y }
  })
  function band(y1, y2, w1, w2, tint, deck = false) {
    const rows = sections.map(({ w, z, y }) => {
      const h = deck ? 1 : y / a
      const bottom = y1 * h,
        top = y2 * h
      return [
        [-w * w1, bottom, z],
        [w * w1, bottom, z],
        [w * w2, top, z],
        [-w * w2, top, z],
      ]
    })
    c.draw(loft(rows), 0, 0, 0, tint)
  }
  band(-0.55, 0.103, 0.52, 0.92, navy)
  band(0.093, a, 0.918, 1, chalk)
  band(0.124, 0.172, 0.944, 0.959, color)
  band(a - 0.115, a - 0.048, 1.012, 1.012, color)
  band(a - 0.027, a + 0.024, 1.017, 1.017, white)
  band(a + 0.019, a + 0.035, 0.925, 0.928, teak)
  for (let s of [-1, 1]) {
    const edge = sections.map(({ w, z, y }) => [s * 0.965 * w, y + 0.052, z])
    c.draw(line(edge, 0.029, stations, 4), 0, 0, 0, launch ? creamShade : teak)
  }
  return sections
}
const creamShade = 0xe7d2ae
const colors = [0x165062, 0x743523, 0x206063, 0xe27935, 0x225478]
function yacht(mats, id, cloth = true) {
  const out = new T.Group()
  const b = new Batch(mats, Infinity),
    c = at(b, 0, 0, 0)
  const paint = colors[id % colors.length],
    sections = hull(b, 4.08, 1.12, paint)
  c.draw(fillet(1.83, 0.42, 3.36, 0.14), 0, 0.701, 0.41, white)
  c.draw(fillet(1.79, 0.28, 2.92, 0.12), 0, 0.914, 0.36, glass)
  c.draw(fillet(1.86, 0.113, 3.09, 0.047), 0, 1.038, 0.39, white)
  c.box(0, 0.882, 1.94, 0.69, 0.69, 0.1, teak)
  for (let s of [-1, 1]) {
    c.box(0.72 * s, 0.746, 2.65, 0.29, 0.37, 1.14, white)
    for (let j = -1; j < 3; j++) c.box(s * 0.9, 0.905, j * 0.65, 0.041, 0.23, 0.1, white)
    const rail = []
    for (let i of [0, 2, 5, 9, 13, 17, 20, 22]) {
      const { w, z, y } = sections[i]
      c.cyl(s * w * 0.935, y + 0.26, z, 0.027, 0.54, 0.027, steel)
      rail.push([s * w * 0.935, y + 0.52, z])
    }
    c.draw(line(rail, 0.013, 26, 3), 0, 0, 0, steel)
    for (let j of [5, 9, 13, 16, 18]) {
      const { w, z, y } = sections[j]
      c.cyl(s * w * 0.995, y - 0.196, z, 0.164, 0.068, 0.164, navy, 'trim', 0, 0, pi / 2)
    }
    c.rod([1.07 * s, 0.66, 0.4], [0, 8.5, 0.42], 0.018, navy)
    c.rod([1.1 * s, 0.61, 1.48], [0, 7.68, 0.36], 0.012, navy)
    c.cyl(s * 0.903, 0.691, 2.54, 0.18, 0.23, 0.18, steel)
  }
  c.box(0, 0.73, 3.43, 1.47, 0.35, 0.38, white)
  c.cyl(0, 5.63, 0.19, 0.096, 9.23, 0.096, ivoryMast)
  c.box(0, 1.52, 1.97, 0.095, 0.114, 3.7, white)
  c.box(0, 6.46, 0.19, 2.3, 0.075, 0.13, white)
  c.rod([0, 10.14, 0.19], [0, 0.85, -4.01], 0.026, navy)
  c.rod([0, 10.14, 0.19], [0, 0.88, 3.94], 0.024, navy)
  c.rod([0, 1.52, 3.62], [0, 9.6, 0.19], 0.016, navy)
  c.cyl(0, 10.23, 0.19, 0.17, 0.21, 0.17, red, 'glow')
  if (cloth) {
    for (let side of [1, -1]) {
      const h = side === 1 ? 1.63 : 1.17,
        high = side === 1 ? 8.23 : 7.61,
        length = side === 1 ? 3.21 : 3.47
      const sail = (u, v) => {
        const bend = 0.48 * Math.sin(u * pi) * Math.pow(1 - v, 0.77)
        const z = 0.19 + side * (0.12 + u * length * (1 - v * 0.965))
        return [bend + 0.14 * u * (1 - v) * side, h + v * high + 0.13 * u * (1 - v), z]
      }
      c.draw(grid(10, 11, sail, 1, 6), 0, 0, 0, id === 1 && side === 1 ? 0xf5c292 : white, 'sail')
      for (let v of [0, 0.064, 0.088, 0.83]) {
        const mark = v === 0 ? 0.017 : v === 0.064 ? 0.016 : 0.008
        c.draw(
          grid(10, 1, (x, y) => sail(x, v + y * mark)),
          0.009,
          0,
          0,
          v === 0.064 ? paint : 0xb6a386,
          'canvas',
        )
      }
      for (let i of [0, 1]) {
        const p = []
        for (let k = 0; k <= 7; k++) p.push(sail(i, k / 7))
        c.draw(line(p, 0.013, 9, 3), 0, 0, 0, creamShade)
      }
    }
  } else {
    c.cyl(0, 1.62, 2, 0.21, 3.33, 0.24, paint, 'paint', pi / 2)
    c.draw(fillet(1.77, 0.13, 1.94, 0.05), 0, 1.98, 2.57, paint)
    for (let s of [-1, 1]) c.rod([s * 0.84, 0.88, 3.2], [s * 0.84, 1.98, 2.84], 0.04, steel)
  }
  c.draw(
    grid(9, 2, (u, v) => [
      Math.sin(u * 7) * 0.14,
      10.01 - 0.39 * v + 0.09 * Math.sin(u * 6),
      0.19 + u * 1.39 * (1 - 0.85 * v),
    ]),
    0,
    0,
    0,
    red,
    'canvas',
  )
  c.draw(rim(0.232, 0.065, 16), 0.37, 1.008, 3.68, red)
  b.finish(out)
  return out
}
const ivoryMast = 0xede8dc
export function flotilla(scene, mats) {
  const boats = yachts.map(([x, z, s, a, h], i) => {
    const g = yacht(mats, i, h !== 0)
    g.scale.setScalar(s)
    g.position.set(x, -1.32, z)
    scene.add(g)
    return { x, z, a, g }
  })
  return (p, t, q, sky) => {
    for (let [i, o] of boats.entries()) {
      let d = Math.hypot(o.x - p.x, o.z - p.z)
      o.g.visible = d < (q ? 234 : 63)
      if (!o.g.visible) continue
      const k = 1 + sky.wet * 0.74
      o.g.position.y = -1.35 + Math.sin(0.82 * t + i * 4.7) * 0.056 * k
      o.g.rotation.set(
        0.019 * Math.cos(0.79 * t + i) * k,
        o.a + Math.PI,
        0.026 * Math.sin(1.17 * t + i) * k,
        'YXZ',
      )
    }
  }
}
export function launch(mats, c) {
  const out = new T.Group(),
    b = new Batch(mats, Infinity),
    m = at(b, 0, 0, 0)
  hull(b, 2.17, 0.915, c, true)
  m.draw(fillet(1.61, 0.235, 0.672, 0.091), 0, 0.55, 0.73, c)
  m.draw(fillet(1.59, 0.105, 0.68, 0.049), 0, 0.705, 0.725, chalk)
  m.draw(fillet(1.23, 0.52, 0.38, 0.084), 0, 0.695, -0.381, chalk)
  for (let s of [-1, 1]) {
    m.draw(fillet(0.154, 0.24, 2.05, 0.056), s * 0.76, 0.55, 0.337, white)
    m.rod([s * 0.614, 0.75, -0.52], [s * 0.598, 1.239, -0.371], 0.061, steel)
    m.draw(
      line(
        [
          [s * 0.77, 0.57, -0.77],
          [s * 0.73, 0.826, -0.88],
          [s * 0.52, 0.871, -1.37],
          [s * 0.26, 0.882, -1.88],
          [s * 0.18, 0.651, -2.02],
        ],
        0.025,
        9,
        5,
      ),
      0,
      0,
      0,
      steel,
    )
    for (let z of [-0.06, 0.224, 0.51]) m.rod([s * 0.76, 0.678, z], [s * 0.76, 0.83, z], 0.045, steel)
    m.box(s * 0.76, 0.846, 0.224, 0.057, 0.05, 0.68, teak)
    m.cyl(0.729 * s, 0.699, -0.61, 0.086, 0.096, 0.086, s < 0 ? 0xd44322 : 0x2ac561, 'glow')
  }
  m.draw(fillet(1.46, 0.16, 0.373, 0.066), 0, 0.648, 1.76, chalk)
  m.box(0, 1.076, -0.439, 1.157, 0.34, 0.036, 0x486571, 'trim', 0.29)
  m.box(0, 1.253, -0.387, 1.2, 0.043, 0.065, steel)
  m.draw(rim(0.142, 0.024, 14), 0, 1.147, -0.128, rubber, 'paint', -0.31)
  m.cyl(0, 1.084, -0.225, 0.089, 0.29, 0.089, steel, 'paint', pi / 2 - 0.31)
  for (let j = 0; j < 3; j++)
    m.rod(
      [0, 1.147, -0.128],
      [0.128 * Math.sin(j * pi * 0.667), 1.147 + 0.128 * Math.cos(j * pi * 0.667), -0.128],
      0.018,
      steel,
    )
  for (let j = -3; j <= 3; j++) m.box(j * 0.12, 0.492, -1.309, 0.026, 0.033, 0.71, teak)
  m.draw(fillet(0.55, 0.77, 0.499, 0.11), 0, 0.304, 2.24, rubber)
  m.draw(fillet(0.566, 0.314, 0.51, 0.087), 0, 0.627, 2.239, navy)
  m.box(0, 0.573, 2.51, 0.463, 0.068, 0.029, red)
  m.draw(rim(0.257, 0.073, 22), -0.37, 0.79, 1.79, red, 'paint', pi / 2)
  for (let s of [-1, 1]) m.box(-0.37, 0.8, 1.79 + s * 0.26, 0.11, 0.153, 0.147, white)
  b.finish(out)
  return out
}
