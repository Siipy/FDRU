// Venetian shutters, glazing and cast mouldings. Each window selects one
// cell from a matching pair of day and emission atlases. Rails, projecting
// hoods and window boxes are built independently of the atlas.
import * as T from './vendor/three.module.min.js'
import { canvasMap, sign } from './mesh.js'
import { at, grid, arc, line, rim } from './craft.js'
import { dice, pi } from './layout.js'
const cream = 0xffedcd,
  ivory = 0xfff7e2,
  iron = 0x1a2a31,
  bronze = 0x6c4931,
  red = 0xb44230,
  slate = 0x375568
const colors = ['#326153', '#235066', '#793e2b', '#578487', '#665442', '#466246', '#25404b']
const cols = 5,
  rows = colors.length,
  wide = 384,
  tall = 300
const panes = Array.from({ length: cols * rows }, (_, i) => {
  const g = new T.PlaneGeometry(),
    a = g.attributes.uv
  const x = i % cols,
    y = Math.floor(i / cols)
  for (let j = 0; j < a.count; j++)
    a.setXY(j, (x + 0.014 + 0.972 * a.getX(j)) / cols, 1 - (y + 0.014 + 0.972 * (1 - a.getY(j))) / rows)
  return g
})
function atlas(light = false) {
  return canvasMap(cols * wide, rows * tall, (c, W, H) => {
    const fill = (t, ...p) => {
      c.fillStyle = t
      c.fillRect(...p)
    }
    if (light) fill('#000', 0, 0, W, H)
    const grad = (h, ...colors) => {
      let a = c.createLinearGradient(0, 37, 0, h)
      colors.forEach((col, i) => a.addColorStop(i / (colors.length - 1), col))
      return a
    }
    for (let i = 0; i < panes.length; i++) {
      const x = i % cols,
        st = Math.floor(i / cols),
        r = dice(i * 73 + 201)
      c.save()
      c.translate(x * wide, st * tall)
      if (st === 6) {
        if (!light) {
          fill('#302e2a', 6, 11, 372, 278)
          fill('#4b5450', 10, 15, 364, 268)
        }
        for (let j = 0; j < 8; j++)
          for (let k = 0; k < 4; k++) {
            let on = r() < 0.081
            let col = light
              ? on
                ? '#bc6233'
                : '#000'
              : grad(285, '#202b32', '#64808a', '#33444e', '#19242c')
            fill(col, 15 + j * 45, 18 + k * 66, 41, 61)
            if (!light) {
              fill('rgba(27,21,15,' + r() * 0.46 + ')', 15 + j * 45, 18 + k * 66, 41, 61)
              fill('#ffeac271', 15 + j * 45, 18 + k * 66, 41, 3)
            }
          }
        c.restore()
        continue
      }
      const closed = x === 3
      const bright = x === 0 || x === 2 || x === 4
      const color = colors[st]
      if (!light) {
        c.shadowColor = '#160d0cb8'
        c.shadowOffsetX = -5
        c.shadowOffsetY = 7
        c.shadowBlur = 5
        fill('#413224', 87, 14, 211, 261)
        c.shadowColor = 'transparent'
        fill('#e6d3b3', 88, 13, 209, 256)
        fill(grad(262, '#766454', '#cabba4', '#e5dec7'), 95, 17, 193, 247)
        fill('#383123', 102, 24, 180, 237)
        fill('#201b1f', 111, 33, 162, 219)
      }
      const window = light
        ? bright
          ? grad(260, x === 2 ? '#ffc980' : '#d87739', '#ffe6ae', '#ed924b', '#533323')
          : '#080d14'
        : grad(253, '#18212c', x === 2 ? '#263541' : '#658997', '#364b56', '#142532')
      fill(window, 115, 38, 154, 212)
      // Sunlit curtains, Venetian blinds, recessed inner mullions.
      if (!light) {
        c.fillStyle = '#fff4c615'
        c.beginPath()
        c.moveTo(115, 71)
        c.lineTo(269, 38)
        c.lineTo(269, 87)
        c.lineTo(115, 105)
        c.fill()
      }
      for (let side of [-1, 1]) {
        c.save()
        if (side < 0) {
          c.translate(wide, 0)
          c.scale(-1, 1)
        }
        if (x !== 1) {
          const bw = x === 0 ? 5 : 9
          for (let j = 0; j < bw; j++) {
            c.fillStyle = light ? '#1b111329' : 'rgba(252,225,193,' + (0.24 + 0.34 * r()) + ')'
            c.beginPath()
            c.moveTo(115 + 6 * j, 38)
            c.quadraticCurveTo(115 + j * 3, 118, 115 + 6 * j, 249)
            c.lineTo(121 + 6 * j, 249)
            c.quadraticCurveTo(118 + j * 3, 118, 121 + 6 * j, 38)
            c.fill()
          }
        }
        const a = closed ? 106 : 10
        if (!light) {
          c.shadowColor = '#180f0ccd'
          c.shadowOffsetY = 7
          c.shadowOffsetX = -5 * side
          c.shadowBlur = 4
          fill('#252821', a, 25, 83, 239)
          c.shadowColor = 'transparent'
          fill(color, a + 2, 27, 79, 234)
          for (let y = 37; y < 252; y += 9) {
            fill('#11191687', a + 8, y, 66, 5)
            fill('#c3f3e952', a + 8, y + 5, 66, 2)
          }
          fill(color, a + 2, 133, 79, 13)
          for (let y of [45, 234]) {
            fill('#212722', a + 41, y, 45, 8)
            fill('#a89478', a + 44, y + 1, 3, 3)
          }
          for (let k = 0; k < 40; k++) fill('#e7b87731', a + r() * 76, 31 + r() * 211, 1.8, r() * 11)
        }
        c.restore()
      }
      if (closed && light) fill('#130a08', 106, 18, 171, 261)
      if (!closed) {
        for (let y of st % 2 ? [104, 174] : [96, 169]) {
          fill(light ? '#100607' : '#3d3229', 112, y, 158, 9)
          if (!light) fill('#e2d5bd', 112, y, 157, 5)
        }
        fill(light ? '#100607' : '#392e29', 186, 32, 13, 224)
        if (!light) fill('#eadfc7', 188, 36, 8, 219)
      }
      if (!light) {
        for (let [t, y, h] of [
          ['#624f42', 269, 12],
          ['#c9b28f', 262, 14],
          ['#ffefd0', 262, 6],
          ['#c4a990', 10, 13],
          ['#fff0d1', 10, 5],
        ])
          fill(t, 77, y, 230, h)
      }
      c.restore()
    }
  })
}
export function glazing(mats) {
  mats.win = new T.MeshStandardMaterial({
    map: atlas(),
    emissiveMap: atlas(true),
    emissive: 0xffffff,
    alphaTest: 0.52,
    roughness: 0.59,
  })
  return (sky) => {
    mats.win.emissiveIntensity = 0.012 + 1.81 * sky.lamps
  }
}
export function aperture(b, a, style, x, y, z, angle, i, q, side) {
  const roll = dice(a.seed * 137 + 931 * i + 21971 * q + 31877 * side)
  const factory = a.type === 'shed'
  const pane = panes[(factory ? 6 : style) * cols + Math.floor(roll() * cols)]
  const h = at(b, x, y, z, angle)
  if (factory) {
    h.add(pane, 0, 0.02, 0.041, 3.85, 1.92, 1, 0xffffff, 'win')
    h.box(0, -0.9, 0.07, 3.91, 0.16, 0.37, 0xd6c19a)
    return
  }
  h.add(pane, 0, 0, 0.061, 3.04, 2.35, 1, 0xffffff, 'win')
  if (q === 0 || side === 0 || a.seed % 3 === 0) {
    b.near = true
    h.box(0, -1.031, 0.16, 1.792, 0.128, 0.416, cream)
    if (q === 0 || a.seed % 3 === 0) {
      h.box(0, 1.029, 0.106, 1.81, 0.181, 0.33, cream)
      h.box(0, 1.142, 0.142, 1.99, 0.078, 0.386, ivory)
    }
    b.near = false
  }
  if (q > 0 && !(i % 3 === 1 && side < 3) && roll() < 0.21) {
    b.near = true
    h.box(0, -0.895, 0.239, 1.16, 0.191, 0.296, 0x993d21)
    h.box(0, -0.78, 0.23, 1.23, 0.085, 0.313, 0xd0734d)
    h.add('pane', 0, -0.611, 0.37, 1.67, 0.9, 1, 0xfff2d5, 'roses', -0.13)
    b.near = false
  }
}
export function trim(b, mats, a) {
  const { x, z, w, d, b: y, h, face, k, shop, type, seed } = a
  const front = at(b, x, y, z + face * d * 0.5, face < 0 ? pi : 0)
  const r = dice(913 + seed)
  const g = at(b, x, y, z)
  if (!shop) {
    // Detailed front door. Narrow transom and recessed panelling.
    for (let i of [-1, 1]) {
      front.box(i * 1.036, 1.55, 0.136, 0.195, 3.07, 0.22, cream)
      front.box(i * 1.031, 0.281, 0.137, 0.293, 0.56, 0.394, 0xd5b892)
      front.box(i * 1.024, 2.841, 0.138, 0.284, 0.21, 0.266, cream)
      for (let j of [0.55, 1.44, 2.34]) {
        front.box(i * 0.377, j, 0.181, 0.623, 0.74, 0.048, 0x42271c)
        front.box(i * 0.377, j, 0.203, 0.557, 0.67, 0.031, 0x925836)
        front.box(i * 0.377, j, 0.227, 0.444, 0.56, 0.042, 0x583528)
      }
    }
    front.box(0, 3.04, 0.18, 2.49, 0.167, 0.39, cream)
    front.box(0, 0.087, 0.283, 2.38, 0.173, 0.63, shade)
    front.box(0, 2.916, 0.185, 1.68, 0.163, 0.08, iron)
    front.draw(rim(0.094, 0.018, 11), 0.067, 1.47, 0.267, 0xcb9b56)
    front.box(1.39, 1.87, 0.077, 0.242, 0.38, 0.156, iron)
    front.box(1.39, 1.856, 0.159, 0.194, 0.216, 0.038, bronze)
  }
  // Horizontal courses, recessed rainwater stacks and capitals.
  for (let side of [-1, 1]) {
    const f = at(b, x, y, z + side * d * 0.5, side === 1 ? 0 : pi)
    for (let t of [-1, 1]) {
      f.box(
        t * (w / 2 - 0.247),
        h * 0.5,
        0.015,
        0.352,
        h,
        0.16,
        seed % 3 === 2 ? 0xf5debe : 0xffefd3,
        'render',
        0,
        0,
        0,
        1.4,
      )
    }
    const x1 = w / 2 - 0.342
    f.cyl(x1, h * 0.5, 0.244, 0.153, h, 0.153, 0x7f6554)
    f.cyl(x1, 0.845, 0.244, 0.209, 1.663, 0.209, 0x494942)
    f.box(0, h - 0.089, 0.12, w + 0.46, 0.22, 0.44, cream)
    f.box(0, h - 0.54, 0.016, w + 0.12, 0.071, 0.229, 0xffefdf)
    f.box(0, h - 0.019, 0.316, w + 0.43, 0.154, 0.175, bronze)
    if (seed % 3 === 1)
      for (let j = 1; j < h / 3.25 - 1; j++) f.box(0, 3.32 + j * 3.25, 0.024, w, 0.112, 0.192, cream)
    b.near = true
    for (let j = 1; j < Math.floor(w / 1.14); j++)
      f.box(j * 1.14 - w * 0.5, h - 0.352, 0.188, 0.213, 0.316, 0.262, cream)
    if (seed % 2)
      for (let k = 0; k < 7; k++) {
        const x2 = -w * 0.5 + 0.292
        f.box(x2, 0.232 + k * 0.487, 0.031, 0.52 + 0.22 * (k % 2), 0.447, 0.24, 0xf9e8cb)
      }
    b.near = false
  }
  if (type !== 'deck') {
    g.box(0, h + 2.29, 0, w + 0.63, 0.19, 0.29, 0xb7512a)
    for (let i of [-1, 1]) g.cyl(w * 0.29 + i * 0.199, h + 4.19, -d * 0.2, 0.24, 0.56, 0.24, 0xad5b37)
    if (r() < 0.59) {
      g.cyl(-w * 0.22, h + 3.44, 0, 0.054, 3, 0.054, iron)
      g.box(-w * 0.22, h + 4.44, 0, 2.12, 0.052, 0.066, iron)
      for (let j = -2; j <= 2; j++) g.box(-w * 0.22 + j * 0.48, h + 4.45, 0, 0.052, 0.059, 1.14, iron)
    }
  }
}
const shade = 0xeadac1
