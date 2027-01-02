import * as T from './vendor/three.module.min.js'
import { pi } from './layout.js'
const shapes = {
  box: new T.BoxGeometry(),
  pane: new T.PlaneGeometry(),
  ball: new T.SphereGeometry(0.5, 12, 8),
  leaf: new T.IcosahedronGeometry(0.5, 0),
  bud: new T.IcosahedronGeometry(0.5, 1),
  cone: new T.ConeGeometry(0.5, 1, 12),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  taper: new T.CylinderGeometry(0.34, 0.5, 1, 12),
  pyramid: new T.ConeGeometry(0.7071, 1, 4).rotateY(pi / 4),
}
const colors = new Map(),
  mat4 = new T.Matrix4(),
  normal = new T.Matrix3(),
  v = new T.Vector3(),
  rot = new T.Euler()
export function ink(c) {
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}
export function canvasMap(w, h, paint) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  paint(el.getContext('2d', { willReadFrequently: true }), w, h)
  const m = new T.CanvasTexture(el)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
// Bake surface UVs, ambient occlusion and colour into one geometry per material and cell.
export class Batch {
  constructor(materials, size = 76) {
    this.mats = materials
    this.cells = new Map()
    this.size = size
    this.near = false
  }
  put(shape, x, y, z, w, h, d, color, mat = 'paint', rx = 0, ry = 0, rz = 0, tile = 4, slope = 0) {
    const custom = typeof shape !== 'string'
    if (custom && !shape.boundingSphere) shape.computeBoundingSphere()
    const extent = custom ? shape.boundingSphere.radius * 2 * Math.max(w, h, d) : Math.max(w, h, d)
    const small =
      this.scenery &&
      (mat === 'paint' || mat === 'glow') &&
      (extent < 1.8 ||
        (shape === 'cyl' && w < 0.4 && h < 4) ||
        (shape === 'box' && Math.min(w, d, h) < 0.09 && Math.max(w, d, h) < 3.1))
    const near = this.near || small
    const size = near && this.scenery ? 31 : this.size
    const key = [mat, Math.floor(x / size), Math.floor(z / size), near].join('/')
    let b = this.cells.get(key)
    if (!b)
      this.cells.set(
        key,
        (b = { p: [], n: [], c: [], uv: [], i: [], far: [], trim: [], mat, near: this.near || small }),
      )
    const g = custom ? shape : shapes[shape],
      { position: p, normal: n, uv } = g.attributes,
      dye = g.attributes.color,
      c = ink(color),
      k = b.p.length / 3
    const orthogonal = !(rx || ry || rz || slope)
    if (!orthogonal) mat4.makeRotationFromEuler(rot.set(rx, ry, rz, 'YXZ')).scale(v.set(w, h, d))
    if (slope) mat4.elements[9] += slope * d
    if (!orthogonal) normal.getNormalMatrix(mat4)
    for (let i = 0; i < p.count; i++) {
      if (orthogonal) {
        b.p.push(x + w * p.getX(i), y + h * p.getY(i), z + d * p.getZ(i))
        if (shape === 'box' || shape === 'pane' || (w === h && h === d))
          b.n.push(n.getX(i), n.getY(i), n.getZ(i))
        else {
          v.set(n.getX(i) / w, n.getY(i) / h, n.getZ(i) / d).normalize()
          b.n.push(v.x, v.y, v.z)
        }
      } else {
        v.fromBufferAttribute(p, i).applyMatrix4(mat4)
        b.p.push(x + v.x, y + v.y, z + v.z)
        v.fromBufferAttribute(n, i).applyNormalMatrix(normal)
        b.n.push(v.x, v.y, v.z)
      }
      let ao = shape === 'pane' ? 1 : typeof shape !== 'string' ? 0.94 : 0.84 + 0.3 * p.getY(i)
      if (dye) b.c.push(c.r * ao * dye.getX(i), c.g * ao * dye.getY(i), c.b * ao * dye.getZ(i))
      else b.c.push(c.r * ao, c.g * ao, c.b * ao)
      let u = 1,
        t = 1
      if (shape === 'box') {
        u = (i < 8 ? d : w) / tile
        t = (i >= 8 && i < 16 ? d : h) / tile
      }
      b.uv.push(uv.getX(i) * u, uv.getY(i) * t)
    }
    const arr = g.index?.array
    // Store details at the tail so distance cuts never require a second
    // mesh, material change, geometry upload or additional draw call.
    const painted = this.scenery && (mat === 'paint' || mat === 'glow')
    // Draw continuous structures first. Low can skip ornate hardware on
    // the other side of a district without building a second copy in RAM.
    const thin =
      shape === 'box' &&
      Math.min(w, h, d) < 0.127 &&
      Math.max(Math.min(w, d), Math.min(h, w), Math.min(h, d)) < 0.385
    const detail = painted && (extent < 2.97 || (thin && extent < 8.5) || (shape === 'cyl' && w < 0.46))
    const indices = painted && extent < 0.41 ? b.trim : detail ? b.far : b.i
    if (arr) for (let i = 0; i < arr.length; i++) indices.push(k + arr[i])
    else for (let i = 0; i < p.count; i++) indices.push(i + k)
  }
  box(...a) {
    this.put('box', ...a)
  }
  rod(a, b, width, c, mat = 'paint', depth = width) {
    const [x, y, z] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z
    this.box(
      x + dx / 2,
      y + dy / 2,
      z + dz / 2,
      width,
      Math.hypot(dx, dy, dz),
      depth,
      c,
      mat,
      Math.atan2(Math.hypot(dx, dz), dy),
      Math.atan2(dx, dz),
    )
  }
  finish(parent, shadows = true) {
    const out = []
    for (let [key, b] of this.cells) {
      let g = new T.BufferGeometry()
      for (let [name, data, itemSize] of [
        ['position', b.p, 3],
        ['normal', b.n, 3],
        ['color', b.c, 3],
        ['uv', b.uv, 2],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(data, itemSize))
      g.setIndex(b.trim.length || b.far.length ? b.i.concat(b.far, b.trim) : b.i)
      if (b.trim.length) g.userData.coarse = b.i.length + b.far.length
      if (b.far.length) g.userData.simple = b.i.length
      if (this.scenery) g.computeBoundingBox()
      g.computeBoundingSphere()
      let m = new T.Mesh(g, this.mats[b.mat])
      if (this.scenery) {
        m.matrixAutoUpdate = false
        m.matrixWorldAutoUpdate = false
      }
      m.castShadow =
        shadows &&
        !['street', 'pavement', 'cobbles', 'glow', 'shade', 'grass', 'shopGlass', 'yard', 'apron'].includes(
          b.mat,
        ) &&
        !b.mat.startsWith('win')
      m.receiveShadow = true
      m.userData.near = b.near
      m.userData.mat = b.mat
      parent.add(m)
      out.push(m)
      this.cells.delete(key)
    }
    return out
  }
}
export function simple() {
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
}
export function sign(mats, label, bg = '#18393e', color = '#fff2c6') {
  const id = 'sign' + label
  if (!mats[id])
    mats[id] = new T.MeshBasicMaterial({
      map: canvasMap(512, 88, (c, w, h) => {
        c.fillStyle = bg
        c.fillRect(0, 0, w, h)
        c.strokeStyle = color
        c.lineWidth = 2
        c.strokeRect(6, 6, w - 12, h - 12)
        c.font = 'bold 48px Georgia,serif'
        c.textAlign = 'center'
        c.fillStyle = color
        c.fillText(label, w / 2, 60, 464)
      }),
    })
  return id
}
export function shade() {
  return new T.MeshBasicMaterial({
    map: canvasMap(128, 128, (c) => {
      let a = c.createRadialGradient(64, 64, 1, 64, 64, 64)
      a.addColorStop(0, '#1c1916bd')
      a.addColorStop(0.52, '#1511205a')
      a.addColorStop(1, '#100b1000')
      c.fillStyle = a
      c.fillRect(0, 0, 128, 128)
    }),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
}
