// City plan, collision volumes and travel routes. Y is up, north is -Z.
export const pi = Math.PI,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  pt = (x, z) => ({ x, z })
export function dice(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const altitude = (z) => clamp((-z - 172) * 0.3, 0, 21)
export const X = [-238, -152, -66, 18, 126, 218],
  Z = [-260, -158, -66, 14]
export const districts = ['Porta Mare', 'Arsenale', 'Canal Grande', 'Altabella']
export const ward = (x, z) => (x > 82 ? 1 : z < -118 ? 3 : z < -26 || x < -119 ? 2 : 0)
export const region = (p) =>
  islands.find((a) => dist(a, p) < a.r + 9)?.name || (p.z > 175 ? 'Outer Roads' : districts[ward(p.x, p.z)])
export const islands = [
  { x: -213, z: 248, r: 29, name: 'Fort Sava', id: 'fort', code: 8 },
  { x: -7, z: 234, r: 20, name: 'Isola Luna', id: 'luna', code: 3 },
  { x: 196, z: 231, r: 31, name: 'Punta Vela', id: 'vela', code: 6 },
]
export const yachts = [
  [-38, 65, 1.2, 1.06],
  [11, 54, 0.94, 1.13],
  [26, 69, 1.21, 1],
  [-68, 53, 1.14, 2, 0],
  [-93, 65, 1.4, -1.4],
  [-45, 124, 1, 1.6],
  [122, 140, 1.6, 1.1],
  [-186, 145, 1.65, 2],
  [12, 164, 2, 1.7],
]
export function moored(x, z, margin = 0.1) {
  for (const [u, v, size, a] of yachts) {
    let dx = x - u,
      dz = z - v
    if (dx * dx + dz * dz > 144) continue
    let h = Math.sin(a),
      w = Math.cos(a)
    if (Math.hypot((dx * w - dz * h) / (size * 1.1 + margin), (dx * h + dz * w) / (size * 4.25 + margin)) < 1)
      return true
  }
  return false
}
export const start = { x: -14, z: 83, y: 0, yaw: 0 }
export const lands = [],
  roads = [],
  solids = [],
  houses = [],
  ramps = [],
  props = [],
  spots = [],
  trees = [],
  parks = []
export function rect(x, z, w, d) {
  return { x, z, w, d }
}
function land(x1, z1, x2, z2, kind = 'cobbles') {
  lands.push({ ...rect((x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1), kind })
}
land(-270, -314, 70, -128, 'pavement')
land(-270, -108, 70, 42)
land(-270, 42, -120, 120, 'pavement')
land(94, -314, 268, 120, 'pavement')
land(-22, 42, -6, 104)
land(-114, 42, -108, 83)
land(43, 42, 53, 69)

export function inside(r, x, z, p = 0) {
  return Math.abs(r.x - x) <= r.w / 2 + p && Math.abs(r.z - z) <= r.d / 2 + p
}
function road(x, z, w, d) {
  roads.push(rect(x, z, w, d))
  if (w > d) land(70, z - 7, 94, z + 7, 'pavement')
  else if (x < 70) land(x - 7, -128, x + 7, -108, 'pavement')
}
for (let x of X) road(x, x === -66 || x === 18 ? -126 : -86, 9, x === -66 || x === 18 ? 322 : 402)
for (let z of Z) road(-4, z, 500, 9)
roads.push(rect(181, 90, 150, 9), rect(-195, 90, 120, 9))
// Road, walking surface and the clear opening of each bridge share a
// profile. The hillside viaduct is high enough to remain level.
export const bridges = lands
  .filter((l) => l.w === 14 || l.d === 14)
  .map((l, i) => ({
    ...l,
    vertical: l.w === 14,
    half: Math.max(l.w, l.d) / 2,
    base: altitude(l.z),
    index: i,
  }))
export function bridgeAt(x, z, pad = 0) {
  if ((z < -128 - pad || z > -108 + pad) && (x < 70 - pad || x > 94 + pad)) return null
  for (const b of bridges) if (inside(b, x, z, pad)) return b
  return null
}
export const distanceOn = (b, x, z) => (b.vertical ? z - b.z : x - b.x)
export const roadArch = (b, u) => b.base + (!b.base ? 2.34 * Math.max(0, 1 - (u / b.half) ** 2) ** 1.49 : 0)
export function soffit(b, u) {
  const value = u / (b.half * 0.78)
  if (Math.abs(value) >= 1) return -2
  const spring = b.base ? 10.58 : -1.45
  return spring + ((b.base ? b.base - 0.64 : 1.823) - spring) * Math.sqrt(1 - value * value)
}
export function vaultAt(x, z, pad = 0) {
  const b = bridgeAt(x, z, pad)
  return b ? soffit(b, distanceOn(b, x, z)) : Infinity
}
export function roadHeight(x, z) {
  const b = bridgeAt(x, z)
  return b ? roadArch(b, distanceOn(b, x, z)) : altitude(z)
}
export const ground = (x, z) =>
  z > 195
    ? islands.some((a) => (x - a.x) ** 2 + (z - a.z) ** 2 < a.r * a.r)
      ? 0
      : -2
    : lands.some((l) => inside(l, x, z))
      ? roadHeight(x, z)
      : -2
export const solid = (x, z, w, d, h, base = altitude(z), kind = 'wall') =>
  solids.push({ ...rect(x, z, w, d), base, top: base + h, kind })
function house(x, z, w, d, h, face = 1, shop = '', type = '') {
  let b = altitude(z),
    a = { ...rect(x, z, w, d), h, face, shop, type, b, k: ward(x, z), seed: houses.length + 1 }
  houses.push(a)
  if (shop) {
    solid(x, z - face * (d / 2 - 0.2), w, 0.4, 4, b)
    for (let s of [-1, 1]) {
      solid(x + s * (w / 2 - 0.2), z, 0.4, d, 4, b)
      solid(x + s * (w / 4 + 0.8), z + face * (d / 2 - 0.2), w / 2 - 1.6, 0.4, 4, b)
    }
    solid(x, z, w, d, h - 3.6, b + 3.6, 'roof')
    // Furniture matches the cabinet footprints in shops.js. Keep both aisles
    // and the full path between entrance and service point unobstructed.
    const furnishing = (u, v, width, length, height) =>
      solid(x + u, z + v, width, length, height, b, 'furniture')
    furnishing(0, -3.04, 5.96, 1.45, 1.14)
    for (let side of [-1, 1]) {
      furnishing(side * (w / 2 - 0.81), 0, 0.78, d - 2.94, shop === 'PENSIONE SEI' ? 1.13 : 3.12)
      furnishing(side * (w / 4 + 0.8), d / 2 - 0.561, w / 2 - 2.53, 0.88, 0.828)
    }
    if (shop === 'PENSIONE SEI') {
      furnishing(-4.77, 2.418, 2.151, 3.46, 1.064)
      furnishing(-6.34, 1.076, 0.827, 0.814, 0.89)
      furnishing(4.663, 2.257, 3.06, 1.49, 0.963)
    }
  } else solid(x, z, w, d, h, b, type === 'deck' ? 'deck' : 'house')
  return a
}
function stair(x, z, w, d, h, dir = 1) {
  ramps.push({ ...rect(x, z, w, d), h, dir, b: altitude(z) })
}
export const locals = {
  lia: ['Lia', 'Ferry clerk', -37, 31],
  ivo: ['Ivo', 'Radio repair', -90, -45],
  nona: ['Alma', 'Archivist', -101, -282],
  ves: ['Vesna', 'Harbour pilot', 112, 57],
  ren: ['Ren', 'Night baker', -180, -9],
  sol: ['Sol', 'Reporter', -43, -78],
  mar: ['Marin', 'Dock delegate', 183, -38],
  pia: ['Pia', 'Diver', -124, 60],
  teo: ['Teo', 'Clock keeper', -14, -150],
}
function spot(id, name, x, z, kind = 'site', y = altitude(z)) {
  spots.push({ id, name, x, z, y, kind })
}
for (const [id, [name, title, x, z]] of Object.entries(locals)) spot(id, name + ' · ' + title, x, z, 'person')
spot('case', 'Ringing suitcase', -11, 76, 'story')
spot('home', 'Room 6 · Your lodgings', -4, -8, 'home')
spot('works', 'Officina · Upgrades', 155, -8, 'shop')
spot('bar', 'Bar Corallo', -48, -6, 'café')
spot('press', 'Radio Marea', -90, -48, 'radio')
spot('archive', 'Parish records', -101, -285, 'records')
spot('bakery', 'Forno di Ren', -180, -12, 'market')
spot('exchange', 'Fish exchange', 112, 54, 'market')
spot('garden', 'Hill market', -191, -282, 'market')
spot('dispatch', 'Parcel office', 37, -8, 'job')
spot('race', 'Coastal time trial', -149, 80, 'race')
spot('charter', 'Water taxi', -9, 96, 'taxi')
spot('fish', 'Night fishing', -20, 99, 'fish')
spot('fish2', 'Breakwater fishing', 257, 112, 'fish')
spot('fish3', 'Canal fishing', -257, -104, 'fish')
spot('cab', 'Taxi rank', -62, 22, 'cab')
spot('loft', 'Rooftop run', -114, -102, 'run')
spot('boatRace', 'Regatta', 50, 65, 'sail')
for (const [i, x, z] of [
  [0, 10, 21],
  [1, 134, 80],
  [2, -230, -74],
  [3, -59, -268],
  [4, 211, -165],
  [5, -159, 82],
  [6, 26, -151],
])
  spot('stop' + i, 'Linea 4 · ' + region({ x, z }), x, z, 'bus')
const rand = dice(451)
function row(l, r, z, d, f, k = 0) {
  let n = Math.max(1, Math.round((r - l) / (k ? 22 : 15)))
  for (let i = 0; i < n; i++) {
    let w = (r - l) / n,
      depth = d - 2 * rand(),
      h = 3.25 * (2 + Math.floor(rand() * (k ? 2 : 4))) + 1
    house(l + w * (i + 0.5), z, w - 0.14, depth, h, f, '', k ? 'shed' : '')
  }
}
// Colonnade and ferry square
house(-47, -8, 19, 15, 13.7, 1, 'BAR CORALLO')
house(-4, -9, 16, 16, 10.6, 1, 'PENSIONE SEI')
house(37, -9, 16, 16, 10.6, 1, 'POSTA')
house(55, -8, 17, 15, 14)
row(-134, -87, -7, 14, 1)
house(-80, -10, 10, 19, 11)
house(-25, -20, 12, 15, 17, 1, '', 'tower')
house(-25, -34, 21, 13, 11, 1, '', 'church')
house(-90, -48, 18, 14, 10.6, 1, 'RADIO MAREA')
row(-140, -107, -47, 16, -1)
row(-57, -41, -49, 14, -1)
row(-5, 9, -48, 13, -1)
row(29, 60, -46, 14, -1)
house(-179, -12, 22, 17, 10.6, 1, 'FORNO')
row(-226, -195, -9, 16, 1)
row(-228, -162, -48, 17, -1)
// Southern boatyards
house(112, 54, 15, 18, 7.4, 1, 'PESCHERIA')
row(140, 207, 37, 18, -1, 1)
row(154, 205, 68, 17, 1, 1)
row(230, 260, 56, 39, 1, 1)
row(-224, -180, 38, 20, -1)
row(-220, -184, 68, 16, 1)
house(-138, 48, 10, 22, 8)
house(155, -8, 24, 18, 8, 1, 'OFFICINA')
row(173, 207, -9, 21, 1, 1)
row(140, 176, -42, 20, -1, 1)
row(230, 258, -24, 44, 1, 1)
// Canal-side roofs accessible via stairs
for (let [x, z, h] of [
  [-118, -88, 6],
  [-101, -88, 6.35],
  [-83, -88, 6.5],
  [-43, -88, 7],
  [-26, -88, 7.4],
]) {
  house(x, z, 15, 14, h, -1, '', 'deck')
}
stair(-118, -101, 3, 12, 6, 1)
stair(-43, -101, 3, 12, 7, 1)
row(-226, -169, -89, 18, 1)
row(-8, 9, -90, 17, 1)
row(30, 59, -88, 17, 1)
row(137, 207, -93, 23, 1, 1)
row(137, 207, -133, 19, -1, 1)
row(232, 257, -108, 52, 1, 1)
row(-222, -173, -141, 9, 1)
row(-137, -88, -141, 9, 1)
row(27, 58, -141, 9, 1)
house(-14, -141, 10, 11, 17, -1, '', 'tower')
// Terraced park road, summit palazzi and foundries
for (let x of [-252, -195, -110, -25, 51, 172, 244]) {
  let w = x === -252 ? 12 : 36
  // Keep the back walls of the two summit terraces fixed and leave
  // daylight in the alley behind the archive and the hill market.
  const setback = x === -195 || x === -110 ? 7.5 : 0
  row(x - w / 2, x + w / 2, -294 - setback / 2, 16 - setback, 1, x > 80)
}
house(-101, -285, 18, 13, 10.7, 1, 'ARCHIVIO')
house(-191, -282, 18, 14, 7.4, 1, 'MERCATO')
row(-55, 0, -280, 12, 1)
row(137, 207, -279, 13, 1, 1)
for (let x of [-196, -111, -25, 46, 171, 246]) {
  for (let z of [-184, -211, -232]) {
    let w = x === 46 || x === 246 ? 17 : 27
    let off = (rand() - 0.5) * 16,
      b = altitude(z + 6)
    if (rand() < 0.23) continue
    let a = house(
      x + off,
      z,
      w,
      11,
      x > 100 ? 9 : 7.4 + Math.floor(rand() * 3) * 3.25,
      1,
      '',
      x > 100 ? 'shed' : '',
    )
    a.h += a.b - b
    a.b = b
    Object.assign(solids.at(-1), { base: b, top: b + a.h })
  }
}
for (let [x, z, r] of [
  [-197, -29, 8],
  [-116, -27, 8],
  [44, -27, 9],
  [-196, 54, 5],
  [193, -31, 6],
  [-49, -143, 9],
  [58, -246, 5],
  [-145, -290, 9],
  [232, 104, 7],
]) {
  parks.push({ x, z, r })
}
function prop(t, x, z, w = 0, d = w, h = 1, a = 0) {
  props.push({ t, x, z, a })
  if (w) solid(x, z, w, d, h, altitude(z), 'prop')
}
function tree(x, z, t = 'pine') {
  // Reserve the two cable lanes and station approaches.
  if (Math.abs(x - 4) < 5.9 && z < -131 && z > -258) return
  // Hillside planting extends to both banks of the upper canal.
  if (ground(x, z) < 0 || bridgeAt(x, z, 0.4)) return
  trees.push({ x, z, t })
  solid(x, z, 0.56, 0.56, 6, altitude(z), 'trunk')
}
for (let z of Z)
  for (let x of X) {
    for (let s of [-1, 1]) {
      prop('light', x + 6 * s, z + 6 * s, 0.28, 0.28, 4)
      if (x !== 18 && x !== -66) tree(x + 10 * s, z - 7 * s, x > 82 ? 'pine' : 'plane')
    }
  }
for (let p of parks)
  for (let i = 0; i < 7; i++) {
    let a = i * 2.4
    tree(p.x + Math.sin(a) * p.r * 0.72, p.z + Math.cos(a) * p.r * 0.72, i % 2 ? 'plane' : 'pine')
  }
for (let i = 0; i < 185; i++) {
  let x = rand() * 529 - 266,
    z = -173 - rand() * 138
  if (X.every((n) => Math.abs(n - x) > 8) && Math.abs(z + 260) > 8 && !solids.some((r) => inside(r, x, z, 2)))
    tree(x, z, rand() < 0.4 ? 'plane' : 'pine')
}
for (let x of [-115, -98, -78, -54, -33, -4, 9, 27, 47, 63]) {
  tree(x, 34, 'palm')
  prop('light', x + 3, 36, 0.28, 0.28, 5)
  prop('bench', x, 37, 2, 0.56, 0.76)
}
for (let x of [-138, -100, -42, -12, 34, 54, 200, -188]) tree(x, 5, 'plane')
for (let [x, z] of [
  [-47, 25],
  [-41, 25],
  [-53, 25],
  [-53, 31],
  [-45, 31],
  [32, 27],
  [38, 27],
  [-216, -18],
  [-78, -38],
  [-170, -277],
  [3, -278],
  [-7, -270],
  [-103, 26],
  [-109, 26],
])
  prop('cafe', x, z, 2, 2, 1.05)
for (let z of [48, 58, 68, 78, 88, 98]) for (let x of [-21.5, -6.5]) prop('bollard', x, z, 0.46, 0.46, 0.56)
for (let x of [-20, -8]) prop('light', x, 52, 0.25, 0.25, 4)
prop('bench', -20, 71, 1, 2, 0.8, pi / 2)
for (let x of [-20, -17, -11, -8]) prop('crate', x, 45, 1.2, 1.2, 1.2)
for (let x of [-20, -18.7]) prop('crate', x, 63, 1.2, 1.2, 1.2)
for (let [x, z] of [
  [-184, -102],
  [37, -97],
  [-24, 29],
  [-202, -276],
  [-48, -289],
  [-210, 104],
  [187, 103],
])
  prop('fountain', x, z, 5, 5, 1)
for (let z of [-118, -15, 31, 104]) prop('crane', z < 0 ? 263 : 248, z, 6, 6, 15)
for (let x of [104, 235, 198, 164])
  for (let z of [-118, -22, 103])
    prop('container', x === 235 ? 239 : x, x === 235 && z < 0 ? (z === -22 ? -54 : -141) : z, 7, 2.7, 2.73)
for (let z of [38, 80, -34, -86, -137, -202]) prop('crane', 103, z, 5, 5, 17)
prop('beacon', -127, 110, 6, 6, 19)
for (let [x, z] of [
  [-262, 14],
  [-138, -73],
  [40, -58],
  [-99, 111],
  [137, -150],
  [210, -293],
  [170, 27],
  [-230, -164],
  [-23, -271],
])
  if (ground(x, z) >= 0) prop('kiosk', x, z, 3, 2, 3)
// Points of interest on public ground
export const points = {
  ticket: [-18, 62, 'Torn ticket'],
  board: [-30, 39, 'Sailing board'],
  locker: [-2, 29, 'Pier lockers'],
  crane: [107, 38, 'Gantry console'],
  net: [49, 59, 'Net rack'],
  buoy: [19, 103, 'Buoy 4'],
  wreck: [-67, 104, 'Blue float'],
  buoy2: [-103, 129, 'Outer bell'],
  panel: [-118, -86, 'Repeater A', 6],
  panel2: [-82, -88, 'Repeater B', 6.5],
  stairs: [-118, -107, 'Roof access'],
  gate: [138, -24, 'Yard gate'],
  ledger: [190, -48, 'Harbour ledger'],
  seal: [204, -24, 'Customs seal'],
  booth: [-58, -281, 'Telephone kiosk'],
  print: [48, -34, 'Print shop hatch'],
  valve: [-212, -103, 'West sluice'],
  power: [54, -104, 'East sluice'],
  siren: [-22, -141, 'Storm siren'],
  tower: [-25, -10, 'San Giusto'],
  beacon: [-126, 104, 'Lighthouse door'],
  relay: [-129, 87, 'Signal box'],
  berth: [-13, 101, 'Berth six'],
  slip: [108, 88, 'Slipway'],
  chapel: [-15, -272, 'Chapel door'],
  drum: [175, -118, 'Cable drum'],
  ferry: [-63, 142, 'The Mirna'],
  flag: [-43, -86, 'Red mast', 7],
  customs: [-143, 66, 'Customs gate'],
  bench: [-54, 38, 'Memorial bench'],
  circle: [-194, -166, 'Orchard turn'],
  launch: [-10, 91, 'Launch steps'],
  key: [-131, -135, 'Left luggage'],
  hospital: [-202, -80, 'Aid station'],
}
for (let [id, [x, z, name, y]] of Object.entries(points)) spot(id, name, x, z, 'clue', y)
for (let [i, [x, z, y]] of [
  [-111, 81],
  [-262, 111],
  [-252, -102],
  [14, -305],
  [-223, -308],
  [261, -304],
  [260, 20],
  [55, -152],
  [-26, -84, 7.4],
  [-101, -91, 6.35],
  [64, 38],
  [46, 68],
  [-47, -31],
  [-175, 110],
  [114, -232],
  [252, -146],
].entries())
  spot('card' + i, 'Lost photograph', x, z, 'card', y)
// The abandoned lighthouse keepers' route
export const wallWalk = 5.4
for (let a of islands) {
  const { id, x, z, r } = a
  spot(id, a.name + ' · Lamp station', x, z - 1.13, 'lamp')
  solid(x, z, 1.99, 0.889, 2.377, 0, 'islet')
  for (let i = 0; i < 10; i++) {
    let t = (pi * 2 * i) / 10 + 0.25
    if (i !== 5)
      tree(
        x + (r - 4) * Math.sin(t),
        z + (r - 4) * Math.cos(t),
        id === 'luna' ? 'palm' : i % 3 ? 'pine' : 'plane',
      )
  }
  prop('light', x + 2, z + 1, 0.3, 0.3, 4)
  if (id === 'fort') {
    for (let i of [-1, 1]) {
      solid(x + i * 12, z, 2, 23, wallWalk)
      solid(x + i * 8, z - 12, 10, 2, wallWalk)
      solid(x + i * 12, z - 12, 3.66, 3.66, wallWalk, 0, 'bastion')
      solid(x + i * 12, z + 12, 3.9, 3.9, 8.51, 0, 'bastion')
      solid(x + i * 10.86, z + 10.86, 4.56, 4.56, wallWalk, 0, 'bastion')
      solid(x + i * 12.83, z, 0.44, 23, 0.644, wallWalk, 'bastion')
      solid(x, z + i * 12.83, 26, 0.44, 0.644, wallWalk, 'bastion')
    }
    solid(x, z + 12, 26, 2, wallWalk)
    solid(x, z - 12, 6.01, 2, wallWalk - 4.28, 4.28, 'deck')
    solid(x, z, 10, 10, 0.113, 0, 'deck')
    stair(x - 9.72, z - 2, 2.56, 18, wallWalk, -1)
  } else if (id === 'vela') {
    prop('beacon', x - 11, z + 7, 6, 6, 19)
    prop('bench', x + 7, z - 6, 2, 0.56, 0.8)
    solid(x + 10, z + 8, 6.24, 4.47, 4.21, 0, 'islet')
    solid(x + 12, z - 4.19, 1.5, 5.84, 2.16, 0, 'islet')
  } else {
    prop('cafe', x - 6, z + 5, 2, 2, 1)
    solid(x, z + 11.53, 8.21, 1.62, 1.4, 0, 'islet')
    for (const s of [-1, 1]) {
      solid(x + 4.2 * s, z + 8.42, 0.18, 0.18, 3.4, 0, 'islet')
      for (let j = 0; j < 3; j++) solid(x + s * (4.23 + 2.21 * j), z - 6, 0.98, 1.96, 0.88, 0, 'islet')
    }
    for (let j = 0; j < 3; j++) solid(x + 9, z + 1.61 + 2.34 * j, 2.22, 2.07, 3.09, 0, 'islet')
  }
}
spot('vault', 'Keepers’ vault', -216, 106, 'vault')
for (let [id, name, x, z] of [
  ['kitchen', 'Canteen', -87, 29],
  ['garage', 'Motor pool', 182, 54],
  ['pressclub', 'Print stall', -223, -24],
  ['orchard', 'Olive press', -135, -277],
]) {
  spot(id, name, x, z + 2, 'coop')
  solid(x, z, 4.85, 2.24, 1.06, altitude(z), 'prop')
}
export const find = (id) => spots.find((s) => s.id === id)
export const vehicles = [
  ...[
    [-55, 19.7],
    [22.8, 28],
    [-71, 34],
    [-157, 69],
    [-232, -46],
    [-61, -184],
    [120, 38],
    [212, -87],
    [-177, -254],
    [23, -285],
    [131, -170],
    [223, 82],
    [-105, -71],
    [23, -50],
    [-160, 20],
    [-132, 8],
    [157, 8],
    [-112, -164],
    [-245, 102],
    [48, -265],
  ].map(([x, z], i) => ({ x, z, yaw: [0, 12, 15, 16, 17, 19].includes(i) ? pi / 2 : 0, model: i % 3 })),
  ...[
    [-3.9, 92, pi],
    [-24, 54, pi],
    [-105, 64, pi],
    [55, 62, pi],
    [91, 59, pi],
    [-179, 122, pi],
    [128, 122, pi],
    [76, -87, 0],
    [-193, -111, pi / 2],
    [-6, -111, pi / 2],
    [91, -271, pi],
    [91, -172, pi],
    [-273, 4, 0],
    [271, -49, 0],
    [-215, 216, 0],
    [-5, 211, 0],
    [196, 197, 0],
  ].map(([x, z, yaw]) => ({ x, z, yaw, model: 3, boat: true })),
]
// Green strips between the six roads up to Altabella. Low stone beds are
// placed along contours. The open ends preserve downhill shortcuts.
export const gardens = [
  [-268, -245],
  [-231, -159],
  [-145, -73],
  [-59, 11],
  [25, 68],
  [96, 119],
  [133, 211],
  [225, 266],
]
export const terraces = []
export const cableStops = [
  { id: 'funivia', name: 'Cable car · San Luca', x: 4, z: -141, y: 0, dir: 1 },
  { id: 'belvedere', name: 'Cable car · Belvedere', x: 4, z: -249, y: 21, dir: -1 },
]
for (const stop of cableStops) {
  const { x, y, z, dir } = stop
  spot(stop.id, stop.name, x, z + 5.3 * dir, 'lift', y)
  // Each moving cabin slides into an open bay. Only the fixed platforms
  // and machinery are solid. The call point is centred outside both gates.
  solid(x, z, 10.91, 7.3, 4.9, y, 'station')
}
for (const z of [-172, -230]) solid(4, z, 1.76, 1.77, 16, altitude(z) - 0.2, 'mast')
const horticulture = dice(85212)
function spaceFor(x, z, w, d) {
  return (
    !solids.some(
      (q) => Math.abs(x - q.x) < w / 2 + q.w / 2 + 0.53 && Math.abs(z - q.z) < d / 2 + q.d / 2 + 0.58,
    ) &&
    !spots.some((q) => Math.abs(x - q.x) < w / 2 + 2 && Math.abs(z - q.z) < d / 2 + 2) &&
    !vehicles.some((q) => Math.abs(x - q.x) < w / 2 + 2.42 && Math.abs(z - q.z) < d / 2 + 2.62)
  )
}
for (const [i, [l, u]] of gardens.entries()) {
  for (const edge of [l + 1.7, u - 1.7]) {
    for (let j = 0; j < 5; j++) {
      const z = -179 - j * 14 + horticulture() * 2.43
      if (Math.abs(edge - 4) < 7.15 || !spaceFor(edge, z, 2.06, 2.65)) continue
      tree(edge, z, (i + j) % 5 ? 'pine' : 'plane')
    }
  }
  for (const [row, z] of [-177.4, -191.8, -203.1, -218.3, -224.6, -239.1].entries()) {
    for (let x = l + 4 + horticulture() * 4; x < u - 6; ) {
      const w = Math.min(4.5 + horticulture() * 6.6, u - x - 2)
      if (w > 3.8 && Math.abs(x + w * 0.5 - 4) > w / 2 + 4.8 && spaceFor(x + w * 0.5, z, w, 1.18)) {
        const type = (row + i + terraces.length) % 6
        const y = altitude(z)
        terraces.push({ x: x + w * 0.5, z, w, y, type })
        solid(x + w * 0.5, z, w, 1.18, 1.06, y - 0.25, 'terrace')
      }
      x += w + 3.36 + horticulture() * 4.14
    }
  }
}
export const vehDefs = [
  ['Luna', 19, 7, 2.35],
  ['Fulmine', 28, 9, 1.88],
  ['Porter', 16, 5.8, 2],
  ['Skiff', 16, 6, 1.67],
]
export function onRamp(a, x, z) {
  return a.b + a.h * clamp(0.5 + ((z - a.z) * a.dir) / a.d, 0, 1)
}
export const floor = (x, z, y) => {
  if (y < -0.76 && bridgeAt(x, z) && vaultAt(x, z) > -0.13) return -2
  let g = ground(x, z)
  for (let a of ramps) if (inside(a, x, z, 0.06)) g = Math.max(g, onRamp(a, x, z))
  for (let a of nearby(x, z)) if (a.top <= y + 0.43 && inside(a, x, z, 0.21)) g = Math.max(g, a.top)
  return g
}
const grid = new Map(),
  bucket = (i, j) => i * 1000 + j,
  cell = (x) => Math.floor(x / 12)
for (let s of solids)
  for (let i = cell(s.x - s.w / 2 - 6); i <= cell(s.x + s.w / 2 + 6); i++)
    for (let j = cell(s.z - s.d / 2 - 6); j <= cell(s.z + s.d / 2 + 6); j++) {
      let k = bucket(i, j)
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(s)
    }
export const nearby = (x, z) => grid.get(bucket(cell(x), cell(z))) || []
export function clear(x, z, y, r = 0.34, h = 1.7) {
  const b = bridgeAt(x, z)
  if (
    b &&
    y >= -0.73 &&
    Math.abs(b.vertical ? x - b.x : z - b.z) > 6.62 - r &&
    y < roadArch(b, distanceOn(b, x, z)) + 0.69
  )
    return false
  return (
    !nearby(x, z).some((a) => a.base < y + h && a.top > y + 0.43 && inside(a, x, z, r)) &&
    !ramps.some((a) => inside(a, x, z, r) && onRamp(a, x, z) > y + 0.65)
  )
}
export function waterPassage(x, z) {
  const b = bridgeAt(x, z)
  return b ? soffit(b, distanceOn(b, x, z)) > 1.119 : ground(x, z) < 0
}
export function valid(p, mode = 'foot', y = p.y || 0) {
  let { x, z } = p,
    g = ground(x, z)
  if (Math.abs(x) > 350 || z > 318 || z < -394) return false
  if (mode === 'boat')
    return (
      !moored(x, z, 1) &&
      waterPassage(x - 1, z - 1) &&
      waterPassage(x + 1, z + 1) &&
      waterPassage(x - 1, z + 1) &&
      waterPassage(x + 1, z - 1)
    )
  if (y < -0.76 && bridgeAt(x, z)) return vaultAt(x, z) > -0.13
  if (mode === 'car')
    return (
      g >= 0 &&
      clear(x, z, g, 1.12, 2) &&
      ground(x - 1, z) >= 0 &&
      ground(x + 1, z) >= 0 &&
      ground(x, z - 1) >= 0 &&
      ground(x, z + 1) >= 0
    )
  return clear(x, z, Math.max(g, y))
}

// A save made before rooms were furnished might be inside a new cabinet.
// Preserve location and progress, shifting only to the nearest free floor.
export function recoverRoom(p) {
  // Previous saves had flat crossings. Keep swimmers below the deck.
  const bridge = bridgeAt(p.x, p.z)
  if (bridge && p.y >= -0.73) {
    if (bridge.vertical) p.x = bridge.x + clamp(p.x - bridge.x, -6.14, 6.14)
    else p.z = bridge.z + clamp(p.z - bridge.z, -6.14, 6.14)
    p.y = Math.max(p.y, roadHeight(p.x, p.z))
    p.floor = roadHeight(p.x, p.z)
  }
  if (
    !nearby(p.x, p.z).some(
      (a) =>
        (a.kind === 'furniture' ||
          a.kind === 'bastion' ||
          a.kind === 'islet' ||
          a.kind === 'station' ||
          a.kind === 'trunk' ||
          a.kind === 'terrace' ||
          a.kind === 'mast') &&
        a.base < p.y + 1.7 &&
        a.top > p.y + 0.43 &&
        inside(a, p.x, p.z, 0.34),
    ) &&
    !ramps.some((a) => a.z > 195 && inside(a, p.x, p.z, 0.34) && onRamp(a, p.x, p.z) > p.y + 0.65)
  )
    return
  for (let i = 1; i <= 25; i++)
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 8,
        x = p.x + 0.24 * i * Math.sin(a),
        z = p.z + 0.24 * i * Math.cos(a)
      if (clear(x, z, p.y, 0.36)) {
        p.x = x
        p.z = z
        return
      }
    }
}
