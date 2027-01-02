// Coastal perennials and grass seed heads, drawn on a transparent atlas at
// startup. Several crossed, wind-bent clumps read at pedestrian eye height.
import { canvasMap } from './mesh.js'
import { at, grid } from './craft.js'
import { dice, pi } from './layout.js'
export function meadow(flowers = false) {
  const r = dice(flowers ? 992 : 137)
  return canvasMap(512, 256, (ctx, w, h) => {
    const flower = (x, y, size, c) => {
      for (let k = 0; k < 4; k++) {
        const theta = (k * pi) / 2 + 0.274
        oval(
          x + size * 0.57 * Math.cos(theta),
          y + size * 0.6 * Math.sin(theta),
          size * 0.68,
          size * 0.53,
          theta,
          c,
        )
      }
      oval(x, y, size * 0.37, size * 0.41, 0, '#fdca56')
    }
    function oval(x, y, u, v, a, c) {
      ctx.beginPath()
      ctx.ellipse(x, y, u, v, a, 0, pi * 2)
      ctx.fillStyle = c
      ctx.fill()
    }
    const grad = ctx.createLinearGradient(0, 231, 0, 23)
    grad.addColorStop(0, '#3f511d')
    grad.addColorStop(0.71, flowers ? '#9ea94c' : '#b2ad5e')
    grad.addColorStop(1, '#e9d383')
    for (let i = 0; i < 370; i++) {
      const k = (r() + r()) * 0.5
      const x = w * 0.08 + w * 0.84 * k,
        end = x + (r() - 0.5) * 74 + (k - 0.5) * 76
      const y = h - (35 + 183 * r()) * (0.26 + 0.69 * Math.sin(k * pi))
      const width = 1.8 + 5.7 * r()
      const control = x + (end - x) * 0.41
      const color = i % 3 ? grad : ['#6d8239', '#b4bd60', '#8aa253', '#46602d', '#c4a45a'][i % 5]
      ctx.beginPath()
      ctx.moveTo(x - width * 0.5, h)
      ctx.quadraticCurveTo(control - width * 0.48, y * 0.93, end, y)
      ctx.quadraticCurveTo(control + width * 0.5, y, x + width * 0.62, h)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      if (i % 8 === 0) {
        for (let j = 0; j < 7; j++)
          oval(end + Math.sin(j * 3.45) * 2.8, y - j * 3, 1.646, 4.513, 0.23 * Math.cos(j * 3.1), '#e3ca78')
      }
    }
    if (flowers)
      for (let j = 0; j < 47; j++) {
        const x = w * (0.13 + 0.74 * r()),
          v = x / w
        const t = h - (218 - 124 * r()) * (0.63 + 0.37 * Math.sin(v * pi))
        const end = x + 34 * (r() - 0.5)
        ctx.beginPath()
        ctx.moveTo(x, h)
        ctx.quadraticCurveTo(x, t + 30, end, t)
        ctx.lineWidth = 2
        ctx.strokeStyle = '#5a8232'
        ctx.stroke()
        for (let i = 1; i <= 3; i++)
          oval(x + 5 * Math.cos(i * 3.2), t + 26 * i, 3, 13, 0.69 * Math.sin(j * 2.4 + i * 3.1), '#93a547')
        flower(end, t, 3 + r() * 5, ['#f2e6c0', '#d73520', '#e94b19', '#fff3bf', '#b82921'][j % 5])
      }
  })
}
const spread = grid(3, 2, (u, v) => [u - 0.5, v, 0.192 * Math.sin(pi * u) + v * v * 0.06])
export function clump(b, x, y, z, r, height = 0.58, flowers = false, straw = false) {
  const c = straw ? 0xffdaa1 : flowers ? 0xfff2db : r() < 0.46 ? 0xd9eeab : 0xd0cc8f
  const k = at(b, x, y, z, r() * pi)
  const old = b.near
  b.near = true
  const w = height * (1.518 + 0.93 * r())
  const type = flowers ? 'poppies' : 'grasses'
  k.add(spread, 0, -0.023, 0, w, height, 1, c, type, 0.1, 0)
  k.add(spread, 0, -0.025, 0, w * 0.87, height * 1.047, 1, c, type, -0.065, 1.42 + 0.52 * r())
  b.near = old
}
export function verge(b, g, r, n, first, last, side, flowers = true) {
  for (let i = 0; i < n; i++) {
    const v = first + ((last - first) * (i + r() - 0.5)) / n
    const off = (side < 0 ? -1 : 1) * (0.09 + r() * 0.19)
    const h = 0.22 + r() * 0.35
    const [x, y, z] = g.point(side + off, 0, v)
    clump(b, x, y, z, r, h, flowers && i % 5 === 0)
  }
}
