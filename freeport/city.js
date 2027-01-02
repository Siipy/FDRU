import { stations } from './gondolas.js'
import { hillside } from './alto.js'
import { warehouse, crane, freight } from './arsenale.js'
import { waterways, roadSections } from './canals.js'
import { dock } from './quays.js'
import { storefront } from './shops.js'
import { grid } from './craft.js'
import { aperture, trim } from './facades.js'
import { terrace } from './trattoria.js'
import { garden } from './garden.js'
import { tower as campanile } from './sangiusto.js'
import { harbour } from './harbour.js'
import { Batch, sign } from './mesh.js'
import {
  roads,
  lands,
  props,
  parks,
  houses,
  spots,
  ramps,
  X,
  Z,
  pi,
  altitude,
  dice,
  ground,
} from './layout.js'
const cream = 0xffefd2,
  iron = 0x283538,
  red = 0xb93928,
  wood = 0x895233,
  white = 0xffffff,
  ochre = 0xfbb04e,
  blue = 0x235765
export function city(scene, mats) {
  const b = new Batch(mats),
    box = b.box.bind(b),
    put = b.put.bind(b),
    cyl = (...a) => put('cyl', ...a),
    sphere = (...a) => put('ball', ...a)
  b.scenery = true
  const r = dice(291),
    pick = (a) => a[Math.floor(r() * a.length)]
  const shadow = (x, y, z, w, d) => put('pane', x, y + 0.024, z, w, d, 1, white, 'shade', -pi / 2)
  const label = (x, y, z, w, text, f = 1, bg) =>
    put('pane', x, y, z, w, w * 0.172, 1, white, sign(mats, text, bg), 0, f === 1 ? 0 : pi)
  function terrain({ x, z, w, d }, h, c, m, tile, base = 0.4) {
    let cuts = [z - d / 2, ...[-242, -172].filter((j) => Math.abs(j - z) < d / 2), z + d / 2]
    for (let i = 1; i < cuts.length; i++) {
      let l = cuts[i - 1],
        u = cuts[i],
        mid = (l + u) / 2,
        dy = (altitude(u) - altitude(l)) / (u - l)
      box(x, altitude(mid) + h - base / 2, mid, w, base, u - l, c, m, 0, 0, 0, tile, dy)
    }
  }
  for (let l of lands) {
    if (l.w === 14 || l.d === 14) continue
    terrain(l, -0.075, 0xc5ae9a, 'quay', 3, 27)
    terrain(l, 0, l.z === 73 ? 0xd0ced0 : 0xe1ddd8, l.kind, l.kind === 'cobbles' ? 2.85 : 3.6, 0.12)
  }
  waterways(b, mats)
  for (let l of roadSections()) {
    const vertical = l.w < l.d
    terrain(l, vertical ? 0.026 : 0.042, 0xc8c3ba, 'street', 5, 0.06)
    for (let s of [-1, 1]) {
      let a = { ...l }
      if (vertical) {
        a.w = 0.35
        a.x += s * 4.55
      } else {
        a.d = 0.35
        a.z += s * 4.55
      }
      terrain(a, 0.067, 0xf5e8d4, 'pavement', 1, 0.07)
      if (vertical) {
        a.w = 0.085
        a.x -= s * 0.6
      } else {
        a.d = 0.085
        a.z -= s * 0.6
      }
      terrain(a, 0.05, 0xd8d4c1, 'paint', 1, 0.02)
    }
    for (let i = 0; i < (vertical ? l.d : l.w) - 2; i += 6) {
      let x = vertical ? l.x : l.x - l.w / 2 + i + 1,
        z = vertical ? l.z - l.d / 2 + i + 1 : l.z
      if ((vertical ? Z : X).some((n) => Math.abs((vertical ? z : x) - n) < 7)) continue
      terrain({ x, z, w: vertical ? 0.11 : 2, d: vertical ? 2 : 0.11 }, 0.06, cream, 'paint', 1, 0.02)
    }
  }
  for (let x of X)
    for (let z of Z)
      for (let i = -4; i <= 4; i++) box(x + i * 0.9, altitude(z) + 0.057, z + 6, 0.5, 0.012, 2.4, 0xe3dcc9)
  for (let p of parks) cyl(p.x, altitude(p.z) - 0.12, p.z, p.r * 2, 0.34, p.r * 2, 0x98a664, 'grass')
  for (let a of ramps)
    for (let i = 0; i < 30; i++)
      box(
        a.x,
        a.b + ((i + 1) * a.h) / 60,
        a.z + a.dir * ((i + 0.5) / 30 - 0.5) * a.d,
        a.w,
        ((i + 1) * a.h) / 30,
        a.d / 30 + 0.006,
        cream,
        'pavement',
        0,
        0,
        0,
        1.4,
      )
  // Cornices, fully open ground floor interiors, shop awnings and tiled pitched roofs
  for (let a of houses) {
    let { x, z, w, d, b: y, h, face: f, k, shop, type } = a,
      top = y + h,
      front = z + (f * d) / 2
    const ind = type === 'shed',
      tower = type === 'tower',
      deck = type === 'deck',
      m = ind ? 'brick' : r() < 0.21 ? 'weathered' : 'render'
    const col = ind
      ? pick([0xd3ccc3, 0xcaa995, 0xffeed2])
      : pick(
          [
            [0xffbf88, 0xf3daaa, 0xffefd8, 0xe49a7a, 0xe4ada0, 0xf8c775],
            [0xbbafa0, 0xd7b39b, 0xa1bcba],
            [0xc18168, 0xf1d4ac, 0xd3c1ab, 0xd69c7f],
            [0xffeacb, 0xdbba99, 0xefbb86, 0xeab49d],
          ][k],
        )
    if (type !== 'deck' && y === 0) {
      shadow(x, y, z + d * 0.49, w * 1.31, 3.55)
      shadow(x, y, z - d * 0.49, w * 1.31, 3.55)
      shadow(x + w * 0.49, y, z, 3.65, d * 1.4)
      shadow(x - w * 0.49, y, z, 3.65, d * 1.4)
    }
    if (tower) {
      campanile(b, mats, a)
      continue
    }
    if (ind) {
      warehouse(b, a, col)
      r()
      continue
    }
    trim(b, mats, a)
    if (shop) {
      storefront(b, mats, a, col, m)
    } else {
      box(x, y + h / 2 - 0.1, z, w, h + 0.2, d, col, m, 0, 0, 0, 5.3)
      box(x, y + 0.43, z, w + 0.18, 0.87, d + 0.18, 0xc8b8a1, 'quay')
      box(x, y + 1.53, front, 1.9, 3.1, 0.29, iron)
      box(x, y + 1.43, front, 1.64, 2.9, 0.32, 0x693b27)
      box(x, y + 3.28, z, w + 0.3, 0.18, d + 0.3, cream)
    }
    box(x, top - 0.2, z, w + 0.38, 0.29, d + 0.38, cream)
    box(x, top - 0.46, z, w + 0.21, 0.14, d + 0.21, 0x846452)
    let st = Math.floor(r() * 6),
      floors = Math.floor((h - 0.3) / 3.25)
    for (let side = 0; side < 4; side++) {
      let ang = (side * pi) / 2,
        v = side % 2 ? d : w,
        n = Math.max(2, Math.floor(v / 3.44)),
        sn = Math.round(Math.sin(ang)),
        cs = Math.round(Math.cos(ang)),
        offset = (side % 2 ? w : d) / 2 + 0.045
      for (let i = 0; i < n; i++) {
        let j = ((i + 0.5) * v) / n - v / 2,
          u = x + cs * j + sn * offset,
          t = z + cs * offset - sn * j
        for (let q = 0; q < floors; q++) {
          if (q === 0 && (shop || Math.abs(j) < 1.9)) continue
          let l = y + 1.81 + q * 3.25
          aperture(b, a, st, u, l, t, ang, i, q, side)
          if (q && side < 3 && i % 3 === 1 && !tower) {
            b.near = true
            const bar = (yo, a, ww, hh, dd, c) =>
              box(u + sn * a, l + yo, t + cs * a, ww, hh, dd, c, 'paint', 0, ang)
            bar(-1.02, 0.43, 2.64, 0.16, 1.04, cream)
            bar(-0.12, 0.9, 2.54, 0.068, 0.07, iron)
            for (let s = -4; s <= 4; s++)
              box(
                u + sn * 0.89 + cs * s * 0.3,
                l - 0.58,
                t + cs * 0.89 - sn * s * 0.3,
                0.042,
                0.91,
                0.042,
                iron,
              )
            if (r() < 0.58) {
              bar(-0.72, 0.64, 1.35, 0.32, 0.33, 0xa54929)
              bar(-0.51, 0.64, 1.44, 0.22, 0.39, 0x476334)
              put('pane', u + sn * 0.76, l - 0.509, t + cs * 0.76, 2.1, 1.34, 1, 0xffead5, 'roses', 0, ang)
              put(
                'pane',
                u + sn * 0.96,
                l - 0.597,
                t + cs * 0.96,
                1.56,
                1.2,
                1,
                0xf9b4a5,
                'roses',
                -0.32,
                ang,
              )
            }
            b.near = false
          }
        }
      }
    }
    if (!deck) {
      let rh = 2.18,
        angle = Math.atan2(rh, d / 2)
      for (let s of [-1, 1])
        box(
          x,
          top + rh / 2,
          z + (s * d) / 4,
          w + 0.6,
          0.28,
          Math.hypot(d / 2, rh) + 0.53,
          0xf3b097,
          ind ? 'paint' : 'roof',
          angle * s,
          0,
          0,
          2.65,
        )
      for (let side of [-1, 1]) {
        const face = grid(1, 1, (u, v) => [0, v * rh, (0.5 - u) * (1 - v) * d * side], d / 4, rh / 4)
        put(face, x + side * (w / 2 - 0.01), top, z, 1, 1, 1, col, m)
      }
      box(x + w * 0.29, top + 1.9, z - d * 0.2, 0.77, 3.8, 0.76, cream, 'brick')
      box(x + w * 0.29, top + 3.82, z - d * 0.2, 0.93, 0.22, 0.93, cream)
    } else box(x, top - 0.02, z, w, 0.05, d, cream, 'pavement')
  }
  // Vegetation, street furniture and harbour hardware
  hillside(b)
  stations(b, mats)
  garden(b)
  for (let { x, z, t, a } of props) {
    let y = altitude(z)
    const B = (dx, h, dz, w, v, d, c) => box(x + dx, y + h, z + dz, w, v, d, c, 'paint', 0, a)
    if (t === 'light') {
      cyl(x, y + 2.24, z, 0.105, 4.48, 0.105, iron)
      cyl(x, y + 0.38, z, 0.25, 0.8, 0.25, iron)
      cyl(x, y + 4.33, z, 0.43, 0.15, 0.43, iron)
      cyl(x, y + 4.62, z, 0.35, 0.52, 0.35, 0xffdd96, 'glow')
      put('cone', x, y + 5.03, z, 0.72, 0.42, 0.72, iron)
    } else if (t === 'bench') {
      for (let i = 0; i < 5; i++)
        B(Math.sin(a) * (0.26 - i * 0.13), 0.51, Math.cos(a) * (0.26 - i * 0.13), 2, 0.09, 0.108, wood)
      for (let s of [-1, 1]) B(0.78 * s * Math.cos(a), 0.23, -0.78 * s * Math.sin(a), 0.13, 0.51, 0.5, iron)
      for (let h of [0.72, 0.92]) B(-0.29 * Math.sin(a), h, -0.29 * Math.cos(a), 2, 0.15, 0.08, wood)
      shadow(x, y, z, 3, 1.6)
    } else if (t === 'cafe') {
      terrace(b, x, z, a)
    } else if (t === 'container') {
      freight(b, x, z, pick([blue, red, wood, 0x257875, 0x904333]))
    } else if (t === 'crate' || t === 'kiosk') {
      let w = t === 'crate' ? 1.2 : 3,
        h = w === 1.2 ? 1.2 : 2.7,
        d = Math.min(w, 2.7)
      B(0, h / 2, 0, w, h, d, w === 1.2 ? 0xba7842 : pick([blue, red, wood]))
      for (let i = -4; i <= 4; i++) B(w * i * 0.12, h / 2, 0, 0.059, h, d + 0.08, w === 1.2 ? 0x915036 : iron)
      for (let s of [-1, 1]) B(0, h * (0.5 + s * 0.43), 0, w + 0.04, 0.096, d + 0.1, w === 1.2 ? wood : cream)
    } else if (t === 'crane') {
      crane(b, x, z)
    } else if (t === 'fountain') {
      cyl(x, y + 0.45, z, 5, 0.9, 5, cream)
      cyl(x, y + 0.91, z, 4.48, 0.06, 4.48, 0x4797a2)
      cyl(x, y + 1.57, z, 0.48, 1.44, 0.48, cream)
      cyl(x, y + 2.22, z, 2.34, 0.25, 2.34, cream)
      sphere(x, y + 2.72, z, 0.88, 0.88, 0.88, 0x639780)
    }
  }
  for (let { x, y, z, id, kind } of spots) {
    if (id === 'ferry') continue
    if (kind === 'bus') {
      cyl(x, y + 1.62, z, 0.086, 3.24, 0.086, iron)
      box(x, y + 2.8, z, 1, 0.85, 0.1, blue)
      label(x, y + 2.86, z + 0.065, 0.95, 'L  4')
      box(x, y + 1.8, z, 0.56, 0.82, 0.093, cream)
    } else if (kind === 'clue' && ground(x, z) < 0) {
      cyl(x, -1.18, z, 1.12, 1.14, 1.12, red)
      cyl(x, -0.84, z, 1.14, 0.2, 1.14, cream)
      cyl(x, -0.45, z, 0.23, 0.37, 0.23, ochre, 'glow')
    } else if (kind === 'clue' || ['race', 'cab', 'run', 'sail', 'job', 'taxi'].includes(kind)) {
      if (['stairs', 'tower', 'bench', 'launch', 'key', 'locker', 'board', 'gate', 'customs'].includes(id))
        continue
      box(x, y + 0.54, z, 0.68, 1.08, 0.51, blue)
      box(x, y + 1.12, z, 0.73, 0.16, 0.56, ochre)
      box(x, y + 0.83, z, 0.46, 0.24, 0.54, iron)
      shadow(x, y, z, 1.6, 1.24)
    }
  }
  dock(b, mats)
  harbour(b, mats)
  for (let x of [-78, -32, 2, 31, 58]) {
    cyl(x, 1, 43, 0.09, 5, 0.09, iron)
    box(x, 2.95, 43, 1.45, 0.86, 0.047, blue)
    box(x, 2.9, 43, 1.46, 0.16, 0.054, cream)
  }
  label(-14, 3.48, 44, 5, 'P O R T A   M A R E')
  for (let x of [-16.47, -11.53]) cyl(x, 1.79, 44, 0.14, 3.58, 0.14, iron)
  label(-14, 2.75, 44, 2.7, 'federalise.eu', 1, '#355967')
  return b.finish(scene)
}
