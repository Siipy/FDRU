// Chart paper, coastal soundings and land use. North is -Z. Coordinates stay
// in world metres all the way to the projection, including the bridge decks.
import {
  cableStops,
  terraces,
  lands,
  roads,
  houses,
  trees,
  islands,
  ramps,
  parks,
  bridges,
  pi,
} from './layout.js'
const shore = lands.filter((l) => !bridges.some((b) => b.x === l.x && b.z === l.z))
export function baseMap(c, p) {
  const { x, y, w, h, k, big, zoom } = p
  const box = (r, f, pad = 0, dz = 0) => {
    const u = x(r.x - r.w * 0.5) - pad * k,
      v = y(r.z - r.d * 0.5) - pad * k + dz
    const a = (r.w + pad * 2) * k + 0.26,
      b = (r.d + pad * 2) * k + 0.26
    if (u + a < 0 || v + b < 0 || u > w || v > h) return
    c.fillStyle = f
    c.fillRect(u, v, a, b)
  }
  const disc = (o, r, f) => {
    const u = x(o.x),
      v = y(o.z)
    if (u + r < 0 || v + r < 0 || u > w + r || v > h + r) return
    c.beginPath()
    c.arc(u, v, r, 0, 2 * pi)
    c.fillStyle = f
    c.fill()
  }
  const level = (pad, color) => {
    c.fillStyle = color
    for (const l of shore) {
      const u = x(l.x - l.w * 0.5) - pad * k,
        v = y(l.z - l.d * 0.5) - pad * k,
        a = (l.w + 2 * pad) * k,
        b = (l.d + 2 * pad) * k
      if (u + a < 0 || v + b < 0 || u > w || v > h) continue
      c.beginPath()
      if (c.roundRect) c.roundRect(u, v, a, b, pad * k)
      else c.rect(u, v, a, b)
      c.fill()
    }
    for (const o of islands) disc(o, (o.r + pad) * k, color)
  }
  const sea = c.createLinearGradient(0, 0, 0, h)
  sea.addColorStop(0, '#16445a')
  sea.addColorStop(1, '#0c3042')
  c.fillStyle = sea
  c.fillRect(0, 0, w, h)
  if (big) {
    level(41, '#195068')
    level(39.9, '#174b60')
    level(24, '#1c596c')
    level(23, '#1a5266')
  }
  level(10, '#23647a')
  level(4, '#28778a')
  level(0.81, '#8eb6ab')
  c.lineWidth = big ? 1.6 : 1.22
  c.strokeStyle = big ? '#9ce3ec22' : '#abdae919'
  c.beginPath()
  const stride = big && zoom < 1.38 ? 50 : 20
  for (let v = -600; v <= 600; v += stride) {
    c.moveTo(x(v), 0)
    c.lineTo(x(v), h)
    c.moveTo(0, y(v))
    c.lineTo(w, y(v))
  }
  c.stroke()
  for (const l of lands) {
    const garden = l.z < -160
    box(l, garden ? '#61826c' : l.x > 90 ? '#827970' : '#738889')
  }
  if (y(-172) > 0 && y(-242) < h) {
    for (let a of shore) {
      if (a.z - a.d * 0.5 > -242) continue
      for (let n = 0; n < 7; n++) {
        box({ x: a.x, z: -177 - n * 10, w: a.w, d: 10 }, 'rgba(91,141,84,' + (0.35 + n * 0.074) + ')')
      }
    }
  }
  for (const o of islands) {
    disc(o, o.r * k, '#b0a57f')
    disc(o, (o.r - 2) * k, '#629076')
    if (o.id === 'fort') {
      box({ ...o, w: 35, d: 31 }, '#a7a182')
      box({ ...o, w: 29, d: 25 }, '#6a7966')
      for (let s of [-1, 1])
        for (let t of [-1, 1]) disc({ x: o.x + s * 17, z: o.z + t * 15 }, 4.2 * k, '#cdc29a')
    }
  }
  for (const o of parks) disc(o, o.r * k, '#5b906b')
  if (!big || zoom > 1.34) {
    for (const t of trees) disc(t, Math.max(1.2, k * 0.85), '#477354')
  }
  for (const r of roads) box(r, '#314b53', 0.983)
  for (const r of roads) box(r, '#d8d6bd')
  for (const b of bridges) {
    const cap = b.vertical ? { w: 1.1, d: b.d } : { d: 1.1, w: b.w }
    for (const s of [-1, 1])
      box({ x: b.x + (b.vertical ? s * 5.8 : 0), z: b.z + (b.vertical ? 0 : s * 5.8), ...cap }, '#faefd3')
  }
  if (!big || zoom > 1.5) {
    c.setLineDash([2.91 * k, 3.73 * k])
    c.lineWidth = 0.266 * k
    c.strokeStyle = '#938b78'
    c.beginPath()
    for (const r of roads) {
      const dx = r.w > r.d ? r.w * 0.5 : 0,
        dz = dx === 0 ? r.d * 0.5 : 0
      c.moveTo(x(r.x - dx), y(r.z - dz))
      c.lineTo(x(r.x + dx), y(r.z + dz))
    }
    c.stroke()
    c.setLineDash([])
  }
  for (const r of houses) {
    box(r, '#233c43a8', 0.56, Math.min(k * 1.77, 4.61))
    box(r, r.shop ? '#f3b360' : r.type === 'deck' ? '#a1a8a1' : '#3c5258')
    if (!big || zoom > 1.61) box(r, r.shop ? '#ac7549' : '#53676a', -0.96)
  }
  if (y(-134) > 0 && y(-256) < h) {
    if (!big || zoom > 1.46) for (const bed of terraces) box({ ...bed, d: 1.14 }, '#396443')
    for (const a of cableStops) box({ ...a, w: 10.9, d: 7.3 }, '#224656')
    c.setLineDash([3.4 * k, 1.5 * k])
    c.lineWidth = Math.max(1.5, 0.55 * k)
    c.strokeStyle = '#baeeff'
    c.beginPath()
    for (const u of [1.36, 6.64]) {
      c.moveTo(x(u), y(-141))
      c.lineTo(x(u), y(-249))
    }
    c.stroke()
    c.setLineDash([])
  }
  for (const a of ramps) box(a, '#ffdf9a')
  if (big) {
    const scale = k > 4 ? 25 : k > 2 ? 50 : 100
    const l = scale * k,
      b = h - 31
    c.fillStyle = '#102a36ee'
    c.fillRect(15, b - 40, l + 36, 58)
    c.strokeStyle = '#e6eddb'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(32, b - 8)
    c.lineTo(32, b)
    c.lineTo(32 + l, b)
    c.lineTo(32 + l, b - 8)
    c.stroke()
    c.fillStyle = '#dfeee7'
    c.font = 'bold 19px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(scale + ' m', 32 + l * 0.5, b - 21)
  }
}
