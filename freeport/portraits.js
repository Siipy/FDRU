// Cross-sections of the skull, jaw and chin. The front surface is displaced
// for the cheekbones, eyelids, nasal bridge and lips. Dimensions in metres.
import * as T from './vendor/three.module.min.js'
import { at, grid, line } from './craft.js'
import { pi, clamp, mix, nearby, inside, dist } from './layout.js'
const section = [
  [-0.008, 0.009, 0.011, -0.069],
  [-0.004, 0.029, 0.027, -0.064],
  [0.005, 0.041, 0.042, -0.059],
  [0.015, 0.051, 0.06, -0.043],
  [0.024, 0.057, 0.071, -0.03],
  [0.032, 0.061, 0.078, -0.022],
  [0.041, 0.065, 0.085, -0.018],
  [0.049, 0.068, 0.088, -0.016],
  [0.058, 0.07, 0.093, -0.012],
  [0.067, 0.073, 0.096, -0.008],
  [0.074, 0.075, 0.098, -0.005],
  [0.08, 0.076, 0.099, -0.004],
  [0.088, 0.079, 0.101, -0.002],
  [0.096, 0.08, 0.103, 0],
  [0.104, 0.081, 0.104, 0.001],
  [0.112, 0.08, 0.103, 0.001],
  [0.119, 0.08, 0.103, 0.002],
  [0.125, 0.081, 0.105, 0.002],
  [0.131, 0.082, 0.106, 0.002],
  [0.138, 0.082, 0.106, 0.003],
  [0.146, 0.082, 0.106, 0.004],
  [0.154, 0.082, 0.106, 0.005],
  [0.164, 0.083, 0.105, 0.007],
  [0.18, 0.081, 0.101, 0.008],
  [0.199, 0.076, 0.095, 0.011],
  [0.217, 0.066, 0.081, 0.012],
  [0.229, 0.052, 0.067, 0.012],
  [0.239, 0.037, 0.051, 0.011],
  [0.245, 0.021, 0.038, 0.012],
  [0.248, 0.003, 0.007, 0.013],
]
const exp = (v, w) => Math.exp(-((v / w) ** 2))
export function portrait(batch, id, skin, hair) {
  const q = at(batch, 0, 0, 0)
  const narrow = [1, 3, 4, 6, 8].includes(id)
  const older = id === 3 || id === 9
  const cheek = narrow ? 0.968 : 1.026
  const contour = section.map(([y, r, d, z]) => {
    const jaw = exp(y - 0.026, 0.038)
    return [y, r * (cheek + jaw * (narrow ? -0.078 : 0.042)), d, z]
  })
  const xEye = narrow ? 0.032 : 0.034
  const yEye = older ? 0.11 : 0.112
  const shade = new T.Color(hair).multiplyScalar(older ? 0.41 : 0.8)
  const tan = new T.Color(skin),
    red = tan.clone().lerp(new T.Color(0xbe4d45), 0.34).multiplyScalar(0.84)
  const sculpt = (x, y) => {
    const dx = Math.abs(x)
    const arch = exp(dx - 0.034, 0.027)
    return (
      (0.0116 * exp(y - 0.129, 0.015) - 0.0043 * exp(y - yEye, 0.009)) * arch +
      0.0091 * exp(dx - 0.039, 0.023) * exp(y - 0.086, 0.02) +
      0.0081 * exp(dx, 0.027) * exp(y - 0.049, 0.014) +
      0.0053 * exp(dx, 0.037) * exp(y - 0.017, 0.018) +
      0.015 * exp(dx, 0.01) * exp(y - 0.097, 0.031) +
      0.015 * exp(dx, 0.013) * exp(y - 0.078, 0.011) +
      0.0071 * exp(dx - 0.013, 0.007) * exp(y - 0.072, 0.008)
    )
  }
  function zFace(x, y) {
    let j = 1
    while (j < contour.length - 1 && y > contour[j][0]) j++
    const a = contour[j - 1],
      b = contour[j],
      t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1)
    const r = mix(a[1], b[1], t),
      d = mix(a[2], b[2], t),
      z = mix(a[3], b[3], t)
    return z - d * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) - sculpt(x, y)
  }
  const colors = []
  const skull = grid(50, contour.length - 1, (u, v) => {
    // Additional loops across the nose and eyes reduce faceting at reading distance.
    const angle = 2 * pi * u + 0.675 * Math.sin(2 * pi * u)
    const [y, r, d, z] = contour[Math.round(v * (contour.length - 1))]
    const x = r * Math.sin(angle),
      back = Math.cos(angle),
      dx = Math.abs(x)
    const front = clamp(-back * 3, 0, 1)
    const socket = exp(dx - xEye, 0.024) * exp(y - yEye, 0.014)
    const blush = exp(dx - 0.046, 0.022) * exp(y - 0.081, 0.019)
    const mouth = exp(dx, 0.026) * exp(y - 0.046, 0.008)
    const brow = exp(y - 0.136, 0.01)
    const warmth = 0.28 * blush + 0.14 * exp(x, 0.02) * exp(y - 0.077, 0.014) + 0.13 * mouth
    const ao = front * (0.33 * socket + 0.12 * mouth - 0.065 * brow) + 0.21 * exp(y - 0.001, 0.013)
    colors.push(1 - ao + 0.17 * warmth, 1 - ao - 0.53 * warmth, 1 - ao - 0.46 * warmth)
    return [x, y, z + back * d - front * sculpt(x, y)]
  })
  skull.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  q.draw(skull, 0, 0, 0, skin)
  const stroke = (pts, r, c) => q.draw(line(pts, r, 8, 4), 0, 0, 0, c)
  const oval = (...a) => q.add('ball', ...a)
  // The eyelids, lashes and iris occupy one contiguous range on either
  // side of the head. A blink only deforms these few vertices.
  const lids = []
  const edgeVertex = () => batch.cells.values().next().value.p.length / 3
  for (const s of [-1, 1]) {
    oval(s * 0.08, 0.1, 0.007, 0.026, 0.058, 0.034, skin, 'paint', -0.21, 0.13 * s, -s * 0.109)
    oval(s * 0.087, 0.104, -0.004, 0.012, 0.034, 0.015, red, 'paint', -0.17, 0.14 * s, -s * 0.27)
    const y = yEye + 0.001 * s
    const edge = (j, v) => {
      const k = (j - 4) / 4
      const x = s * (xEye + k * 0.016)
      const h = y + 0.0016 * k + v * (1 - k * k)
      return [x, h, zFace(x, h) - 0.0022 - 0.0041 * (1 - k * k)]
    }
    const top = Array.from({ length: 9 }, (_, j) => edge(j, older ? 0.0044 : 0.0054))
    const lower = Array.from({ length: 9 }, (_, j) => edge(j, -0.0043))
    const ribbon = (low, high, col) => {
      const sheet = grid(8, 1, (u, v) => (v ? high : low)[Math.round((s > 0 ? 1 - u : u) * 8)])
      q.draw(sheet, 0, 0, 0, col)
    }
    const first = edgeVertex()
    ribbon(lower, top, 0xf6e3cc)
    const iris = [
      0x433229, 0x42342b, 0x3d332f, 0x38565d, 0x47605a, 0x513a2e, 0x443328, 0x3b5052, 0x4f3a31, 0x333629,
    ][id]
    const x = s * (xEye - 0.001)
    const z = zFace(x, y) - 0.0066
    oval(x, y, z, 0.0116, 0.0118, 0.0041, iris, 'paint', 0, -s * 0.41)
    oval(x, y, z - 0.002, 0.0069, 0.008, 0.0028, 0x15171a)
    oval(x + 0.0025, y + 0.0021, z - 0.0039, 0.0029, 0.0027, 0.0014, 0xfffaed)
    stroke(top, 0.00121, 0x35251f)
    stroke(lower, 0.00076, red)
    const lashed = top.map(([x, h, z], i) => [x, h + 0.0013 + 0.0044 * Math.sin((i * pi) / 8), z + 0.001])
    ribbon(top, lashed, tan)
    lids.push({ first, last: edgeVertex(), y })
    const brow = top.map((_, i) => {
      const t = i / 8,
        x = s * (0.014 + 0.047 * t),
        h = y + 0.016 + 0.008 * Math.sin(t * 2.95) + 0.001 * t
      return [x, h, zFace(x, h) - 0.0023]
    })
    ribbon(
      brow,
      brow.map(([x, h, z], i) => [x, h + (0.0072 - (0.0033 * i) / 8) * (i === 8 ? 0.28 : 1), z + 0.0007]),
      shade,
    )
    if (older) {
      stroke(
        lower.slice(1, 8).map(([x, h, z]) => [x, h - 0.008, zFace(x, h - 0.008) - 0.001]),
        0.00083,
        tan.clone().multiplyScalar(0.6),
      )
    }
    const nostril = 0.0102 * s
    oval(
      nostril,
      0.0698,
      zFace(nostril, 0.0698) - 0.001,
      0.0065,
      0.0038,
      0.0036,
      tan.clone().multiplyScalar(0.35),
    )
  }
  // Closed relaxed mouth, with a lifted corner and a separate lower lip.
  const lip = (u, upper) => {
    const k = 1 - 2 * u,
      x = 0.024 * k,
      edge = 1 - k * k
    const curve = 0.046 + 0.0022 * k * k + 0.0014 * k + 0.00095 * Math.cos(k * 2 * pi)
    const h = curve + upper * edge * (upper > 0 ? 0.0049 + 0.0021 * Math.sin(Math.abs(k) * 4) : 0.0052)
    return [x, h, zFace(x, h) - 0.0016 - edge * (0.0014 + 0.0008 * Math.sin(Math.abs(upper) * pi))]
  }
  for (const j of [-1, 1]) {
    q.draw(
      grid(14, 4, (u, v) => lip(u, j > 0 ? v : v - 1)),
      0,
      0,
      0,
      red.clone().multiplyScalar(j < 0 ? 1.13 : 0.82),
    )
  }
  stroke(
    Array.from({ length: 9 }, (_, i) => lip(i / 8, 0)),
    0.00115,
    tan.clone().multiplyScalar(0.3),
  )
  if (id !== 0) hairStyle(q, id, hair)
  return (geometry) => {
    const pos = geometry.getAttribute('position')
    const rest = lids.map(({ first, last }) => pos.array.slice(first * 3, last * 3))
    let lastBlink = -1
    return (t) => {
      const phase = (t + id * 0.591) % (3.17 + id * 0.106)
      const blink = 1 - clamp(Math.abs(phase - 0.49) / 0.098, 0, 1)
      if (Math.abs(lastBlink - blink) < 0.005) return
      lastBlink = blink
      pos.clearUpdateRanges()
      for (const [i, { first, last, y }] of lids.entries()) {
        const start = rest[i]
        for (let k = first; k < last; k++) {
          const j = 3 * (k - first)
          pos.setY(k, mix(start[j + 1], y - 0.002, blink * 0.973))
          pos.setZ(k, start[j + 2] + blink * 0.0028)
        }
        pos.addUpdateRange(first * 3, (last - first) * 3)
      }
      pos.needsUpdate = true
    }
  }
}
function hairStyle(q, id, c) {
  const short = [2, 4, 5, 7, 9].includes(id)
  const sweep = [3, 8].includes(id) ? -0.76 : 0.69
  const part = (a, t, lift = 0) => {
    const sin = Math.sin(a),
      cos = Math.cos(a)
    const base = 0.102 - 0.068 * cos + 0.018 * sin * sin + 0.008 * Math.cos(a * 3.2 + 0.3)
    const h = base + ((short ? 0.254 : 0.269) - base) * Math.sin((t * pi) / 2)
    const ample = 1 + (short ? 0.12 : 0.174) * Math.sin(t * pi)
    const r = ample * Math.cos(t * 1.565) + lift
    return [
      0.088 * sin * r - 0.011 * sweep * t,
      h + 0.004 * Math.sin(a * 4) * Math.sin(t * pi),
      0.006 + 0.109 * cos * r + 0.018 * t,
    ]
  }
  q.draw(
    grid(34, 10, (u, v) => part(2 * pi * u, v)),
    0,
    0,
    0,
    c,
  )
  for (let j = 0; j < 19; j++) {
    const t = new T.Color(c).multiplyScalar(0.88 + 0.45 * ((j * 0.71) % 1))
    const section = (u, v) => {
      const progress = 0.006 + v * 0.946
      const a = ((j + u * 1.09) * pi * 2) / 19 + progress * sweep
      const wave = Math.sin(u * pi) * Math.sin(progress * pi)
      return part(a, progress, 0.011 + wave * (short ? 0.028 : 0.089))
    }
    q.draw(grid(3, 6, section), 0, 0, 0, t)
  }
}
// Stage an eye-level cut for named conversations. Test several viewpoints
// inside the real room so the camera cannot sit behind a wall or counter.
export function frameSpeaker(camera, npc, p, cars, visibility, t) {
  const a = npc.position
  const yaw = dist(p, a) > 0.25 ? Math.atan2(p.x - a.x, p.z - a.z) : 0
  const height = npc.scale.y
  let best = 0,
    bearing = yaw
  for (const angle of [0.24, -0.25, 0.67, -0.68, 1.25, -1.32, 2.48, pi, 0]) {
    const view = yaw + angle
    let length = 0
    for (let k = 0.29; k <= 2.32; k += 0.126) {
      const x = a.x + Math.sin(view) * k,
        z = a.z + Math.cos(view) * k
      const y = a.y + height * 1.56
      if (nearby(x, z).some((q) => q.top > y - 0.22 && q.base < y + 0.1 && inside(q, x, z, 0.175))) break
      if (cars.some((c) => !c.boat && Math.hypot(x - c.x, z - c.z) < 1.78)) break
      length = k
    }
    if (length > best) {
      best = length
      bearing = view
    }
    if (length >= 2.16) break
  }
  best = Math.max(0.79, best)
  const dx = Math.sin(bearing),
    dz = Math.cos(bearing)
  const field = 2 * Math.atan((0.586 * height) / best)
  camera.fov = (field * 180) / pi
  camera.updateProjectionMatrix()
  const shift = Math.min(
    1.08,
    0.586 * height * camera.aspect * clamp(Math.min(500, innerWidth * 0.9) / innerWidth + 0.05, 0.24, 0.61),
  )
  camera.position.set(a.x + dx * best, a.y + height * 1.55, a.z + dz * best)
  camera.lookAt(a.x + dz * shift, a.y + height * 1.371, a.z - dx * shift)
  npc.rotation.y = bearing + pi + 0.15
  npc.visible = true
  npc.userData.pose(t, 0, 0)
  const head = npc.getObjectByName('head')
  head.rotation.y = -0.136 + 0.039 * Math.sin(t * 0.64)
  head.rotation.x = 0.02 + 0.03 * Math.sin(t * 1.95)
  head.rotation.z = 0.032 * Math.sin(t * 0.94)
  for (const { npc: other, sh } of visibility)
    if (other !== npc && dist(a, other.position) < best + 0.61) other.visible = sh.visible = false
  return best * Math.cos(Math.atan(shift / best)) - 0.115
}
