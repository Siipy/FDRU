// The passenger wears a dedicated drysuit below water. Local -Z points
// forward. Flexible hips, knees and independent fins drive the flutter kick.
import * as T from './vendor/three.module.min.js'
import { Batch } from './mesh.js'
import { at, grid, line, turn, fillet, loft, rim } from './craft.js'
import { pi, dice, clamp } from './layout.js'
import { bottom } from './diving.js'
const rubber = 0x182732,
  black = 0x0b1c22,
  jacket = 0xf18b23,
  yellow = 0xffcb43,
  silver = 0xbab8ad,
  teal = 0x19838c,
  blue = 0x176398,
  white = 0xfaf3db
export function diver(scene, mats) {
  const b = new Batch(mats, Infinity)
  const part = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  const root = part(scene),
    body = part(root),
    g = at(b, 0, 0, 0)
  const figure = (a) =>
    loft(
      a.map(([z, w, h, y = 0]) =>
        Array.from({ length: 14 }, (_, i) => [w * Math.cos((i * pi) / 7), y + h * Math.sin((i * pi) / 7), z]),
      ),
    )
  const suit = figure([
    [-0.471, 0.105, 0.073],
    [-0.404, 0.202, 0.093],
    [-0.282, 0.223, 0.133],
    [-0.137, 0.204, 0.14],
    [0.087, 0.17, 0.121],
    [0.191, 0.178, 0.126],
    [0.269, 0.151, 0.09],
    [0.335, 0.105, 0.061],
  ])
  g.draw(suit, 0, 0, 0, black)
  g.add('ball', 0, 0.019, -0.501, 0.164, 0.146, 0.227, rubber)
  g.add('ball', 0, 0.019, -0.618, 0.233, 0.254, 0.292, rubber)
  g.draw(fillet(0.211, 0.103, 0.114, 0.028), 0, 0.028, -0.724, yellow)
  g.draw(fillet(0.197, 0.083, 0.085, 0.017), 0, 0.033, -0.753, blue)
  g.box(0, 0.033, -0.8, 0.018, 0.083, 0.02, rubber)
  g.cyl(0, -0.061, -0.749, 0.087, 0.081, 0.087, silver, 'paint', pi / 2)
  g.cyl(0, -0.061, -0.794, 0.061, 0.018, 0.061, black, 'paint', pi / 2)
  g.add('ball', 0, 0.115, -0.627, 0.175, 0.084, 0.178, jacket)
  g.draw(fillet(0.392, 0.174, 0.539, 0.055), 0, 0.076, -0.087, teal)
  g.box(0, 0.116, 0.14, 0.393, 0.055, 0.081, rubber)
  for (const s of [-1, 1]) {
    g.box(0.18 * s, 0.101, -0.114, 0.087, 0.093, 0.477, jacket)
    g.cyl(0.086 * s, 0.218, -0.051, 0.167, 0.506, 0.166, s === 1 ? silver : yellow, 'paint', pi / 2)
    g.add('ball', 0.086 * s, 0.217, -0.293, 0.162, 0.161, 0.181, s === 1 ? silver : yellow)
    g.cyl(0.086 * s, 0.212, -0.381, 0.073, 0.071, 0.071, silver, 'paint', pi / 2)
    g.cyl(0.086 * s, 0.218, 0.209, 0.175, 0.066, 0.174, rubber, 'paint', pi / 2)
    for (let z of [-0.19, 0.072]) g.cyl(0.086 * s, 0.218, z, 0.176, 0.048, 0.175, rubber, 'paint', pi / 2)
    g.draw(
      line(
        [
          [0.086 * s, 0.213, -0.402],
          [0.26 * s, 0.255, -0.411],
          [0.321 * s, 0.191, -0.472],
          [0.186 * s, 0.007, -0.543],
          [0.137 * s, -0.127, -0.661],
          [0, -0.058, -0.746],
        ],
        0.016,
        12,
        5,
      ),
      0,
      0,
      0,
      s === 1 ? black : yellow,
    )
    g.add('ball', s * 0.229, 0, -0.305, 0.153, 0.173, 0.188, jacket)
    g.rod([s * 0.213, 0.011, -0.333], [s * 0.379, -0.163, -0.548], 0.118, rubber)
    g.add('ball', s * 0.38, -0.161, -0.543, 0.119, 0.117, 0.117, rubber)
    g.rod([s * 0.373, -0.168, -0.548], [s * 0.198, -0.187, -0.824], 0.102, black)
    g.add('ball', s * 0.167, -0.187, -0.883, 0.106, 0.091, 0.186, rubber, 'paint', 0, 0.34 * s)
    g.cyl(s * 0.263, -0.187, -0.719, 0.128, 0.076, 0.125, jacket, 'paint', pi / 2, 0.552 * s)
  }
  g.cyl(0.169, -0.153, -0.972, 0.07, 0.241, 0.07, silver, 'paint', pi / 2)
  g.cyl(0.169, -0.154, -1.09, 0.122, 0.079, 0.122, yellow, 'paint', pi / 2)
  g.cyl(0.169, -0.154, -1.13, 0.087, 0.019, 0.087, white, 'light', pi / 2)
  b.finish(body, false)
  const tips = []
  for (let s of [-1, 1]) {
    const hip = part(body, s * 0.098, 0.001, 0.221)
    const knee = part(hip, 0, 0, 0.394),
      ankle = part(knee, 0, 0, 0.387)
    g.draw(
      figure([
        [-0.052, 0.068, 0.061],
        [0.021, 0.082, 0.092],
        [0.169, 0.076, 0.091],
        [0.369, 0.054, 0.061],
        [0.422, 0.041, 0.052],
      ]),
      0,
      0,
      0,
      rubber,
    )
    g.cyl(0, 0, 0.231, 0.169, 0.052, 0.185, jacket, 'paint', pi / 2)
    b.finish(hip, false)
    g.draw(
      figure([
        [-0.035, 0.05, 0.061],
        [0.078, 0.064, 0.077],
        [0.177, 0.061, 0.067],
        [0.347, 0.041, 0.048],
        [0.406, 0.044, 0.041],
      ]),
      0,
      0,
      0,
      rubber,
    )
    g.cyl(0, 0, 0.175, 0.128, 0.113, 0.141, teal, 'paint', pi / 2)
    b.finish(knee, false)
    g.add('ball', 0, 0, 0.047, 0.104, 0.129, 0.227, black)
    const fin = grid(3, 5, (u, v) => [
      (u - 0.5) * (0.13 + 0.149 * v),
      -0.03 - 0.127 * v * v + 0.026 * Math.cos(u * pi),
      0.032 + 0.536 * v - 0.026 * Math.sin(u * pi),
    ])
    g.draw(fin, 0, 0, 0, yellow, 'coral')
    for (let k of [-1, 1])
      g.draw(
        line(
          [
            [0.051 * k, 0.032, -0.002],
            [0.064 * k, 0.006, 0.174],
            [0.112 * k, -0.047, 0.33],
            [0.132 * k, -0.119, 0.536],
          ],
          0.018,
          6,
          4,
        ),
        0,
        0,
        0,
        black,
      )
    b.finish(ankle, false)
    tips.push({ s, hip, knee, ankle })
  }
  root.name = 'Survey diver'
  return (p, d, visible) => {
    root.visible = visible
    if (!visible) return
    root.position.set(p.x, p.y, p.z)
    const incline = Math.atan2(p.vy, Math.max(2.475, p.speed))
    root.rotation.set(clamp(incline, -0.946, 0.987), p.face, 0.089 * Math.cos(d.stroke), 'YXZ')
    body.position.y = 0.061 * Math.sin(d.stroke * 0.59)
    for (const { s, hip, knee, ankle } of tips) {
      hip.rotation.x = 0.105 + s * 0.321 * Math.sin(d.stroke)
      hip.rotation.y = s * 0.134
      knee.rotation.x = -0.372 + s * 0.291 * Math.cos(d.stroke)
      ankle.rotation.x = 0.141 + s * 0.369 * Math.cos(d.stroke - 0.67)
    }
  }
}
function bream(mats) {
  const b = new Batch(mats, Infinity),
    g = at(b, 0, 0, 0)
  const hull = loft(
    [
      [-0.418, 0.014, 0.018],
      [-0.35, 0.061, 0.067],
      [-0.218, 0.092, 0.118],
      [-0.087, 0.103, 0.164],
      [0.047, 0.092, 0.143],
      [0.184, 0.074, 0.099],
      [0.31, 0.037, 0.056],
      [0.392, 0.018, 0.026],
    ].map(([z, w, h]) =>
      Array.from({ length: 9 }, (_, j) => [
        Math.cos((j * 2 * pi) / 9) * w,
        Math.sin((j * 2 * pi) / 9) * h,
        z,
      ]),
    ),
  )
  g.draw(hull, 0, 0, 0, 0xc6dfd2, 'fish')
  for (const s of [-1, 1]) {
    g.add('leaf', s * 0.03, 0.107 * s, 0.43, 0.037, 0.251, 0.164, 0xffbc52, 'fish', s * 0.49)
    g.add('leaf', 0, s * 0.139, -0.046, 0.046, 0.182, 0.347, s === 1 ? 0x437e83 : 0xe7be56, 'fish', 0.127 * s)
    g.add('leaf', 0.091 * s, -0.049, -0.008, 0.138, 0.052, 0.216, 0xfacf57, 'fish', 0, 0.413 * s)
    g.add('leaf', 0.082 * s, 0.038, -0.255, 0.047, 0.047, 0.056, black, 'fish')
    g.rod([0.086 * s, 0.016, -0.226], [0.102 * s, 0.012, 0.089], 0.028, 0xffb12d, 'fish')
    g.rod([0.098 * s, 0.077, -0.109], [0.098 * s, -0.088, -0.066], 0.027, 0x385761, 'fish')
  }
  const tmp = new T.Group()
  b.finish(tmp, false)
  return tmp.children[0].geometry
}
export function shoals(scene, mats) {
  const mesh = new T.InstancedMesh(bream(mats), mats.fish, 85)
  mesh.frustumCulled = false
  const axis = new T.Object3D(),
    r = dice(571)
  const fish = Array.from({ length: 85 }, (_, i) => ({
    x: (r() - 0.5) * 6,
    y: (r() - 0.5) * 3.3,
    z: (r() - 0.5) * 4.1,
    wave: r() * 6,
    size: 0.263 + r() ** 2 * 0.637,
    index: Math.floor(i / 17),
  }))
  scene.add(mesh)
  let ix = 0,
    iz = 0
  return (p, t, quality) => {
    if (Math.hypot(ix - p.x, iz - p.z) > 45) {
      ix = p.x
      iz = p.z
    }
    let seen = 0
    for (let f of fish) {
      if (!quality && seen > 33) break
      const n = f.index,
        rad = 6 + n * 2.7,
        a = t * (0.164 + n * 0.016) + n * 2.39
      let x = ix + Math.sin(a) * rad + f.x,
        z = iz + Math.cos(a) * rad + f.z
      const y = Math.min(
        -2.23,
        Math.max(bottom(x, z) + 1.14, -6.113 - n * 1.381 + f.y + 0.53 * Math.sin(t * 0.814 + f.wave)),
      )
      const dx = x - p.x,
        dz = z - p.z
      const fear = clamp(3.5 - Math.hypot(dx, dz, y - p.y), 0, 3.5)
      x += fear * 0.431 * dx
      z += fear * 0.431 * dz
      axis.position.set(x, y, z)
      axis.rotation.set(
        0.059 * Math.cos(t * 0.814 + f.wave),
        a - pi / 2 + 0.16 * Math.cos(t + f.wave),
        0.136 * Math.sin(t * 0.6 + f.wave),
        'YXZ',
      )
      axis.scale.setScalar(f.size * (n === 1 ? 1.26 : 1))
      axis.updateMatrix()
      mesh.setMatrixAt(seen++, axis.matrix)
    }
    mesh.count = seen
    mesh.instanceMatrix.needsUpdate = true
  }
}
