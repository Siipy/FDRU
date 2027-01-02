// Tailoring, small fittings, and the fittings that distinguish residents.
// Dimensions below are local to a bone and measured in metres.
import * as T from './vendor/three.module.min.js'
import { at, fillet, line, grid, rim } from './craft.js'
import { pi } from './layout.js'
const lining = 0x112b32,
  tobacco = 0x985a34,
  leather = 0x663525,
  thread = 0xb18d69,
  buckle = 0xd4b577,
  chalk = 0xfff0d1
export function tailoring(mats) {
  const fabric = (mats.cloth = mats.paint.clone())
  fabric.roughness = 0.86
  const portrait = (fabric.userData.portrait = { value: 0 })
  // Indirect light from the camera side makes the silhouette legible under
  // porticoes and against backlit water, while keeping local lantern light.
  fabric.onBeforeCompile = (shader, renderer) => {
    mats.paint.onBeforeCompile(shader, renderer)
    shader.vertexShader =
      'varying vec3 vCut;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vCut=position;
    `,
      )
    shader.uniforms.fpActorLight = portrait
    shader.fragmentShader =
      'uniform float fpActorLight; varying vec3 vCut;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);
      vec3 cLight=vec3(.50,.72,.97);
      float turn=pow(1.-facing,3.)*(.45+.55*max(0.,normal.y));
      float lift=.056+.12*fpLamps+.095*fpWet;
      vec2 cut=vCut.xy+vCut.z*vec2(.87,1.03);
      vec3 nap=texture2D(fpGrain,cut*2.65).rgb;
      vec3 flecks=texture2D(fpGrain,cut*.86).rgb;
      outgoingLight+=mix(vec3(.93,.89,.74),cLight,fpLamps)*lift*(diffuseColor.rgb+.014);
      outgoingLight+=turn*vec3(.085,.096,.12)*(.51+.62*fpLamps+.25*fpWet);
      outgoingLight*=.79+.26*nap.g+.16*flecks.b;
      vec3 key=vec3(1.,.863,.761)*max(.0,dot(normal,vec3(-.69,.43,.58)));
      vec3 fill=vec3(.45,.68,.98)*max(.0,dot(normal,vec3(.881,.24,.41)));
      outgoingLight+=(key*.245+fill*.165)*(diffuseColor.rgb+.043)*fpActorLight;
      #include <opaque_fragment>
    `,
      )
  }
  fabric.customProgramCacheKey = () => 'freeport_cloth'
}
// Narrow piping inset into the ridges of the rolled storm hood and rucksack.
const cut = (b) => {
  const q = at(b, 0, 0, 0)
  const seam = (points, r, c, n = 6) => q.draw(line(points, r, n, 4), 0, 0, 0, c)
  return { ...q, seam }
}
export function pack(b, F, top) {
  const { box: B, draw: D, seam: L, cyl: C, rod: R } = cut(b)
  const inside = new T.Color(top).multiplyScalar(0.37)
  const trim = new T.Color(top).multiplyScalar(0.73)
  // Collar and half-open hood with two rolled edges.
  F(
    trim,
    [0.419, 0.189, 0.116, 0.051],
    [0.445, 0.203, 0.131, 0.052],
    [0.483, 0.191, 0.144, 0.047],
    [0.517, 0.169, 0.127, 0.038],
    [0.541, 0.151, 0.115, 0.034],
    [0.571, 0.128, 0.104, 0.009],
  )
  F(inside, [0.559, 0.14, 0.109, 0.012], [0.57, 0.14, 0.112, 0.012], [0.592, 0.115, 0.094, 0.009])
  L(
    [
      [-0.162, 0.523, 0.051],
      [-0.142, 0.47, 0.138],
      [0.014, 0.434, 0.203],
      [0.154, 0.468, 0.135],
      [0.168, 0.52, 0.038],
    ],
    0.018,
    top,
    13,
  )
  L(
    [
      [-0.131, 0.557, 0.091],
      [-0.093, 0.514, 0.162],
      [0.01, 0.481, 0.191],
      [0.122, 0.522, 0.138],
      [0.151, 0.531, 0.065],
    ],
    0.011,
    top,
    11,
  )
  L(
    [
      [-0.106, 0.565, 0.069],
      [-0.052, 0.553, 0.115],
      [0.046, 0.546, 0.128],
      [0.113, 0.552, 0.072],
    ],
    0.008,
    trim,
    8,
  )
  // Waxed canvas, shaped bottom, lid overlapping the pockets.
  F(
    0x1f4545,
    [0.019, 0.133, 0.064, 0.185],
    [0.05, 0.161, 0.091, 0.189],
    [0.169, 0.164, 0.104, 0.198],
    [0.249, 0.166, 0.103, 0.193],
    [0.356, 0.161, 0.087, 0.174],
    [0.397, 0.111, 0.062, 0.159],
  )
  F(
    leather,
    [0.013, 0.119, 0.061, 0.187],
    [0.03, 0.159, 0.087, 0.19],
    [0.064, 0.165, 0.101, 0.19],
    [0.072, 0.161, 0.095, 0.19],
  )
  D(fillet(0.286, 0.128, 0.094, 0.04), 0, 0.136, 0.289, 0x315657)
  B(0, 0.169, 0.337, 0.264, 0.008, 0.005, lining)
  B(0.091, 0.155, 0.344, 0.009, 0.031, 0.006, buckle, 'paint', 0, 0, -0.24)
  F(
    0x386260,
    [0.215, 0.123, 0.056, 0.252],
    [0.23, 0.156, 0.072, 0.248],
    [0.266, 0.173, 0.081, 0.234],
    [0.329, 0.173, 0.092, 0.202],
    [0.384, 0.154, 0.09, 0.17],
    [0.403, 0.121, 0.061, 0.159],
  )
  L(
    [
      [-0.147, 0.247, 0.271],
      [-0.113, 0.23, 0.297],
      [-0.028, 0.222, 0.32],
      [0.097, 0.23, 0.305],
      [0.148, 0.242, 0.272],
    ],
    0.0053,
    lining,
    11,
  )
  F(0x112c30, [0.202, 0.113, 0.047, 0.247], [0.211, 0.128, 0.062, 0.246], [0.221, 0.122, 0.05, 0.25])
  for (const s of [-1, 1]) {
    // Padded shoulder straps and brass adjusters.
    L(
      [
        [s * 0.109, 0.349, 0.207],
        [s * 0.146, 0.461, 0.127],
        [s * 0.149, 0.516, 0.018],
        [s * 0.139, 0.489, -0.097],
        [s * 0.122, 0.386, -0.126],
        [s * 0.14, 0.262, -0.119],
      ],
      0.023,
      lining,
      9,
    )
    L(
      [
        [s * 0.139, 0.27, -0.12],
        [s * 0.181, 0.146, -0.041],
        [s * 0.172, 0.103, 0.077],
        [s * 0.131, 0.078, 0.167],
      ],
      0.015,
      lining,
    )
    B(s * 0.135, 0.291, -0.129, 0.052, 0.036, 0.021, buckle, 'paint', 0.12, -s * 0.4, s * 0.063)
    R([s * 0.098, 0.303, 0.291], [s * 0.102, 0.206, 0.309], 0.024, tobacco, 'paint', 0.012)
    R([s * 0.102, 0.209, 0.309], [s * 0.103, 0.184, 0.323], 0.023, leather, 'paint', 0.011)
    B(s * 0.103, 0.218, 0.312, 0.033, 0.032, 0.016, buckle, 'paint', -0.14)
    B(s * 0.103, 0.218, 0.323, 0.019, 0.018, 0.008, leather)
    B(s * 0.103, 0.234, 0.323, 0.03, 0.005, 0.005, thread)
    L(
      [
        [s * 0.1, 0.301, 0.297],
        [s * 0.103, 0.347, 0.277],
        [s * 0.109, 0.39, 0.222],
      ],
      0.01,
      tobacco,
      5,
    )
    // Sleeve gusset at the side of the pack.
    B(s * 0.155, 0.139, 0.198, 0.041, 0.123, 0.111, lining)
    L(
      [
        [s * 0.135, 0.187, 0.21],
        [s * 0.165, 0.184, 0.248],
        [s * 0.142, 0.168, 0.303],
      ],
      0.009,
      0x35595a,
      4,
    )
    L(
      [
        [s * 0.047, 0.504, -0.093],
        [s * 0.068, 0.463, -0.112],
        [s * 0.071, 0.391, -0.135],
        [s * 0.055, 0.377, -0.148],
      ],
      0.0046,
      thread,
      5,
    )
    R([s * 0.055, 0.373, -0.146], [s * 0.048, 0.358, -0.154], 0.009, leather)
    R([s * 0.076, 0.046, -0.116], [s * 0.151, 0.128, -0.082], 0.012, inside)
    R([s * 0.072, 0.049, -0.122], [s * 0.144, 0.123, -0.093], 0.008, trim)
  }
  // Rolled field chart on one side, enamel bottle on the other.
  C(-0.167, 0.236, 0.199, 0.054, 0.147, 0.054, 0xf4dbac)
  C(-0.166, 0.274, 0.2, 0.057, 0.017, 0.057, tobacco)
  C(0.169, 0.236, 0.191, 0.057, 0.123, 0.057, 0x67898a)
  C(0.169, 0.303, 0.191, 0.042, 0.017, 0.042, 0xbfc7bd)
  C(0.169, 0.323, 0.191, 0.039, 0.025, 0.039, lining)
  // Compass patch.
  C(0, 0.288, 0.316, 0.092, 0.011, 0.092, lining, 'paint', pi / 2 - 0.26)
  D(rim(0.041, 0.0036, 14, 4), 0, 0.288, 0.322, buckle, 'paint', -0.26)
  for (let s of [-1, 1]) {
    R(
      [0, 0.288, 0.326],
      [s * 0.013, 0.288 + s * 0.026, 0.326 - s * 0.007],
      0.012,
      s > 0 ? chalk : 0xb75438,
      'paint',
      0.007,
    )
  }
  // Jacket storm flap and hem.
  L(
    [
      [0, -0.077, -0.133],
      [0, -0.003, -0.148],
      [0, 0.12, -0.134],
      [0, 0.206, -0.125],
      [0, 0.346, -0.148],
      [0, 0.451, -0.129],
      [0, 0.568, -0.098],
    ],
    0.0073,
    lining,
    14,
  )
  R([0.01, 0.423, -0.146], [0.013, 0.391, -0.157], 0.01, buckle)
  F(trim, [-0.083, 0.179, 0.134], [-0.069, 0.194, 0.139], [-0.055, 0.19, 0.137])
}
export function hairCut(b) {
  const { draw: D, seam: L } = cut(b)
  // Hairline ascends around the ear, dips over the forehead and sweeps
  // toward the left. Each lock follows that same fitted cap.
  const wave = (a, t, extra = 0) => {
    const side = Math.sin(a),
      back = Math.cos(a)
    const base = 0.091 - 0.058 * back + 0.024 * Math.sin(a * 2.9) * Math.max(0, -back) + 0.018 * side * side
    const h = base + (0.28 - base) * Math.sin((t * pi) / 2)
    const size = 0.913 + 0.242 * Math.sin(t * 2.64)
    const f = size * Math.cos(1.543 * t) + extra
    return [
      side * f * 0.102 - 0.035 * t * t,
      h + side * 0.012 * t + 0.003 * Math.sin(a * 5 + t * 3),
      0.015 + back * f * 0.117 - 0.053 * t * t,
    ]
  }
  D(
    grid(26, 8, (u, v) => wave(u * 2 * pi, v)),
    0,
    0,
    0,
    0x2b211e,
  )
  for (let i = 0; i < 25; i++) {
    const a = (i * 2 * pi) / 25
    const color = [0x412d23, 0x2b201d, 0x3c281f, 0x362621, 0x4f3626][i % 5]
    const cut = (u, v) => {
      const t = 0.025 + 0.94 * v + 0.045 * Math.sin(a * 3.01) * (1 - v)
      const curl = (i % 3 === 1 ? 0.066 : 0.1) * Math.sin(u * pi) * Math.sin(v * 2.88 + 0.24)
      const angle = a + (u - 0.5) * 0.328 * (0.81 + 0.42 * v) + 0.72 * v + 0.19 * Math.sin(v * 4 + a)
      return wave(angle, t, curl + 0.01)
    }
    D(grid(3, 6, cut), 0, 0, 0, color)
    if (i % 2 === 1)
      L([cut(0.45, 0.22), cut(0.45, 0.39), cut(0.45, 0.62), cut(0.45, 0.79)], 0.0019, 0x5b402f, 5)
  }
}
export function fist(b, F, s, skin) {
  const { rod: R, add: A } = cut(b)
  F(
    skin,
    [-0.333, 0.029, 0.037, -0.017],
    [-0.309, 0.036, 0.048, -0.014],
    [-0.273, 0.033, 0.038, -0.009],
    [-0.226, 0.03, 0.033, -0.003],
  )
  for (let j = 0; j < 4; j++) {
    const d = [0.047, 0.056, 0.054, 0.042][j]
    const z = 0.018 - j * 0.022
    const x = s * (0.013 + 0.006 * Math.sin(j * 1.6))
    A('bud', x, -0.324 - d * 0.29, z, 0.027, d + 0.023, 0.026, skin, 'paint', 0.076, 0, -s * 0.25)
    A(
      'bud',
      x - s * 0.014,
      -0.326 - d * 0.77,
      z - 0.002,
      0.023,
      0.042,
      0.022,
      skin,
      'paint',
      0.15,
      0,
      -s * 0.64,
    )
  }
  A('bud', -s * 0.023, -0.3, -0.051, 0.035, 0.079, 0.036, skin, 'paint', 0.32, 0, -s * 0.2)
  R([-s * 0.036, -0.288, -0.056], [-s * 0.041, -0.329, -0.056], 0.017, skin)
}
export function boot(b, F, s) {
  const { box: B, rod: R } = cut(b)
  const rubber = 0x242528
  F(rubber, [-0.459, 0.074, 0.14, -0.049], [-0.452, 0.082, 0.151, -0.051], [-0.421, 0.081, 0.151, -0.051])
  F(0xddbe91, [-0.431, 0.081, 0.151, -0.05], [-0.42, 0.081, 0.152, -0.05], [-0.412, 0.077, 0.149, -0.05])
  F(
    0x513329,
    [-0.418, 0.078, 0.149, -0.05],
    [-0.394, 0.078, 0.139, -0.05],
    [-0.368, 0.068, 0.095, -0.019],
    [-0.314, 0.071, 0.071],
    [-0.293, 0.073, 0.073],
    [-0.281, 0.064, 0.065],
  )
  F(0x332b28, [-0.302, 0.074, 0.075], [-0.281, 0.075, 0.076], [-0.268, 0.071, 0.071])
  B(0, -0.373, 0.074, 0.036, 0.091, 0.014, tobacco)
  B(0, -0.34, 0.083, 0.017, 0.011, 0.005, buckle)
  for (let i = 0; i < 4; i++)
    R(
      [-0.039, -0.379 + 0.018 * i, -0.123 + 0.019 * i],
      [0.039, -0.374 + 0.018 * i, -0.118 + 0.019 * i],
      0.007,
      thread,
    )
  for (let i = 0; i < 6; i++) B(0, -0.459, -0.168 + 0.045 * i, 0.108, 0.009, 0.025, rubber)
}
