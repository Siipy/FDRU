// A repeating field of hand-dressed limestone. Use the same chips, mortar
// recesses and saw marks for the albedo and the tangent-space normal map.
import * as T from './vendor/three.module.min.js'
import { dice, clamp, pi, mix } from './layout.js'
import { turn, sideProfile, at, grid, rim } from './craft.js'
export function masonry(mats) {
  const seed = dice(86127),
    n = 512,
    size = n * n
  const rgb = new Uint8Array(4 * size),
    bump = new Uint8Array(4 * size),
    elevation = new Float32Array(size)
  const rough = (k) => {
    const values = Float32Array.from({ length: k * k }, () => seed() - 0.5)
    const at = (u, v) => values[(v & (k - 1)) * k + (u & (k - 1))]
    return (x, y) => {
      const a = (x * k) / n,
        b = (y * k) / n,
        i = Math.floor(a),
        j = Math.floor(b),
        f = a - i,
        g = b - j
      return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g)
    }
  }
  const cloud = rough(8),
    patch = rough(32),
    grain = rough(128)
  const courses = Array.from({ length: 12 }, (_, i) => {
    const count = i % 3 === 1 ? 5 : 6
    return {
      width: n / count,
      offset: i % 2 ? 34 : 0,
      stones: Array.from({ length: count }, () => ({
        value: seed() - 0.5,
        warmth: seed() - 0.5,
        left: (seed() - 0.5) * 17,
      })),
    }
  })
  const wrap = (i, j) => (i & (n - 1)) + (j & (n - 1)) * n
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        a = cloud(x, y),
        b = patch(x, y),
        c = grain(x, y),
        d = seed() - 0.5
      const course = n / 12
      const v = y + 1.1 * a + 0.95 * b + 0.83 * c + 0.52 * d,
        j = Math.floor(v / course)
      const { width, offset, stones } = courses[(j + 12) % 12]
      const u = x + offset + 3 * a + 1.1 * c + 0.77 * d
      let k = Math.floor(u / width)
      const get = (i) => stones[(i + stones.length) % stones.length]
      if (u < k * width + get(k).left) k--
      if (u > (k + 1) * width + get(k + 1).left) k++
      const { value, warmth, left } = get(k)
      const dv = Math.min(v - j * course, (j + 1) * course - v)
      const du = Math.min(u - k * width - left, (k + 1) * width + get(k + 1).left - u)
      const edge = Math.min(dv, du) - Math.max(0, 2.3 - Math.abs(dv - du)) * 0.29
      const worn = clamp((edge - 0.48) / (2.4 + c * 1.2) - 0.19 * d, 0, 1)
      const joint = clamp((edge - 1.52) * 1.53, 0, 1)
      const face = 211 + value * 38 + 27 * a + 23 * b + 22 * c + 18 * d
      const tint = mix(137 + 16 * d + 14 * b, face, joint) * (0.86 + 0.14 * worn)
      const rgbAt = (j, col) => (rgb[4 * i + j] = clamp(col, 0, 255))
      rgbAt(0, tint + warmth * 8)
      rgbAt(1, tint * 0.938 + warmth * 4)
      rgbAt(2, tint * 0.83 - warmth * 16)
      rgb[4 * i + 3] = 255
      elevation[i] = worn * (1.83 + value * 0.54) + a * 0.84 + b * 0.48 + c * 0.31 + d * 0.17
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const u = (elevation[wrap(x - 1, y)] - elevation[wrap(x + 1, y)]) * 0.61
      const v = (elevation[wrap(x, y - 1)] - elevation[wrap(x, y + 1)]) * 0.61
      const f = 127 / Math.hypot(u, v, 1)
      bump[i] = 128 + u * f
      bump[i + 1] = 128 + v * f
      bump[i + 2] = 128 + f
      bump[i + 3] = 255
    }
  function tile(data, srgb = false) {
    const tex = new T.DataTexture(data, n, n)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipMapLinearFilter
    tex.generateMipmaps = true
    if (srgb) tex.colorSpace = T.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  }
  mats.ashlar = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.83,
    map: tile(rgb, true),
    normalMap: tile(bump),
  })
  mats.ashlar.normalScale.setScalar(0.79)
}
// Cut voussoirs fitted around the opening. The arch is scaled vertically for
// the much shallower curves of the canal spans.
export function arch(q, x, y, z, rise, radius, width, depth, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = (pi * (i + 0.018)) / n,
      b = (pi * (i + 0.982)) / n
    const key = i === (n - 1) / 2
    const w = width * (key ? 1.28 : 1)
    const point = (t, dr) => [(radius + dr) * Math.cos(t), (rise + dr) * Math.sin(t)]
    const stone = sideProfile(
      [point(a, 0), point(a, w), point(b, w), point(b, 0)],
      depth,
      key ? 0.027 : 0.013,
    )
    q.draw(stone, x, y, z + (key ? 0.043 : 0), colors[(i * 7) % colors.length], 'render')
  }
}
export function ringWall(q, rad, y, h, tint) {
  const shaft = turn(
    [
      [rad, y],
      [rad, y + h],
    ],
    36,
  )
  const uv = shaft.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * Math.round((rad * pi * 2) / 5.2), (uv.getY(i) * h) / 5.2)
  q.draw(shaft, 0, 0, 0, tint, 'ashlar')
}
const metal = 0x283639,
  brass = 0xdba958
export function lantern(g, x, y, z, scale = 1) {
  const a = scale
  g.cyl(x, y, z, a * 0.353, a * 0.519, a * 0.353, 0xffcf80, 'glow')
  for (const v of [-1, 1]) g.cyl(x, y + a * v * 0.266, z, a * 0.47, a * 0.081, a * 0.47, metal)
  for (let i = 0; i < 4; i++) {
    const angle = pi * 0.5 * i + 0.56
    g.box(
      x + a * 0.181 * Math.sin(angle),
      y,
      z + a * 0.181 * Math.cos(angle),
      0.04 * a,
      0.54 * a,
      0.04 * a,
      metal,
    )
  }
  g.add('cone', x, y + 0.427 * a, z, 0.59 * a, 0.302 * a, 0.59 * a, metal)
  g.add('bud', x, y + 0.588 * a, z, 0.134 * a, 0.153 * a, 0.134 * a, brass)
}
export function crest(g, x, y, z, scale = 1) {
  const a = scale
  const band = rim(0.387 * a, 0.025 * a, 24, 5)
  g.draw(band, x, y, z, brass)
  for (let j = 0; j < 8; j++) {
    const angle = (j * pi) / 4
    const size = a * (j % 2 ? 0.338 : 0.566)
    const arm = sideProfile(
      [
        [-a * 0.078, 0],
        [0, size],
        [a * 0.078, 0],
      ],
      0.026,
      0,
    )
    g.draw(arm, x, y, z + 0.036, j % 2 ? 0xffefce : brass, 'paint', 0, 0, angle)
  }
  g.cyl(x, y, z + 0.048, 0.147 * a, 0.09, 0.147 * a, metal, 'paint', pi / 2)
  g.add('bud', x, y, z + 0.089, 0.097 * a, 0.097 * a, 0.077, brass)
}
