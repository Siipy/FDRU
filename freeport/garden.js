import * as T from './vendor/three.module.min.js'
import { meadow, clump } from './flora.js'
import { canvasMap } from './mesh.js'
import { pi, dice, altitude, trees, parks, houses } from './layout.js'
import { at, grid, line, turn } from './craft.js'

function leafy(kind) {
  const roses = kind === 'roses',
    pine = kind === 'pine'
  const r = dice(pine ? 719 : roses ? 122 : 84)
  return canvasMap(512, 512, (c) => {
    const paint = (x, y, w, h, a, color) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, w, h, a, 0, pi * 2)
      c.fill()
    }
    const stroke = (a, b, w, color) => {
      c.strokeStyle = color
      c.lineWidth = w
      c.beginPath()
      c.moveTo(...a)
      c.lineTo(...b)
      c.stroke()
    }
    const branch = (x, y, w, h, base, count) => {
      const light = 6 * r() + base
      const tone = pine ? 101 + r() * 34 : 64 + r() * 34
      const bloom = roses && r() < 0.51
      let tx = x,
        ty = y
      for (let j = 0; j < count; j++) {
        const a = j * 2.4,
          dist = Math.sqrt(r())
        tx = x + w * Math.cos(a) * dist
        ty = y + h * Math.sin(a) * dist
        let v = light + 12 * r() - dist * 7 + (12 * (y - ty)) / h
        let col = 'hsl(' + tone + ',' + (pine ? 27 + r() * 21 : 37 + r() * 23) + '%,' + Math.max(11, v) + '%)'
        let width = roses ? 4 + 7 * r() : pine ? 5 + 5 * r() : 4 + 6 * r()
        paint(tx, ty, width, width * (pine ? 0.31 : 0.61), pine ? a * 0.14 - 1.6 : a, col)
        if (!pine && j % 2) {
          stroke(
            [tx, ty],
            [tx + width * 0.85 * Math.cos(a), ty + width * 0.85 * Math.sin(a)],
            1.21,
            '#fff2a946',
          )
        }
      }
      if (bloom) {
        for (let j = 0; j < 14; j++) {
          const a = j * 2.38,
            dist = r() * 0.89
          let u = x + w * dist * Math.cos(a),
            v = y + h * dist * Math.sin(a)
          for (let i = 0; i < 4; i++) {
            const t = i * 1.57
            paint(
              u + Math.cos(t) * 3,
              v + Math.sin(t) * 3,
              5 + r() * 4,
              4 + r() * 3,
              t,
              'hsl(' + (331 + 21 * r()) + ',83%,' + (38 + 26 * r()) + '%)',
            )
          }
          paint(u, v, 2.75, 2.36, 0, '#ffd69e')
        }
      }
    }
    if (roses) {
      for (let j = 0; j < 23; j++) {
        let start = 35 + r() * 442,
          length = 74 + r() * 245
        const a = r() * 8
        for (let k = 0; k < 8; k++)
          branch(start + Math.cos(a + 0.72 * k) * 12, 134 + (length * k) / 8, 21, 38, 36 - 2 * k, 24)
      }
      for (let j = 0; j < 116; j++) branch(36 + r() * 438, 74 + r() * 139, 25, 34, 40, 27)
    } else if (pine) {
      stroke([256, 493], [260, 26], 15, '#363123')
      for (let i = 0; i < 502; i++) {
        const f = i / 502
        const x = 256 + (r() - 0.5) * 367 * Math.pow(Math.sin((f * 0.79 + 0.18) * pi), 0.69) * (1 - 0.55 * f)
        const y = 463 - f * 404
        branch(x, y, 18 + r() * 22, 18 + r() * 37, 15 + r() * 20 + f * 8, 26)
      }
    } else {
      for (let i = 0; i < 52; i++) {
        let a = i * 2.399,
          dist = 50 + 139 * Math.sqrt(r()),
          x = 256 + Math.cos(a) * dist,
          y = 256 + Math.sin(a) * dist
        stroke([256, 266], [x, y], 3.5, '#373220')
        paint(x, y, 41, 39, a, '#264422')
      }
      const groups = []
      for (let i = 0; i < 258; i++) {
        const a = i * 2.39,
          dist = 196 * Math.sqrt(r()),
          x = 256 + Math.cos(a) * dist,
          y = 256 + Math.sin(a) * dist
        groups.push([x, y, 27 + r() * 26, 21 + r() * 32, 23 + r() * 19 + (338 - y) * 0.035, 37])
      }
      groups.sort((a, b) => b[1] - a[1]).forEach((args) => branch(...args))
    }
  })
}
function frond() {
  let r = dice(6281)
  return canvasMap(384, 768, (c) => {
    c.lineCap = 'round'
    c.strokeStyle = '#ad9f62'
    c.lineWidth = 8
    c.beginPath()
    c.moveTo(192, 764)
    c.lineTo(192, 23)
    c.stroke()
    for (let s of [-1, 1]) {
      for (let i = 0; i < 98; i++) {
        if (i % 9 === 1 && r() < 0.8) continue
        const f = (i + 1) / 103,
          y = f * 750 + 7,
          w = s * (0.72 + 0.28 * r()) * 190 * Math.pow(Math.sin(f * pi), 0.57)
        const a = 32 + r() * 96
        const lum = 23 + r() * 22 + f * 5
        const col = c.createLinearGradient(192, y, 192 + w, y)
        col.addColorStop(0, 'hsl(106,41%,' + (lum - 9) + '%)')
        col.addColorStop(0.72, 'hsl(' + (77 + 17 * r()) + ',51%,' + lum + '%)')
        col.addColorStop(1, 'hsl(65,41%,' + (lum + 11) + '%)')
        c.fillStyle = col
        c.beginPath()
        c.moveTo(192, y)
        c.quadraticCurveTo(192 + w * 0.65, y - 22, 192 + w, y - a)
        c.quadraticCurveTo(192 + w * 0.67, y - 6, 192, y + 13)
        c.fill()
      }
    }
  })
}
const canopy = grid(2, 2, (u, v) => [u - 0.5, v - 0.5, 0.215 * Math.sin(u * pi) * Math.sin(v * pi)])
const trunk = turn(
  [
    [0.25, 0],
    [0.242, 0.085],
    [0.157, 0.36],
    [0.154, 0.72],
    [0.215, 0.945],
    [0.29, 1],
  ],
  9,
)
const cypress = grid(2, 4, (u, v) => [u - 0.5, v - 0.5, 0.18 * Math.sin(u * pi) * Math.sin(v * pi)])
const leafBlade = (lift, bend) =>
  grid(2, 7, (u, t) => [
    (u - 0.5) * 1.4,
    0.97 * lift * t - 1.48 * bend * t * t - 0.15 * Math.abs(u - 0.5) + 0.052 * Math.sin(t * 5),
    3.36 * t,
  ])
const leaves = [leafBlade(2.21, 0.9), leafBlade(1.65, 1.37), leafBlade(1.06, 1.68)]
export function foliage(mats) {
  const wind = { value: 0 },
    storm = { value: 1 }
  for (let [k, map] of [
    ['canopy', leafy('tree')],
    ['frond', frond()],
    ['pine', leafy('pine')],
    ['roses', leafy('roses')],
    ['grasses', meadow()],
    ['poppies', meadow(true)],
  ]) {
    const m = (mats[k] = new T.MeshLambertMaterial({
      map,
      vertexColors: true,
      alphaTest: ['grasses', 'frond', 'poppies'].includes(k) ? 0.28 : 0.47,
      side: T.DoubleSide,
    }))
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { fpWind: wind, fpStorm: storm })
      shader.vertexShader =
        `
        uniform float fpWind,fpStorm;
      ` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float phase=position.x*.63+position.z*.36+fpWind;
        transformed.x+=uv.y*uv.y*fpStorm*(.064*sin(phase)+.018*cos(2.3*phase));
        transformed.z+=.024*uv.y*fpStorm*sin(1.33*phase+position.y);
      `,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        outgoingLight+=diffuseColor.rgb*.097;
        #include <opaque_fragment>
      `,
      )
    }
  }
  return (t, sky) => {
    wind.value = t * 1.15
    storm.value = 1 + sky.wet * 1.9
  }
}
export function garden(b) {
  const r = dice(358)
  const hue = (options) => options[Math.floor(r() * options.length)]
  for (const { x, z, t } of trees) {
    const y = altitude(z)
    let h = 4 + r() * 2.8
    if (t === 'palm') h = 5.35 + r() * 2.67
    const g = at(b, x, y, z, r() * pi * 2)
    const rough = t === 'plane'
    g.add(
      trunk,
      0,
      -0.069,
      0,
      rough ? 1.4 : 1,
      h + 0.19,
      rough ? 1.4 : 1,
      rough ? 0x948472 : 0xa6866b,
      'weathered',
    )
    if (z < -172 && z > -242)
      b.put('pane', x, y + 0.092, z, 3.1, 3.23, 1, 0xffffff, 'shade', -pi / 2 + 0.29146)
    else g.add('pane', 0, 0.059, 0, 3.1, 3.1, 1, 0xffffff, 'shade', -pi / 2)
    if (t === 'pine') {
      const w = 2.77 + r() * 0.89
      for (let i = 0; i < 6; i++)
        g.add(
          cypress,
          0,
          h * 0.99,
          0,
          w,
          1.85 * h,
          1.67,
          hue([0x97b18e, 0x90b590, 0xabc5a1]),
          'pine',
          0,
          (i * pi) / 6,
          0.03 * Math.cos(i),
        )
    } else if (rough) {
      for (let i = 0; i < 7; i++) {
        const a = 2.4 * i,
          j = Math.sin(a),
          k = Math.cos(a)
        const h1 = h + 0.19 + 1.66 * r()
        let u = j * (1.64 + r()),
          v = k * (1.64 + r())
        g.rod([0, h * 0.36, 0], [u * 0.47, h * 0.75, v * 0.47], 0.217, 0x67543c)
        g.rod([u * 0.47, h * 0.75, v * 0.47], [u, h1, v], 0.112, 0x6e5948)
        g.rod([u * 0.51, h * 0.77, v * 0.51], [u * 1.16, h1 - 0.4, v * 0.65], 0.08, 0x665641)
        let size = 3.7 + 1.38 * r()
        const color = hue([0xc0d7a7, 0xffefaa, 0xe7e5b7, 0xcee2b2, 0xb2d890])
        for (let n = 0; n < 3; n++)
          g.add(
            canopy,
            u,
            h1,
            v,
            size,
            size * 0.93,
            size,
            color,
            'canopy',
            n === 2 ? 0.98 : 0.38 * (r() - 0.5),
            a + n * 1.48,
            0.31 * (r() - 0.5),
          )
      }
      for (let i = 0; i < 4; i++)
        g.add(canopy, 0, h + 2, 0, 5.02, 4.27, 3.7, 0xd5e8a1, 'canopy', i % 2 ? 0.78 : 0.31, i * 1.62)
    } else {
      b.near = true
      for (let j = 1; j < h / 0.44; j++) g.cyl(0, 0.44 * j, 0, 0.353, 0.061, 0.353, 0x69503e)
      for (let i = 0; i < 9; i++)
        g.add(
          'leaf',
          0.21 * Math.sin(i * 2.4),
          h - 0.11,
          0.21 * Math.cos(i * 2.4),
          0.39,
          0.77,
          0.36,
          0x796333,
          'paint',
          0,
          i * 2.4,
          0.54,
        )
      b.near = false
      for (let i = 0; i < 23; i++) {
        let a = i * 2.4
        let n = i < 6 ? 0 : i < 14 ? 1 : 2
        const f = n === 0 ? 0.73 : 1
        const col = hue([0xddeda5, 0xefefa3, 0xd4e296, 0xd0ecab, 0xbedd95])
        g.add(
          leaves[n],
          0,
          h + 0.11 * r(),
          0,
          1.2,
          1.2 + r() * 0.49,
          f * (0.92 + 0.24 * r()),
          col,
          'frond',
          (r() - 0.5) * 0.22,
          a,
          r() * 0.36 - 0.18,
        )
      }
      const base = turn(
        [
          [0.39, 0],
          [0.46, 0.12],
          [0.4, 0.19],
          [0.21, 0.24],
        ],
        12,
      )
      g.draw(base, 0, 0.05, 0, 0x534333)
    }
  }
  for (let a of houses.filter((a) => (!a.type && a.seed % 3 === 1) || a.shop)) {
    const g = at(b, a.x, a.b, a.z + (a.face * a.d) / 2, a.face < 0 ? pi : 0)
    const side = r() < 0.5 ? -1 : 1
    const count = a.shop ? 4 : 3
    for (let j = 0; j < count; j++) {
      const u = side * (a.w / 2 - 0.75 - 0.42 * j)
      const v = 3.22 + j * 0.71
      g.add(
        'pane',
        u,
        v,
        0.39,
        2.4 + r(),
        2.63 + r(),
        1,
        0xffe4d0,
        'roses',
        0.14,
        r() * 0.32 - 0.16,
        r() * 0.59 - 0.31,
      )
    }
    g.rod([side * (a.w / 2 - 0.67), 0.04, 0.23], [side * (a.w / 2 - 0.99), 3.6, 0.29], 0.091, 0x6d5332)
  }
  for (let park of parks) {
    for (let i = 0; i < 45; i++) {
      const d = Math.sqrt(r()) * park.r * 0.89
      let a = i * 2.399,
        u = park.x + Math.cos(a) * d,
        v = park.z + Math.sin(a) * d
      if (i % 5 === 0)
        b.put('pane', u, altitude(v) + 0.33, v, 1.24, 0.81, 1, 0xc9e0a8, i % 6 ? 'canopy' : 'roses', -0.2, a)
      else clump(b, u, altitude(v) + 0.045, v, r, 0.5 + r() * 0.46, i % 3 === 0)
    }
  }
}
