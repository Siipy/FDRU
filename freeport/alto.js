// Altabella's public gardens follow the actual 30% grade. The face of each
// retaining bed, the player and the camera use the same plan in layout.js.
import { at, grid } from './craft.js'
import { clump } from './flora.js'
import { gardens, terraces, altitude, houses, inside, pi, dice } from './layout.js'
const chalk = 0xffe6bc,
  umber = 0x744832,
  steel = 0x3e5251
const rows = [-196.18, -221.63]
function greenery(b, o, r) {
  const { x, z, w, y, type } = o
  const g = at(b, x, y, z)
  const long = w > 7.46
  const brick = type === 3 || type === 5
  g.box(0, 0.189, 0, w, 1.043, 1.16, brick ? 0xedb898 : 0xe4c9a0, brick ? 'brick' : 'quay', 0, 0, 0, 2.39)
  g.box(0, 0.748, 0, w + 0.047, 0.135, 1.21, chalk, 'pavement', 0, 0, 0, 1.37)
  g.box(0, 0.814, 0, w - 0.26, 0.061, 0.917, 0x554131, 'weathered')
  const large = type === 1 || type === 4
  const count = Math.max(3, Math.round(w / (large ? 0.95 : 0.81)))
  const rose = type === 0 || type === 5
  if (large) {
    const h = type === 4 ? 2.92 : 2.35
    const posts = long ? 4 : 3
    for (let i = 0; i < posts; i++) {
      const u = (i / (posts - 1) - 0.5) * (w - 0.55)
      g.box(u, 0.5 * h + 0.37, 0, 0.136, h - 0.71, 0.142, umber)
      g.box(u, h, 0, 0.15, 0.148, 1.51, umber)
      g.rod([u, h - 0.57, 0.01], [u, h - 0.106, 0.55], 0.081, umber)
    }
    for (let s of [-1, 1]) g.box(0, h + 0.065, 0.521 * s, w + 0.34, 0.117, 0.113, umber)
    g.box(0, 1.54, 0, w - 0.617, 0.069, 0.065, steel)
    for (let j = 0; j < count; j++) {
      const u = ((j + 0.5) * w) / count - w * 0.5
      for (let n = 0; n < 2; n++)
        g.add(
          'pane',
          u,
          h + 0.013,
          0,
          2.38,
          1.871,
          1,
          type === 4 ? 0xafd590 : 0xffd6ac,
          n || type === 4 ? 'canopy' : 'roses',
          -pi * 0.318 - n * 0.76,
          r() * 0.394,
          0.229 * r(),
        )
      if (j % 2 === 0)
        g.add(
          'pane',
          u,
          h - 0.529,
          0.124,
          2.56,
          2.4,
          1,
          0xf9d0a4,
          type === 4 ? 'canopy' : 'roses',
          -0.1,
          r() * 0.912,
        )
    }
  }
  b.near = true
  for (let j = 0; j < count; j++) {
    const u = ((j + 0.5) * w) / count - w * 0.5
    if (type === 2 || type === 3) {
      clump(b, x + u, y + 0.819, z + 0.053, r, 0.627 + r() * 0.431, type === 3)
      if (j % 2) clump(b, x + u + 0.213, y + 0.824, z - 0.146, r, 0.472 + r() * 0.35, true)
    } else {
      g.add('bud', u, 1.07, 0.04, 1.05, 0.619, 0.91, rose ? 0x416d34 : 0x4a6c2a)
      for (let i = 0; i < 2; i++) {
        g.add(
          'pane',
          u,
          1.17,
          0.237,
          1.8,
          1.479,
          1,
          rose ? 0xffc6bd : 0xcedf9b,
          rose ? 'roses' : 'canopy',
          -0.47 * i,
          i * 1.48,
        )
      }
      if (type === 4) {
        for (let i = 0; i < 4; i++)
          g.add('leaf', u + r() * 0.51 - 0.237, 1.09 + r() * 0.29, 0.431, 0.136, 0.142, 0.133, 0xff9623)
      }
    }
    if (j % 2 === 0) clump(b, x + u, altitude(z + 1.02), z + 1.02, r, 0.383 + r() * 0.289, !!(type % 2))
  }
  for (let j = 1; j < Math.floor(w / 0.89); j++) {
    g.box((j / Math.floor(w / 0.89) - 0.5) * w, 0.752, 0.608, 0.017, 0.127, 0.015, 0x966e45)
  }
  b.near = false
}
export function hillside(b) {
  const r = dice(22588)
  function cover(x, z, w, d, h, tint, mat, tile) {
    b.box(x, altitude(z) + h - 0.046, z, w, 0.092, d, tint, mat, 0, 0, 0, tile, -0.3)
  }
  for (const [n, [l, u]] of gardens.entries()) {
    const centre = (l + u) * 0.5,
      w = u - l
    // Slight colour changes at the contour paths distinguish irrigated rows.
    const cuts = [-241.82, -222.761, -220.47, -197.37, -194.97, -172.06]
    for (let j = 1; j < cuts.length; j++) {
      const z = (cuts[j] + cuts[j - 1]) * 0.5,
        d = cuts[j] - cuts[j - 1]
      if (j % 2)
        cover(centre, z, w, d, 0.027, [0xacc180, 0xb7c393, 0xb1c779, 0x9bad6e][(n + j) % 4], 'grass', 6.86)
      else {
        cover(centre, z, w, d, 0.043, 0xe3ceb5, 'cobbles', 2.331)
        for (const side of [-1, 1])
          cover(centre, z + (d * 0.5 - 0.1) * side, w, 0.18, 0.059, 0xdcc3a4, 'pavement', 0.922)
      }
    }
    for (const edge of [l, u]) {
      cover(edge, -207, 0.231, 69.66, 0.092, chalk, 'pavement', 0.856)
      const side = edge === l ? 1 : -1
      for (let j = 0; j < 49; j++) {
        const z = -173 - r() * 67.8
        if (rows.some((q) => Math.abs(q - z) < 1.31)) continue
        clump(
          b,
          edge + side * (0.377 + r() * 0.82),
          altitude(z) - 0.011,
          z,
          r,
          0.44 + r() * 0.457,
          j % 7 === 0,
        )
      }
    }
    // The hillside paths narrow, bend and open up again at the houses.
    const paths = w > 48 ? [l + 8.6, u - 8.6] : [l + 4.2]
    for (const start of paths) {
      const path = grid(
        2,
        48,
        (x, t) => {
          const z = -172.1 - t * 69.71
          const off = 1.77 * Math.sin(0.109 * z + n) + 0.91 * Math.sin(0.314 * z + start)
          return [start + off + (x - 0.5) * (2.24 + 0.31 * Math.sin(z * 0.316)), altitude(z) + 0.071, z]
        },
        1,
        27,
      )
      b.put(path, 0, 0, 0, 1, 1, 1, 0xead8c2, 'cobbles')
    }
    for (let j = 0; j < w * 4.23; j++) {
      const x = l + 2 + r() * (w - 4),
        z = -173.4 - r() * 66.9
      if (rows.some((q) => Math.abs(q - z) < 1.37) || houses.some((a) => inside(a, x, z, 0.61))) continue
      clump(b, x, altitude(z) - 0.032, z, r, 0.276 + r() * 0.466, r() < 0.22, r() < 0.12)
    }
  }
  for (const h of houses)
    if (h.z < -173 && h.z > -242) {
      const z = h.z + h.d * 0.5
      cover(h.x, z + 1.33, h.w + 0.81, 2.66, 0.053, 0xf2d9b0, 'pavement', 2.4)
      const g = at(b, h.x, altitude(z), z)
      for (let i = 0; i < 5; i++) {
        const v = 0.268 + i * 0.46
        g.box(0, -0.3 * v - 0.037, v, 3.58 + 0.131 * i, 0.299, 0.467, 0xf2dec1, 'pavement')
      }
      for (const s of [-1, 1]) {
        g.box(1.873 * s, -0.127, 1.14, 0.186, 0.59, 2.44, 0xdfccb5, 'quay', 0.283)
        g.box(1.873 * s, 0.147, 1.14, 0.243, 0.068, 2.52, chalk, 'paint', 0.283)
      }
    }
  for (const t of terraces) greenery(b, t, r)
}
