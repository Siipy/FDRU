// Small, soft surface floats identify survey sites from the skiff. A striped
// pennant folds in the same breeze as the bunting above the passengers' pier.
import * as T from './vendor/three.module.min.js'
import { survey, found, waterLine } from './diving.js'
import { dist, pi } from './layout.js'
import { at, grid, turn, rim } from './craft.js'
import { Batch, canvasMap } from './mesh.js'
const red = 0xe23017,
  white = 0xffefcf,
  enamel = 0x11333a,
  amber = 0xffb216
export function diveBuoys(scene, mats) {
  const rubber = turn(
    [
      [0.021, -0.35],
      [0.362, -0.262],
      [0.47, -0.09],
      [0.469, 0.156],
      [0.349, 0.28],
      [0.141, 0.312],
      [0.009, 0.311],
    ],
    20,
  )
  // The fabric is divided along the diagonal. Use a shared distance from the
  // pole as the wind coordinate to keep the three sewn panels together.
  const fabric = [0, 1, 2].map((i) => {
    const g = grid(13, 3, (x, y) => {
      const edges = [0, 0.817 - 0.812 * x, 1 - 0.817 * x, 1]
      return [
        0.04 + x * 0.737,
        1.073 + 0.484 * (edges[i] * (1 - y) + edges[i + 1] * y),
        0.082 * Math.sin(x * 6.72) * x,
      ]
    })
    const uv = g.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setY(j, 1 - uv.getX(j))
    return g
  })
  const markers = survey.map((o) => {
    const group = new T.Group(),
      b = new Batch(mats, Infinity),
      g = at(b, 0, 0, 0)
    group.name = 'Dive float · ' + o.name
    g.draw(rubber, 0, 0, 0, red)
    g.cyl(0, 0.1, 0, 0.948, 0.117, 0.948, white)
    g.draw(rim(0.451, 0.027, 18, 4), 0, 0.185, 0, enamel, 'paint', pi / 2)
    g.cyl(0, 0.352, 0, 0.382, 0.126, 0.382, enamel)
    g.cyl(0, 0.982, 0, 0.063, 1.249, 0.063, enamel)
    g.cyl(0, 0.614, 0, 0.223, 0.44, 0.223, red)
    g.cyl(0, 0.812, 0, 0.226, 0.107, 0.226, white)
    g.cyl(0, 1.56, 0, 0.129, 0.085, 0.129, amber)
    for (let i = 0; i < 3; i++) g.draw(fabric[i], 0, 0, 0, i === 1 ? white : red, 'signal')
    const id = 'floatSerial' + o.index
    mats[id] = new T.MeshBasicMaterial({
      map: canvasMap(128, 92, (c, w, h) => {
        c.fillStyle = '#122c36'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ffefcf'
        c.font = 'bold 74px Arial'
        c.textAlign = 'center'
        c.fillText('0' + (o.index + 1), w * 0.5, h * 0.798)
      }),
    })
    for (let i = 0; i < 4; i++) {
      const q = at(b, 0, 0, 0, (i * pi) / 2)
      q.add('pane', 0, 0.582, 0.121, 0.276, 0.196, 1, white, id)
    }
    b.finish(group, false)
    const bulb = new T.Mesh(new T.SphereGeometry(0.097, 9, 7), new T.MeshBasicMaterial())
    bulb.position.y = 1.676
    group.add(bulb)
    scene.add(group)
    return { group, bulb, o }
  })
  return (s, p, t, quality) => {
    for (const { group, bulb, o } of markers) {
      const d = dist(o, p)
      group.visible = d < (quality ? 125 : 63)
      if (!group.visible) continue
      const a = t * 1.823 + o.index
      const x = o.x + 2.79,
        z = o.z - 0.12
      let dx = x,
        dz = z
      // Buoys yield to the prow and ease back to their mooring.
      const radius = s.cars[s.ride]?.boat ? 2.54 : 1.09
      const n = Math.hypot(p.x - x, p.z - z)
      if (n < radius) {
        const h = n < 0.1 ? 0 : Math.atan2(z - p.z, x - p.x)
        dx += Math.cos(h) * (radius - n)
        dz += Math.sin(h) * (radius - n)
      }
      group.position.set(dx, waterLine + 0.037 + 0.066 * Math.cos(a), dz)
      group.rotation.set(
        0.076 * Math.sin(a),
        -0.29 + 0.227 * Math.sin(a * 0.34),
        0.045 * Math.cos(a * 0.69),
        'YXZ',
      )
      const done = found(s, o)
      bulb.material.color
        .set(done ? 0x50f3ac : 0xffaa37)
        .multiplyScalar(done ? 1.59 : a % 4.48 < 0.739 ? 5.79 : 0.38)
    }
  }
}
