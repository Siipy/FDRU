// Three independent body profiles on a common wheel, glass and lighting rig.
import * as T from './vendor/three.module.min.js'
import { Batch, canvasMap } from './mesh.js'
import { at, grid, loft, rim, turn, line, fillet } from './craft.js'
import { pi, clamp } from './layout.js'
const dark = 0x151d23,
  rubber = 0x191b1d,
  black = 0x10191e,
  chrome = 0xc7d0c9,
  glass = 0x172b38,
  cream = 0xffedd4
const shapes = [
  // half length, half width, roof, belt line, forward and aft axles, cabin profile [z,y,half-width]
  [
    1.896,
    0.891,
    1.476,
    0.906,
    -1.156,
    1.18,
    [
      [-1.177, 0.918, 0.826],
      [-0.622, 1.374, 0.733],
      [-0.493, 1.43, 0.71],
      [-0.33, 1.459, 0.705],
      [0.751, 1.456, 0.694],
      [1.031, 1.421, 0.708],
      [1.174, 1.367, 0.713],
      [1.577, 0.918, 0.811],
    ],
  ],
  [
    2.087,
    0.924,
    1.228,
    0.791,
    -1.302,
    1.296,
    [
      [-1.08, 0.81, 0.854],
      [-0.361, 1.19, 0.696],
      [-0.219, 1.221, 0.692],
      [0.224, 1.237, 0.686],
      [0.521, 1.194, 0.702],
      [1.459, 0.807, 0.813],
    ],
  ],
  [
    2.255,
    0.912,
    2.022,
    0.984,
    -1.438,
    1.368,
    [
      [-1.749, 0.997, 0.851],
      [-1.135, 1.729, 0.776],
      [-1.051, 1.79, 0.764],
      [-0.572, 1.796, 0.759],
      [-0.459, 0.994, 0.857],
    ],
  ],
]
const pebbled = turn(
  [
    [0, -0.104],
    [0.247, -0.114],
    [0.301, -0.107],
    [0.336, -0.084],
    [0.343, -0.058],
    [0.343, 0.061],
    [0.337, 0.089],
    [0.294, 0.111],
    [0.222, 0.113],
    [0, 0.11],
  ],
  20,
)
const wheelCache = new WeakMap()
function wheel(mats) {
  if (!wheelCache.has(mats)) {
    const group = new T.Group(),
      b = new Batch(mats, Infinity)
    const g = at(b, 0, 0, 0)
    g.draw(pebbled, 0, 0, 0, rubber, 'paint', 0, 0, -pi / 2)
    for (let j of [-1, 1]) {
      g.cyl(0.116 * j, 0, 0, 0.47, 0.011, 0.47, dark, 'paint', 0, 0, pi / 2)
      g.draw(rim(0.216, 0.017, 18, 4), 0.12 * j, 0, 0, chrome, 'paint', 0, pi / 2)
      g.cyl(0.131 * j, 0, 0, 0.138, 0.023, 0.138, 0x909a9b, 'paint', 0, 0, pi / 2)
      for (let i = 0; i < 7; i++) {
        const a = (i * pi * 2) / 7
        g.box(0.124 * j, 0.129 * Math.cos(a), 0.129 * Math.sin(a), 0.019, 0.172, 0.049, chrome, 'paint', a)
      }
      g.cyl(0.149 * j, 0, 0, 0.08, 0.01, 0.08, black, 'paint', 0, 0, pi / 2)
    }
    b.finish(group)
    wheelCache.set(mats, group.children[0].geometry)
  }
  const w = new T.Mesh(wheelCache.get(mats), mats.paint)
  w.castShadow = w.receiveShadow = true
  return w
}
export function automotive(mats, skies) {
  const sun = { value: new T.Vector3() },
    ambient = { value: 1 },
    rain = { value: 0 },
    light = { value: skies[0] }
  for (const [name, shiny] of [
    ['lacquer', 0.21],
    ['glass', 0.61],
  ]) {
    const m = (mats[name] = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.24,
    }))
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { motSky: light, motKey: sun, motDay: ambient, motRain: rain })
      shader.fragmentShader =
        'uniform sampler2D motSky; uniform vec3 motKey;uniform float motDay,motRain;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec3 worldRay=inverseTransformDirection(ray,viewMatrix);
      float slope=worldRay.y;
      vec2 wallUV=vec2(atan(worldRay.z,worldRay.x)*.159155+.5,.5+.31*asin(clamp(slope,0.,.998)));
      vec3 mirrorColor=textureLod(motSky,wallUV,3.2+motRain).rgb;
      mirrorColor=mix(vec3(.09,.105,.097),mirrorColor,smoothstep(-.085,.13,slope));
      float edge=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),4.);
      float spec=pow(max(0.,dot(motKey,worldRay)),89.);
      outgoingLight+=motDay*((.31+edge*.8)*${shiny}*mirrorColor+spec*vec3(1.94,1.63,1.29))*(1.-motRain*.44);
      #include <opaque_fragment>
      `,
        )
    }
    m.customProgramCacheKey = () => name
  }
  mats.plate = new T.MeshBasicMaterial({
    map: canvasMap(384, 108, (g, w, h) => {
      g.fillStyle = '#172b37'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#e7e1cd'
      g.fillRect(5, 5, w - 10, h - 10)
      g.fillStyle = '#16426c'
      g.fillRect(5, 5, 48, h - 10)
      g.fillRect(w - 51, 5, 46, h - 10)
      g.fillStyle = '#172124'
      g.font = '900 67px Arial'
      g.textAlign = 'center'
      g.fillText('FP 617 M', w / 2, 78, 244)
      g.fillStyle = '#fff0ae'
      g.font = '600 23px Arial'
      g.fillText('F', 29, 73)
    }),
  })
  const pool = new T.MeshBasicMaterial({
    color: 0xffdc9e,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0,
    depthWrite: false,
    map: canvasMap(128, 256, (g, w, h) => {
      const t = g.createRadialGradient(64, 192, 3, 64, 192, 64)
      t.addColorStop(0, '#fffffadd')
      t.addColorStop(0.62, '#ffffd257')
      t.addColorStop(1, '#ffffff00')
      g.scale(1, 1.81)
      g.translate(0, -120)
      g.fillStyle = t
      g.fillRect(0, 115, w, h)
    }),
  })
  mats.headlight = pool
  return (sky) => {
    sun.value = sky.keyDir
    light.value = skies[sky.twilight > 0.54 ? 1 : 0]
    ambient.value = sky.day
    rain.value = sky.wet
    pool.opacity = 0.62 * sky.lamps
  }
}
function glasshouse(m, cabin, col, fast) {
  const body = loft(
    cabin.map(([z, h, w]) => [
      [-0.812, cabin[0][1] - 0.04, z],
      [0.812, cabin[0][1] - 0.04, z],
      [w + 0.027, h - 0.06, z],
      [w, h, z],
      [0, h + 0.025, z],
      [-w, h, z],
      [-w - 0.027, h - 0.06, z],
    ]),
  )
  m.draw(body, 0, 0, 0, glass, 'glass')
  // Thin roof skin follows the central section of the cabin.
  const top = cabin.slice(1, -1)
  m.draw(
    loft(
      top.map(([z, h, w]) => [
        [-w - 0.034, h - 0.024, z],
        [w + 0.034, h - 0.024, z],
        [w + 0.028, h + 0.021, z],
        [w * 0.8, h + 0.057, z],
        [0, h + 0.064, z],
        [-w * 0.8, h + 0.057, z],
        [-w - 0.028, h + 0.021, z],
      ]),
    ),
    0,
    0,
    0,
    col,
    'lacquer',
  )
  for (let side of [-1, 1]) {
    const path = cabin.map(([z, h, w]) => [side * w, h, z])
    for (let i = 1; i < path.length; i++) m.rod(path[i - 1], path[i], fast ? 0.068 : 0.087, col, 'lacquer')
    const [z, h] = cabin[0]
    m.rod([side * 0.787, h, z], [side * 0.813, h, cabin.at(-1)[0]], 0.045, dark)
    if (cabin.length > 5) {
      const y = cabin[3][1]
      m.rod([side * 0.837, h, 0.213], [side * 0.73, y, 0.137], 0.103, dark, 'paint', 0.082)
      if (!fast) m.rod([side * 0.849, h, 1.159], [side * 0.728, y, 1.031], 0.058, dark)
    }
  }
}
function profile(m, col, model) {
  const [L, W, h, belt, A, F, cabin] = shapes[model]
  const fast = model === 1,
    van = model === 2
  const zSteps = [
    -L,
    -L + 0.067,
    -L + 0.221,
    -L + 0.44,
    A - 0.18,
    A,
    A + 0.29,
    0,
    F - 0.29,
    F,
    F + 0.19,
    L - 0.3,
    L - 0.084,
    L,
  ]
  const width = (z) => W - Math.pow(Math.abs(z) / L, 12) * 0.128
  const top = (z) =>
    belt +
    0.031 -
    (z < 0 ? (van ? 0.04 : fast ? 0.16 : 0.109) : van ? 0.045 : 0.068) * Math.pow(Math.abs(z) / L, 5)
  function section(z) {
    const y = top(z),
      w = width(z)
    return [
      [-w * 0.72, 0.268, z],
      [w * 0.72, 0.268, z],
      [w * 0.82, 0.359, z],
      [w * 0.856, y - 0.154, z],
      [w * 0.99, y - 0.13, z],
      [w, y - 0.075, z],
      [w - 0.047, y - 0.024, z],
      [w * 0.78, y, z],
      [0, y + 0.023, z],
      [-w * 0.78, y, z],
      [-w + 0.047, y - 0.024, z],
      [-w, y - 0.075, z],
      [-w * 0.99, y - 0.13, z],
      [-w * 0.856, y - 0.154, z],
      [-w * 0.82, 0.359, z],
    ]
  }
  m.draw(loft(zSteps.map(section)), 0, 0, 0, col, 'lacquer')
  m.box(0, 0.329, 0, 1.46, 0.241, L * 1.89, black)
  const edge = []
  for (let z of [A, F]) {
    for (let k = 0; k <= 16; k++) {
      const t = (k * pi) / 16
      edge.push([z - 0.383 * Math.cos(t), 0.337 + 0.389 * Math.sin(t)])
    }
  }
  edge.unshift([-L, 0.291], [A - 0.463, 0.214], [A - 0.398, 0.217])
  edge.splice(20, 0, [A + 0.391, 0.213], [A + 0.635, 0.21], [F - 0.633, 0.208], [F - 0.391, 0.208])
  edge.push([F + 0.401, 0.211], [L - 0.12, 0.276], [L, 0.313])
  for (let s of [-1, 1]) {
    const strip = grid(edge.length - 1, 3, (u, v) => {
      const [z, bottom] = edge[Math.round((s > 0 ? 1 - u : u) * (edge.length - 1))]
      return [
        s * (width(z) - 0.061 * (1 - v) + 0.043 * Math.sin(pi * v)),
        bottom * (1 - v) + Math.max(bottom + 0.041, top(z) - 0.068) * v,
        z,
      ]
    })
    m.draw(strip, 0, 0, 0, col, 'lacquer')
    for (let z of [A, F]) {
      const contour = Array.from({ length: 13 }, (_, i) => [
        s * (W + 0.006),
        0.338 + 0.385 * Math.sin((i * pi) / 12),
        z + 0.383 * Math.cos((i * pi) / 12),
      ])
      m.draw(line(contour, 0.032, 14, 4), 0, 0, 0, fast ? col : rubber)
    }
    m.box(s * (W - 0.03), 0.219, (A + F) * 0.5, 0.089, 0.073, F - A - 0.758, dark)
    m.box(s * (W - 0.01), 0.332, (A + F) * 0.5, 0.044, 0.036, F - A - 0.756, chrome)
    m.box(s * (W + 0.036), belt - 0.133, van ? -0.663 : 0.011, 0.045, 0.046, 0.197, chrome)
    if (!fast) m.box(s * (W + 0.031), belt - 0.142, van ? -0.213 : 0.813, 0.045, 0.051, 0.163, dark)
    m.box(s * (W + 0.007), 0.543, van ? -0.407 : 0.237, 0.017, 0.529, 0.014, 0x4d4944)
    const near = van ? -1.468 : -0.824
    m.rod([s * 0.773, belt + 0.053, near], [s * 0.971, belt + 0.156, near - 0.02], 0.061, dark)
    m.draw(fillet(0.218, 0.136, 0.166, 0.05), s * 0.978, belt + 0.18, near, col, 'lacquer')
    m.box(s * 0.978, belt + 0.179, near + 0.081, 0.182, 0.098, 0.019, glass, 'glass')
    for (let dir of [-1, 1]) {
      const back = dir === 1,
        y = top(dir * L)
      m.box(s * 0.536, y - 0.133, dir * (L + 0.015), 0.393, 0.156, 0.074, black)
      m.draw(
        fillet(0.357, 0.123, 0.076, 0.036),
        s * 0.536,
        y - 0.127,
        dir * (L + 0.046),
        back ? 0xd32616 : 0xffe8af,
        'glow',
      )
      m.box(s * 0.692, y - 0.247, dir * L, 0.117, 0.063, 0.096, back ? 0xed7229 : 0xffbe41, 'glow')
      m.box(s * 0.626, 0.337, dir * (L + 0.026), 0.213, 0.061, 0.069, dark)
    }
    m.box(s * 0.498, belt * 0.893, -L + 0.097, 0.264, 0.031, 0.119, col, 'lacquer')
  }
  for (let s of [-1, 1]) {
    m.box(0, 0.36, s * (L - 0.017), 1.51, 0.237, 0.135, dark)
    m.box(0, 0.242, s * (L - 0.041), 1.611, 0.098, 0.142, col, 'lacquer')
    m.box(0, 0.414, s * (L + 0.05), 1.36, 0.032, 0.049, chrome)
    m.add('pane', 0, 0.411, s * (L + 0.092), 0.496, 0.143, 1, 0xffffff, 'plate', 0, s > 0 ? 0 : pi)
  }
  m.draw(fillet(0.673, 0.213, 0.07, 0.032), 0, belt - 0.25, -L - 0.031, black)
  for (let j = -1; j <= 1; j++) m.box(0, belt - 0.246 + j * 0.057, -L - 0.067, 0.613, 0.019, 0.018, 0x778289)
  m.cyl(0, belt - 0.227, -L - 0.073, 0.094, 0.047, 0.094, chrome, 'paint', pi / 2)
  glasshouse(m, cabin, col, fast)
  if (van) {
    m.draw(fillet(1.783, h - 0.79, 2.568, 0.108), 0, (h + 0.79) * 0.5, 0.922, col, 'lacquer')
    for (let s of [-1, 1]) {
      m.draw(fillet(0.732, 0.482, 0.074, 0.053), s * 0.424, 1.513, L - 0.054, glass, 'glass')
      m.box(s * 0.842, 1.203, L - 0.046, 0.088, 0.492, 0.082, 0xdc3021, 'glow')
      m.box(s * 0.891, 1.089, 0.98, 0.021, 0.091, 2.36, 0x305161)
      m.box(s * 0.895, 1.183, 0.98, 0.021, 0.032, 2.36, 0xc28946)
      m.box(s * 0.685, 2.079, 0.96, 0.068, 0.137, 2.322, dark)
      m.box(s * 0.114, 1.081, L - 0.044, 0.143, 0.068, 0.057, dark)
    }
    m.box(0, 1.358, L - 0.042, 0.017, 1.14, 0.021, dark)
  } else {
    m.cyl(0, belt - 0.157, L + 0.034, 0.091, 0.044, 0.091, chrome, 'paint', pi / 2)
    m.cyl(0.492, 0.219, L, 0.102, 0.181, 0.102, 0x706b64, 'paint', pi / 2)
    if (fast) {
      m.box(0, 0.843, 1.88, 1.683, 0.057, 0.17, black)
      for (let s of [-1, 1]) m.box(0.531 * s, 0.795, 1.88, 0.047, 0.114, 0.097, dark)
    }
  }
}
export function auto(mats, model, col) {
  const root = new T.Group(),
    batch = new Batch(mats, Infinity)
  profile(at(batch, 0, 0, 0), col, model)
  batch.finish(root)
  const wheels = []
  for (let side of [-1, 1])
    for (let i of [4, 5]) {
      const w = wheel(mats)
      w.position.set(side * (shapes[model][1] - 0.088), 0.345, shapes[model][i])
      w.rotation.order = 'YXZ'
      root.add(w)
      wheels.push(w)
    }
  const cone = mats.headlight ? new T.Mesh(new T.PlaneGeometry(5.93, 9.7), mats.headlight) : null
  if (cone) {
    cone.rotation.x = -pi / 2
    cone.position.set(0, 0.009, -5.78)
    root.add(cone)
  }
  let prev = null,
    steering = 0
  root.userData.run = (v, dt, sky, distance) => {
    const delta = prev === null ? 0 : v.yaw - prev
    prev = v.yaw
    steering +=
      clamp(dt * 12, 0, 1) *
      (clamp((Math.atan2(Math.sin(delta), Math.cos(delta)) / Math.max(0.017, dt)) * 0.216, -0.39, 0.39) -
        steering)
    wheels.forEach((w, i) => {
      w.rotation.x -= (dt * (v.speed || 0)) / 0.343
      w.rotation.y = i % 2 ? 0 : steering
    })
    if (cone) cone.visible = sky.lamps > 0.12 && distance < 91
  }
  return root
}
// A single silhouette per distant vehicle. The closer rig shares its wheels
// across all vehicles and keeps steering continuous when crossing this radius.
function farCar(mats, model, col) {
  const group = new T.Group(),
    batch = new Batch(mats, Infinity)
  const m = at(batch, 0, 0, 0),
    [L, W, H, belt, A, F, cabin] = shapes[model]
  const shell = [-L, -L + 0.5, L - 0.42, L].map((z) => {
    const y = belt - (Math.abs(z) === L ? 0.07 : 0)
    const w = W - (Math.abs(z) === L ? 0.074 : 0)
    return [
      [-w, 0.233, z],
      [w, 0.233, z],
      [w, y - 0.092, z],
      [0.91 * w, y, z],
      [-0.91 * w, y, z],
      [-w, y - 0.092, z],
    ]
  })
  m.draw(loft(shell), 0, 0, 0, col)
  m.draw(
    loft(
      cabin.map(([z, h, w]) => [
        [-0.8, belt - 0.074, z],
        [0.8, belt - 0.074, z],
        [w, h, z],
        [-w, h, z],
      ]),
    ),
    0,
    0,
    0,
    glass,
  )
  const begin = cabin[1][0],
    end = cabin.at(-2)[0]
  m.box(0, cabin[2][1], (begin + end) / 2, 1.51, 0.113, end - begin, col)
  if (model === 2) m.box(0, 1.47, 0.913, 1.746, 1.124, 2.584, col)
  for (let s of [-1, 1]) {
    for (let z of [A, F]) {
      m.cyl(s * (W - 0.064), 0.344, z, 0.683, 0.22, 0.683, rubber, 'paint', 0, 0, pi / 2)
      m.cyl(s * (W + 0.047), 0.344, z, 0.374, 0.013, 0.374, 0x9a9b98, 'paint', 0, 0, pi / 2)
    }
    for (let d of [-1, 1])
      m.box(s * 0.514, belt - 0.177, d * L, 0.397, 0.146, 0.088, d > 0 ? 0xb62513 : cream, 'glow')
    m.box(0, 0.309, L * s, 1.557, 0.157, 0.101, dark)
    m.rod([s * 0.836, belt, cabin[0][0]], [s * 0.731, cabin[1][1], begin], 0.112, col)
    m.rod([s * 0.834, belt, cabin.at(-1)[0]], [s * 0.71, cabin.at(-2)[1], end], 0.118, col)
  }
  batch.finish(group)
  return group
}
export function traffic(mats, model, col, id) {
  const g = new T.Group(),
    distant = farCar(mats, model, col)
  g.add(distant)
  let rig = null
  g.userData.run = (v, dt, sky, d, quality) => {
    const range = [25, 42, 58][quality]
    const close = d < range + (rig?.visible ? 4 : 0)
    if (close && !rig) {
      rig = auto(mats, model, col, id)
      g.add(rig)
    }
    distant.visible = !close
    if (rig) {
      rig.visible = close
      if (close) rig.userData.run(v, dt, sky, d)
    }
  }
  return g
}
