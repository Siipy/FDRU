import * as T from './vendor/three.module.min.js'
import { lands, bridges, islands, yachts, dice, pi, clamp } from './layout.js'

// Sum independent directional waves on a periodic patch. Precompute the
// slopes, foam breakup and crest height so mipmaps can filter distant chop.
export function ripples() {
  const n = 256,
    length = n * n
  const data = new Uint8Array(4 * length)
  const dx = new Float32Array(length),
    dz = dx.slice(),
    high = dx.slice()
  const r = dice(37)
  const table = Float32Array.from({ length: n }, (_, i) => Math.sin((2 * pi * i) / n))
  for (let i = 0; i < 85; i++) {
    const f = 2 + Math.pow((i + 1) / 85, 1.8) * 77
    const a = (r() + r() - 1) * 1.42 + 0.3
    const tx = Math.round(f * Math.sin(a)),
      tz = Math.round(f * Math.cos(a))
    const o = Math.floor(r() * n),
      mag = (0.28 + r() * 0.72) / Math.pow(f, 0.23)
    for (let z = 0; z < n; z++) {
      const start = z * tz + o,
        row = z * n
      for (let x = 0; x < n; x++) {
        const phase = (start + x * tx) & 255
        const d = (table[(phase + 64) & 255] * mag) / f
        dx[row + x] += d * tx
        dz[row + x] += d * tz
        high[row + x] += (table[phase] * mag) / f
      }
    }
  }
  for (let j = 0; j < length; j++) {
    data[4 * j] = clamp(127.5 + dx[j] * 37, 0, 255)
    data[4 * j + 1] = clamp(127.5 + dz[j] * 22, 0, 255)
    data[4 * j + 2] = clamp(127.5 + high[j] * 118, 0, 255)
    data[4 * j + 3] = Math.floor(r() * 256)
  }
  return repeating(data, n)
}
function repeating(data, n) {
  const map = new T.DataTexture(data, n, n, T.RGBAFormat, T.UnsignedByteType)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.needsUpdate = true
  return map
}
// Distances to the actual docks and moored hulls. One texel per 50 cm.
export function coastMap() {
  const n = 1344,
    data = new Uint8Array(n * n * 4)
  data.fill(255)
  function stamp(x, z, w, d, distance, hull = false) {
    const x0 = Math.max(0, Math.floor(n / 2 + 2 * (x - w)))
    const z0 = Math.max(0, Math.floor(n / 2 + 2 * (z - d)))
    const x1 = Math.min(n, n / 2 + 2 * (x + w))
    const z1 = Math.min(n, n / 2 + 2 * (z + d))
    for (let j = z0; j < z1; j++)
      for (let i = x0; i < x1; i++) {
        const u = 0.5 * (i + 0.5 - n / 2) - x,
          v = 0.5 * (j + 0.5 - n / 2) - z
        const h = distance(u, v)
        const index = (i + j * n) * 4
        if (hull) data[index + 2] = Math.min(data[index + 2], clamp(70 * h, 0, 255))
        else {
          data[index] = Math.min(data[index], clamp(8 * h, 0, 255))
          data[index + 1] = Math.min(data[index + 1], clamp(h * 63, 0, 255))
        }
      }
  }
  for (let { x, z, w, d } of lands)
    if (w !== 14 && d !== 14)
      stamp(x, z, w / 2 + 33, d / 2 + 33, (u, v) => {
        const a = Math.max(0, Math.abs(u) - w / 2),
          b = Math.max(0, Math.abs(v) - d / 2)
        return Math.sqrt(a * a + b * b)
      })
  for (let { x, z, r } of islands) stamp(x, z, r + 34, r + 34, (u, v) => Math.sqrt(u * u + v * v) - r - 0.8)
  for (let [x, z, s, a] of yachts) {
    const c = Math.cos(a),
      h = Math.sin(a)
    stamp(
      x,
      z,
      13,
      13,
      (u, v) => {
        const across = u * c - v * h,
          along = (u * h + v * c) * 0.27
        return Math.sqrt(across * across + along * along) - 1.02 * s
      },
      true,
    )
  }
  // Store sky visibility in the fourth channel. Soften the edges of the
  // arches and let the high viaduct admit substantially more daylight.
  for (const b of bridges) {
    const w = b.w / 2,
      d = b.d / 2
    const x0 = n / 2 + 2 * (b.x - w - 5),
      z0 = n / 2 + 2 * (b.z - d - 5)
    for (let j = z0; j < z0 + 4 * d + 20; j++)
      for (let i = x0; i < x0 + 4 * w + 20; i++) {
        const dx = Math.abs((i + 0.5 - n / 2) * 0.5 - b.x) - w
        const dz = Math.abs((j + 0.5 - n / 2) * 0.5 - b.z) - d
        const edge = clamp((Math.max(dx, dz) + 1.22) / 3.9, 0, 1)
        const light = edge * edge * (3 - 2 * edge)
        data[4 * (j * n + i) + 3] = 255 * (b.base ? 0.58 + 0.42 * light : 0.13 + 0.87 * light)
      }
  }
  const tex = repeating(data, n)
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping
  return tex
}

// Reflect the camera about a horizontal plane. A tilted near plane clips
// submerged geometry with the projection matrix, including custom materials.
export function reflection(scene, renderer, w, h) {
  const rt = new T.WebGLRenderTarget(w, h, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const mirror = new T.PerspectiveCamera()
  const plane = new T.Plane(),
    c = new T.Vector4(),
    q = new T.Vector4(),
    target = new T.Vector3()
  const vp = new T.Matrix4()
  function update(camera, height) {
    mirror.position.copy(camera.position)
    mirror.position.y = 2 * height - camera.position.y
    camera.getWorldDirection(target)
    target.y *= -1
    mirror.lookAt(target.add(mirror.position))
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.updateMatrixWorld()
    plane.normal.set(0, 1, 0)
    plane.constant = -height
    plane.applyMatrix4(mirror.matrixWorldInverse)
    c.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const p = mirror.projectionMatrix.elements
    q.set((Math.sign(c.x) + p[8]) / p[0], (Math.sign(c.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
    const dp = c.dot(q)
    if (dp < 0.001) return false
    c.multiplyScalar(2 / dp)
    p[2] = c.x
    p[6] = c.y
    p[10] = 1 + c.z - 0.00035
    p[14] = c.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    renderer.setRenderTarget(rt)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    return true
  }
  return { vp, rt, update }
}
