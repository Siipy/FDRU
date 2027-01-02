// Coastal buildings, the light stations and their active signals.
import * as T from './vendor/three.module.min.js'
import { islands, props, spots, dice, pi, altitude, ward, find } from './layout.js'
import { bathingBeach, coastalPath, lighthouseYard, stationHouse, beacons } from './islets.js'
import { fortress } from './sava.js'
import { canvasMap, sign } from './mesh.js'
const gold = 0xfab335,
  copper = 0x407570,
  limestone = 0xfbe6c8,
  iron = 0x27383d,
  red = 0xa63f27
export function harbour(b, mats) {
  const box = b.box.bind(b),
    put = b.put.bind(b),
    rod = b.rod.bind(b),
    rng = dice(112)
  const label = (x, y, z, w, text, dir = 1, bg) =>
    put('pane', x, y, z, w, 0.172 * w, 1, 0xffffff, sign(mats, text, bg), 0, dir === 1 ? 0 : pi)
  for (let { x, z, r, id, name } of islands) {
    // Continuous circular headlands with rocky margins. Scale UVs in metres.
    const soil = new T.CylinderGeometry(0.5, 0.54, 1, 48)
    const { uv } = soil.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 0.7, uv.getY(i) * r * 0.7)
    put(
      soil,
      x,
      -1.82,
      z,
      r * 2,
      3.66,
      r * 2,
      id === 'luna' ? 0xffefd0 : 0xabb785,
      id === 'luna' ? 'render' : 'grass',
    )
    for (let j = 0; j < 33; j++) {
      let a = (j * 2 * pi) / 33
      if (Math.abs(a - pi) < 0.25) continue
      let radius = r * (0.995 - 0.009 * rng())
      put(
        'bud',
        x + Math.sin(a) * radius,
        -0.68,
        z + Math.cos(a) * radius,
        3 + rng() * 3,
        1.9 + rng() * 2,
        3 + 3 * rng(),
        0xa69779,
        'quay',
        rng(),
        a,
      )
    }
    const island = islands.find((a) => a.id === id)
    coastalPath(b, island)
    if (id === 'fort') fortress(b, mats, x, z)
    if (id === 'luna') bathingBeach(b, mats, x, z)
    if (id === 'vela') lighthouseYard(b, mats, x, z)
    stationHouse(b, mats, island)
  }
  let { x, z } = find('vault')
  box(x, 1, z, 3, 2.01, 1.8, iron)
  box(x, 1, z, 2.66, 1.78, 1.91, copper)
  for (let s of [-1, 1]) {
    put('cyl', x, 1, z + s, 0.82, 0.21, 0.82, gold, 'paint', pi / 2)
    label(x, 2.29, z + s, 3.8, 'GUARDIA   1938', s)
  }
  // Hanging laundry, cable lights, harbour markers and wayfinding.
  for (let [ax, az, bx, bz, y] of [
    [-55, 0, -38, 0, 6.9],
    [-38, -15, -31, -18, 7],
    [-11, -9, -19, -16, 5.8],
    [28, -10, 8, -11, 7],
    [8, -46, 29, -45, 6],
    [-77, -14, -76, -38, 7.2],
    [-190, -277, -173, -278, 26],
    [-16, -148, -48, -143, 6],
    [-49, 23, -24, 23, 5.7],
    [-26, -29, -12, -30, 6.3],
  ]) {
    let n = Math.ceil(Math.hypot(ax - bx, az - bz)),
      a = Math.atan2(az - bz, bx - ax)
    for (let [u, v] of [
      [ax, az],
      [bx, bz],
    ])
      if (az === 23 || az === -148) put('cyl', u, y * 0.5, v, 0.075, y, 0.075, iron)
    let sample = (t) => [ax + (bx - ax) * t, y - Math.sin(t * pi) * 0.85, az + (bz - az) * t]
    for (let j = 0; j < n; j++) {
      const [u, h, v] = sample((j + 0.5) / n)
      rod(sample(j / n), sample((j + 1) / n), 0.027, iron)
      if (az === 23 || az === 0 || az === -148) {
        put('ball', u, h - 0.12, v, 0.14, 0.2, 0.14, 0xffdf91, 'glow')
        continue
      }
      if (rng() > 0.23)
        box(
          u,
          h - 0.54,
          v,
          0.71,
          0.6 + rng() * 0.52,
          0.055,
          [limestone, copper, red, 0xc2dde4, 0xffbd57][j % 5],
          'paint',
          0.11,
          a,
          rng() * 0.11,
        )
    }
  }
  for (let [x, z, n] of [
    [-99, -38, 'VIA MAREA'],
    [-65, -281, 'ALTABELLA'],
    [-41, 20, 'CAFFÈ'],
    [109, 24, 'ARSENALE'],
    [-131, 95, 'FARO'],
    [-130, -99, 'CANAL GRANDE'],
    [-84, 22, 'VIA PORTA'],
  ]) {
    const y = altitude(z)
    put('cyl', x, y + 1.54, z, 0.069, 3.08, 0.069, iron)
    for (let s of [-1, 1]) label(x, y + 2.8, z + s * 0.04, 2.71, n, s, '#225367')
  }
  // Luggage banks and specific pieces of the investigation.
  for (let [id, type] of [
    ['locker', 'lock'],
    ['key', 'lock'],
    ['booth', 'phone'],
    ['board', 'sign'],
    ['gate', 'sign'],
    ['customs', 'sign'],
    ['panel', 'aerial'],
    ['panel2', 'aerial'],
    ['flag', 'aerial'],
    ['siren', 'aerial'],
  ]) {
    let { x, y, z, name } = find(id)
    if (type === 'lock') {
      box(x, y + 1.25, z, 3.19, 2.5, 0.95, iron)
      for (let i = -2; i <= 2; i++)
        for (let j = 0; j < 3; j++) {
          box(x + i * 0.62, y + 0.47 + j * 0.78, z, 0.57, 0.73, 0.98, copper)
          box(x + i * 0.62 + 0.16, y + 0.56 + j * 0.78, z, 0.113, 0.071, 1.02, limestone)
        }
    } else if (type === 'phone') {
      for (let s of [-1, 1]) box(x + s * 0.64, y + 1.25, z, 0.14, 2.5, 1.32, red)
      box(x, y + 2.55, z, 1.6, 0.16, 1.6, red)
      label(x, y + 2.12, z + 0.69, 1.46, 'TELEFONO')
    } else if (type === 'sign') {
      for (let s of [-1, 1]) {
        box(x + s * 1.47, y + 1.5, z, 0.095, 3, 0.1, iron)
        label(x, y + 2.16, z + s * 0.12, 3.42, name.toUpperCase(), s)
      }
      box(x, y + 2.17, z, 3.47, 0.87, 0.16, iron)
    } else {
      put('cyl', x, y + 2, z, 0.081, 4, 0.081, iron)
      for (let i = 0; i < 4; i++)
        box(x, y + 3.85 - i * 0.38, z, 0.71 + i * 0.36, 0.062, 0.1, i % 2 ? red : iron)
      put('ball', x, y + 4.1, z, 0.2, 0.2, 0.2, red, 'glow')
    }
  }
}
export function lighting(scene, mats) {
  const glow = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [x, v] of [
      [0, '#fff'],
      [0.14, '#ffffff99'],
      [0.48, '#ffffff24'],
      [1, '#ffffff00'],
    ])
      g.addColorStop(x, v)
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const lamps = props.filter((a) => a.t === 'light')
  const halos = new T.Group(),
    active = []
  const bloom = new T.SpriteMaterial({
    map: glow,
    color: 0xffc476,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const pool = new T.MeshBasicMaterial({
    map: glow,
    color: 0xffbf69,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  })
  const patches = new T.InstancedMesh(new T.PlaneGeometry(14, 14), pool, lamps.length)
  const pos = new T.Object3D()
  for (let [i, { x, z }] of lamps.entries()) {
    let a = new T.Sprite(bloom)
    a.position.set(x, altitude(z) + 4.61, z)
    a.scale.set(3, 3, 1)
    halos.add(a)
    pos.position.set(x, altitude(z) + 0.104, z)
    pos.rotation.x = -pi / 2
    pos.updateMatrix()
    patches.setMatrixAt(i, pos.matrix)
  }
  halos.add(patches)
  scene.add(halos)
  for (let a of islands) {
    let b = new T.Sprite(
      new T.SpriteMaterial({ map: glow, color: 0x84fff0, depthWrite: false, blending: T.AdditiveBlending }),
    )
    b.position.set(a.x, 7.71, a.z)
    scene.add(b)
    active.push([a, b])
  }
  const flash = beacons(scene, glow)
  return (s, t, day) => {
    flash(t, day, s.player)
    halos.visible = day < 0.87
    bloom.opacity = 1 - day
    pool.opacity = 0.58 * (1 - day)
    for (let [a, b] of active) {
      b.visible = !!s.lamps?.includes(a.id)
      const strength = 1 + 0.49 * Math.sin(t * 2)
      b.scale.setScalar(6 * strength)
      if (b.visible) mats['lamp_' + a.id].color.set(0x7dffe4).multiplyScalar(1.32 * strength)
      else mats['lamp_' + a.id].color.set(0x293f40)
    }
  }
}
