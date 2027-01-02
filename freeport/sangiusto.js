// San Giusto and the archive clock. A limestone colonnade, red brick shafts,
// carved round arches, bronze bells and ventilated copper spires.
import * as T from './vendor/three.module.min.js'
import { at, grid, turn, arc, rim, line } from './craft.js'
import { canvasMap } from './mesh.js'
import { houses, pi } from './layout.js'
const stone = 0xf7e5c4,
  shade = 0xc8a479,
  cream = 0xfff9e1,
  bronze = 0x805b36,
  inlay = 0x285359,
  brass = 0xffbb47,
  black = 0x273039,
  verdigris = 0x368778
function faceTexture() {
  return canvasMap(512, 512, (g, w, h) => {
    g.translate(256, 256)
    const disk = (r, c) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(0, 0, r, 0, 2 * pi)
      g.fill()
    }
    disk(256, '#17262b')
    disk(245, '#dda855')
    disk(239, '#fbebc6')
    disk(219, '#604125')
    disk(216, '#f5dfaf')
    disk(156, '#432c1f')
    disk(153, '#c48b46')
    disk(146, '#f9f3d9')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 41px Georgia,serif'
    const indices = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for (let j = 0; j < 60; j++) {
      g.fillStyle = '#152532'
      if (j % 5 === 0) g.fillText(indices[j / 5], 0, -185, 83)
      g.fillRect(-2.5, -237, 5, j % 5 === 0 ? 16 : 7)
      g.rotate(pi / 30)
    }
    g.fillStyle = '#bd8546'
    for (let j = 0; j < 16; j++) {
      g.beginPath()
      g.moveTo(-15, -56)
      g.lineTo(0, j % 2 ? -109 : -86)
      g.lineTo(15, -56)
      g.fill()
      g.rotate(pi / 8)
    }
    disk(63, '#193844')
    disk(56, '#c5984f')
    g.fillStyle = '#4f342e'
    g.font = 'bold 14px Georgia'
    g.fillText('S. GIUSTO', 0, 121)
  })
}
function arcade(r, dx, d, segments = 16) {
  // Full section with a curved reveal under a straight lintel.
  return grid(segments, 3, (u, v) => {
    let a = pi * (1 - u),
      c = Math.cos(a),
      s = Math.sin(a)
    if (v < 0.25) return [c * r, s * r, -d / 2]
    if (v < 0.52) return [c * r, s * r, d / 2]
    if (v < 0.94) return [c * (r + dx), r + dx, d / 2]
    return [c * (r + dx), r + dx, -d / 2]
  })
}
const columns = turn(
  [
    [0, 0],
    [0.49, 0],
    [0.49, 0.15],
    [0.42, 0.15],
    [0.42, 0.28],
    [0.35, 0.36],
    [0.31, 3.86],
    [0.4, 3.97],
    [0.43, 4.12],
    [0.51, 4.21],
    [0, 4.21],
  ],
  10,
)
const bell = turn(
  [
    [0.01, 0.7],
    [0.45, 0.76],
    [0.68, 0.57],
    [0.82, 0.15],
    [0.98, -0.38],
    [1.31, -0.73],
    [1.37, -0.83],
    [1.27, -0.94],
    [1.18, -0.89],
    [0.71, -0.28],
    [0.51, 0.32],
    [0.05, 0.46],
  ],
  20,
)
const arch = arcade(1.23, 0.29, 0.58)
const archTrim = rim(1.28, 0.121, 17, 5, pi)
export function tower(b, mats, a) {
  const { x, z, w, d, b: y } = a
  if (!mats.dial) mats.dial = new T.MeshBasicMaterial({ map: faceTexture(), alphaTest: 0.45 })
  if (!mats.stonework)
    mats.stonework = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide })
  const { box, cyl, add, draw, rod } = at(b, x, y, z)
  const second = z < -100,
    cap = second ? 0xa34428 : verdigris
  const clockLevel = 17.58
  const ring = (h, H, W, D, c) => box(0, h, 0, W, H, D, c)
  box(0, 7.03, 0, w, 14.15, d, second ? 0xfbe2be : 0xf1c6a2, 'brick', 0, 0, 0, 3.55)
  box(0, 0.85, 0, w + 0.12, 1.69, d + 0.12, stone, 'quay', 0, 0, 0, 2)
  for (let [h, H, sw, sd, v] of [
    [1.67, 0.33, 0.42, 0.42, stone],
    [2.01, 0.17, 0.23, 0.23, shade],
    [6.67, 0.39, 0.29, 0.29, stone],
    [13.29, 0.76, 0.24, 0.24, shade],
    [13.54, 0.25, 0.7, 0.7, cream],
    [13.91, 0.27, 0.24, 0.24, cream],
  ])
    ring(h, H, w + sw, d + sd, v)
  box(0, 17.68, 0, w - 0.4, 7.36, d - 0.4, stone, 'render')
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      box(sx * (w / 2 - 0.53), 7.36, sz * (d / 2 - 0.53), 1.33, 13.75, 1.33, stone, 'render')
      box(sx * (w / 2 - 0.68), 17.45, sz * (d / 2 - 0.68), 1.23, 7.25, 1.23, cream)
      for (let j = 0; j < 7; j++)
        box(sx * (w / 2 - 0.59), 0.38 + j * 0.82, sz * (d / 2 - 0.59), 1.67, 0.76, 1.67, stone)
    }
  for (let wall = 0; wall < 4; wall++) {
    const ang = (wall * pi) / 2
    const len = wall % 2 ? d : w,
      off = (wall % 2 ? w : d) / 2
    const u = at(b, x + off * Math.sin(ang), y, z + off * Math.cos(ang), ang)
    if (!wall) {
      u.box(0, 2.38, 0.13, 4.24, 4.75, 0.32, bronze)
      u.add('cyl', 0, 4.66, 0.13, 4.24, 0.35, 4.24, bronze, 'paint', pi / 2)
      u.draw(rim(2.27, 0.21, 18, 5, pi), 0, 4.66, 0.32, stone)
      for (let j = -5; j <= 5; j++)
        u.box(j * 0.37, 2.33, 0.31, 0.328, 4.65, 0.09, j % 2 ? 0x59382c : 0x6b4634)
      for (let s of [-1, 1]) {
        u.box(s * 2.28, 2.33, 0.31, 0.45, 4.66, 0.45, cream)
        for (let j of [1, 3.5]) u.box(s * 1.16, j, 0.38, 1.84, 0.125, 0.11, black)
        u.draw(rim(0.19, 0.033, 12, 5), s * 0.34, 1.42, 0.43, brass)
      }
    }
    for (let s of [-1, 1]) {
      u.box(s * 0.975, 9.8, 0.038, 1.31, 3.96, 0.15, inlay)
      u.add('cyl', s * 0.975, 11.72, 0.044, 1.32, 0.15, 1.32, inlay, 'paint', pi / 2)
      u.draw(rim(0.717, 0.107, 11, 4, pi), s * 0.975, 11.72, 0.16, cream)
      u.box(s * 0.975, 9.8, 0.155, 0.09, 4.31, 0.04, shade)
      u.box(s * 0.975, 10.44, 0.155, 1.31, 0.13, 0.045, shade)
      u.box(s * 2.06, 9.96, 0.1, 0.33, 5.9, 0.21, stone)
      u.box(s * (len * 0.5 - 1.68), 17.5, -0.04, 0.28, 6.92, 0.27, shade)
      u.box(s * (len * 0.5 - 1.28), 17.5, -0.04, 0.29, 7.04, 0.3, cream)
    }
    u.box(0, 7.65, 0.16, 4.86, 0.29, 0.45, cream)
    u.box(0, 9.66, 0.17, 0.31, 4.13, 0.32, cream)
    u.cyl(0, clockLevel, -0.015, 6.18, 0.42, 6.18, inlay, 'paint', pi / 2)
    u.draw(rim(3.07, 0.138, 44, 6), 0, clockLevel, 0.094, cream)
    u.add('pane', 0, clockLevel, 0.221, 5.84, 5.84, 1, 0xffffff, 'dial')
    for (let j = -4; j < 5; j++) u.box((j * (len - 1)) / 9, 20.96, 0.225, 0.46, 0.39, 0.51, cream)
  }
  for (let [h, w1, v] of [
    [21.28, 0.73, cream],
    [21.52, 0.18, shade],
    [21.76, 0.55, cream],
    [22.14, -0.33, stone],
  ])
    ring(h, 0.27, w + w1, d + w1, v)
  // The belfry is open through both axes.
  const base = 22.18
  for (let i = 0; i < 4; i++) {
    const ang = (i * pi) / 2
    const f = at(b, x + Math.sin(ang) * 3.86, y + base, z + Math.cos(ang) * 3.86, ang)
    for (let j of [-1, 0, 1]) {
      f.draw(columns, j * 3.1, 0, 0, cream)
      f.box(j * 3.1, 4.27, 0, 1, 0.24, 1, stone)
    }
    for (let j of [-1, 1]) {
      f.draw(arch, j * 1.55, 4.23, 0, stone, 'stonework')
      f.draw(archTrim, j * 1.55, 4.23, 0.33, cream)
      f.box(j * 1.55, 5.55, 0.35, 0.34, 0.58, 0.21, cream)
    }
    f.box(0, 5.8, 0, 8.15, 0.31, 0.84, stone)
    for (let j = -6; j <= 6; j++) f.box(j * 0.63, 5.85, 0.31, 0.25, 0.41, 0.59, cream)
    f.box(0, 0.71, 0.13, 7.99, 0.12, 0.109, bronze)
    for (let j = -9; j <= 9; j++) f.box(j * 0.4, 0.36, 0.12, 0.048, 0.73, 0.061, bronze)
  }
  for (let s of [-1, 1]) for (let j of [-1, 1]) box(s * 3.89, base + 2.86, j * 3.89, 0.94, 5.79, 0.94, stone)
  box(0, base + 4.98, 0, 6.48, 0.44, 0.66, bronze)
  for (let i of [-1, 1]) {
    draw(bell, 1.38 * i, base + 3.69, 0, 0x886637, 'stonework')
    add('ball', 1.38 * i, base + 2.61, 0, 0.43, 0.48, 0.43, bronze)
    cyl(1.38 * i, base + 3.64, 0, 0.14, 2.27, 0.14, black)
  }
  for (let [h, v, col] of [
    [28.35, 9.14, stone],
    [28.59, 9.63, cream],
    [28.88, 8.73, bronze],
  ])
    ring(h, 0.31, v, v, col)
  if (second) {
    draw(
      turn(
        [
          [4.98, 28.99],
          [4.94, 29.54],
          [3.91, 30.25],
          [3.49, 32],
          [2.4, 33.34],
          [1.17, 33.8],
          [0.73, 35.55],
          [0.16, 36.91],
        ],
        14,
      ),
      0,
      0,
      0,
      cap,
    )
  } else {
    add('pyramid', 0, 32.78, 0, 9.84, 7.98, 9.84, cap)
    for (let i = -2; i <= 2; i++)
      for (let s of [-1, 1]) {
        rod([s * 4.88, 28.86, i * 2.43], [0, 36.78, 0], 0.11, 0x87ac96)
        rod([i * 2.43, 28.86, s * 4.88], [0, 36.78, 0], 0.096, 0x6d9880)
      }
    for (let i = 1; i < 6; i++) ring(28.86 + i * 1.21, 0.052, 9.86 - i * 1.49, 9.86 - i * 1.49, 0x448779)
  }
  add('ball', 0, 36.79, 0, 0.75, 0.83, 0.75, brass)
  cyl(0, 37.51, 0, 0.143, 2.18, 0.143, bronze)
  box(0, 37.85, 0, 1.61, 0.16, 0.16, bronze)
}
export function clockHands(scene, mats) {
  const hands = []
  const color = new T.MeshBasicMaterial({ color: black })
  for (let a of houses.filter((a) => a.type === 'tower')) {
    for (let i = 0; i < 4; i++) {
      const ang = (i * pi) / 2
      const off = (i % 2 ? a.w : a.d) / 2 + 0.258
      const root = new T.Group()
      root.rotation.y = ang
      root.position.set(a.x + Math.sin(ang) * off, a.b + 17.58, a.z + Math.cos(ang) * off)
      const pair = [1.48, 2.29].map((length, j) => {
        const hand = new T.Mesh(
          new T.BoxGeometry(0.19 - j * 0.045, length + 0.39, 0.08).translate(
            0,
            length * 0.5 - 0.19,
            0.07 * j,
          ),
          color,
        )
        root.add(hand)
        return hand
      })
      hands.push({ root, pair })
      scene.add(root)
    }
  }
  return (p, hour, lamps) => {
    mats.dial.color.setScalar(0.91 + 0.9 * lamps)
    for (let { root, pair } of hands) {
      root.visible = Math.hypot(p.x - root.position.x, p.z - root.position.z) < 242
      pair[0].rotation.z = (-hour * pi) / 6
      pair[1].rotation.z = -hour * pi * 2
    }
  }
}
