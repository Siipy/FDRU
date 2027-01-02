// Nine open addresses share a shopfront joinery kit. Their furnishings,
// stock, light fittings and colour schemes follow each proprietor.
import * as T from './vendor/three.module.min.js'
import { canvasMap, sign } from './mesh.js'
import { at, grid, turn, fillet, rim, line } from './craft.js'
import { dice, pi } from './layout.js'
const cream = 0xffedce,
  iron = 0x242c2b,
  wood = 0x643525,
  chestnut = 0x985233,
  gold = 0xc59251,
  china = 0xfff9eb,
  teal = 0x235365
const settings = {
  'PENSIONE SEI': [0x20525b, 0xb56843, 'C A M E R E', '06'],
  'BAR CORALLO': [0x9d3124, 0x32665b, 'C A F F È', '12'],
  'RADIO MAREA': [0x1d4053, 0xc77939, '9 3 . 7   F M', '25'],
  POSTA: [0x205578, 0xc59239, 'S P E D I Z I O N I', '02'],
  FORNO: [0x7f3426, 0xcf8f51, 'P A N E   •   D O L C I', '19'],
  PESCHERIA: [0x286583, 0x34756e, 'P E S C E   F R E S C O', '34'],
  OFFICINA: [0x263942, 0xc66539, 'M O T O R I', '44'],
  ARCHIVIO: [0x4c4932, 0x823427, 'S A L A   L E T T U R A', '08'],
  MERCATO: [0x315634, 0xb35336, 'F R U T T A   •   O R T O', '16'],
}
const bottle = turn(
  [
    [0, 0],
    [0.054, 0.003],
    [0.061, 0.031],
    [0.058, 0.205],
    [0.029, 0.238],
    [0.026, 0.302],
    [0.032, 0.31],
    [0.032, 0.335],
    [0, 0.335],
  ],
  7,
)
const shade = turn(
  [
    [0.197, 0],
    [0.22, 0.013],
    [0.207, 0.088],
    [0.166, 0.153],
    [0.089, 0.187],
    [0.069, 0.203],
    [0.049, 0.245],
    [0, 0.245],
  ],
  12,
)
const pot = turn(
  [
    [0.166, 0],
    [0.227, 0.34],
    [0.244, 0.357],
    [0.244, 0.401],
    [0.209, 0.409],
    [0.19, 0.366],
  ],
  10,
)
const valance = grid(6, 1, (u, v) => [u - 0.5, (v - 1) * (0.156 + 0.14 * Math.sin(pi * u)), 0])
const rackColors = [0x373f37, 0x8d3932, 0xf1deaa, 0xc18545, 0x2b6772, 0x593524, 0x273e52]
// Screen-printed posters on the walls and behind real glass.
function travel(g, w, h) {
  const fill = (color, ...args) => {
    g.fillStyle = color
    g.fillRect(...args)
  }
  const poly = (color, ...p) => {
    g.beginPath()
    g.moveTo(...p[0])
    for (const v of p.slice(1)) g.lineTo(...v)
    g.closePath()
    g.fillStyle = color
    g.fill()
  }
  fill('#f9dfab', 0, 0, w, h)
  fill('#54859a', 19, 20, 474, 610)
  fill('#e59560', 19, 185, 474, 277)
  g.fillStyle = '#ffcd74'
  g.beginPath()
  g.arc(337, 236, 99, 0, pi * 2)
  g.fill()
  poly('#b26753', [19, 227], [88, 312], [229, 227], [364, 343], [493, 204], [493, 469], [19, 469])
  const r = dice(13)
  for (let x = 19; x < 476; x += 21) {
    const y = 310 + 85 * r()
    fill(r() > 0.5 ? '#faf1ce' : '#e2af7e', x, y, 19, 462 - y)
    poly('#a8442a', [x, y], [x + 6, y - 21], [x + 19, y])
    for (let j = y + 4; j < 450; j += 17) fill('#284b54', x + 4, j, 6, 11)
  }
  fill('#285361', 19, 455, 474, 120)
  for (let i = 0; i < 48; i++) fill('#80a5a1', 24 + r() * 390, 461 + r() * 99, r() * 52 + 4, 1 + r() * 4)
  fill('#f9e5b1', 76, 191, 78, 269)
  fill('#d5945b', 135, 191, 19, 272)
  fill('#24474f', 92, 202, 24, 64)
  fill('#faf6df', 65, 263, 101, 14)
  poly('#1a4351', [61, 191], [115, 91], [166, 191])
  poly('#17363d', [191, 517], [411, 517], [379, 538], [231, 538])
  poly('#ffeec0', [302, 327], [302, 503], [199, 502])
  poly('#dea46d', [310, 268], [313, 504], [405, 511])
  fill('#132e36', 19, 572, 474, 118)
  g.textAlign = 'center'
  g.fillStyle = '#ffe4af'
  g.font = 'bold 62px Georgia'
  g.fillText('FREEPORT', 256, 645, 443)
  g.fillStyle = '#224752'
  g.font = 'bold 21px Arial'
  g.fillText('A D R I A T I C O    /    45° 26′ N', 256, 733)
}
// Changing the prints along the gallery breaks up long sight lines. The
// ferry map is the shipping company's diagram rather than a street map.
function islands(g, n, h) {
  const r = dice(861)
  g.fillStyle = '#e7ce9d'
  g.fillRect(0, 0, n, h)
  g.fillStyle = '#3e7178'
  g.fillRect(22, 22, n - 44, h - 44)
  g.strokeStyle = '#f4e8c54a'
  g.lineWidth = 2
  for (let i = 1; i < 8; i++) {
    g.beginPath()
    g.moveTo(29, i * 90)
    g.lineTo(n - 29, i * 90)
    g.moveTo(i * 63, 31)
    g.lineTo(i * 63, h - 31)
    g.stroke()
  }
  g.textAlign = 'center'
  g.fillStyle = '#fff5ca'
  g.font = 'bold 36px Georgia'
  g.fillText('LINEA DELLE ISOLE', 256, 112, 412)
  g.font = 'bold 16px Arial'
  g.fillText('P O R T A    M A R E     /     F R E E P O R T', 256, 151)
  g.fillStyle = '#facc7e'
  g.beginPath()
  g.moveTo(26, 181)
  for (let i = 0; i <= 20; i++) g.lineTo(26 + i * 23, 214 + 67 * r())
  g.lineTo(486, 181)
  g.fill()
  const route = [
    [233, 263, 'PORTO'],
    [109, 424, 'SAVA'],
    [221, 572, 'LUNA'],
    [375, 514, 'VELA'],
  ]
  g.strokeStyle = '#ec984e'
  g.lineWidth = 7
  g.setLineDash([11, 9])
  g.beginPath()
  for (const [x, y] of route) g.lineTo(x, y)
  g.closePath()
  g.stroke()
  g.setLineDash([])
  for (const [x, y, name] of route) {
    g.fillStyle = '#f7cc83'
    g.beginPath()
    for (let i = 0; i < 24; i++) {
      const a = (pi * 2 * i) / 24
      g.lineTo(x + Math.sin(a) * (34 + 26 * r()), y + Math.cos(a) * (21 + 24 * r()))
    }
    g.closePath()
    g.fill()
    g.fillStyle = '#b1472e'
    g.beginPath()
    g.arc(x, y, 12, 0, 2 * pi)
    g.fill()
    g.fillStyle = '#fff2c4'
    g.font = 'bold 24px Arial'
    g.fillText(name, x, y + 70)
  }
  g.font = 'italic 24px Georgia'
  g.fillText('Navigazione Adriatica', 256, 708)
}
function lighthouse(g, n, h) {
  g.fillStyle = '#f4d5a0'
  g.fillRect(0, 0, n, h)
  g.fillStyle = '#c5673a'
  g.fillRect(19, 19, 474, 641)
  g.fillStyle = '#f2bc62'
  g.beginPath()
  g.arc(172, 292, 138, 0, pi * 2)
  g.fill()
  const poly = (color, ...p) => {
    g.fillStyle = color
    g.beginPath()
    for (const q of p) g.lineTo(...q)
    g.closePath()
    g.fill()
  }
  poly('#fff8c9', [60, 225], [273, 162], [273, 195])
  poly('#fff2c9', [265, 212], [337, 212], [381, 566], [229, 566])
  poly('#a3311c', [258, 282], [345, 282], [352, 339], [252, 339])
  poly('#a3311c', [244, 416], [364, 416], [371, 474], [237, 474])
  poly('#273842', [243, 163], [304, 101], [356, 163])
  g.fillStyle = '#24383f'
  g.fillRect(240, 207, 125, 22)
  g.fillRect(268, 163, 68, 51)
  g.fillStyle = '#ffef98'
  g.fillRect(275, 165, 36, 42)
  g.fillStyle = '#253749'
  g.fillRect(297, 242, 14, 28)
  g.fillRect(297, 363, 14, 28)
  g.fillRect(19, 510, 474, 151)
  poly('#101f24', [61, 584], [200, 530], [234, 489], [378, 515], [427, 446], [493, 419], [493, 649])
  const r = dice(12)
  for (let i = 0; i < 33; i++) {
    g.fillStyle = i % 2 ? '#95c4ba' : '#dbe5c5'
    g.fillRect(24 + 323 * r(), 531 + r() * 119, 42 + r() * 81, 2 + r() * 4)
  }
  g.textAlign = 'center'
  g.fillStyle = '#19393f'
  g.font = 'bold 49px Georgia'
  g.fillText('PUNTA VELA', 256, 728, 428)
}
const notices = {
  'PENSIONE SEI': ['Benvenuti', 'Camere • 06', 'Colazione', '07.30 – 10.30', 'Wi-Fi', 'Deposito bagagli'],
  'BAR CORALLO': ['Corallo', 'Espresso', 'Cappuccino', 'Limonata', 'Vino della casa', 'Gelato'],
  POSTA: ['Posta', 'Prioritaria', 'Pacchi', 'Cartoline', 'Filatelia', 'Spedizioni'],
  FORNO: ['Il forno', 'Focaccia', 'Pane ai semi', 'Cornetti', 'Grissini', 'Biscotti'],
  'RADIO MAREA': ['93.7 FM', 'Onda libera', 'Notizie', 'Voci dal porto', 'Interviste', 'Radio Marea'],
  MERCATO: ['Altabella', 'Limoni', 'Origano', 'Arance', 'Fichi', 'Olio di oliva'],
  OFFICINA: ['Officina', 'Cambio olio', 'Riparazioni', 'Ricambi', 'Gomme', 'Motori'],
  ARCHIVIO: ['Archivio', 'Documenti', 'Manoscritti', 'Microfilm', 'Sala lettura', 'Registro'],
  PESCHERIA: ['Pescato', 'Orate', 'Triglie', 'Calamari', 'Cozze', 'Gamberi'],
}
function board(g, n, h, name) {
  g.fillStyle = '#271914'
  g.fillRect(0, 0, n, h)
  g.fillStyle = '#182d2c'
  g.fillRect(11, 11, n - 22, h - 22)
  g.strokeStyle = '#dfbb72'
  g.lineWidth = 4
  g.strokeRect(28, 28, n - 56, h - 56)
  g.textAlign = 'center'
  for (const [i, text] of notices[name].entries()) {
    g.fillStyle = i ? '#fce9c7' : '#f6c782'
    g.font = i ? 'italic 44px Georgia' : 'bold 67px Georgia'
    g.fillText(text, n / 2, i === 0 ? 154 : 189 + i * 77, n - 86)
  }
  g.fillStyle = '#ece2b2'
  g.fillRect(86, 184, n - 172, 3)
  g.fillRect(86, 643, n - 172, 3)
  g.font = 'bold 23px Arial'
  g.fillText('F  R  E  E  P  O  R  T', n / 2, 694)
}
function carpet(g, n) {
  g.fillStyle = '#973820'
  g.fillRect(0, 0, n, n)
  const colors = ['#d9a260', '#293f42', '#ecd5ad', '#942a18', '#305954']
  for (let i = 0; i < 6; i++) {
    const v = 6 + i * 8
    g.strokeStyle = colors[i % 5]
    g.lineWidth = 10
    g.strokeRect(v, v, n - 2 * v, n - 2 * v)
  }
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const x = 256 + i * 44,
        y = 256 + j * 44
      for (let r = 0; r < 3; r++) {
        g.fillStyle = colors[(i + j + 12 + r) % 5]
        const l = 23 - r * 7
        g.beginPath()
        g.moveTo(x - l, y)
        g.lineTo(x, y - l)
        g.lineTo(x + l, y)
        g.lineTo(x, y + l)
        g.closePath()
        g.fill()
      }
    }
  for (let j = 0; j < n; j++) {
    g.fillStyle = j % 2 ? '#f0c78719' : '#45271325'
    g.fillRect(j, 0, 1, n)
    g.fillRect(0, j, n, 1)
  }
}
export function shopMaterials(mats) {
  function woven(w, h, draw) {
    return new T.MeshStandardMaterial({ map: canvasMap(w, h, draw), roughness: 0.78, vertexColors: true })
  }
  mats.poster = woven(512, 768, travel)
  mats.isles = woven(512, 768, islands)
  mats.lightPrint = woven(512, 768, lighthouse)
  for (const name of Object.keys(notices))
    mats['notice' + name] = woven(288, 432, (c) => {
      c.scale(0.5625, 0.5625)
      board(c, 512, 768, name)
    })
  mats.carpet = woven(512, 512, carpet)
  mats.tiles = woven(256, 256, (c, n) => {
    c.fillStyle = '#ffe5cd'
    c.fillRect(0, 0, n, n)
    c.translate(128, 128)
    for (let i = 0; i < 4; i++) {
      c.rotate(pi / 2)
      c.fillStyle = '#2f5966'
      c.beginPath()
      c.moveTo(0, -121)
      c.lineTo(-49, -70)
      c.lineTo(0, -18)
      c.lineTo(48, -70)
      c.fill()
      c.fillStyle = '#c67b4c'
      c.beginPath()
      c.arc(0, -70, 16, 0, 2 * pi)
      c.fill()
      c.beginPath()
      c.arc(106, -106, 41, 0, 2 * pi)
      c.fill()
    }
    c.strokeStyle = '#685142'
    c.lineWidth = 7
    c.strokeRect(-124, -124, 248, 248)
  })
  mats.tiles.map.wrapS = mats.tiles.map.wrapT = T.RepeatWrapping
  // Low-opacity cool glints over the visible room, without opaque blue blanks.
  mats.shopGlass = new T.MeshBasicMaterial({
    color: 0x7dbad8,
    opacity: 0.15,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    map: canvasMap(256, 256, (g, n) => {
      const a = g.createLinearGradient(0, 30, 256, 125)
      for (const i of [0, 0.28, 0.52, 0.57, 0.6, 0.92, 1])
        a.addColorStop(i, i === 0.52 || i === 0.6 ? '#fdffff' : '#387291')
      g.fillStyle = a
      g.fillRect(0, 0, n, n)
    }),
  })
}
function lamp(m, x, y, z, col) {
  m.cyl(x, (3.6 + y) / 2, z, 0.027, 3.6 - y, 0.027, iron)
  m.cyl(x, 3.544, z, 0.226, 0.09, 0.226, gold)
  m.draw(shade, x, y, z, col)
  m.cyl(x, y - 0.007, z, 0.4, 0.031, 0.4, gold)
  m.add('bud', x, y - 0.04, z, 0.277, 0.179, 0.277, 0xffdb86, 'glow')
}
function kentia(m, x, y, z, k = 1) {
  m.add(pot, x, y, z, k, k, k, 0xad5c39)
  m.cyl(x, y + 0.37 * k, z, 0.419 * k, 0.061, 0.419 * k, 0x342d21)
  for (let i = 0; i < 8; i++) {
    const a = i * 2.399,
      dx = Math.cos(a) * k,
      dz = Math.sin(a) * k
    const v = (i % 3) * 0.16
    m.rod([x, y + 0.353 * k, z], [x + dx * 0.191, y + (0.96 + v) * k, z + dz * 0.191], 0.022 * k, 0x3b5426)
    m.add(
      'leaf',
      x + 0.264 * dx,
      y + (0.913 + v) * k,
      z + 0.264 * dz,
      0.27 * k,
      0.721 * k,
      0.152 * k,
      i % 2 ? 0x376a31 : 0x70903d,
      'paint',
      0.72,
      pi / 2 - a,
      0.04,
    )
  }
}
function framed(m, x, y, z, angle = 0, width = 1.08, art = 'poster') {
  m.box(x, y, z, width + 0.137, width * 1.5 + 0.137, 0.086, wood, 'paint', 0, angle)
  const offset = 0.05
  m.add(
    'pane',
    x + Math.sin(angle) * offset,
    y,
    z + Math.cos(angle) * offset,
    width,
    width * 1.5,
    1,
    china,
    art,
    0,
    angle,
  )
}
function wine(m, x, y, z, i) {
  m.draw(bottle, x, y, z, [0x254330, 0x835037, 0x254f59, 0x461f21][i % 4])
  m.cyl(x, y + 0.131, z, 0.125, 0.107, 0.125, i % 3 ? cream : gold)
  m.cyl(x, y + 0.324, z, 0.067, 0.05, 0.067, i % 2 ? 0xad3a22 : gold)
}
function ledger(m, x, y, z, c) {
  m.box(x, y + 0.042, z, 0.41, 0.084, 0.33, c)
  m.box(x, y + 0.054, z + 0.009, 0.399, 0.052, 0.336, cream)
  m.box(x - 0.137, y + 0.089, z, 0.019, 0.018, 0.285, iron, 'paint', 0, 0.33)
  m.box(x + 0.042, y + 0.085, z + 0.011, 0.14, 0.009, 0.086, gold)
}
function radio(m, x, y, z, i) {
  const c = i % 2 ? 0x885035 : 0x5b3021
  m.box(x, y + 0.224, z, 0.797, 0.448, 0.365, c)
  m.box(x, y + 0.23, z + 0.184, 0.728, 0.349, 0.031, 0x322d26)
  m.box(x + 0.149, y + 0.29, z + 0.201, 0.34, 0.134, 0.013, i % 3 === 0 ? 0xffc472 : 0x91a79a, 'glow')
  m.box(x + 0.068, y + 0.29, z + 0.212, 0.013, 0.116, 0.01, 0x962e1d)
  for (let h of [0, 1])
    m.cyl(x + 0.059 + h * 0.192, y + 0.13, z + 0.212, 0.078, 0.04, 0.078, cream, 'paint', pi / 2)
  for (let h = 0; h < 5; h++)
    m.box(x - 0.295 + h * 0.052, y + 0.227, z + 0.207, 0.022, 0.287, 0.025, 0xb5784b)
}
function counter(m, b, mats, a, brand, accent) {
  const { shop, d, w } = a
  const z = -3.04,
    back = -d / 2 + 0.43
  m.box(0, 0.57, z, 5.69, 0.978, 1.32, brand)
  m.box(0, 1.078, z, 5.96, 0.118, 1.451, cream)
  m.box(0, 1.012, z, 5.93, 0.044, 1.437, gold)
  m.box(0, 0.16, z, 5.81, 0.16, 1.357, wood)
  for (let i = -3; i <= 3; i++) {
    m.box(i * 0.787, 0.622, z + 0.67, 0.721, 0.607, 0.066, wood)
    m.box(i * 0.787, 0.622, z + 0.702, 0.647, 0.533, 0.061, accent)
    m.box(i * 0.787, 0.622, z + 0.735, 0.588, 0.471, 0.026, brand)
  }
  m.box(0, 2.388, back, 5.3, 1.045, 0.145, wood)
  m.add('pane', 0, 2.394, back + 0.079, 5.19, 0.91, 1, china, sign(mats, shop, '#' + brand.toString(16)))
  m.box(0, 2.922, back + 0.034, 5.52, 0.071, 0.181, gold)
  m.box(0, 1.86, back + 0.034, 5.52, 0.072, 0.188, gold)
  for (let i of [-1, 1]) {
    framed(m, i * 3.816, 2.015, back + 0.031, 0, 1.292, i < 0 ? 'lightPrint' : 'isles')
    kentia(m, i * (w / 2 - 1.82), 0.089, back + 0.875, 1.59)
    lamp(m, i * 2.188, 2.7, z, accent)
  }
  const floor = (x, z, w, d, mat) => m.add('pane', x, 0.093, z, w, d, 1, china, mat, -pi / 2)
  if (['PENSIONE SEI', 'ARCHIVIO', 'RADIO MAREA'].includes(shop)) floor(0, 0.018, 5.61, 4.23, 'carpet')
  if (shop === 'PENSIONE SEI') {
    // Letter pigeonholes and fob hooks, different keys out with the guests.
    m.box(0, 1.103, back + 0.154, 4.533, 1.33, 0.315, wood)
    for (let row = 0; row < 3; row++) {
      m.box(0, 0.517 + row * 0.405, back + 0.281, 4.669, 0.061, 0.174, chestnut)
      for (let j = -4; j <= 4; j++) {
        let x = j * 0.48,
          y = 0.754 + row * 0.404
        m.box(x, y, back + 0.312, 0.411, 0.305, 0.036, 0x3f271a)
        if ((j + row * 3) % 3 !== 1) {
          m.cyl(x, y + 0.07, back + 0.352, 0.067, 0.042, 0.067, gold, 'paint', pi / 2)
          m.box(x, y - 0.011, back + 0.386, 0.043, 0.161, 0.037, gold)
          m.box(x + 0.012, y - 0.079, back + 0.387, 0.078, 0.034, 0.037, gold)
        }
      }
    }
    // Brass desk bell, open register, binding and fountain pen.
    m.cyl(1.066, 1.167, z + 0.327, 0.273, 0.057, 0.273, wood)
    m.add('ball', 1.066, 1.202, z + 0.327, 0.221, 0.154, 0.221, gold)
    m.cyl(1.066, 1.284, z + 0.327, 0.054, 0.048, 0.054, iron)
    ledger(m, -0.932, 1.137, z + 0.219, 0x692c23)
    for (let s of [-1, 1]) {
      m.box(s * 0.194, 1.183, z + 0.327, 0.388, 0.068, 0.475, 0xead1a1, 'paint', 0, 0, 0.049 * s)
      for (let i = 0; i < 6; i++)
        m.box(s * 0.193, 1.22, z + 0.198 + i * 0.054, 0.321, 0.009, 0.008, 0xa78d69, 'paint', 0, 0, 0.049 * s)
    }
    m.box(1.832, 1.32, z - 0.293, 0.064, 0.371, 0.074, gold)
    m.add('pane', 1.834, 1.496, z - 0.247, 1.262, 0.24, 1, china, sign(mats, 'RECEPTION'))
    // Guest alcove with a quilt, slatted bed, reading lamp and bedside table.
    const x = -4.77
    m.box(x, 0.394, 2.42, 2.141, 0.58, 3.438, wood)
    m.draw(fillet(2.099, 0.316, 3.41, 0.128), x, 0.765, 2.425, china)
    m.box(x, 0.808, 0.664, 2.188, 1.459, 0.114, chestnut)
    m.box(x, 0.849, 0.734, 1.953, 1.044, 0.048, wood)
    for (let s of [-1, 1])
      m.draw(fillet(0.893, 0.268, 0.586, 0.104), x + s * 0.47, 1.007, 1.173, cream, 'paint', 0.141)
    m.draw(fillet(2.156, 0.271, 2.598, 0.11), x, 0.914, 2.917, brand)
    m.box(x, 1.049, 1.862, 2.164, 0.077, 0.406, cream)
    for (let j = 0; j < 4; j++) m.box(x, 1.055, 3.467 + 0.114 * j, 2.166, 0.036, 0.054, j % 2 ? cream : gold)
    m.box(-6.34, 0.477, 1.076, 0.826, 0.821, 0.811, chestnut)
    m.cyl(-6.34, 1.071, 1.076, 0.043, 0.388, 0.043, gold)
    m.add('cone', -6.34, 1.414, 1.076, 0.51, 0.479, 0.51, 0xffd896, 'glow')
    m.box(4.663, 0.431, 2.257, 2.984, 0.693, 1.424, wood)
    m.draw(fillet(2.94, 0.268, 1.39, 0.122), 4.663, 0.841, 2.247, accent)
    m.draw(fillet(2.997, 0.965, 0.341, 0.131), 4.665, 1.092, 2.845, accent, 'paint', 0.119)
    for (let s of [-1, 1]) {
      m.draw(fillet(0.31, 0.544, 1.24, 0.122), 4.666 + s * 1.4, 0.982, 2.144, accent)
      m.draw(
        fillet(0.638, 0.611, 0.295, 0.12),
        4.666 + s * 0.851,
        1.235,
        2.483,
        cream,
        'paint',
        0.183,
        0,
        -s * 0.175,
      )
    }
    return
  }
  if (shop === 'BAR CORALLO') {
    // Twin-group espresso machine, grinders, saucers and porcelain.
    m.draw(fillet(1.486, 0.689, 0.748, 0.108), -1.494, 1.545, z - 0.005, 0x972c22)
    m.box(-1.49, 1.535, z + 0.354, 1.3, 0.5, 0.108, iron)
    m.box(-1.49, 1.798, z + 0.376, 1.32, 0.135, 0.167, 0xc3c5ba)
    for (let j = 0; j < 2; j++) {
      const x = -1.816 + j * 0.65
      m.cyl(x, 1.659, z + 0.46, 0.18, 0.161, 0.175, cream)
      m.box(x + 0.133, 1.589, z + 0.484, 0.291, 0.047, 0.057, iron)
      m.cyl(x, 1.275, z + 0.467, 0.247, 0.25, 0.247, china)
      m.cyl(x, 1.403, z + 0.468, 0.217, 0.01, 0.217, wood)
      m.draw(rim(0.061, 0.018, 9, 4), x + 0.125, 1.275, z + 0.473, china)
    }
    for (let j = 0; j < 7; j++) wine(m, 0.53 + j * 0.29, 1.138, z - 0.002, j)
  } else if (shop === 'RADIO MAREA') {
    radio(m, -1.78, 1.14, z + 0.237, 0)
    m.box(0.81, 1.195, z + 0.07, 1.86, 0.146, 0.924, 0x282c33, 'paint', 0.105)
    for (let j = 0; j < 14; j++) {
      const x = 0.026 + j * 0.119
      m.box(x, 1.304, z + 0.072, 0.022, 0.031, 0.591, 0x111923, 'paint', 0.105)
      m.box(x, 1.337, z + 0.027 + 0.231 * Math.sin(j * 1.7), 0.081, 0.09, 0.13, j % 4 ? cream : 0xd63923)
    }
    m.cyl(-0.64, 1.599, z - 0.085, 0.043, 0.932, 0.043, iron)
    m.add('bud', -0.64, 2.04, z - 0.06, 0.21, 0.354, 0.192, 0x272727)
    m.box(-0.64, 1.885, z - 0.04, 0.277, 0.11, 0.212, 0xab3525)
    m.box(-0.64, 1.988, z + 0.069, 0.15, 0.026, 0.017, cream)
    m.add('pane', 0.11, 3.169, back + 0.158, 1.621, 0.297, 1, china, sign(mats, 'ON AIR', '#a52d1b'))
  } else if (shop === 'FORNO' || shop === 'PESCHERIA' || shop === 'MERCATO') {
    const seafood = shop === 'PESCHERIA',
      fruit = shop === 'MERCATO'
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.073
      m.box(x, 1.178, z + 0.013, 1.034, 0.085, 1.125, seafood ? china : wood)
      for (let s of [-1, 1]) {
        m.box(x + s * 0.489, 1.285, z + 0.017, 0.058, 0.19, 1.147, seafood ? teal : chestnut)
        m.box(x, 1.285, z + s * 0.534, 0.962, 0.15, 0.058, seafood ? teal : chestnut)
      }
      for (let i = 0; i < 4; i++) {
        const u = x - 0.339 + i * 0.226
        if (seafood) {
          m.add('bud', u, 1.342, z - 0.069, 0.174, 0.189, 0.664, i % 2 ? 0x75a3ad : 0xbab7a4)
          m.add('leaf', u, 1.369, z + 0.271, 0.181, 0.106, 0.179, teal)
          m.add('leaf', u, 1.397, z - 0.283, 0.042, 0.05, 0.042, iron)
        } else if (fruit) {
          for (let q = -1; q <= 1; q++)
            m.add(
              'leaf',
              u,
              1.364 + 0.03 * Math.sin(i),
              z + q * 0.298,
              0.242,
              0.259,
              0.244,
              [0x95ac4b, 0xc14228, 0xf09531, 0xd8ad43, 0x853f52][j + 2],
            )
        } else {
          m.add('bud', u, 1.338, z, 0.215, 0.218, 0.88, j % 2 ? 0xc1752c : 0xe2a850)
          for (let k = 0; k < 3; k++)
            m.box(u, 1.447, z + (k - 1) * 0.144, 0.133, 0.023, 0.031, 0xffd593, 'paint', 0, 0.28)
        }
      }
      m.box(x, 1.301, z + 0.58, 0.304, 0.106, 0.026, cream)
    }
    if (!fruit) {
      for (let i of [-1, 1]) m.box(i * 2.637, 1.589, z + 0.638, 0.058, 0.976, 0.059, gold)
      m.add('pane', 0, 1.608, z + 0.632, 5.266, 0.932, 1, china, 'shopGlass')
      m.box(0, 2.056, z + 0.639, 5.326, 0.059, 0.077, gold)
    }
  } else if (shop === 'OFFICINA') {
    for (let j = 0; j < 3; j++) m.cyl(-1.99, 1.27 + j * 0.229, z, 0.932, 0.208, 0.932, 0x202327)
    m.cyl(-1.99, 1.853, z, 0.621, 0.018, 0.621, iron)
    m.draw(rim(0.267, 0.031, 14, 4), -1.99, 1.877, z, cream, 'paint', pi / 2)
    m.box(0.98, 1.468, z, 1.48, 0.642, 0.59, 0xa42f24)
    for (let j = 0; j < 3; j++) m.box(0.98, 1.288 + j * 0.184, z + 0.307, 1.313, 0.063, 0.04, 0xddd6c8)
    m.box(0.98, 1.852, z, 1.59, 0.115, 0.617, 0x651e19)
    m.box(0.98, 1.953, z, 0.433, 0.124, 0.093, iron)
  } else {
    for (let j = 0; j < 5; j++) ledger(m, 1.756, 1.137 + j * 0.094, z + 0.236, rackColors[j])
    ledger(m, 0.408, 1.137, z + 0.198, 0x4a211b)
    m.box(-1.629, 1.265, z, 1.192, 0.238, 0.64, iron)
    m.box(-1.629, 1.501, z - 0.211, 1.194, 0.266, 0.214, 0x3b433f)
    m.box(-1.629, 1.766, z - 0.215, 0.818, 0.461, 0.033, cream, 'paint', -0.31)
    for (let i = 0; i < 8; i++) m.box(-2.049 + 0.115 * i, 1.39, z + 0.124, 0.068, 0.025, 0.234, 0xdfc79f)
  }
}
// Stock arranged in bays along the walls, leaving the centre clear.
function shelving(b, a, s, brand, accent) {
  const { x, z, b: y, d, w, shop, seed } = a
  const r = dice(seed * 391 + s)
  const m = at(b, x + s * (w * 0.5 - 0.48), y, z, -s * pi * 0.5)
  const l = d - 2.97
  m.box(0, 0.578, 0.31, l, 1.04, 0.66, brand)
  m.box(0, 1.065, 0.34, l + 0.081, 0.118, 0.744, chestnut)
  m.box(0, 0.168, 0.342, l, 0.13, 0.7, wood)
  for (let j = 0; j < 6; j++) {
    const u = l * ((j + 0.5) / 6 - 0.5)
    m.box(u, 0.594, 0.65, l / 6 - 0.078, 0.666, 0.086, accent)
    m.box(u, 0.594, 0.7, l / 6 - 0.149, 0.55, 0.042, brand)
    m.box(u, 0.812, 0.738, 0.243, 0.046, 0.083, gold)
  }
  if (shop === 'PENSIONE SEI') {
    for (let i = -1; i <= 1; i++)
      framed(m, (i * l) / 3, 2.258, 0.068, 0, 1.163, ['isles', 'poster', 'lightPrint'][i * s + 1])
    kentia(m, -l * 0.33, 1.124, 0.363, 0.68)
    for (let j = 0; j < 3; j++) ledger(m, l * 0.292, 1.13 + 0.096 * j, 0.319, rackColors[j + 1])
    return
  }
  const library = shop === 'ARCHIVIO',
    post = shop === 'POSTA'
  for (let i = -2; i <= 2; i++) m.box((i * l) / 4, 2.109, 0.226, 0.087, 2.096, 0.489, wood)
  for (let j = 0; j < 3; j++) {
    const floor = 1.132 + 0.648 * j
    m.box(0, floor + 0.598, 0.277, l + 0.131, 0.076, 0.599, wood)
    if (shop === 'OFFICINA') {
      for (let i = -3; i <= 3; i++) {
        let u = i * l * 0.126
        m.box(u, floor + 0.241, 0.277, 1.049, 0.48, 0.466, i % 2 ? accent : iron)
        m.box(u, floor + 0.249, 0.522, 0.391, 0.14, 0.016, cream)
        m.box(u, floor + 0.482, 0.267, 0.726, 0.066, 0.378, 0x393635)
      }
    } else if (shop === 'RADIO MAREA') {
      for (let i = -3; i <= 3; i++) if ((i + j) % 4 !== 0) radio(m, i * l * 0.128, floor, 0.288, i + 4 + j)
    } else if (shop === 'BAR CORALLO') {
      for (let i = -7; i <= 7; i++) wine(m, i * l * 0.062, floor, 0.288, i + 8 + j)
    } else if (library || post) {
      const n = library ? 49 : 13
      for (let i = 0; i < n; i++) {
        const u = l * ((i + 0.5) / n - 0.5),
          h = 0.318 + r() * 0.206
        m.box(
          u,
          floor + h / 2,
          0.248,
          (l / n) * 0.91,
          h,
          0.399,
          library ? rackColors[Math.floor(7 * r())] : i % 3 ? 0xb07848 : 0xd8ac76,
        )
        m.box(
          u,
          floor + 0.211,
          0.455,
          library ? (l / n) * 0.707 : 0.241,
          library ? 0.041 : 0.126,
          0.023,
          cream,
        )
        if (post) m.box(u + 0.247, floor + h / 2, 0.248, 0.055, h + 0.012, 0.425, 0x682818)
      }
    } else {
      for (let k = -2; k <= 2; k++) {
        const u = k * l * 0.193
        m.box(u, floor + 0.086, 0.261, 1.591, 0.16, 0.469, shop === 'PESCHERIA' ? teal : chestnut)
        for (let i = -2; i <= 2; i++)
          m.add(
            shop === 'FORNO' ? 'bud' : 'leaf',
            u + i * 0.284,
            floor + 0.264,
            0.258,
            0.236,
            shop === 'FORNO' ? 0.536 : 0.281,
            0.234,
            shop === 'FORNO'
              ? 0xd38537
              : shop === 'PESCHERIA'
                ? 0x94afaf
                : [0x85a13a, 0xd74921, 0xd89f2c, 0x643454, 0x9dab37][k + 2],
            'paint',
            0.296,
            0,
            0.094,
          )
      }
    }
  }
}
function vitrine(b, a, s, brand, accent) {
  const { x, z, b: y, w, d, shop } = a
  const v = w / 2 - 1.6,
    span = v - 1.048
  const j = s * (v * 0.5 + 1.6)
  const m = at(b, x + j, y, z + d / 2)
  m.box(0, 0.324, -0.191, v, 0.648, 0.416, brand)
  m.box(0, 3.28, -0.191, v, 0.689, 0.416, brand)
  m.box(0, 0.592, 0.011, v, 0.117, 0.34, cream)
  m.box(0, 0.197, 0.018, v, 0.169, 0.224, wood)
  m.box(0, 2.462, 0.045, span, 0.091, 0.159, gold)
  m.add('pane', 0, 1.759, -0.016, span, 2.35, 1, china, 'shopGlass')
  for (const side of [-1, 1]) {
    m.box(side * (v * 0.5 - 0.242), 1.814, -0.204, 0.499, 3.621, 0.447, brand)
    m.box(side * (v * 0.5 - 0.242), 1.739, 0.004, 0.278, 2.959, 0.113, accent)
    m.box(side * (v * 0.5 - 0.468), 1.814, 0.016, 0.168, 2.613, 0.177, wood)
    m.box(side * (v * 0.5 - 0.25), 0.297, 0.068, 0.554, 0.611, 0.262, cream)
  }
  const n = Math.max(3, Math.round(span / 1.61))
  for (let i = 1; i < n; i++) m.box(span * (i / n - 0.5), 1.758, -0.002, 0.094, 2.412, 0.196, wood)
  // Shallow display cabinets immediately behind the mullions.
  b.near = true
  m.box(0, 0.417, -0.571, span, 0.676, 0.812, brand)
  m.box(0, 0.776, -0.561, span + 0.191, 0.104, 0.881, wood)
  for (let i = 0; i < n; i++) {
    const u = span * ((i + 0.5) / n - 0.5)
    if (i === 1) framed(m, u, 1.57, -0.434, 0, 0.843, s === 1 ? 'notice' + shop : 'poster')
    else if (shop === 'RADIO MAREA') radio(m, u, 0.838, -0.518, i)
    else if (shop === 'BAR CORALLO') {
      for (let k = -1; k <= 1; k++) wine(m, u + k * 0.217, 0.839, -0.426, i + k + 2)
    } else if (shop === 'FORNO') {
      m.box(u, 0.946, -0.471, 0.982, 0.213, 0.5, chestnut)
      for (let k = -2; k <= 2; k++)
        m.add(
          'bud',
          u + k * 0.186,
          1.104,
          -0.525,
          0.171,
          0.759,
          0.169,
          0xe5a442,
          'paint',
          -0.314,
          0,
          -k * 0.061,
        )
    } else if (shop === 'OFFICINA') {
      m.draw(rim(0.342, 0.121, 13, 6), u, 1.294, -0.519, 0x242629)
      m.cyl(u, 1.294, -0.507, 0.488, 0.205, 0.488, 0x999a90, 'paint', pi / 2)
      m.cyl(u, 1.294, -0.384, 0.248, 0.043, 0.248, iron, 'paint', pi / 2)
    } else if (shop === 'ARCHIVIO' || shop === 'POSTA') {
      for (let k = 0; k < 4; k++) ledger(m, u, 0.837 + k * 0.092, -0.542, rackColors[(i + k) % 7])
    } else kentia(m, u, 0.837, -0.576, 0.936)
  }
  b.near = false
}
export function storefront(b, mats, a, col, material) {
  const { x, z, w, d, b: y, h, shop } = a
  const [brand, accent, subtitle, unit] = settings[shop]
  const m = at(b, x, y, z)
  const outside = at(b, x, y, z + d / 2)
  m.box(0, 3.6 + (h - 3.6) / 2, 0, w, h - 3.6, d, col, material)
  m.box(0, 1.8, -d / 2 + 0.2, w, 3.6, 0.4, cream, 'brick')
  m.box(0, 0.045, 0, w, 0.071, d, 0xebcc9d, 'pavement', 0, 0, 0, 2.146)
  for (let s of [-1, 1]) {
    m.box(s * (w * 0.5 - 0.2), 1.8, 0, 0.4, 3.6, d, cream, 'render')
    vitrine(b, a, s, brand, accent)
  }
  // Signboard is set above the canopy on metal stays. The entrance is open.
  outside.box(0, 3.375, -0.159, 3.212, 0.45, 0.344, brand)
  outside.box(0, 3.013, 0.013, 3.226, 0.179, 0.278, wood)
  outside.box(0, 3.635, 1.766, 6.39, 1.064, 0.167, wood)
  outside.box(0, 4.182, 1.766, 6.49, 0.072, 0.252, gold)
  for (let side of [-1, 1]) outside.rod([side * 2.796, 3.646, 0.14], [side * 2.796, 4.091, 1.71], 0.056, iron)
  outside.add('pane', 0, 3.642, 1.861, 6.18, 0.924, 1, china, sign(mats, shop, '#' + brand.toString(16)))
  outside.add('pane', 0, 2.828, 0.043, 2.896, 0.369, 1, china, sign(mats, subtitle, '#' + brand.toString(16)))
  outside.box(1.841, 1.957, 0.147, 0.28, 0.471, 0.102, cream)
  outside.add('pane', 1.841, 1.957, 0.205, 0.269, 0.201, 1, china, sign(mats, unit))
  for (let k = 0; k < 24; k++) {
    const u = w * ((k + 0.5) / 24 - 0.5),
      c = k % 2 ? cream : brand
    outside.box(u, 3.428, 0.806, w / 24 + 0.002, 0.069, 1.899, c, 'paint', 0.326)
    outside.add(valance, u, 3.126, 1.714, w / 24, 1, 1, c, 'canvas')
  }
  outside.box(0, 3.107, 1.668, w, 0.046, 0.066, accent)
  for (let s of [-1, 1]) {
    let u = s * (w / 2 - 0.251)
    outside.rod([u, 2.425, 0.056], [u, 3.076, 1.621], 0.071, iron)
    outside.rod([u, 3.637, 0.068], [u, 3.076, 1.659], 0.076, iron)
    outside.box(s * 0.761, 0.09, 0.012, 1.454, 0.103, 0.378, cream)
  }
  b.near = true
  m.box(0, 3.578, 0, w - 0.69, 0.091, d - 0.682, 0xffecd4, 'render', 0, 0, 0, 2)
  for (let j = -2; j <= 2; j++) m.box(0, 3.459, j * d * 0.191, w - 0.794, 0.159, 0.169, wood)
  for (let s of [-1, 1]) {
    m.box(s * (w * 0.5 - 0.436), 1.779, 0, 0.129, 1.292, d - 0.789, cream, 'tiles', 0, 0, 0, 0.489)
    m.box(s * (w * 0.5 - 0.43), 2.437, 0, 0.181, 0.072, d - 0.788, chestnut)
    shelving(b, a, s, brand, accent)
    lamp(m, s * 2.645, 2.817, 0.237, brand)
    lamp(m, s * (w * 0.269), 2.747, d * 0.354, accent)
  }
  counter(m, b, mats, a, brand, accent)
  b.near = false
}
