// Passers-by retain their face, clothing and proportions as the camera moves.
// Off-screen instances are pooled by outfit, with one set of buffers per rig.
import { blob, person, pedestrian } from './actors.js'
import { pi, roadHeight, dist, clamp, mix } from './layout.js'
import { cycleLength } from './gait.js'

const ease = (t) => t * t * (3 - 2 * t)
const turn = (from, to, blend) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * blend
export function greet(actor, p, d, t, dt) {
  const { npc } = actor
  const near = d < 4.2
  if (!actor.near && near) actor.start = t
  actor.near = near
  if (d < 8 && d > 0.085) {
    const target = Math.atan2(npc.position.x - p.x, npc.position.z - p.z)
    npc.rotation.y = turn(npc.rotation.y, target, Math.min(1, dt * 8))
  }
  const age = t - (actor.start ?? -12)
  const wave = ease(clamp(Math.min(age / 0.33, (1.82 - age) / 0.48), 0, 1))
  npc.userData.pose(t, 0, 0, false, false, wave)
}
export function onSightLine(center, eye, actor) {
  const dx = eye.x - center.x,
    dz = eye.z - center.z,
    length = Math.hypot(dx, dz)
  const x = actor.x - center.x,
    z = actor.z - center.z
  if (length < 0.01) return Math.hypot(x, z) < 0.43
  const along = (x * dx + z * dz) / length
  if (along < -0.14 || along > length + 0.38) return false
  if (Math.abs(x * dz - z * dx) > length * 0.42) return false
  const h = center.y + ((eye.y - center.y) * along) / length - actor.y
  return h >= -0.05 && h < 2.06
}
export function crowd(scene, mats) {
  const active = new Map(),
    pool = new Map(),
    models = new Map()
  const allocate = (index, style) => {
    if (!models.has(style)) models.set(style, person(mats, style))
    const actor = { npc: pedestrian(models.get(style), index), sh: blob(mats, 1.32, 1.22), style }
    scene.add(actor.npc, actor.sh)
    return actor
  }
  function refresh(p, walkers, t, dt, quality) {
    const ids = []
    const range = quality === 2 ? 68 : quality ? 54 : 28
    for (let i = 0; i < walkers.length; i++) {
      const distance = dist(p, walkers[i])
      if (distance < range) ids.push({ i, distance })
    }
    ids.sort((a, b) => a.distance - b.distance)
    const nearby = ids.slice(0, quality === 2 ? 17 : quality ? 13 : 8)
    const keep = new Set(nearby.map((a) => a.i))
    for (const [i, actor] of active) {
      if (keep.has(i)) continue
      actor.npc.visible = actor.sh.visible = false
      if (!pool.has(actor.style)) pool.set(actor.style, [])
      pool.get(actor.style).push(actor)
      active.delete(i)
    }
    for (const { i, distance } of nearby) {
      const a = walkers[i]
      const style = 11 + ((13 * i) % 16)
      let actor = active.get(i)
      if (!actor) {
        actor = pool.get(style)?.pop() ?? allocate(i, style)
        actor.speed = a.pace
        actor.wave = 0
        actor.npc.rotation.y = a.face ?? a.yaw
        active.set(i, actor)
      }
      const { npc, sh } = actor
      npc.visible = sh.visible = true
      npc.position.set(a.x, roadHeight(a.x, a.z) + 0.028, a.z)
      npc.rotation.y = turn(npc.rotation.y, a.face ?? a.yaw, Math.min(1, dt * 9))
      sh.position.set(a.x, npc.position.y + 0.048, a.z)
      actor.speed = mix(actor.speed, a.wait > 0 ? 0 : a.pace, Math.min(1, dt * 13))
      actor.wave = mix(actor.wave, a.wait > 0.48 && i % 3 !== 1 ? 1 : 0, Math.min(1, dt * 6))
      const offset = Math.cos(npc.rotation.y) * 0.5
      const side = Math.sin(npc.rotation.y) * 0.5
      const incline = roadHeight(a.x + side, a.z + offset) - roadHeight(a.x - side, a.z - offset)
      npc.userData.pose(
        t,
        (a.at * 2 * pi) / cycleLength(a.pace),
        actor.speed,
        false,
        false,
        actor.wave,
        false,
        incline,
      )
      sh.rotation.set(-pi / 2 - Math.atan(incline), npc.rotation.y, 0, 'YXZ')
      sh.visible = distance < 40
    }
    return active
  }
  return refresh
}
