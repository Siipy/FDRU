// San Luca – Belvedere. Fixed structures are baked into city tiles. Only
// the counterweighted cabins and their running gear move independently.
import * as T from './vendor/three.module.min.js'
import { Batch, sign } from './mesh.js'
import { at, fillet } from './craft.js'
import { cableStops, altitude, pi, dist } from './layout.js'
import { cabin, lane, deckAt, spans, terminal } from './funivia.js'
const teal = 0x1e5259,
  blue = 0x173338,
  black = 0x162224,
  gold = 0xffb638,
  cream = 0xfff3cf,
  iron = 0x485757,
  orange = 0xd4401c,
  white = 0xffffff,
  timber = 0x965435
const both = [-1, 1],
  height = 3.89
function station(b, mats, a, i) {
  const g = at(b, a.x, a.y, a.z, i ? pi : 0)
  const print = (u, h, v, w, txt, bg) => g.add('pane', u, h, v, w, w * 0.172, 1, white, sign(mats, txt, bg))
  // The main platform has two open lanes and a covered ticket vestibule.
  g.box(0, 0.051, 0, 10.9, 0.483, 7.28, 0xf1d3a9, 'quay')
  g.box(0, 0.369, 2.72, 10.95, 0.35, 1.81, cream, 'pavement')
  g.box(0, 0.384, 3.823, 4.292, 0.313, 0.426, cream, 'pavement')
  for (let j = 0; j < 3; j++)
    g.box(0, 0.046 + j * 0.1, 4.604 - 0.33 * j, 4.43, 0.16, 0.372, j % 2 ? 0xe9d3b1 : cream, 'quay')
  g.box(0, 0.374, -0.78, 2.11, 0.333, 5.38, 0xead7b3, 'pavement')
  g.box(0, 0.518, -0.82, 1.34, 0.09, 5.26, 0xb27150, 'brick')
  for (const s of both) {
    const u = s * 5.051
    g.box(s * 4.934, 0.392, -0.75, 1.07, 0.303, 5.52, cream, 'pavement')
    g.box(s * 4.44, 0.55, -0.75, 0.112, 0.033, 5.5, gold)
    g.box(s * 1.02, 0.55, -0.75, 0.105, 0.033, 5.5, gold)
    g.box(u, 0.883, -0.133, 0.491, 0.88, 6.58, 0xe1ad77, 'brick')
    g.box(u, 1.38, -0.133, 0.569, 0.144, 6.67, cream, 'pavement')
    // Riveted stanchions and diagonal braces. The centre stays open so
    // the cars clear the roof edge at both ends of the slope.
    for (const v of [-3.17, 0.01, 3.21]) {
      g.box(u, 2.678, v, 0.244, 4.627, 0.253, teal)
      g.box(u, 0.939, v, 0.676, 1.207, 0.64, 0xd2b497, 'quay')
      g.box(u, 1.57, v, 0.718, 0.125, 0.672, cream)
      g.box(u, 4.59, v, 0.51, 0.281, 0.537, cream)
      for (const t of both) {
        if (Math.abs(v + t) < 3.22) g.rod([u, 3.61, v], [u, 4.574, v + t * 1.018], 0.143, teal)
      }
      g.box(u, 2.01, v, 0.291, 0.065, 0.292, gold)
    }
    g.box(u, 4.87, -0.013, 0.712, 0.226, 7.294, teal)
    g.box(u, 5.04, -0.013, 0.83, 0.137, 7.48, 0xa7c1b2)
    for (const v of [-2.38, -1.59, -0.79, 0.79, 1.59, 2.38]) {
      g.box(u, 2.94, v, 0.082, 3.13, 0.058, iron)
      g.box(u, 3.26, v + 0.4, 0.071, 2.77, 0.724, 0xace3da, 'shopGlass')
    }
    g.box(u, 3.516, 0, 0.103, 0.135, 6.5, teal)
    // Ticket machine, handrails, brass stripe and validating lamp.
    const x = 1.09 * s
    g.box(x, 1.26, 3.36, 0.417, 1.46, 0.545, teal)
    g.box(x, 1.884, 3.392, 0.452, 0.388, 0.581, gold)
    g.box(x, 1.91, 3.69, 0.284, 0.16, 0.042, blue)
    g.box(x, 1.96, 3.716, 0.19, 0.035, 0.009, 0x6fffc7, 'glow')
    g.box(x, 1.359, 3.649, 0.217, 0.064, 0.03, black)
    g.box(0.61 * s, 1.281, 3.267, 1.051, 0.108, 0.08, 0xe8c486)
    for (let j = 0; j < 9; j++) g.cyl((1.43 + j * 0.431) * s, 1.013, 3.444, 0.044, 0.958, 0.044, teal)
    for (const h of [0.868, 1.505]) g.box(3.11 * s, h, 3.444, 3.787, 0.058, 0.061, teal)
    for (const x of [1.86, 4.415]) {
      g.box(x * s, 3.184, 2.225, 0.174, 3.835, 0.195, teal)
      g.box(x * s, 3.063, 2.225, 0.304, 0.119, 0.297, cream)
      g.cyl(x * s, 2.829, 2.414, 0.201, 0.366, 0.223, 0xffd491, 'glow')
      g.cyl(x * s, 3.046, 2.414, 0.255, 0.108, 0.267, teal)
    }
    g.rod([u, 3.014, 3.22], [s * 3.6, 4.422, 3.22], 0.185, teal)
    g.rod([u, 3.729, -3.15], [s * 4.338, 4.596, -3.15], 0.123, teal)
    g.box(4.85 * s, 2.911, 3.446, 0.443, 1.053, 0.185, teal)
    g.box(4.85 * s, 2.977, 3.561, 0.268, 0.714, 0.077, 0xffce86, 'glow')
    g.box(4.85 * s, 3.53, 3.446, 0.542, 0.156, 0.347, teal)
    g.box(s * 2.64, 4.46, 1.426, 0.087, 0.083, 2.891, black)
    g.box(s * 2.644, 4.29, 2.152, 0.593, 0.229, 1.276, iron)
  }
  // Large bullwheel and drive housing.
  g.cyl(0, 4.41, 0.038, 5.314, 0.148, 5.314, iron)
  g.cyl(0, 4.281, 0.038, 4.944, 0.112, 4.944, teal)
  g.cyl(0, 4.112, 0.038, 1.097, 0.267, 1.097, gold)
  g.cyl(0, 2.462, 0.038, 0.713, 3.742, 0.713, teal)
  for (let j = 0; j < 4; j++) g.box(0, 4.187, 0, 0.13, 0.094, 5.012, cream, 'paint', 0, (j * pi) / 4)
  g.box(0, 4.754, 3.16, 11.33, 0.283, 2.806, teal)
  g.box(0, 4.943, 3.16, 11.621, 0.136, 2.926, 0x8caca2)
  g.box(0, 4.415, 4.425, 11.334, 0.484, 0.192, teal)
  g.box(0, 4.484, 4.541, 11.421, 0.068, 0.054, gold)
  g.box(0, 3.738, 3.982, 5.408, 1.082, 0.181, cream)
  print(0, 3.74, 4.084, 5.284, 'FUNIVIA   ·   ' + terminal(i).toUpperCase(), '#19434a')
  g.box(0, 3.141, 3.936, 4.216, 0.061, 0.149, 0xffc982, 'glow')
  for (let j = 0; j < 12; j++) g.box((j - 5.5) * 0.853, 4.595, 3.096, 0.087, 0.081, 2.937, cream)
  for (let j = 0; j < 4; j++) g.box(0, 1.321 + j * 0.225, -3.37, 1.875, 0.061, 0.072, teal)
  for (const s of both) g.box(0.89 * s, 1.293, -3.37, 0.107, 1.483, 0.091, teal)
}
function mast(b, d) {
  const z = -141 - d,
    y = altitude(z),
    g = at(b, 4, y, z)
  const top = deckAt(d) - y + height
  g.box(0, 0.297, 0, 1.761, 1.43, 1.762, 0xd5c1aa, 'quay')
  g.box(0, 1.026, 0, 1.521, 0.133, 1.531, teal)
  g.add('taper', 0, (top + 0.92) / 2, 0, 1.085, top - 1, 1.097, 0x93a4a2)
  g.cyl(0, 1.67, 0, 1.135, 1.28, 1.135, teal)
  for (let i = 0; i < 4; i++) {
    const t = (i + 1) / 4
    g.cyl(0, 1.161 + t * (top - 1.265), 0, 1.224 - 0.34 * t, 0.117, 1.22 - 0.34 * t, teal)
  }
  g.box(0, top + 0.682, 0, 7.664, 0.345, 0.887, teal)
  g.box(0, top + 0.861, 0, 7.711, 0.057, 0.89, gold)
  for (const s of both) {
    g.rod([0, top - 1.505, 0], [1.82 * s, top + 0.52, 0], 0.212, teal)
    g.box(0.263 * s, top * 0.515, 0.55, 0.054, top - 0.39, 0.072, iron)
    const x = 2.64 * s
    g.box(x, top + 0.334, 0, 0.227, 0.397, 1.769, iron)
    for (let j = -1; j <= 1; j++) {
      g.cyl(x, top + 0.191, j * 0.533, 0.384, 0.221, 0.384, black, 'paint', 0, 0, pi / 2)
      g.cyl(x, top + 0.191, j * 0.533, 0.204, 0.25, 0.204, gold, 'paint', 0, 0, pi / 2)
    }
    g.cyl(3.639 * s, top + 1.026, 0, 0.144, 0.313, 0.144, 0xff6139, 'glow')
  }
  for (let j = 0; 1.11 + j * 0.317 < top - 0.11; j++)
    g.box(0, 1.11 + j * 0.317, 0.55, 0.584, 0.044, 0.042, iron)
}
export function stations(b, mats) {
  for (const [i, a] of cableStops.entries()) station(b, mats, a, i)
  for (const [d] of spans.slice(1, -1)) mast(b, d)
  // Segmented to keep culling granular. No static spline can drift away
  // from the geometry sampled by the moving sheaves.
  for (let i = 0; i < 2; i++) {
    const x = lane(i)
    const cable = (d, h) => [x, deckAt(d) + height + h, -141 - d]
    for (let d = 0; d < 108; d += 1) {
      b.rod(cable(d, 0), cable(d + 1, 0), 0.068, black)
      b.rod(cable(d, -0.18), cable(d + 1, -0.18), 0.035, iron)
    }
  }
}
function carModel(parent, mats, id) {
  const root = new T.Group(),
    b = new Batch(mats),
    g = at(b, 0, 0, 0),
    colour = id ? orange : gold
  root.name = 'Funivia ' + (id + 1)
  const panel = (w, y, d, h, r, c) => g.draw(fillet(w, h, d, r, 3), 0, y, 0, c)
  panel(2.436, -0.118, 2.74, 0.222, 0.119, blue)
  panel(2.578, -0.049, 2.91, 0.129, 0.071, colour)
  g.box(0, 0.016, 0, 2.39, 0.019, 2.721, 0x7b4f37)
  panel(2.735, 2.298, 3.092, 0.281, 0.14, colour)
  panel(2.742, 2.415, 3.096, 0.077, 0.043, cream)
  panel(2.553, 2.482, 2.878, 0.105, 0.052, teal)
  for (let j = 0; j < 7; j++) g.box(0, 2.568, (j - 3) * 0.306, 2.282, 0.073, 0.046, 0x74a299)
  for (const s of both) {
    // Corners with painted covers, padded benches and waist rails.
    for (const v of both) {
      g.box(1.237 * s, 1.119, v * 1.394, 0.156, 2.226, 0.169, blue)
      g.box(1.272 * s, 1.109, v * 1.427, 0.094, 2.261, 0.113, colour, 'paint', 0, pi / 4)
      g.cyl(0.731 * s, 0.243, 0.866 * v, 0.067, 0.429, 0.067, iron)
    }
    g.box(0, 0.477, 1.076 * s, 1.963, 0.127, 0.425, timber)
    g.box(0, 0.701, 1.262 * s, 1.97, 0.314, 0.082, timber, 'paint', -0.17 * s)
    g.box(0, 0.681, 1.329 * s, 2.213, 0.071, 0.072, cream)
    g.box(0, 2.123, 0.81 * s, 1.582, 0.052, 0.094, 0xffd89f, 'glow')
  }
  for (let j = 0; j < 4; j++) {
    const f = at(b, 0, 0, 0, j * pi * 0.5),
      side = j % 2
    const d = side ? 1.245 : 1.405,
      w = side ? 2.792 : 2.47
    f.box(0, 0.396, d, w, 0.758, 0.097, colour)
    f.box(0, 0.718, d + 0.027, w, 0.085, 0.111, cream)
    f.box(0, 0.778, d, w, 0.071, 0.112, black)
    f.box(0, 2.16, d, w, 0.14, 0.099, blue)
    f.add('pane', 0, 1.432, d, w - 0.066, 1.319, 1, 0x91d4e3, 'cableGlass')
    f.box(0, 0.19, d + 0.052, w, 0.057, 0.016, blue)
    if (side) {
      f.box(0, 1.116, d + 0.039, 0.062, 2.151, 0.073, black)
      for (const s of both) {
        f.box(0.74 * s, 1.121, d + 0.033, 0.052, 2.144, 0.071, blue)
        f.box(0.183 * s, 0.684, d + 0.094, 0.213, 0.045, 0.049, iron)
        f.box(1.083 * s, 0.453, d + 0.062, 0.458, 0.228, 0.03, teal)
        for (let k = 0; k < 3; k++) f.box(1.084 * s, 0.392 + k * 0.064, d + 0.083, 0.378, 0.024, 0.021, cream)
      }
    } else {
      f.add(
        'pane',
        0,
        0.446,
        d + 0.057,
        1.491,
        0.263,
        1,
        white,
        sign(mats, 'A L T A B E L L A    0' + (id + 1), '#174349'),
      )
      for (const s of both) {
        f.box(0.728 * s, 1.446, d, 0.042, 1.373, 0.061, blue)
        f.cyl(1.016 * s, 0.443, d + 0.051, 0.167, 0.053, 0.167, blue, 'paint', pi / 2)
        f.cyl(1.016 * s, 0.443, d + 0.092, 0.105, 0.036, 0.105, j ? 0xff7860 : 0xffe3a2, 'glow', pi / 2)
      }
    }
  }
  // Suspension arm and the clamp carriage sit directly below the track.
  for (const s of both) {
    g.box(0.36 * s, 2.581, 0, 0.155, 0.156, 2.942, blue)
    g.rod([0.36 * s, 2.59, 0.958], [0.13 * s, 3.583, 0.246], 0.112, iron)
    g.rod([0.36 * s, 2.59, -0.958], [0.13 * s, 3.583, -0.246], 0.112, iron)
    g.cyl(0, 3.776, 0.277 * s, 0.252, 0.29, 0.252, black, 'paint', 0, 0, pi / 2)
    g.cyl(0, 3.776, 0.277 * s, 0.118, 0.349, 0.118, cream, 'paint', 0, 0, pi / 2)
  }
  g.box(0, 3.549, 0, 0.377, 0.27, 1.022, teal)
  g.box(0, 3.685, 0, 0.39, 0.047, 1.032, gold)
  b.finish(root, false)
  parent.add(root)
  return root
}
export function cableCars(scene, mats) {
  mats.cableGlass = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
  })
  const models = [carModel(scene, mats, 0), carModel(scene, mats, 1)]
  return (s, p, quality, photo) => {
    for (const [i, model] of models.entries()) {
      const a = cabin(s, i)
      model.position.set(a.x, a.y, a.z)
      model.visible = dist(a, p) < (quality ? 264 : 105) && !(s.lift?.car === i && photo)
    }
  }
}
