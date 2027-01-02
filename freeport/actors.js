import * as T from './vendor/three.module.min.js'
import { portrait } from './portraits.js'
import { costume, cuff, haircut, wardrobe } from './residents.js'
import { animate } from './gait.js'
import { auto, traffic } from './motors.js'
import { pack, fist, boot, hairCut } from './tailor.js'
import { launch } from './naval.js'
import { Batch } from './mesh.js'
import { pi, dice, clamp } from './layout.js'
const dark = 0x20262b,
  leather = 0x653826,
  ivory = 0xfbf1df,
  denim = 0x26364b,
  gold = 0xe3a045
const joint = (parent, x, y, z) => {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function blob(mats, w, d) {
  let a = new T.Mesh(new T.PlaneGeometry(w, d), mats.shade)
  a.rotation.x = -pi / 2
  return a
}
// Cross section lofts use hand measured tailoring profiles in metres.
function form(rings, n = 14) {
  const p = [],
    uv = [],
    idx = []
  rings.forEach(([y, rx, rz, z = 0, x = 0], j) => {
    for (let i = 0; i < n; i++) {
      let a = (i * 2 * pi) / n
      p.push(x + rx * Math.sin(a), y, z + rz * Math.cos(a))
      uv.push(i / n, j / rings.length)
      let u = j * n + i,
        v = j * n + ((i + 1) % n)
      if (j) idx.push(u - n, v - n, u, v - n, v, u)
    }
  })
  for (let i = 2; i < n; i++) {
    let k = (rings.length - 1) * n
    idx.push(0, i, i - 1, k, k + i - 1, k + i)
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export const coats = [0xe79932, 0x20626a, 0xbd4228, 0x334054, 0xf4e5d2, 0x68734f, 0x3667ab]
export function person(mats, id = 0, coat = 0) {
  let root = new T.Group(),
    pivot = joint(root, 0, 0.952, 0),
    torso = joint(pivot, 0, 0.02, 0),
    head = joint(torso, 0, 0.565, 0),
    r = dice(459 + id)
  let hero = id === 0,
    skin = [0xc98961, 0xe5ad86, 0x8e5842, 0xeab590, 0xb87950, 0x77452e][id % 6],
    hair = [0x352620, 0x613720, 0x2a211d, 0x382b23, 0xaf7a3b, 0x383030, 0xa9a5a0][id % 7],
    top = coats[hero ? coat : id % 6],
    pants = hero ? denim : [0x544d40, 0x3a4b5a, 0x242528, 0x776654][id % 4],
    slim = id % 2
  if (!hero) ({ top, pants, hair } = wardrobe(id, top, pants, hair))
  const principal = id < 10
  let b = new Batch({ paint: mats.cloth || mats.paint }, Infinity) // local coordinates grouped below
  const F = (col, ...a) => b.put(form(a, principal ? 16 : 10), 0, 0, 0, 1, 1, 1, col),
    S = (...a) => b.put(principal ? 'ball' : 'bud', ...a),
    B = b.box.bind(b),
    R = b.rod.bind(b)
  function bind(group) {
    // Merge across local axes, so every bone costs one draw.
    let sections = [...b.cells.values()]
    if (sections.length > 1) {
      const a = sections.shift()
      for (let c of sections) {
        let off = a.p.length / 3
        for (let k of ['p', 'n', 'c', 'uv']) a[k].push(...c[k])
        for (let i of c.i) a.i.push(i + off)
      }
      b.cells.clear()
      b.cells.set('all', a)
    }
    b.finish(group)
  }
  F(
    top,
    [-0.082, hero ? 0.176 : 0.2, hero ? 0.132 : 0.144],
    [-0.051, hero ? 0.192 : 0.205, hero ? 0.137 : 0.146],
    [0.005, 0.196, 0.144],
    [0.042, 0.181, 0.13],
    [0.072, 0.192, 0.14],
    [0.108, 0.178, 0.129],
    [0.18, slim ? 0.15 : 0.173, 0.119],
    [0.323, 0.21, 0.141],
    [0.415, 0.218, 0.138],
    [0.479, 0.199, 0.109],
    [0.536, 0.11, 0.104],
  )
  S(0, 0.51, 0, 0.121, 0.24, 0.13, skin)
  if (hero) {
    pack(b, F, top)
  } else costume(b, F, id, top)
  bind(torso)
  let eyelids
  if (principal) eyelids = portrait(b, id, skin, hair)
  else {
    F(
      skin,
      [-0.007, 0.04, 0.043, -0.052],
      [0.013, 0.055, 0.066, -0.042],
      [0.035, 0.066, 0.079, -0.024],
      [0.068, 0.079, 0.091, -0.021],
      [0.095, 0.088, 0.099, -0.015],
      [0.128, 0.09, 0.101, -0.013],
      [0.195, 0.086, 0.089],
      [0.231, 0.053, 0.066],
    )
    S(0, 0.179, 0.016, 0.201, 0.174, 0.221, hair)
    S(0, 0.119, 0.052, 0.176, 0.16, 0.143, hair)
    for (let s of [-1, 1]) {
      S(s * 0.09, 0.1, -0.004, 0.031, 0.062, 0.039, skin)
      S(s * 0.037, 0.113, -0.105, 0.026, 0.011, 0.009, dark)
      S(s * 0.036, 0.132, -0.105, 0.047, 0.009, 0.012, hair, 'paint', 0, -s * 0.4, 0.11 * s)
    }
    S(0, 0.09, -0.114, 0.027, 0.049, 0.032, skin)
    S(0, 0.048, -0.106, 0.051, 0.008, 0.01, 0x8b4935)
  }
  if (hero) {
    hairCut(b)
  } else haircut(b, F, id, hair, top)
  bind(head)
  if (eyelids) root.userData.blink = eyelids(head.children[0].geometry)
  const limbs = []
  for (let s of [-1, 1]) {
    const hip = joint(pivot, s * 0.096, -0.048, 0),
      knee = joint(hip, 0, -0.438, 0),
      ankle = joint(knee, 0, -0.34, 0),
      arm = joint(torso, s * 0.208, 0.408, 0),
      elbow = joint(arm, 0, -0.315, 0)
    if (!hero) {
      arm.position.x = s * (slim ? 0.199 : 0.203)
      arm.scale.set(slim ? 0.824 : 0.902, 1, slim ? 0.86 : 0.93)
    }
    limbs.push({ hip, knee, ankle, arm, elbow, s })
    F(
      pants,
      [-0.457, 0.074, 0.078],
      [-0.404, 0.076, 0.082],
      [-0.353, 0.071, 0.089],
      [-0.192, 0.087, 0.103],
      [-0.068, 0.098, 0.114],
      [0.035, 0.094, 0.107],
      [0.08, 0.085, 0.086],
    )
    if (hero) {
      S(s * 0.066, -0.12, 0.016, 0.061, 0.15, 0.141, 0x324155)
      S(0, -0.36, 0.01, 0.15, 0.058, 0.16, denim, 'paint', 0.1)
    }
    bind(hip)
    F(
      pants,
      [-0.383, 0.066, 0.068],
      [-0.341, 0.072, 0.079],
      [-0.329, 0.061, 0.061],
      [-0.29, 0.071, 0.071],
      [-0.26, 0.062, 0.061],
      [-0.147, 0.075, 0.084, 0.016],
      [-0.041, 0.065, 0.069],
      [0.022, 0.073, 0.079],
    )
    bind(knee)
    if (hero) boot(b, F, s)
    else {
      F(
        dark,
        [-0.459, 0.074, 0.142, -0.052],
        [-0.434, 0.075, 0.145, -0.052],
        [-0.394, 0.071, 0.14, -0.051],
        [-0.353, 0.067, 0.076],
        [-0.3, 0.062, 0.064],
      )
      S(0, -0.428, -0.059, 0.158, 0.059, 0.313, ivory)
    }
    bind(ankle)
    ankle.children[0].geometry.translate(0, 0.34, 0)
    F(
      top,
      [-0.333, 0.064, 0.064],
      [-0.304, 0.074, 0.079],
      [-0.262, 0.065, 0.063],
      [-0.199, 0.079, 0.073],
      [-0.067, 0.084, 0.09],
      [0.005, 0.087, 0.089],
      [0.057, 0.064, 0.068],
      [0.076, 0.033, 0.044],
    )
    if (hero) {
      S(s * 0.082, -0.109, 0, 0.018, 0.073, 0.073, denim)
      B(s * 0.093, -0.109, 0, 0.005, 0.013, 0.054, ivory)
    }
    bind(arm)
    F(
      top,
      [-0.246, 0.052, 0.052],
      [-0.209, 0.069, 0.061],
      [-0.193, 0.066, 0.064],
      [-0.159, 0.059, 0.06],
      [-0.126, 0.067, 0.068],
      [-0.064, 0.071, 0.071],
      [0.022, 0.064, 0.064],
    )
    if (hero) {
      F(
        new T.Color(top).multiplyScalar(0.63),
        [-0.262, 0.056, 0.056],
        [-0.244, 0.06, 0.061],
        [-0.223, 0.054, 0.057],
      )
      fist(b, F, s, skin)
    } else if (principal) {
      cuff(b, F, id, s)
      fist(b, F, s, skin)
    } else {
      cuff(b, F, id, s)
      S(0, -0.302, -0.005, 0.086, 0.163, 0.1, skin)
      S(-s * 0.033, -0.29, -0.049, 0.042, 0.083, 0.048, skin)
    }
    bind(elbow)
  }
  if (!hero) {
    const h =
      [1, 0.963, 1.03, 0.927, 0.994, 1.017, 0.966, 1.063, 0.974, 1.019][id] ??
      0.911 + ((r() + id * 0.38197) % 1) * 0.162
    root.scale.set(h * ([1, 3, 4, 6, 8].includes(id) ? 0.943 : id === 7 ? 1.124 : slim ? 0.937 : 1.042), h, h)
  }
  // Shared pedestrian meshes can be animated independently by each instance.
  for (const [name, bone] of Object.entries({ pivot, torso, head })) bone.name = name
  for (const limb of limbs)
    for (const [name, bone] of Object.entries(limb)) if (name !== 's') bone.name = name + limb.s
  root.userData.pose = animate(pivot, torso, head, limbs, id)
  root.userData.pose(0, 0, 0)
  return root
}
export function pedestrian(template, id) {
  const root = template.clone()
  const get = (n) => root.getObjectByName(n)
  const limbs = [-1, 1].map((s) => ({
    s,
    arm: get('arm' + s),
    elbow: get('elbow' + s),
    hip: get('hip' + s),
    knee: get('knee' + s),
    ankle: get('ankle' + s),
  }))
  root.userData.pose = animate(get('pivot'), get('torso'), get('head'), limbs, id)
  return root
}
export const carPaint = [0xf5f1df, 0xa52a21, 0x397078, 0xebb542, 0x2c4258, 0x8c9a9a, 0x556a46, 0xbd5f35]
export function vehicle(mats, model, id, stream = false) {
  const c = carPaint[id % carPaint.length]
  if (model === 3) return launch(mats, c)
  return stream ? traffic(mats, model, c, id) : auto(mats, model, c, id)
}

export { ferry } from './mirna.js'
