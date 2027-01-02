// Foundries, loading aprons and cranes. Most small print is baked into a
// single cut-out sheet to keep the detailed yard cheap to draw from afar.
import * as T from './vendor/three.module.min.js'
import { at, grid, turn, line, rim } from './craft.js'
import { canvasMap } from './mesh.js'
import { aperture } from './facades.js'
import { pi, dice, houses, inside, altitude } from './layout.js'
import { clump } from './flora.js'
const dark = 0x1d292f,
  nickel = 0x94a7a7,
  steel = 0x4e6670,
  red = 0xb83524,
  orange = 0xdd5829,
  yellow = 0xf2ac29,
  ivory = 0xffedcf,
  cream = 0xe3ceb3,
  rust = 0x794c33,
  brass = 0xba8533,
  black = 0x23221f
const both = [-1, 1],
  WHITE = 0xffffff
const labels = [
  'OFFICINE',
  'BACINO 04',
  'PORTO EST',
  'ARSENALE',
  'DEPOSITO',
  'CANTIERE',
  'RIVA CARGO',
  'DARSENA',
]
const palette = ['#1e4549', '#803923', '#25404c', '#bd562d', '#284b5b', '#344d49', '#305462', '#254042']
const awnings = [0x125061, 0x963e2d, 0x436660, 0x284351, 0x77503a]
const markings = Array.from({ length: 32 }, (_, i) => grid(1, 1, (u, v) => [u - 0.5, v - 0.5, 0]))
for (const [i, mark] of markings.entries()) {
  const uv = mark.attributes.uv
  for (let q = 0; q < 4; q++)
    uv.setXY(
      q,
      ((i % 4) + 0.01 + uv.getX(q) * 0.98) / 4,
      1 - (Math.floor(i / 4) + 0.01 + 0.98 * (1 - uv.getY(q))) / 8,
    )
}
function stamp(g, id, x, y, z, w, h, tint = WHITE, pitch = 0) {
  g.add(markings[id], x, y, z, w, h, 1, tint, id >= 20 ? 'apron' : 'yard', pitch)
}
export function yardSheet(mats) {
  const r = dice(239)
  const map = canvasMap(1536, 1536, (c, w, h) => {
    const box = (color, x, y, a, b) => {
      c.fillStyle = color
      c.fillRect(x, y, a, b)
    }
    const text = (v, x, y, size, max = 359, tint = '#fff3cd') => {
      c.font = '900 ' + size + 'px Arial, sans-serif'
      c.textAlign = 'center'
      c.fillStyle = tint
      c.fillText(v, x, y, max)
    }
    for (let i = 0; i < 32; i++) {
      c.save()
      c.translate((i % 4) * 384, Math.floor(i / 4) * 192)
      c.beginPath()
      c.rect(5, 3, 374, 186)
      c.clip()
      if (i < 8) {
        box(palette[i], 4, 3, 376, 186)
        c.lineWidth = 4
        c.strokeStyle = '#d9bd83'
        c.strokeRect(13, 12, 358, 168)
        text('F P    /    B A N C H I N A', 193, 52, 25)
        text(labels[i], 192, 132, 83, 334)
        box('#dcb05b', 72, 153, 240, 7)
      } else if (i < 16) {
        box(i % 3 === 0 ? '#903320' : '#cf9738', 4, 3, 376, 186)
        text('0' + (i - 7), 192, 156, 167, 292)
        c.clearRect(135, 22, 8, 148)
        c.clearRect(235, 22, 8, 148)
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 2; k++) {
            box('#303537', 16 + j * 337, 13 + k * 156, 9, 9)
          }
      } else if (i === 16) {
        box('#efb631', 0, 0, 384, 192)
        for (let j = -1; j < 7; j++) {
          c.beginPath()
          c.moveTo(j * 72, 0)
          c.lineTo(j * 72 + 40, 0)
          c.lineTo(j * 72 - 20, 192)
          c.lineTo(j * 72 - 60, 192)
          c.closePath()
          c.fillStyle = '#171d20'
          c.fill()
        }
      } else if (i === 17) {
        box('#d7d1b2', 9, 6, 366, 181)
        box('#943622', 12, 9, 360, 62)
        text('ATTENZIONE', 192, 55, 44)
        text('CARRELLI', 192, 119, 42, 300, '#303030')
        text('IN TRANSITO', 192, 164, 40, 313, '#303030')
      } else if (i === 18) {
        box('#fae6bc', 7, 4, 370, 184)
        box('#184258', 13, 10, 358, 172)
        text('F P   |   F R E E P O R T', 192, 55, 26)
        text('RIVA', 192, 151, 100)
      } else if (i === 19) {
        for (let j = 0; j < 4; j++)
          text(
            ['F P U  012 419', 'MAX  24 000 KG', 'TARE  2 300 KG', 'CU.CAP.    34 M³'][j],
            187,
            42 + j * 44,
            37,
          )
      } else if (i < 24) {
        text(['KEEP CLEAR', 'DOGANA', 'CARICO', 'ZONA   C'][i - 20], 192, 144, 138, 355)
        c.clearRect(0, 94, 384, 8)
      } else if (i < 26) {
        for (let j = 0; j < 7; j++) {
          c.save()
          c.translate(3 + j * 62, -16)
          c.rotate(0.354)
          box('#ffe9a1', 0, 0, 18, 250)
          c.restore()
        }
      } else if (i < 28) {
        box('#f0c565', 7, 33, 371, 109)
      } else if (i === 28) {
        for (const s of both) {
          c.fillStyle = '#fcdf93'
          c.beginPath()
          c.moveTo(16, 92)
          c.lineTo(365, 92)
          c.lineTo(365, 92 + s * 17)
          c.lineTo(172, 92 + s * 17)
          c.lineTo(173, 92 + s * 79)
          c.closePath()
          c.fill()
        }
      } else if (i === 29) {
        const metal = (r, clr) => {
          c.beginPath()
          c.arc(192, 96, r, 0, 2 * pi)
          c.fillStyle = clr
          c.fill()
        }
        metal(91, '#242222')
        metal(83, '#705c49')
        metal(77, '#343534')
        c.strokeStyle = '#8e7a60'
        c.lineWidth = 3
        for (let j = 0; j < 17; j++) {
          const x = (j - 8) * 8,
            v = Math.sqrt(72 * 72 - x * x)
          c.beginPath()
          c.moveTo(192 - v, 96 + x)
          c.lineTo(192 + v, 96 + x)
          c.moveTo(192 + x, 96 - v)
          c.lineTo(192 + x, 96 + v)
          c.stroke()
        }
        metal(33, '#2d2c29')
        text('FP', 192, 105, 26, 52, '#937b5c')
      } else if (i === 30) {
        for (let j = 0; j < 14; j++) {
          c.fillStyle = '#222729'
          c.fillRect(8 + j * 26, 17, 16, 152)
          c.fillStyle = '#866d51'
          c.fillRect(8 + j * 26, 17, 4, 152)
        }
      } else {
        for (const v of [29, 152])
          for (let a = 0; a < 34; a++) {
            box('#534437', 12 + a * 11, v - 9, 8, 18)
            box('#342d25', 12 + a * 11, v - 4, 9, 8)
          }
      }
      c.globalCompositeOperation = 'destination-out'
      for (let j = 0; j < (i > 19 ? 1660 : 470); j++) {
        const t = r()
        box('rgba(0,0,0,' + (0.16 + 0.84 * r()) + ')', r() * 384, r() * 192, 3 + t * 6, 1 + t * 2.3)
      }
      c.restore()
    }
  })
  mats.apron = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    roughness: 0.95,
  })
  mats.yard = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.77, alphaTest: 0.42 })
}
function apron(g, w, d, k, reverse) {
  if (d < 1.2) return
  const paint = 0xffdc78
  for (let s of both) {
    stamp(g, 26, s * (w * 0.5 + 0.31), 0.019, d / 2 + 0.11, 0.157, d, WHITE, -pi / 2)
    if (d > 3.2) stamp(g, 31, s * 1.16, 0.011, d * 0.57, d - 0.78, 0.491, 0x9c8264, -pi / 2)
    g.box(s * w * 0.517, 0.027, 0.574, 0.287, 0.064, 0.735, 0x716351)
    g.box(s * w * 0.517, 0.063, 0.574, 0.209, 0.03, 0.617, dark)
    stamp(g, 30, s * w * 0.517, 0.084, 0.574, 0.194, 0.511, WHITE, -pi / 2)
  }
  if (d > 3.9) {
    if (reverse) stamp(g, 24, 0, 0.012, d * 0.515, w * 0.81, d * 0.769, paint, -pi / 2)
    else stamp(g, 20 + (k % 4), 0, 0.021, d * 0.64, w * 0.78, 1.029, WHITE, -pi / 2)
    stamp(g, 27, 0, 0.018, d, w + 0.689, 0.176, WHITE, -pi / 2)
    stamp(g, 29, -w * 0.664, 0.017, d * 0.624, 1.89, 0.966, WHITE, -pi / 2)
  }
}
const valve = rim(0.232, 0.033, 12, 4)
const light = turn(
  [
    [0.291, 0],
    [0.298, 0.074],
    [0.112, 0.191],
    [0.088, 0.28],
  ],
  8,
)
const shade = 0x413432
function bulkhead(g, w, tint, seed, sign, large, high) {
  const top = high ? 4.88 : 3.59
  g.box(0, top / 2, 0.144, w + 0.24, top, 0.156, dark)
  g.box(0, top / 2, 0.233, w - 0.06, top - 0.086, 0.04, tint)
  const n = high ? 21 : 17
  for (let j = 0; j < n; j++) {
    const y = ((j + 0.51) * top) / n
    g.box(0, y, 0.272, w - 0.17, 0.033, 0.048, j === 4 ? yellow : steel)
    if (j === 9)
      for (let i of [-1, 0, 1]) {
        g.box(i * w * 0.272, y, 0.301, w * 0.218, 0.254, 0.063, black)
        g.box(
          i * w * 0.272,
          y,
          0.34,
          w * 0.197,
          0.163,
          0.033,
          seed % 4 === 1 ? 0xb0763d : 0x47545b,
          seed % 4 === 1 ? 'glow' : 'paint',
        )
      }
  }
  g.box(0, 0.121, 0.305, w + 0.02, 0.257, 0.199, black)
  for (let s of both) {
    const x = s * (w / 2 + 0.149)
    g.box(x, top * 0.5, 0.13, 0.319, top + 0.31, 0.47, cream, 'render')
    g.box(x, 1.038, 0.321, 0.273, 2.076, 0.231, black)
    stamp(g, 16, x, 1.064, 0.441, 0.27, 1.93)
    for (let yy of [0.094, 2.103]) g.box(x, yy, 0.33, 0.373, 0.165, 0.274, yellow)
    g.rod([x, top - 0.342, 0.255], [x, top + 0.42, 1.296], 0.078, dark)
    g.rod([x, top + 0.48, 0.26], [x, top + 0.32, 1.307], 0.135, steel)
    g.draw(light, x * 0.72, top + 0.133, 0.908, dark)
    g.cyl(x * 0.72, top + 0.116, 0.91, 0.369, 0.066, 0.369, 0xffd771, 'glow')
  }
  g.box(0, top + 0.28, 0.259, w + 0.647, 0.427, 0.513, tint)
  g.box(0, top + 0.44, 0.763, w + 1.32, 0.116, 1.86, steel, 'paint', 0.126)
  g.box(0, top + 0.333, 1.675, w + 1.31, 0.158, 0.116, dark)
  g.box(0, top + 0.309, 1.742, w + 1.24, 0.061, 0.042, yellow)
  if (sign) {
    g.box(0, top + 1.337, 0.179, 4.76, 1.502, 0.236, dark)
    stamp(g, seed % 8, 0, top + 1.339, 0.301, 4.641, 1.427)
  }
  stamp(g, 8 + (seed % 8), 0, 0.844, 0.314, 1.14, 0.597)
  if (large) {
    g.box(w / 2 + 0.826, 1.451, 0.185, 0.609, 0.926, 0.257, 0x4a5252)
    g.box(w / 2 + 0.826, 1.421, 0.32, 0.432, 0.666, 0.041, nickel)
    for (let i = 0; i < 2; i++)
      g.cyl(w / 2 + 0.827, 1.59 - i * 0.269, 0.374, 0.157, 0.073, 0.157, i ? red : 0x529473, 'paint', pi / 2)
    stamp(g, 17, w / 2 + 0.825, 2.365, 0.186, 1.053, 0.647)
  }
}
function pipes(g, u, base, top, k) {
  g.box(u, base + 1.502, 0.133, 2.47, 2.82, 0.284, shade, 'weathered')
  g.box(u, base + 1.739, 0.32, 1.967, 1.908, 0.129, dark)
  for (let j = 0; j < 9; j++)
    g.box(u, base + 1.016 + 0.188 * j, 0.411, 1.877, 0.078, 0.256, steel, 'paint', 0.29)
  for (const s of both) {
    const x = u + s * 1.168
    g.cyl(x, (top + base) / 2, 0.396, 0.166, top - base, 0.166, k % 2 ? rust : steel)
    for (let y = base + 0.391; y < top; y += 1.917) g.cyl(x, y, 0.4, 0.247, 0.09, 0.247, black)
  }
  g.box(u, base + 0.669, 0.42, 2.38, 0.127, 0.18, rust)
  const x = u - 1.18,
    y = base + 1.33
  g.cyl(x, y, 0.53, 0.192, 0.341, 0.192, steel, 'paint', pi / 2)
  g.draw(valve, x, y, 0.707, red)
  for (let s of both) g.box(x, y, 0.701, 0.047, 0.483, 0.043, red, 'paint', 0, 0, s * 0.794)
}
function monitor(g, h, w, d, tint, seed) {
  // Hooded ridge lights with their own strip of north-facing glazing.
  const m = w * 0.73,
    j = Math.max(3, Math.floor(m / 3))
  g.box(0, h + 1.633, 0, m, 1.541, 2.593, steel)
  for (let s of both) {
    g.box(0, h + 1.796, s * 1.303, m - 0.21, 0.943, 0.065, tint)
    for (let k = 0; k < j; k++) {
      const x = ((k - (j - 1) / 2) * m) / j
      g.box(
        x,
        h + 1.763,
        s * 1.342,
        m / j - 0.276,
        0.621,
        0.063,
        (k + seed) % 4 === 1 ? 0xeb9851 : 0x233e49,
        (k + seed) % 4 === 1 ? 'glow' : 'paint',
      )
    }
  }
  g.box(0, h + 2.435, 0, m + 0.697, 0.19, 3.407, steel)
  g.box(0, h + 2.529, 0.239, m + 0.617, 0.144, 3.001, nickel, 'paint', 0.075)
  for (let s of both) {
    g.cyl(s * (m * 0.5 + 0.899), h + 1.76, 0, 0.781, 1.41, 0.781, steel)
    g.add('cone', s * (m * 0.5 + 0.899), h + 2.683, 0, 1.341, 0.451, 1.341, dark)
  }
}
function stack(g, h, w, x, z) {
  const profile = turn(
    [
      [1.09, -1],
      [1.094, 0.44],
      [0.922, 0.79],
      [0.76, 0.81],
      [0.488, h - 0.85],
      [0.613, h - 0.82],
      [0.613, h - 0.29],
      [0.677, h - 0.22],
      [0.684, h],
      [0.386, h],
      [0.389, h - 0.663],
    ],
    12,
  )
  const uv = profile.attributes.uv,
    pos = profile.attributes.position
  for (let i = 0; i < pos.count; i++) uv.setXY(i, uv.getX(i) * 1.59, pos.getY(i) * 0.342)
  g.draw(profile, x, w, z, ivory, 'brick')
  for (let i = 0; i < 4; i++) {
    const d = 1.056 + i * 0.076
    g.cyl(x, w + h - 0.931 - i * 1.53, z, d, 0.541, d, i % 2 ? red : ivory)
  }
  g.cyl(x, w + h + 0.037, z, 1.424, 0.136, 1.424, dark)
  g.cyl(x, w + h + 0.234, z, 0.227, 0.315, 0.227, 0xff3418, 'glow')
  g.cyl(x, w + 2.657, z, 1.478, 0.251, 1.478, dark)
  for (let j = 1; j < h - 0.6; j++) g.box(x + 0.691, w + j, z, 0.722, 0.062, 0.117, ironGrey)
  for (let s of both) g.box(x + 0.693 + s * 0.3, w + h * 0.5, z, 0.062, h, 0.077, ironGrey)
}
const ironGrey = 0x47535a
export function warehouse(b, a, col) {
  const { x, z, b: y, h, w, d, face, seed } = a
  const main = at(b, x, y, z),
    tone = awnings[seed % awnings.length],
    r = dice(seed * 137)
  const chimney = seed === 27 || seed === 42 || seed === 59 || seed === 81 || seed === 106
  main.box(0, h * 0.5 - 0.12, 0, w, h + 0.24, d, col, 'brick', 0, 0, 0, 3.27)
  main.box(0, 0.354, 0, w + 0.16, 0.74, d + 0.16, 0xac9380, 'quay')
  main.box(0, h - 0.2, 0, w + 0.267, 0.264, d + 0.279, cream, 'render')
  main.box(0, h - 0.439, 0, w + 0.146, 0.117, d + 0.216, shade)
  const rise = d > 30 ? 2.1 : 1.34
  for (const s of both) {
    const angle = Math.atan2(rise, d / 2),
      depth = Math.hypot(d / 2, rise) + 0.45
    main.box(0, h + rise / 2, s * d * 0.25, w + 0.35, 0.21, depth, steel, 'paint', angle * s)
    for (let j = 0; j < w - 1; j += 2.244) {
      main.box(
        j - w * 0.5 + 0.56,
        h + rise / 2 + 0.114,
        s * d * 0.25,
        0.077,
        0.048,
        depth,
        nickel,
        'paint',
        angle * s,
      )
    }
    main.box(0, h - 0.003, s * (d * 0.5 + 0.23), w + 0.462, 0.283, 0.369, dark)
    main.box(0, h + 0.031, s * (d * 0.5 + 0.431), w + 0.448, 0.073, 0.065, nickel)
    const gable = grid(1, 1, (u, v) => [0, rise * v, (0.5 - u) * (1 - v) * d * s], d / 3.15, rise / 3.15)
    main.draw(gable, s * (w / 2 - 0.012), h, 0, col, 'brick')
    for (let t of both)
      main.rod([s * (w / 2 + 0.127), h, t * d * 0.5], [s * (w / 2 + 0.127), h + rise, 0], 0.233, steel)
  }
  if (!chimney && seed % 3) monitor(main, h + rise - 1.34, w, d, tone, seed)
  if (chimney) {
    stack(main, 7.46 + (seed % 3) * 1.73, h + rise * 0.818, -w * 0.29, 0)
    stack(main, 6.18 + (seed % 3) * 0.917, h + rise * 0.818, -w * 0.124, 0)
  }
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 1,
      ang = (i * pi) / 2
    const f = at(b, x + (Math.sin(ang) * w) / 2, y, z + (Math.cos(ang) * d) / 2, ang)
    const [cx, , cz] = f.point(0, 0, 0.74)
    if (houses.some((o) => o !== a && inside(o, cx, cz))) continue
    const elevation = altitude(cz) - y
    const width = side ? d : w,
      front = i === (face === 1 ? 0 : 2)
    const n = Math.max(2, Math.floor(width / 4.98)),
      step = width / n
    const tall = h > 9 && elevation < 0.55 && front
    const door = front || (!side && elevation < 0.55) || (side && seed % 2 === 0 && elevation < 0.5)
    const largeDoor = width > 15.5
    const opening = largeDoor ? 5.44 : 4.33
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * step - width * 0.5
      const [U, Y, V] = f.point(u, 0, 0.037)
      const base = altitude(V) - y
      for (let l = 0; l < Math.floor((h - 0.21) / 3.32); l++) {
        if (1.012 + l * 3.25 < base) continue
        if (
          Math.abs(u) < (door ? opening * 0.5 + 2.45 : 2.96) &&
          (l === 0 || (l === 1 && !side) || !door || (l === 2 && tall && Math.abs(u) < 2.9))
        )
          continue
        aperture(b, a, 6, U, Y + 1.95 + l * 3.25, V, ang, j, l, i)
        if (l === 0) {
          b.near = true
          for (let o of [-1, 0, 1]) f.box(u + o * 1.204, 1.95, 0.204, 0.047, 1.891, 0.043, dark)
          b.near = false
        }
      }
      const l = u - step / 2 + 0.102
      if (Math.abs(l) < (door ? opening * 0.5 + 0.8 : 1.62)) continue
      f.box(l, h / 2, 0.039, 0.372, h, 0.396, 0xe4c7ae, 'brick', 0, 0, 0, 2.83)
      f.box(l, 0.573, 0.138, 0.514, 1.141, 0.449, 0xd2b997, 'render')
      f.box(l, h - 0.646, 0.126, 0.545, 0.334, 0.513, cream, 'render')
    }
    const u1 = width / 2 - 0.369
    f.cyl(u1, h * 0.47, 0.295, 0.178, h * 0.94, 0.178, 0x5d5243)
    f.cyl(u1, 0.71, 0.296, 0.237, 1.461, 0.236, dark)
    if (door) {
      bulkhead(f, opening, tone, seed + i, front || !side, largeDoor, tall)
      if (Math.abs(elevation) < 0.01 && !(z < -172 && z > -242)) {
        const dist = side ? Math.min(5, Math.abs(126 - cx) - 5.08) : 4.87
        apron(f, opening, dist, seed, !front)
      }
    } else {
      pipes(f, 0, Math.max(elevation, 0), h - 0.1, seed)
      if (elevation < 1.06) stamp(f, 8 + (seed % 8), 0, h - 2.144, 0.336, 2.592, 1.72)
    }
    if (!side && y === 0) {
      for (let j = 0; j < 4; j++) {
        const [px, , pz] = f.point(-u1 + 0.179 + r() * 1.416, 0, 0.26 + r() * 0.436)
        clump(b, px, 0, pz, r, 0.188 + 0.346 * r(), r() > 0.78, true)
      }
    }
  }
}

const seams = grid(
  72,
  1,
  (u, v) => [(u - 0.5) * 6.818, (v - 0.5) * 2.456, [0, 0.051, 0.051, 0][Math.round(u * 72) % 4]],
  6,
  1,
)
export function freight(b, x, z, tint) {
  const g = at(b, x, altitude(z), z)
  const width = 6.97,
    height = 2.726,
    depth = 2.61
  g.box(0, height * 0.5, 0, width, height, depth, tint)
  for (let side of both) {
    const f = at(b, x, altitude(z), z + side * depth * 0.5, side < 0 ? pi : 0)
    f.draw(seams, 0, height / 2, 0.029, tint)
    for (let s of both) {
      f.box(s * 3.433, height / 2, 0.027, 0.144, height, 0.145, steel)
      f.box(0, height / 2 + s * 1.295, 0.068, 6.868, 0.126, 0.105, tint)
      f.box(0, height / 2 + s * 1.235, 0.126, 6.791, 0.031, 0.013, dark)
      for (let y of [0.124, 2.578]) f.box(s * 3.389, y, 0.112, 0.191, 0.174, 0.07, 0xa38456)
    }
    stamp(f, 18, -1.832, 1.439, 0.105, 2.316, 1.174)
    stamp(f, 19, 2.361, 1.747, 0.109, 1.207, 0.703)
    const e = at(b, x + side * 3.48, altitude(z), z, (side * pi) / 2)
    for (let s of both) {
      e.box(0.614 * s, 1.36, 0.044, 1.191, 2.443, 0.064, dark)
      e.box(0.614 * s, 1.36, 0.096, 1.112, 2.367, 0.088, tint)
      for (let u of [0.246, 0.971]) {
        e.cyl(s * u, 1.367, 0.184, 0.051, 2.37, 0.051, nickel)
        for (let v of [0.36, 1.27, 2.39]) e.box(s * u, v, 0.191, 0.114, 0.123, 0.122, dark)
        e.box(s * u, 0.912, 0.219, 0.387, 0.042, 0.081, nickel)
      }
    }
    stamp(e, 17, -0.597, 1.833, 0.155, 0.567, 0.327)
    stamp(e, 19, 0.592, 1.881, 0.155, 0.542, 0.348)
  }
  g.add('pane', 0, 0.017, 0, 10.116, 5.372, 1, WHITE, 'shade', -pi / 2)
}

const hook = line(
  [
    [0, 0, 0],
    [0, -0.212, 0],
    [-0.23, -0.48, 0],
    [-0.17, -0.732, 0],
    [0.112, -0.735, 0],
    [0.26, -0.538, 0],
  ],
  0.061,
  12,
)
const barrel = turn(
  [
    [0.107, 0],
    [0.176, 0.081],
    [0.179, 0.297],
    [0.236, 0.347],
    [0.237, 0.391],
    [0.133, 0.451],
    [0.071, 0.623],
  ],
  8,
)
export function crane(b, x, z) {
  const dock = x < 135
  const y = altitude(z),
    a = (dock ? 0 : pi) + (z === 104 ? 0.349 : 0)
  const g = at(b, x, y, z, a),
    edge = dock ? 1.99 : 2.494
  const tint = z === 80 || z === 104 || z === -86 ? 0xe6a039 : 0xd95927
  const foot = 12.016
  for (let s of both) {
    for (let t of both) {
      const px = s * edge,
        pz = t * edge
      const base = altitude(g.point(px, 0, pz)[2]) - y
      g.box(px, base + 0.318, pz, 0.984, 0.802, 0.971, cream, 'quay')
      g.box(px, base + 0.768, pz, 0.889, 0.211, 0.864, dark)
      g.rod([px, base + 0.831, pz], [s * 1.052, foot, t * 1.023], 0.542, tint)
      for (let j = 0; j < 5; j++)
        g.box(
          px - s * j * 0.042,
          base + 1.131 + j * 0.324,
          pz - t * j * 0.042,
          0.557,
          0.19,
          0.549,
          j % 2 ? black : yellow,
        )
      for (let j = 0; j < 3; j++) {
        const h = 4.34 + j * 2.538,
          u = edge + ((1.029 - edge) * h) / foot,
          v = u + (2.538 * (1.029 - edge)) / foot
        const start = j % 2 ? 1 : -1
        g.rod([s * u, h, t * u], [s * v, h + 2.535, -t * v], 0.147, tint)
        if (t === start) g.rod([u, h, s * u], [-v, h + 2.535, s * v], 0.136, tint)
      }
      if (s === 1) g.rod([px * 0.79, 4.461, pz * 0.79], [-px * 0.79, 4.461, pz * 0.79], 0.194, dark)
    }
    g.box(0, foot + 0.137, s * 1.536, 3.513, 0.311, 0.152, steel)
  }
  g.box(0, foot, 0, 3.834, 0.417, 3.805, tint)
  g.cyl(0, foot + 0.671, 0, 3.425, 1.12, 3.425, dark)
  g.cyl(0, foot + 0.997, 0, 3.556, 0.114, 3.55, nickel)
  g.box(0, 13.523, 0, 4.394, 0.451, 3.693, tint)
  g.box(0.786, 15.348, 0, 2.954, 3.391, 2.938, tint)
  g.box(-1.579, 15.119, 0, 2.215, 2.682, 2.541, ivory)
  g.box(-1.599, 15.471, 0, 2.324, 1.512, 2.613, dark)
  g.box(-2.771, 15.469, 0, 0.073, 1.38, 2.463, 0x2e545d, 'trim', 0, 0, -0.116)
  for (let s of both) {
    g.box(-1.749, 15.472, s * 1.332, 1.913, 1.267, 0.064, 0x436273, 'trim')
    for (let u of [-2.607, -1.813, -0.816]) g.box(u, 15.441, s * 1.321, 0.111, 1.633, 0.091, ivory)
    for (let i = 0; i < 8; i++) g.box(1, 14.314 + i * 0.267, s * 1.477, 1.982, 0.102, 0.112, dark)
    g.rod([s * 2.41, 17.819, 0.661], [0.047, 22.931, 0.544], 0.291, tint)
    g.rod([s * 2.41, 17.819, -0.661], [0.047, 22.931, -0.544], 0.291, tint)
    g.rod([0.042, 22.931, s * 0.531], [-14.691, 19.109, s * 0.439], 0.07, dark)
    g.rod([0.042, 22.931, s * 0.531], [6.958, 19.109, s * 0.439], 0.091, dark)
  }
  g.box(-1.589, 16.426, 0, 2.83, 0.243, 2.92, ivory)
  g.box(0, 17.238, 0, 4.553, 0.629, 3.293, tint)
  g.box(0, 22.974, 0, 0.957, 0.338, 1.647, dark)
  g.draw(barrel, 0, 23.047, 0, 0xed3718, 'glow')
  for (let s of both) {
    g.box(-4.892, 17.647, s * 0.735, 26.673, 0.319, 0.296, tint)
    g.box(-4.892, 19.193, s * 0.495, 26.673, 0.271, 0.226, tint)
    for (let j = 0; j < 18; j++) {
      const x = -18.108 + j * 1.473,
        t = j % 2
      g.rod(
        [x, 17.647 + t * 1.571, (0.735 - t * 0.246) * s],
        [x + 1.473, 19.214 - t * 1.571, (0.489 + t * 0.246) * s],
        0.134,
        tint,
      )
    }
    g.box(-4.9, 18.405, s * 0.66, 4.08, 1.427, 0.145, ivory)
    const sign = at(b, ...g.point(-4.9, 18.405, s * 0.756), a + (s === -1 ? pi : 0))
    stamp(sign, 3, 0, 0, 0, 3.873, 1.242)
  }
  for (let j = 0; j < 9; j++) g.box(-18.116 + j * 3.311, 17.66, 0, 0.152, 0.233, 1.52, tint)
  for (let i = 0; i < 4; i++) {
    g.box(4.65 + 0.886 * i, 16.459, 0, 0.827, 2.196, 2.523, 0x989385, 'quay')
  }
  const reach = z === 104 ? 14.78 : 16.834
  const bottom = z === -202 ? 12.749 : z === 38 ? 6.631 : 8.621
  g.box(-reach, 17.43, 0, 1.812, 0.614, 1.26, black)
  for (let s of both) {
    g.rod([-reach + s * 0.542, 17.486, 0], [-reach + s * 0.147, bottom, 0.008], 0.041, dark)
    g.cyl(-reach + s * 0.54, 17.474, 0.013, 0.496, 1.394, 0.496, yellow, 'paint', pi / 2)
  }
  g.box(-reach, bottom, 0, 0.777, 0.841, 0.495, yellow)
  for (let i = -1; i <= 1; i++)
    g.box(-reach, bottom + i * 0.215, 0, 0.846, 0.094, 0.521, dark, 'paint', 0, 0, 0.264)
  g.draw(hook, -reach, bottom - 0.417, 0, dark)
  if (z !== -202) g.add('pane', 0, 0.014, 0, 8.9, 8.74, 1, WHITE, 'shade', -pi / 2)
}
