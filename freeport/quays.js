import * as T from './vendor/three.module.min.js'
import { grid, at, rim, line, fillet, turn } from './craft.js'
import { canvasMap, sign } from './mesh.js'
import { dice, pi, props, find } from './layout.js'
const iron = 0x243338,
  rope = 0xb58d5c,
  ivory = 0xffe9bf,
  flagRed = 0xb93821,
  amber = 0xe9a943,
  enamel = 0x19455a,
  wood = 0x8e5429,
  copper = 0xb48044,
  washed = 0xf5f6ed
const torus = rim(0.344, 0.085, 26, 7),
  cleat = turn(
    [
      [0.32, 0],
      [0.32, 0.061],
      [0.27, 0.099],
      [0.217, 0.132],
      [0.151, 0.201],
      [0.157, 0.426],
      [0.259, 0.471],
      [0.282, 0.554],
      [0.261, 0.617],
      [0.18, 0.641],
      [0.01, 0.643],
    ],
    15,
  )
export function buoy(g, x, y, z) {
  g.draw(torus, x, y, z, 0xeb4c24)
  for (let i = 0; i < 4; i++) {
    const a = (pi * i) / 2 + 0.37
    g.box(x + 0.342 * Math.cos(a), y + 0.342 * Math.sin(a), z, 0.189, 0.123, 0.173, washed, 'paint', 0, 0, a)
  }
  g.draw(rim(0.441, 0.012, 29, 4), x, y, z, ivory)
}
function stencilledNumber() {
  return canvasMap(384, 384, (g, w, h) => {
    const r = dice(612)
    g.fillStyle = '#fff0c2'
    g.font = '900 217px Arial'
    g.textAlign = 'center'
    g.fillText('06', 192, 262)
    g.strokeStyle = '#fff0c2'
    g.lineWidth = 10
    g.beginPath()
    g.arc(192, 192, 183, 0, pi * 2)
    g.stroke()
    g.clearRect(128, 87, 10, 204)
    g.clearRect(248, 87, 10, 204)
    g.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 4900; i++) {
      g.fillStyle = 'rgba(0,0,0,' + (0.3 + 0.7 * r()) + ')'
      g.fillRect(r() * w, r() * h, r() * 6, 1 + r() * 3)
    }
  })
}
function luggage(b, mats) {
  const { x, z } = find('case')
  const g = at(b, x, 0.02, z, -0.21)
  const leather = 0x993a20,
    edge = 0x562419,
    buck = 0xeaba6d
  g.draw(fillet(0.877, 0.622, 0.419, 0.068), 0, 0.361, 0, leather)
  g.draw(fillet(0.882, 0.631, 0.148, 0.049), 0, 0.361, 0.16, 0xac4728)
  for (let s of [-1, 1]) {
    g.draw(fillet(0.065, 0.648, 0.488, 0.027), s * 0.241, 0.365, 0.006, 0xd79546)
    g.box(s * 0.241, 0.488, 0.26, 0.091, 0.122, 0.023, buck)
    g.box(s * 0.241, 0.488, 0.273, 0.056, 0.076, 0.023, edge)
    g.box(s * 0.241, 0.481, 0.287, 0.017, 0.081, 0.01, buck)
    for (let j = 0; j < 5; j++)
      g.cyl(s * 0.241, 0.124 + j * 0.068, 0.253, 0.013, 0.021, 0.013, 0x40261b, 'paint', pi / 2)
    for (let v of [-1, 1]) {
      g.draw(fillet(0.112, 0.114, 0.119, 0.039), s * 0.389, 0.359 + v * 0.253, 0.177, edge)
      g.cyl(s * 0.392, 0.359 + v * 0.25, 0.236, 0.03, 0.013, 0.03, buck, 'trim', pi / 2)
      g.box(s * 0.369, 0.026, 0.141 * v, 0.067, 0.078, 0.074, iron)
    }
    g.box(s * 0.366, 0.688, 0.104, 0.108, 0.049, 0.069, buck)
  }
  g.draw(
    line(
      [
        [-0.162, 0.679, -0.026],
        [-0.145, 0.768, -0.026],
        [0, 0.785, -0.026],
        [0.145, 0.768, -0.026],
        [0.162, 0.679, -0.026],
      ],
      0.024,
      10,
    ),
    0,
    0,
    0,
    edge,
  )
  g.rod([0.148, 0.749, 0], [0.145, 0.573, 0.264], 0.007, buck)
  g.box(0.112, 0.517, 0.244, 0.118, 0.183, 0.016, ivory, 'paint', 0, 0, -0.19)
  g.add('pane', 0.115, 0.51, 0.254, 0.113, 0.033, 1, washed, sign(mats, 'MIRNA', '#923b27'), 0, 0, -0.19)
  g.draw(fillet(0.204, 0.023, 0.103, 0.01), -0.044, 0.691, 0.137, iron)
  g.box(-0.044, 0.704, 0.137, 0.18, 0.006, 0.092, 0x94ffea, 'glow')
  g.cyl(-0.137, 0.707, 0.139, 0.016, 0.008, 0.016, washed)
  g.add('pane', 0, 0.012, 0, 2, 0.99, 1, washed, 'shade', -pi / 2)
}
function lighthouse(b, mats, x, z) {
  const g = at(b, x, 0, z)
  const stone = 0xece5ce,
    red = 0xba3821
  const base = turn(
    [
      [3.35, 0.01],
      [3.57, 0.23],
      [3.57, 0.62],
      [3.37, 0.85],
      [3.26, 1.27],
      [3.15, 1.28],
    ],
    32,
  )
  g.draw(base, 0, 0, 0, 0xe2c9ab, 'quay')
  let rad = (y) => 3.32 - y * 0.078
  for (let j = 0; j < 5; j++) {
    let l = 1.2 + j * 2.91
    g.draw(
      turn(
        [
          [rad(l), l],
          [rad(l + 2.93), l + 2.93],
        ],
        32,
      ),
      0,
      0,
      0,
      j % 2 ? red : stone,
      'render',
    )
    g.cyl(0, l, 0, 2 * rad(l) + 0.14, 0.087, 2 * rad(l) + 0.14, j % 2 ? red : stone)
    if (j > 0) {
      let ang = (pi / 2) * (j - 1)
      for (let t = 0; t < 2; t++) {
        const a = ang + pi * t
        const u = at(b, x + Math.sin(a) * rad(l + 1.24), l + 1.24, z + Math.cos(a) * rad(l + 1.24), a)
        u.box(0, 0, 0, 0.739, 1.198, 0.211, 0x422e20)
        u.box(0, 0, 0.116, 0.581, 0.97, 0.124, j === 3 ? 0xffb975 : enamel, j === 3 ? 'glow' : 'paint')
        u.box(0, 0, 0.184, 0.069, 0.941, 0.046, stone)
        u.box(0, 0, 0.178, 0.56, 0.076, 0.068, stone)
      }
    }
  }
  g.draw(
    turn(
      [
        [2.1, 15.4],
        [2.24, 15.48],
        [2.29, 15.79],
        [2.69, 16.07],
        [2.98, 16.19],
        [3.06, 16.43],
        [2.99, 16.54],
        [0, 16.54],
      ],
      36,
    ),
    0,
    0,
    0,
    stone,
  )
  g.draw(rim(2.856, 0.051, 36, 5), 0, 17.49, 0, iron, 'paint', pi / 2)
  g.draw(rim(2.856, 0.037, 36, 4), 0, 16.994, 0, iron, 'paint', pi / 2)
  g.cyl(0, 16.97, 0, 3.39, 0.919, 3.39, iron)
  g.cyl(0, 18.31, 0, 3.07, 2.02, 3.07, 0xffcc72, 'glow')
  for (let k = 0; k < 24; k++) {
    let dx = Math.sin((k * pi) / 12),
      dz = Math.cos((k * pi) / 12)
    g.cyl(2.856 * dx, 17, 2.856 * dz, 0.057, 1.04, 0.057, iron)
    if (k % 2 === 0) {
      g.cyl(1.58 * dx, 18.31, 1.58 * dz, 0.097, 2.12, 0.097, iron)
      g.rod([2.08 * dx, 15.07, 2.08 * dz], [2.85 * dx, 16.26, 2.85 * dz], 0.18, iron)
    }
  }
  for (let j of [17.29, 18.38, 19.28]) g.cyl(0, j, 0, 3.38, 0.122, 3.38, iron)
  g.draw(
    turn(
      [
        [1.66, 19.26],
        [2.02, 19.39],
        [2.03, 19.51],
        [1.61, 19.64],
        [1.27, 20.12],
        [0.52, 20.48],
        [0.07, 20.73],
      ],
      28,
    ),
    0,
    0,
    0,
    red,
  )
  g.cyl(0, 21.23, 0, 0.104, 1.59, 0.104, iron)
  g.add('ball', 0, 21.98, 0, 0.247, 0.247, 0.247, amber)
  for (let s of [-1, 1]) {
    g.box(0, 1.76, 3.1 * s, 1.52, 3.36, 0.46, stone)
    g.box(0, 1.635, 3.23 * s, 1.237, 3.179, 0.34, enamel)
    g.cyl(0, 2.011, 3.4 * s, 0.51, 0.047, 0.51, iron, 'paint', pi / 2)
    g.draw(rim(0.26, 0.036, 15), 0, 2.011, s * 3.42, amber)
  }
}
function pennants(b, mats) {
  const r = dice(991)
  const teal = 0x08637b
  const flags = [0xd13b23, ivory, teal, 0xebac37, 0xbb3930, 0xf2dfbf, 0x2c6e9b]
  const cloth = grid(5, 4, (u, v) => [
    (u - 0.5) * (0.026 + 0.974 * v),
    v - 0.5,
    0.135 * Math.sin(6 * u + 3 * v),
  ])
  if (!mats.signal) {
    mats.signal = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    const wind = { value: 0 }
    mats.signal.userData.wind = wind
    mats.signal.onBeforeCompile = (s) => {
      s.uniforms.rigTime = wind
      s.vertexShader =
        'uniform float rigTime;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        transformed.z+=(1.-uv.y)*(.19*sin(position.x*2.1+rigTime*3.8)+.095*sin(1.75*position.x+rigTime*5.4));
        transformed.y+=(1.-uv.y)*.063*sin(position.x*2.1+rigTime*3.8);
      `,
        )
    }
  }
  for (let z of [78, 51.8]) {
    let span = z === 78 ? 7.815 : 6
    const top = z === 78 ? 7.17 : 5.88
    const g = at(b, -14, 0, z)
    for (let s of [-1, 1]) {
      const x = span * s
      g.cyl(x, top / 2, 0, 0.119, top, 0.119, iron)
      g.cyl(x, 1.37, 0, 0.209, 2.74, 0.209, enamel)
      for (let h of [0.41, 1.98, 2.65, top - 0.22, top + 0.04]) g.cyl(x, h, 0, 0.236, 0.092, 0.236, amber)
      g.add('ball', x, top + 0.21, 0, 0.28, 0.34, 0.28, amber)
      g.rod([x, top - 1.3, 0], [x - s * 0.79, top - 0.147, 0], 0.044, copper)
      g.box(x - 0.45 * s, top - 0.14, 0, 1.14, 0.081, 0.082, iron)
      if (z === 78) {
        g.cyl(x, 1.42, 0, 0.225, 0.164, 0.225, amber)
        g.box(x, 1.57, 0.16, 0.721, 0.082, 0.071, iron)
        buoy(g, x, 1.29, 0.243)
      }
    }
    const cord = (t) => [(t * 2 - 1) * span, top - 0.17 - 0.84 * Math.sin(pi * t), -0.28 * Math.sin(pi * t)]
    const n = Math.round(span * 2.62)
    for (let j = 0; j < n; j++) {
      g.rod(cord(j / n), cord((j + 1) / n), 0.023, 0x2b2922)
      const [x, y, v] = cord((j + 0.5) / n)
      if (z === 78 && j >= 7 && j <= 12) {
        g.add('ball', x, y - 0.057, v, 0.093, 0.13, 0.093, 0xffe696, 'glow')
        continue
      }
      const h = 0.62 + r() * 0.23
      g.add(
        cloth,
        x,
        y - h / 2,
        v,
        0.597,
        h,
        1,
        flags[j % flags.length],
        'signal',
        r() * 0.61 - 0.23,
        0.18,
        -0.189 * Math.cos((j / n) * pi),
      )
    }
  }
}
export function dock(b, mats) {
  const r = dice(211)
  mats.numbers = new T.MeshStandardMaterial({
    map: stencilledNumber(),
    alphaTest: 0.48,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
  for (let [x, z, angle] of [
    [-17.68, 79, 0.14],
    [-10.6, 55, pi],
    [-13.98, 100, 0],
  ]) {
    b.put('pane', x, 0.015, z, 2.1, 2.1, 1, ivory, 'numbers', -pi / 2, angle)
  }
  for (let s of [-1, 1]) {
    const x = -14 + s * 7.81
    const cap = at(b, x, 0, 42)
    for (let j = 0; j < 43; j++) {
      let z = (j + 0.5) * 1.443
      cap.box(0, 0.049, z, 0.547, 0.17, 1.426, j % 2 ? 0xf4edd6 : 0xe8dfcc, 'quay', 0, 0, 0, 1.91)
      cap.box(-0.68 * s, 0.022, z, 0.092, 0.019, 1.42, 0xf7c055)
    }
    for (let j = 0; j < 28; j++)
      cap.box(-0.96 * s, 0.021, 1.1 + j * 2.25, 0.21, 0.016, 0.23, amber, 'paint', 0, 0.35)
    for (let j = 0; j < 17; j++) {
      const z = 46 + j * 3.41
      if ([4, 6, 10, 14].includes(j)) continue
      const m = at(b, x, -0.67, z, pi / 2)
      m.cyl(0, 0, s * 0.28, 1.11, 0.34, 1.11, iron, 'paint', pi / 2)
      m.draw(rim(0.38, 0.133, 19, 7), 0, 0, s * 0.43, 0x181c20)
      for (let k of [-1, 1]) m.rod([0, 0.19, s * 0.47], [0.39 * k, 0.66, s * 0.17], 0.051, 0x4f453d)
    }
  }
  for (let { x, z, t } of props) {
    if (t === 'beacon') lighthouse(b, mats, x, z)
    if (t !== 'bollard') continue
    const g = at(b, x, 0.069, z)
    g.draw(cleat, 0, 0, 0, iron)
    for (let i = 0; i < 6; i++)
      g.cyl(
        0.259 * Math.sin((i * pi) / 3),
        0.084,
        0.259 * Math.cos((i * pi) / 3),
        0.049,
        0.061,
        0.049,
        copper,
      )
    g.cyl(0, 0.623, 0, 0.467, 0.026, 0.467, 0xbca380)
    if (z === 78 || z === 58 || z === 98) {
      const s = Math.sign(-14 - x)
      g.box(0, 0.021, 0, 0.718, 0.104, 0.7, iron)
      for (let i = 0; i < 3; i++)
        g.draw(rim(0.183, 0.039, 16, 5), 0, 0.179 + i * 0.069, 0, rope, 'paint', pi / 2)
      const coil = []
      for (let i = 0; i < 87; i++) {
        let a = i * 0.43,
          rad = 0.22 + i * 0.0048
        coil.push([s * 1.165 + rad * Math.sin(a), 0.009 + i * 0.00037, 0.32 + rad * Math.cos(a) * 0.783])
      }
      g.draw(line(coil, 0.032, 95, 5), 0, 0, 0, rope)
      g.draw(
        line(
          [
            [0, 0.241, 0.166],
            [0.28 * s, 0.083, 0.16],
            [0.58 * s, 0.03, 0.314],
            [0.98 * s, 0.027, 0.62],
            [1.32 * s, 0.026, 0.47],
          ],
          0.035,
          15,
          5,
        ),
        0,
        0,
        0,
        rope,
      )
    }
  }
  for (let x of [-21.5, -6.5])
    for (let z of [48, 78, 88]) {
      const s = Math.sign(x + 14)
      const g = at(b, x, 0.09, z)
      g.draw(
        line(
          [
            [0, 0.26, 0],
            [0.34 * s, 0.24, 0.68],
            [0.42 * s, 0.14, 3.3],
            [0.41 * s, 0.107, 6.68],
            [0.35 * s, 0.19, 9.21],
            [0, 0.26, 10],
          ],
          0.049,
          20,
          5,
        ),
        0,
        0,
        0,
        rope,
      )
    }
  // The yellow boarding marks are at the edge, beyond the walking line.
  for (let j = 0; j < 11; j++) {
    b.box(-16.77 + j * 0.537, 0.025, 102.74, 0.319, 0.019, 0.466, 0xf1d394, 'paint', 0, -0.37)
  }
  for (let [x, z] of [
    [-20, 63],
    [-18.7, 63],
    [-11, 45],
    [-20, 45],
    [-17, 45],
    [-8, 45],
  ]) {
    const g = at(b, x, 0, z)
    for (let side of [-1, 1]) {
      g.rod([-0.52, 0.128, side * 0.671], [0.52, 1.08, side * 0.671], 0.119, wood, 'paint', 0.054)
      for (let dx of [-0.539, 0.539]) g.box(dx, 0.619, 0.681 * side, 0.112, 1.236, 0.053, 0xad7e53)
    }
    for (let i = 0; i < 6; i++) g.box(0, 1.214, -0.491 + i * 0.198, 1.19, 0.038, 0.173, 0x9d683d)
    if (r() < 0.7)
      g.add('pane', 0.277, 0.46, 0.72, 0.477, 0.226, 1, ivory, sign(mats, 'MIRNA   6', '#473529'))
  }
  luggage(b, mats)
  pennants(b, mats)
}
