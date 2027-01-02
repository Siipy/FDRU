import * as T from './vendor/three.module.min.js'
import { at, grid, rim, line, turn, fillet } from './craft.js'
import { pi, altitude, dice } from './layout.js'
const red = 0xc4432b,
  white = 0xfff5d8,
  teal = 0x166074,
  dark = 0x273436,
  wood = 0x934a29
const bottle = turn(
  [
    [0.052, 0],
    [0.06, 0.016],
    [0.056, 0.194],
    [0.026, 0.235],
    [0.024, 0.292],
    [0.028, 0.299],
    [0.028, 0.315],
    [0, 0.315],
  ],
  7,
)
const coffee = turn(
  [
    [0.037, 0],
    [0.063, 0.021],
    [0.074, 0.084],
    [0.063, 0.087],
    [0.058, 0.06],
    [0.037, 0.02],
  ],
  10,
)
const table = turn(
  [
    [0.456, 0.03],
    [0.412, 0.084],
    [0.146, 0.101],
    [0.087, 0.194],
    [0.051, 0.661],
    [0.105, 0.794],
    [0.399, 0.836],
  ],
  12,
)
const hoop = line(
  [
    [-0.245, 0.062, 0.163],
    [-0.257, 0.442, 0.159],
    [-0.246, 0.864, 0.261],
    [0, 0.925, 0.286],
    [0.246, 0.864, 0.261],
    [0.257, 0.442, 0.159],
    [0.245, 0.062, 0.163],
  ],
  0.021,
  15,
  5,
)
const slat = grid(4, 1, (u, v) => [(u - 0.5) * 0.499, v * 0.106, 0.042 * Math.sin(u * pi)])
const panels = []
const valances = []
for (let i = 0; i < 12; i++) {
  const top = (u, v) => {
    const a = ((u + i) * pi) / 6,
      d = v * 2.12 * (1 - 0.04 * Math.sin(u * pi))
    return [Math.sin(a) * d, 0.83 * (1 - Math.pow(v, 0.71)) - 0.042 * v * Math.sin(pi * u), Math.cos(a) * d]
  }
  panels.push(grid(5, 4, top, 1, 1))
  valances.push(
    grid(6, 1, (u, v) => {
      const [x, y, z] = top(u, 1)
      return [x, y - (1 - v) * (0.122 + 0.097 * Math.sin(pi * u)), z]
    }),
  )
}
export function terrace(b, x, z, a) {
  let y = altitude(z),
    c = x > 0 ? teal : x % 2 === 0 ? 0x29786f : red
  const g = at(b, x, y, z, a)
  g.cyl(0, 1.465, 0, 0.064, 2.93, 0.064, wood)
  g.cyl(0, 3.438, 0, 0.134, 0.201, 0.134, dark)
  g.add('ball', 0, 3.572, 0, 0.167, 0.175, 0.167, 0xd9974a)
  for (let i = 0; i < 12; i++) {
    const col = i % 2 ? white : c
    g.draw(panels[i], 0, 2.594, 0, col, 'canvas')
    g.draw(valances[i], 0, 2.598, 0, col, 'canvas')
    const p = (i * pi) / 6
    g.rod([0, 3.35, 0], [2.116 * Math.sin(p), 2.576, 2.116 * Math.cos(p)], 0.033, white)
    if (i % 2) g.rod([0, 2.427, 0], [1.066 * Math.sin(p), 2.873, 1.066 * Math.cos(p)], 0.031, wood)
  }
  g.draw(table, 0, 0, 0, dark)
  g.cyl(0, 0.854, 0, 1.462, 0.074, 1.462, 0xb49573)
  g.cyl(0, 0.898, 0, 1.408, 0.04, 1.408, white)
  g.add('pane', 0, 0.059, 0, 4.63, 4.63, 1, white, 'shade', -pi / 2)
  b.near = true
  for (let i of [-1, 1]) {
    const f = at(b, x + Math.cos(a) * i * 1.014, y, z - Math.sin(a) * i * 1.014, a + (pi / 2) * i)
    f.draw(hoop, 0, 0, 0, dark)
    for (let j of [-1, 1]) {
      f.rod([j * 0.213, 0.49, -0.18], [j * 0.24, 0.053, -0.23], 0.037, dark)
      f.rod([j * 0.21, 0.28, -0.181], [j * 0.217, 0.36, 0.169], 0.031, wood)
    }
    for (let j = 0; j < 5; j++)
      f.box(0, 0.487, j * 0.084 - 0.198, 0.501, 0.051, 0.073, j % 2 ? wood : 0xa96035)
    for (let j of [0, 1]) f.draw(slat, 0, 0.658 + j * 0.138, 0.171 + j * 0.045, wood, 'canvas', 0.196)
    g.cyl(i * 0.439, 0.936, 0.064, 0.244, 0.022, 0.244, white)
    g.draw(coffee, i * 0.435, 0.953, 0.061, white)
    g.cyl(i * 0.435, 1.025, 0.061, 0.122, 0.006, 0.122, 0x542c21)
    g.draw(rim(0.036, 0.008, 9, 4), i * 0.498, 0.99, 0.061, white)
    g.add('pane', i, 0.036, 0, 1.35, 1.16, 1, white, 'shade', -pi / 2)
  }
  g.draw(bottle, -0.191, 0.926, -0.147, 0x336353)
  g.box(0.19, 1.011, 0.314, 0.164, 0.154, 0.072, c)
  g.box(0.19, 1.09, 0.32, 0.13, 0.077, 0.049, white)
  b.near = false
}
