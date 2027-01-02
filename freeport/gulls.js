// Five shared meshes per flock. The outer primaries lag the shoulder on the
// recovery stroke, and both settle into a shallow M as the bird glides.
import * as T from './vendor/three.module.min.js'
import { loft } from './craft.js'
import { Batch } from './mesh.js'
import { pi, clamp, dist } from './layout.js'
const halfPi = pi / 2,
  white = 0xfffbeb,
  mantle = 0x9faeb4,
  charcoal = 0x282d37,
  beak = 0xe6aa43
const shoulder = 0.377
function body(mats) {
  const b = new Batch(mats, Infinity)
  const profile = (c, rows) => {
    const p = rows.map(([z, x, y, h]) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i * 2 * pi) / 7
        return [Math.cos(a) * x, Math.sin(a) * y + h, z]
      }),
    )
    b.put(loft(p), 0, 0, 0, 1, 1, 1, c)
  }
  profile(white, [
    [-0.296, 0.027, 0.03, 0.065],
    [-0.264, 0.061, 0.059, 0.064],
    [-0.208, 0.07, 0.076, 0.045],
    [-0.135, 0.078, 0.082, 0.006],
    [-0.046, 0.095, 0.104, 0],
    [0.069, 0.087, 0.077, 0.015],
    [0.214, 0.024, 0.025, 0.023],
  ])
  profile(beak, [
    [-0.374, 0.003, 0.005, 0.048],
    [-0.342, 0.016, 0.016, 0.067],
    [-0.278, 0.019, 0.019, 0.065],
  ])
  for (const s of [-1, 1]) b.put('leaf', s * 0.056, 0.079, -0.269, 0.018, 0.022, 0.022, charcoal)
  profile(mantle, [
    [-0.145, 0.054, 0.025, 0.048],
    [-0.028, 0.092, 0.045, 0.066],
    [0.133, 0.061, 0.036, 0.046],
    [0.264, 0.009, 0.004, 0.03],
  ])
  profile(white, [
    [0.072, 0.041, 0.026, 0.036],
    [0.25, 0.078, 0.018, 0.021],
    [0.322, 0.106, 0.004, 0.014],
  ])
  return b.finish(new T.Group(), false)[0].geometry
}
function wing(mats, s, outer) {
  const b = new Batch(mats, Infinity)
  const panel = (c, rows) => {
    const folded = rows.map(([u, front, back, thickness]) => {
      const m = (front + back) * 0.5
      return [
        [front, 0, u],
        [m, -thickness, u],
        [back, 0, u],
        [m, thickness, u],
      ]
    })
    b.put(loft(folded), 0, 0, 0, 1, 1, 1, c, 'paint', 0, s * halfPi)
  }
  // For the left and right arms, section order stays counterclockwise.
  const shape = (c, rows) =>
    panel(
      c,
      rows.map(([u, a, d, t]) => [u, s > 0 ? -d : a, s > 0 ? -a : d, t]),
    )
  if (outer) {
    shape(mantle, [
      [-0.01, -0.162, 0.097, 0.023],
      [0.161, -0.087, 0.079, 0.016],
      [0.235, -0.027, 0.092, 0.012],
    ])
    shape(charcoal, [
      [0.201, -0.055, 0.091, 0.013],
      [0.302, 0.018, 0.117, 0.009],
      [0.391, 0.141, 0.148, 0.005],
    ])
    shape(white, [
      [0.258, 0.052, 0.103, 0.012],
      [0.3, 0.09, 0.117, 0.011],
      [0.321, 0.115, 0.119, 0.011],
    ])
  } else {
    shape(mantle, [
      [0.032, -0.116, 0.171, 0.034],
      [0.23, -0.139, 0.139, 0.029],
      [0.388, -0.163, 0.098, 0.026],
    ])
    shape(white, [
      [0.06, 0.107, 0.192, 0.019],
      [0.24, 0.088, 0.16, 0.016],
      [0.387, 0.054, 0.106, 0.014],
    ])
  }
  return b.finish(new T.Group(), false)[0].geometry
}
export function flock(scene, mats) {
  const max = 20
  function part(g) {
    const o = new T.InstancedMesh(g, mats.paint, max)
    o.name = 'Yellow-legged gulls'
    o.frustumCulled = false
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(o)
    return o
  }
  const torso = part(body(mats))
  const wings = [-1, 1].map((s) => ({
    s,
    inner: part(wing(mats, s, false)),
    outer: part(wing(mats, s, true)),
  }))
  const parts = [torso, ...wings.flatMap((a) => [a.inner, a.outer])]
  const spine = new T.Object3D(),
    rotation = new T.Matrix4(),
    offset = new T.Matrix4(),
    arm = new T.Matrix4()
  const roosts = [
    { x: -27, z: 65 },
    { x: 112, z: 115 },
    { x: -188, z: -118 },
    { x: -91, z: 222 },
    { x: 182, z: 247 },
  ]
  return (p, t, q) => {
    const center = roosts.reduce((a, b) => (dist(p, a) < dist(p, b) ? a : b))
    const count = dist(p, center) > 155 ? 0 : center === roosts[0] ? [8, 14, 20][q] : q ? 9 : 4
    for (let i = 0; i < count; i++) {
      const canal = center === roosts[2]
      const a = i * 3.88 + t * (0.132 + 0.01 * (i % 7))
      const r = 24 + ((i * 13.27) % 37),
        rx = r,
        rz = canal ? 7 : r * 0.56
      const h = canal ? 8 + i * 1.4 : i < 2 ? 6 + i * 1.8 : 9 + i * 0.73
      const phi = t * (0.73 + i * 0.012) + i * 2.71
      const roll = -0.21 + 0.136 * Math.cos(phi * 0.68)
      const yaw = Math.atan2(-rx * Math.cos(a), rz * Math.sin(a))
      spine.position.set(center.x + Math.sin(a) * rx, h + 1.16 * Math.sin(phi), center.z + Math.cos(a) * rz)
      spine.rotation.set(0.082 * Math.cos(phi), yaw, roll, 'YXZ')
      spine.scale.setScalar(0.81 + 0.06 * (i % 5))
      spine.updateMatrix()
      torso.setMatrixAt(i, spine.matrix)
      const cycle = phi * 14.85
      const effort = clamp(Math.sin(phi * 0.91) * 2 - 0.43, 0, 1)
      const angle = 0.195 + effort * Math.sin(cycle) * 0.621
      for (const { s, inner, outer } of wings) {
        arm.multiplyMatrices(spine.matrix, rotation.makeRotationZ(angle * s))
        inner.setMatrixAt(i, arm)
        arm.multiply(offset.makeTranslation(shoulder * s, 0, 0))
        const tip = -0.493 + effort * (0.269 + 0.427 * Math.sin(cycle - 1.33))
        arm.multiply(rotation.makeRotationZ(tip * s))
        outer.setMatrixAt(i, arm)
      }
    }
    for (const o of parts) {
      o.visible = count > 0
      o.count = count
      o.instanceMatrix.needsUpdate = true
    }
  }
}
