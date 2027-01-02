// Details along the keepers' route. The station plaques model the three
// clues in the logbook and the lenses change colour when power returns.
import * as T from './vendor/three.module.min.js'
import { at, grid, turn, fillet, line, rim, sideProfile } from './craft.js'
import { clump, verge } from './flora.js'
import { dice, pi, clamp, props } from './layout.js'
import { sign } from './mesh.js'
import { lantern } from './masonry.js'
import { buoy } from './quays.js'
const ink = 0x173039,
  metal = 0x284248,
  teal = 0x276760,
  brown = 0x6b4332,
  wood = 0xb47444,
  gold = 0xd59a47,
  white = 0xfff1d4,
  coral = 0xd24b31,
  navy = 0x194e63,
  sun = 0xea9932
const sides = [-1, 1]
function plate(g, n) {
  g.draw(fillet(0.498, 0.402, 0.041, 0.041), 0.663, 1.237, 0.485, ink)
  const q = [0.663, 1.237, 0.532]
  if (n === 8) {
    for (const s of sides) g.draw(rim(0.076, 0.016, 14, 4), 0.663, 1.237 + s * 0.078, 0.526, gold)
  } else if (n === 3) {
    const p = [0.663, 1.392, 0.527],
      a = [0.5, 1.108, 0.527],
      b = [0.826, 1.108, 0.527]
    for (const [i, j] of [
      [a, p],
      [b, p],
      [a, b],
    ])
      g.rod(i, j, 0.029, gold)
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3
      g.box(
        0.663 + 0.113 * Math.cos(a),
        1.237 + 0.113 * Math.sin(a),
        0.523,
        0.122,
        0.049,
        0.026,
        gold,
        'paint',
        0,
        0,
        a - 0.52,
      )
    }
    g.draw(rim(0.057, 0.012, 13, 4), ...q, gold)
    g.cyl(0.663, 1.237, 0.533, 0.082, 0.019, 0.082, teal, 'paint', pi / 2)
  }
}
export function stationHouse(b, mats, { x, z, name, id, code }) {
  const g = at(b, x, 0, z, pi)
  const active = 'lamp_' + id
  mats[active] = new T.MeshBasicMaterial({ color: 0x293f40, vertexColors: true })
  g.box(0, 0.14, 0, 2.2, 0.268, 1.141, white, 'ashlar')
  g.draw(fillet(1.947, 1.88, 0.858, 0.078), 0, 1.179, 0, metal)
  g.draw(fillet(1.835, 1.73, 0.082, 0.049), 0, 1.189, 0.409, teal)
  for (let i = 0; i < 6; i++) g.box(-0.095, 0.489 + 0.05 * i, 0.469, 1.24, 0.031, 0.038, ink)
  for (const s of sides) {
    g.box(0.902 * s, 1.166, 0.425, 0.039, 1.587, 0.067, gold)
    g.box(0.86 * s, 1.166, -0.436, 0.084, 1.587, 0.067, teal)
    for (let j = 0; j < 3; j++) {
      g.cyl(0.908 * s, 0.431 + j * 0.681, 0.469, 0.031, 0.043, 0.031, gold, 'paint', pi / 2)
      g.box(0.978 * s, 1.173 + 0.172 * j, 0, 0.051, 0.098, 0.582, ink)
    }
  }
  g.draw(fillet(0.965, 1.017, 0.067, 0.054), -0.212, 1.279, 0.477, ink)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const u = -0.212 + i * 0.289,
        v = 1.277 + j * 0.31
      g.cyl(u, v, 0.518, 0.246, 0.063, 0.246, gold, 'paint', pi / 2)
      g.cyl(u, v, 0.567, 0.208, 0.052, 0.208, metal, 'paint', pi / 2)
      g.add('ball', u, v, 0.591, 0.154, 0.154, 0.091, 0xffffff, (i + j) % 2 ? 'glow' : active)
    }
  plate(g, code)
  g.box(0, 2.071, 0, 2.142, 0.156, 1.069, ink)
  g.box(0, 2.163, 0, 2.21, 0.048, 1.122, gold)
  g.box(0, 2.414, 0.033, 2.368, 0.491, 0.177, brown)
  g.add('pane', 0, 2.412, 0.132, 2.331, 0.43, 1, 0xffffff, sign(mats, name.toUpperCase(), '#203e44'))
  g.cyl(0, 4.588, 0, 0.159, 5.1, 0.159, metal)
  for (let j = 0; j < 4; j++) g.cyl(0, 2.672 + j * 1.384, 0, 0.211, 0.126, 0.211, gold)
  for (const s of sides) {
    g.rod([s * 0.89, 2.18, -0.22], [0, 3.167, 0], 0.077, ink)
    g.rod([s * 0.364, 6.919, 0], [0, 6.411, 0], 0.061, ink)
  }
  g.cyl(0, 6.957, 0, 1.097, 0.181, 1.097, ink)
  g.cyl(0, 7.055, 0, 1.193, 0.081, 1.193, gold)
  g.cyl(0, 7.62, 0, 0.763, 1.109, 0.763, 0xffffff, active)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    g.cyl(0.402 * Math.sin(a), 7.633, 0.403 * Math.cos(a), 0.045, 1.14, 0.045, metal)
    g.cyl(0, 7.162 + i * 0.127, 0, 0.808, 0.016, 0.808, gold)
  }
  g.cyl(0, 8.171, 0, 1.171, 0.103, 1.171, metal)
  g.add('cone', 0, 8.493, 0, 1.215, 0.585, 1.215, teal)
  g.add('bud', 0, 8.793, 0, 0.178, 0.215, 0.179, gold)
}
export function coastalPath(b, island) {
  const { r, x, z, id } = island,
    luna = id === 'luna',
    fort = id === 'fort'
  const g = at(b, x, 0, z)
  const random = dice(282 + r)
  const last = fort ? -6 : -0.49
  const n = Math.ceil((r - 1.43 + last) / 0.5)
  for (let j = 0; j < n; j++) {
    const y = luna ? 0.049 : 0.037,
      v = last - 0.491 * j
    if (luna) {
      g.box(0, y, v, 2.65, 0.091, 0.47, j % 4 ? 0xb88459 : 0x996843, 'weathered', 0, 0, 0, 1.7)
      for (const s of sides) g.cyl(s * 1.102, y + 0.046, v, 0.055, 0.006, 0.055, ink)
    } else {
      g.box(0, y, v, 2.526, 0.061, 0.477, 0xe8d3ad, 'ashlar', 0, 0, 0, 3.31)
      for (const s of sides) g.box(s * 1.345, 0.048, v, 0.148, 0.093, 0.472, 0xe0c194, 'render')
    }
  }
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const v = -r + 1.93 + j * 1.18
      g.cyl(s * 1.47, 0.519, v, 0.188, 1.049, 0.188, wood)
      g.cyl(s * 1.47, 0.891, v, 0.221, 0.11, 0.221, luna ? coral : teal)
      g.cyl(s * 1.47, 1.059, v, 0.209, 0.052, 0.209, metal)
      if (j > 0)
        g.draw(
          line(
            [
              [s * 1.47, 0.91, v],
              [s * 1.47, 0.812, v - 0.59],
              [s * 1.47, 0.91, v - 1.18],
            ],
            0.024,
            6,
            4,
          ),
          0,
          0,
          0,
          white,
        )
    }
    verge(b, g, random, Math.floor(r * 0.86), -r + 1, last, s * 1.421, !luna)
    if (fort) verge(b, g, random, 23, -r + 3, -13, s * 2.513)
  }
  // Scatter windblown grasses, low flowering shrubs and limestone fragments,
  // leaving the route from the skiff and the central court open.
  for (let i = 0; i < (fort ? 493 : luna ? 180 : 584); i++) {
    const a = random() * 2 * pi,
      d = fort ? 13 + random() * (r - 13) : Math.sqrt(random()) * (r - 0.34)
    let u = Math.sin(a) * d,
      v = Math.cos(a) * d
    if (
      (Math.abs(u) < 1.71 && v < 1) ||
      (fort && Math.max(Math.abs(u), Math.abs(v)) < 13.6) ||
      (luna && d < 12.9)
    )
      continue
    const h = 0.181 + 0.51 * random() ** 2
    clump(b, x + u, 0, z + v, random, h, !luna && random() < 0.219, luna)
    if (d > r - 3.4 && i % 2) {
      const w = 0.67 + random() * 2.56
      g.add(
        'leaf',
        u,
        -0.134,
        v,
        w,
        w * 0.514,
        w * 0.612,
        i % 3 ? 0xb7ac90 : 0xa1896d,
        'weathered',
        0.396 * random(),
        a,
      )
    }
    if (i % 13 === 0 && d > r * 0.58) {
      const h1 = 0.78 + random() * 1.3
      for (let j = 0; j < 3; j++)
        g.add(
          'pane',
          u,
          h1 * 0.397,
          v,
          h1 * 2.15,
          h1 * 1.65,
          1,
          luna ? 0xe8d280 : 0xc3d47b,
          j === 0 ? 'roses' : 'canopy',
          -0.23,
          j * 1.076,
        )
    }
  }
}
function sunChair(g, x, z, color) {
  for (const s of sides) {
    g.rod([x + s * 0.416, 0, z - 0.715], [x + s * 0.416, 0.681, z + 0.494], 0.056, brown)
    g.rod([x + s * 0.416, 0, z + 0.49], [x + s * 0.416, 0.528, z - 0.613], 0.056, wood)
    g.rod([x + s * 0.416, 0.219, z - 0.315], [x + s * 0.416, 1.169, z + 0.706], 0.061, wood)
    g.box(x + s * 0.399, 0.509, z + 0.059, 0.085, 0.052, 0.805, wood)
    g.cyl(x + s * 0.409, 0.36, z + 0.058, 0.092, 0.089, 0.092, gold, 'paint', 0, 0, pi / 2)
  }
  for (let j = 0; j < 9; j++) {
    const c = j % 2 ? color : white
    const t = x - 0.369 + j * 0.092
    g.box(t, 0.337, z - 0.409, 0.093, 0.048, 0.862, c, 'canvas', 0.17)
    g.box(t, 0.712, z + 0.345, 0.093, 0.053, 1.146, c, 'canvas', -0.859)
  }
  g.add('pane', x, 0.033, z, 2.3, 2.97, 1, 0xffffff, 'shade', -pi / 2)
}
function cabine(g, color, i) {
  g.box(0, 1.237, 0, 2.045, 2.471, 2.135, color, 'render')
  g.draw(
    sideProfile(
      [
        [-1.05, 2.423],
        [1.051, 2.423],
        [0, 3.221],
      ],
      2.107,
      0,
    ),
    0,
    0,
    0,
    color,
  )
  for (const s of sides) {
    g.box(0.587 * s, 2.881, 0, 1.488, 0.117, 2.519, white, 'paint', 0, 0, -0.65 * s)
    g.box(0.92 * s, 1.231, 1.091, 0.123, 2.526, 0.141, white)
    g.box(0.635 * s, 1.205, 1.122, 0.12, 2.469, 0.144, white)
  }
  for (let i = 0; i < 8; i++) g.box(-0.48 + 0.136 * i, 1.192, 1.094, 0.126, 2.293, 0.098, color)
  g.box(0, 2.332, 1.136, 1.231, 0.127, 0.127, white)
  g.box(0, 0.156, 1.146, 1.29, 0.128, 0.136, white)
  for (let k = 0; k < 5; k++) g.box(0, 1.73 + k * 0.079, 1.189, 0.758, 0.063, 0.141, white, 'paint', -0.195)
  g.add('bud', 0.394, 1.104, 1.194, 0.114, 0.121, 0.114, gold)
  g.cyl(0, 2.688, 1.092, 0.31, 0.09, 0.31, ink, 'paint', pi / 2)
  g.draw(rim(0.171, 0.026, 14, 4), 0, 2.691, 1.144, white)
  g.add('pane', 0, 0.024, 0, 4, 4, 1, 0xffffff, 'shade', -pi / 2)
}
export function bathingBeach(b, mats, x, z) {
  const g = at(b, x, 0, z)
  const colors = [teal, sun, coral]
  for (const s of sides) {
    for (let j = 0; j < 3; j++) sunChair(g, s * (4.23 + 2.21 * j), -6, s > 0 ? coral : teal)
    for (const v of [8.42, 12.18]) {
      g.box(s * 4.2, 1.753, v, 0.169, 3.511, 0.169, brown)
      g.rod([s * 4.199, 2.461, v], [s * 3.365, 3.338, v], 0.129, wood)
    }
    g.box(0, 3.329, s < 0 ? 8.42 : 12.18, 8.74, 0.192, 0.214, wood)
  }
  for (let i = 0; i < 3; i++) cabine(at(b, x + 9, 0, z + 1.61 + 2.34 * i, -pi / 2), colors[i], i)
  g.box(0, 0.632, 11.53, 8.212, 1.264, 1.62, teal, 'render')
  g.box(0, 1.271, 11.53, 8.526, 0.156, 1.901, wood)
  g.box(0, 0.141, 10.733, 8.385, 0.167, 0.267, white)
  g.box(0, 0.953, 10.718, 8.356, 0.076, 0.253, white)
  for (let j = 0; j < 23; j++) g.box(-3.962 + j * 0.36, 0.564, 10.703, 0.056, 0.711, 0.081, 0x89b4a7)
  for (let j = 0; j < 16; j++) {
    const canopy = grid(2, 9, (u, v) => [
      u * 0.61,
      3.4 + 0.153 * Math.cos(v * 2 * pi) + 0.117 * Math.cos(v * 4 * pi),
      7.521 + v * 5.55,
    ])
    g.draw(canopy, -4.88 + j * 0.61, 0, 0, j % 2 ? teal : white, 'canvas')
    g.box(-4.578 + j * 0.61, 3.518, 7.533, 0.61, 0.326, 0.047, j % 2 ? teal : white, 'canvas')
    g.add('bud', -4.577 + j * 0.61, 3.367, 7.532, 0.62, 0.49, 0.049, j % 2 ? teal : white)
  }
  for (let j = 0; j < 18; j++) {
    const u = 3.6 - j * 0.416
    const y = 2.913 + 0.033 * u * u
    g.add('bud', u, y, 8.15, 0.092, 0.147, 0.091, 0xffc476, 'glow')
    if (j < 17) g.rod([u, y + 0.074, 8.15], [u - 0.416, 2.987 + 0.033 * (u - 0.416) ** 2, 8.15], 0.016, ink)
    if (j % 4) {
      g.cyl(u, 1.49, 11.421, 0.154, 0.311, 0.154, colors[j % 3])
      g.cyl(u, 1.736, 11.421, 0.08, 0.187, 0.08, teal)
      g.cyl(u, 1.545, 11.421, 0.16, 0.112, 0.16, white)
    }
  }
  g.box(0, 3.579, 7.392, 4.49, 0.826, 0.135, ink)
  g.add(
    'pane',
    0,
    3.579,
    7.311,
    4.375,
    0.749,
    1,
    0xffffff,
    sign(mats, 'B A G N I    L U N A', '#216259'),
    0,
    pi,
  )
  g.add('pane', 0, 0.028, 11.35, 14, 6.6, 1, 0xffffff, 'shade', -pi / 2)
  buoy(g, 3.76, 1.872, 11.039)
}
export function lighthouseYard(b, mats, x, z) {
  const g = at(b, x + 10, 0, z + 8, pi)
  g.box(0, 1.592, 0, 6.231, 3.201, 4.459, white, 'render')
  g.box(0, 0.246, 0, 6.376, 0.496, 4.611, 0xe8d4b4, 'ashlar')
  g.draw(
    sideProfile(
      [
        [-3.113, 3.194],
        [3.113, 3.194],
        [0, 4.382],
      ],
      4.46,
      0,
    ),
    0,
    0,
    0,
    white,
  )
  for (const s of sides) {
    g.box(s * 1.773, 3.787, 0, 3.836, 0.198, 5.291, 0xea9265, 'roof', 0, 0, -s * 0.37, 1.864)
    g.box(s * 1.767, 3.713, 2.589, 3.899, 0.191, 0.167, brown, 'paint', 0, 0, -s * 0.37)
    g.box(s * 1.975, 1.64, 2.259, 1.154, 1.467, 0.181, brown)
    g.box(s * 1.975, 1.657, 2.311, 1.041, 1.349, 0.115, navy)
    g.box(s * 1.975, 1.66, 2.397, 0.061, 1.38, 0.047, white)
    for (let j = 0; j < 2; j++) {
      g.box(s * 1.975, 1.362 + 0.541 * j, 2.395, 1.091, 0.078, 0.066, white)
      const u = s * 1.975 + (j ? 1 : -1) * 0.798
      g.box(u, 1.65, 2.286, 0.422, 1.431, 0.112, teal)
      for (let i = 0; i < 9; i++)
        g.box(u, 1.073 + 0.14 * i, 2.341, 0.384, 0.086, 0.077, 0x397773, 'paint', -0.22)
    }
    g.box(s * 1.975, 0.856, 2.352, 1.371, 0.16, 0.434, white)
    g.add('pane', s * 3.061, 1.021, 2.411, 2.817, 2.914, 1, white, 'roses')
  }
  g.box(0, 1.303, 2.233, 1.53, 2.602, 0.308, white)
  g.box(0, 1.23, 2.277, 1.293, 2.467, 0.283, teal)
  g.box(0, 2.669, 2.356, 1.752, 0.17, 0.395, wood)
  buoy(g, 0, 1.728, 2.48)
  g.box(1.465, 4.336, -1.402, 0.611, 1.871, 0.611, white, 'ashlar')
  g.box(1.465, 5.231, -1.402, 0.743, 0.144, 0.743, coral)
  g.box(0, 3.132, 2.247, 2.596, 0.482, 0.231, ink)
  g.add('pane', 0, 3.135, 2.382, 2.511, 0.427, 1, 0xffffff, sign(mats, 'PUNTA VELA'))
  g.add('pane', 0, 0.034, 0, 11.59, 8.4, 1, 0xffffff, 'shade', -pi / 2)
  const rack = at(b, x + 12, 0, z - 4.19, -pi / 2)
  for (const s of sides) {
    rack.cyl(s * 2.687, 1.165, 0, 0.238, 2.348, 0.239, wood)
    rack.cyl(s * 2.687, 2.253, 0, 0.279, 0.237, 0.267, metal)
    for (let j = 0; j < 2; j++) {
      rack.cyl(s * 1.092, 0.562, j - 0.5, 0.956, 1.11, 0.954, wood)
      for (let k = 0; k < 3; k++) rack.cyl(s * 1.092, 0.139 + 0.426 * k, j - 0.5, 0.986, 0.113, 0.983, metal)
    }
  }
  const sag = (u, v) => [u, 1.406 + 0.087 * u * u - 0.491 * v, 0.159 * Math.sin(u + 0.815 * v) + 0.112]
  for (let j = 0; j < 5; j++) {
    const v = j * 0.214
    rack.draw(
      line(
        Array.from({ length: 5 }, (_, i) => sag(-2.644 + 1.322 * i, v)),
        0.023,
        10,
        4,
      ),
      0,
      0,
      0,
      0xdbb67b,
    )
  }
  for (let j = 0; j < 27; j++) {
    const u = j * 0.199 - 2.587
    rack.rod(sag(u, 0), sag(u, 0.899), 0.021, 0xc59962)
    if (j % 2 === 1) rack.add('bud', ...sag(u, 0), 0.183, 0.209, 0.176, j % 4 === 1 ? coral : white)
  }
}
// Beam geometry turns around each actual light. Its profile fades to zero
// at grazing angles and at the end of the throw, including in reflections.
export function beacons(scene, corona) {
  const lights = props.filter((q) => q.t === 'beacon')
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { gain: { value: 0 } },
    vertexShader: `
      varying vec3 normalToCamera,ray;
      varying float along;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        ray=-p.xyz;
        normalToCamera=normalMatrix*normal;
        along=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 normalToCamera,ray;
      varying float along;
      uniform float gain;
      void main(){
        float facing=max(0.,dot(normalize(normalToCamera),normalize(ray)));
        float dist=length(ray);
        float opacity=smoothstep(.0,.13,along)*(1.-smoothstep(.02,1.,along))*.093;
        opacity*=smoothstep(1.,16.,dist)*(1.-smoothstep(139.,350.,dist));
        gl_FragColor=vec4(vec3(1.,.852,.56),gain*opacity*pow(facing,1.47));
      }`,
  })
  const cone = new T.CylinderGeometry(6.8, 0.487, 117, 24, 6, true).translate(0, 58.5, 0).rotateX(1.612)
  const beacons = lights.map(({ x, z }) => {
    const lamp = new T.Group()
    lamp.position.set(x, 18.321, z)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: corona,
        color: 0xffd585,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    const mesh = new T.Mesh(cone, material)
    lamp.add(mesh, halo)
    scene.add(lamp)
    return { lamp, halo }
  })
  return (t, day, p) => {
    material.uniforms.gain.value = (1 - day) * 1.63
    for (const [i, { lamp, halo }] of beacons.entries()) {
      const a = t * 0.536 + i * 2.9
      lamp.visible = day < 0.91
      lamp.rotation.y = a
      const dx = p.x - lamp.position.x,
        dz = p.z - lamp.position.z
      const aim = (dx * Math.sin(a) + dz * Math.cos(a)) / Math.max(0.01, Math.hypot(dx, dz))
      const bright = Math.pow(clamp(aim, 0, 1), 29)
      halo.position.set(0, 0, 1.719)
      halo.material.opacity = (1 - day) * (0.33 + 0.639 * bright)
      halo.scale.setScalar(9.32 + 12 * bright)
    }
  }
}
