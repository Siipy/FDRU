import { cableCars } from './gondolas.js'
import { diveBuoys } from './buoys.js'
import { underwater } from './subsea.js'
import { ship, deckFloor, deckHit, inPort } from './deck.js'
import * as T from './vendor/three.module.min.js'
import { masonry } from './masonry.js'
import { glazing } from './facades.js'
import { simple, shade } from './mesh.js'
import { createLibrary, surfaces } from './materials.js'
import { yardSheet } from './arsenale.js'
import { city } from './city.js'
import { person, vehicle, blob, ferry } from './actors.js'
import { frameSpeaker } from './portraits.js'
import { crowd, greet, onSightLine } from './crowd.js'
import { flock } from './gulls.js'
import { atmosphere } from './atmosphere.js'
import { streetLighting } from './streets.js'
import { flotilla, marineMaterials } from './naval.js'
import { tailoring } from './tailor.js'
import { shopMaterials } from './shops.js'
import { automotive } from './motors.js'
import { economy } from './economy.js'
import { film } from './film.js'
import { foliage } from './garden.js'
import { clockHands } from './sangiusto.js'
import { lighting } from './harbour.js'
import { stalls } from './coop.js'
import { sea } from './water.js'
import {
  altitude,
  roadHeight,
  bridgeAt,
  vaultAt,
  ramps,
  onRamp,
  ground,
  clear,
  inside,
  nearby,
  ward,
  pi,
  clamp,
  dice,
  dist,
  spots,
  props,
  locals,
  mix,
} from './layout.js'
const V = T.Vector3
export async function createView(canvas, quality = 1, stage = () => {}) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
  })
  const gl = renderer.getContext()
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = !!debug && /SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.065, 960)
  const library = createLibrary(renderer),
    mats = {
      paint: simple(),
      canvas: simple(),
      glow: new T.MeshBasicMaterial({ vertexColors: true }),
      shade: shade(),
    }
  mats.canvas.side = T.DoubleSide
  await stage(14, 'Loading sky and sea')
  let skies = await Promise.all(['day', 'sunset'].map((n) => library.sky(n)))
  await Promise.all(
    Object.keys(surfaces).map(async (n) => {
      mats[n] = await library.material(n, { vertexColors: true, roughness: 0.89 })
      mats[n].normalScale.setScalar(0.64)
    }),
  )
  await stage(33, 'Preparing stonework and glass')
  masonry(mats)
  const windows = glazing(mats)
  scene.fog = new T.FogExp2(0xe0e5e1, 0.0048)
  const ambient = new T.HemisphereLight(0xe1f0ff, 0xffdbc0, 1.62),
    sun = new T.DirectionalLight(0xffe0ad, 2.45)
  scene.add(ambient, sun, sun.target)
  const weather = atmosphere(scene, skies, ambient, sun)
  const lens = film(renderer, camera, software)
  marineMaterials(mats)
  shopMaterials(mats)
  yardSheet(mats)
  const streets = streetLighting(scene, renderer, mats)
  tailoring(mats)
  const carsLight = automotive(mats, skies)
  Object.assign(sun.shadow.camera, { left: -94, right: 94, top: 94, bottom: -94, near: 3, far: 490 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.025
  sun.shadow.bias = -0.000091
  sun.castShadow = true
  renderer.shadowMap.autoUpdate = false
  let shadowTime = -1,
    shX = -1e3,
    shZ = 0,
    lastHour = -24,
    wasWet = false
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [
          Math.min(0.78, 650 / innerWidth),
          1,
          Math.min(1.35, Math.sqrt(3200000 / (innerWidth * innerHeight))),
        ][quality],
      ),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    lens.resize(quality)
  }
  function graphics(n) {
    quality = n
    renderer.shadowMap.enabled = n > 0
    sun.shadow.mapSize.setScalar(
      Math.min(
        renderer.capabilities.maxTextureSize,
        software ? (n === 2 ? 1536 : 1024) : n === 2 ? 4096 : 2048,
      ),
    )
    if (sun.shadow.map) {
      sun.shadow.map.dispose()
      sun.shadow.map = null
    }
    for (let a of Object.values(mats)) {
      a.needsUpdate = true
      for (let tex of [a.map, a.normalMap])
        if (tex && tex.anisotropy > 0) {
          tex.anisotropy = n === 0 || software ? 1 : n === 1 ? 2 : 4
          tex.needsUpdate = true
        }
    }
    shadowTime = -1
    resize()
  }
  graphics(quality)
  addEventListener('resize', resize)
  const leaves = foliage(mats)
  await stage(46, 'Building streets and canals')
  let meshes = city(scene, mats),
    water = sea(scene, renderer),
    lamps = lighting(scene, mats),
    dials = clockHands(scene, mats),
    yachts = flotilla(scene, mats),
    floats = diveBuoys(scene, mats),
    lifts = cableCars(scene, mats),
    business = stalls(scene, mats)
  await stage(72, 'Lighting the waterfront')
  const optimise = economy(scene, mats, streets, ambient, sun)
  const createHero = (n) => person(mats, 0, n)
  let coat = 0,
    hero = createHero(coat),
    heroShadow = blob(mats, 1.43, 1.25)
  scene.add(hero, heroShadow)
  const people = new Map(),
    cars = [],
    cards = [],
    birds = flock(scene, mats),
    r = dice(90)
  for (let [i, a] of spots.filter((s) => s.kind === 'person').entries()) {
    const npc = person(mats, i + 1),
      sh = blob(mats, 1.28, 1.24)
    npc.position.set(a.x, a.y, a.z)
    npc.rotation.y = pi
    sh.position.set(a.x, a.y + 0.09, a.z)
    people.set(a.id, { npc, sh })
    scene.add(npc, sh)
  }
  for (let c of spots.filter((s) => s.kind === 'card')) {
    let m = new T.Mesh(
      new T.BoxGeometry(0.37, 0.31, 0.044),
      new T.MeshStandardMaterial({ color: 0xffefd8, emissive: 0xd08531 }),
    )
    scene.add(m)
    cards.push([m, c])
  }
  const rain = new T.BufferGeometry(),
    drops = new Float32Array(1600 * 6)
  for (let i = 0; i < drops.length; i += 6) {
    let x = r() * 38 - 19,
      y = r() * 22,
      z = r() * 36 - 18
    drops.set([x, y, z, x + 0.05, y - 0.34, z], i)
  }
  rain.setAttribute('position', new T.BufferAttribute(drops, 3))
  let shower = new T.LineSegments(
    rain,
    new T.LineBasicMaterial({ color: 0xdbe4ec, transparent: true, opacity: 0.19, depthWrite: false }),
  )
  scene.add(shower)
  await stage(87, 'Bringing the city to life')
  const passers = crowd(scene, mats),
    courier = person(mats, 31),
    patrols = [32, 33, 34].map((id) => person(mats, id)),
    mirna = ferry(mats)
  scene.add(courier, ...patrols, mirna)
  const patrolZones = patrols.map(() => {
    const area = new T.Mesh(
      new T.RingGeometry(0.94, 1, 42),
      new T.MeshBasicMaterial({
        color: 0xff502c,
        transparent: true,
        opacity: 0.68,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    area.rotation.x = -pi / 2
    scene.add(area)
    return area
  })
  const look = new V(),
    camPoint = new V(),
    sunDir = new V()
  // Only the canopy interrupts a camera travelling above a café table.
  // Its larger radius must never become an invisible obstacle on foot.
  const awnings = props.filter((q) => q.t === 'cafe').map((q) => ({ ...q, base: altitude(q.z) }))
  let deep = null
  const scope = new T.Frustum(),
    clip = new T.Matrix4()
  let armLen = 4.8
  function render(s, t, dt, menu = false, photo = false, fov = 56, focus = false, speaker = null) {
    // An evening establishing view keeps the opening consistent, even if the
    // passenger was diving or caught in rain when the previous session ended.
    if (menu) s = { ...s, hour: 18.82, weather: 'Clear', ride: -1, aboard: null, dive: null, lift: null }
    const p = menu ? { ...s.player, x: -14, y: 0, z: 83 } : s.player,
      ride = s.cars[s.ride],
      wet = s.weather === 'Rain',
      swim = p.y < -0.8 && !ride
    const change = Math.abs(s.hour - lastHour) > 0.05 || wet !== wasWet
    lastHour = s.hour
    wasWet = wet
    const sky = weather(s, p, t, quality)
    sky.changed = change
    if (s.dive && !menu) {
      deep ??= underwater(
        renderer,
        camera,
        lens,
        streets.grain,
        scene.getObjectByName('Harbour surface').material.uniforms.chop.value,
        mats.quay.map,
      )
      shadowTime = -1
      return deep(s, t, quality, sky, photo, fov, focus)
    }
    const { day, night } = sky
    streets.light(sky, t)
    lamps(s, t, 1 - sky.lamps)
    business(s)
    dials(p, s.hour, sky.lamps)
    yachts(p, t, quality, sky)
    floats(s, p, t, quality)
    lifts(s, p, quality, photo)
    windows(sky)
    leaves(t, sky)
    carsLight(sky)
    mats.signal.userData.wind.value = t
    mats.street.roughness = wet ? 0.41 : 0.89
    mats.cobbles.roughness = wet ? 0.48 : 0.82
    mats.glow.color.setScalar(1 + 2.5 * sky.lamps)
    sunDir.copy(sky.keyDir).multiplyScalar(212)
    if (
      t - shadowTime > (quality === 2 ? 0.04 : 0.11) ||
      shadowTime < 0 ||
      change ||
      Math.abs(p.x - shX) + Math.abs(p.z - shZ) > 4
    ) {
      shX = p.x
      shZ = p.z
      shadowTime = t
      const focus = menu ? 0.54 : p.yaw
      sun.target.position.set(
        Math.round(p.x - 25 * Math.sin(focus)),
        Math.round(Math.max(p.y, 0)),
        Math.round(p.z - 25 * Math.cos(focus)),
      )
      sun.position.copy(sun.target.position).add(sunDir)
      renderer.shadowMap.needsUpdate = true
    }
    for (let m of meshes) {
      let v = m.geometry.boundingSphere,
        d = Math.hypot(v.center.x - p.x, v.center.z - p.z) - v.radius
      m.visible =
        d <
        (m.userData.near
          ? quality === 0
            ? 16
            : quality === 1
              ? 42
              : 75
          : quality === 0
            ? 108
            : quality === 1
              ? 205
              : 318)
      const { simple, coarse } = m.geometry.userData
      if (simple !== undefined || coarse !== undefined) {
        const estimate = d + v.radius * 0.37
        let cut = Infinity
        if (coarse !== undefined && estimate > (quality === 0 ? 12 : quality === 1 ? 36 : 60)) cut = coarse
        if (!quality && simple !== undefined && estimate > (m.userData.near ? 23 : 41)) cut = simple
        if (!cut) m.visible = false
        m.geometry.setDrawRange(0, cut)
      }
      if (m.userData.mat === 'shade' && d > 55) m.visible = false
      if (m.userData.mat === 'roses' && d > (quality ? 128 : 52)) m.visible = false
    }
    shower.visible = wet
    shower.position.set(p.x, p.y - 3, p.z)
    if (wet) {
      for (let j = 1; j < drops.length; j += 6) {
        drops[j] = (drops[j] - dt * 14 + 22) % 22
        drops[j + 3] = drops[j] - 0.34
      }
      rain.attributes.position.needsUpdate = true
    }
    if (coat !== s.coat) {
      scene.remove(hero)
      hero.traverse((m) => m.geometry?.dispose())
      coat = s.coat
      hero = createHero(coat)
      scene.add(hero)
    }
    hero.name = 'Passenger'
    hero.userData.blink(t)
    hero.position.set(p.x, p.y, p.z)
    hero.rotation.set(0, p.face, 0)
    const slopeX = Math.sin(p.face) * 0.5,
      slopeZ = Math.cos(p.face) * 0.5
    const stair = ramps.find((q) => inside(q, p.x, p.z, 0.02))
    const height = s.lift
      ? () => p.floor
      : s.aboard
        ? (x, z) => deckFloor(x - ship.x, z - ship.z, p.floor)
        : stair
          ? (x, z) => onRamp(stair, x, z)
          : roadHeight
    const incline = clamp(
      height(p.x + slopeX, p.z + slopeZ) - height(p.x - slopeX, p.z - slopeZ),
      -0.78,
      0.78,
    )
    hero.userData.pose(t, p.phase, p.gait ?? p.speed, !p.grounded, swim, false, false, incline)
    heroShadow.position.set(p.x, p.floor + (stair ? 0.211 : 0.089), p.z)
    const tiltX = clamp(height(p.x + 0.5, p.z) - height(p.x - 0.5, p.z), -0.78, 0.78)
    const tiltZ = clamp(height(p.x, p.z + 0.5) - height(p.x, p.z - 0.5), -0.78, 0.78)
    heroShadow.rotation.set(-pi / 2 - Math.atan(Math.hypot(tiltX, tiltZ)), Math.atan2(tiltX, tiltZ), 0, 'YXZ')
    heroShadow.visible = !swim && !ride
    for (const actor of people.values()) {
      const { npc, sh } = actor
      const d = dist(p, npc.position)
      npc.visible = sh.visible = d < (quality ? 95 : 33)
      if (npc.visible) {
        greet(actor, p, d, t, dt)
        if (d < 12) npc.userData.blink(t)
      } else actor.near = false
    }
    for (let [m, c] of cards) {
      m.visible = !s.cards.includes(c.id) && dist(p, c) < 76
      m.position.set(c.x, c.y + 1.1 + 0.12 * Math.sin(t * 2), c.z)
      m.rotation.y = t * 1.9
    }
    s.cars.forEach((v, i) => {
      if (!cars[i]) {
        let car = vehicle(mats, v.model, i, true),
          sh = blob(mats, 3.7, 6)
        scene.add(car, sh)
        cars.push({ car, sh })
      }
      let { car, sh } = cars[i],
        distance = dist(p, v),
        show = distance < (quality ? 148 : 51)
      car.visible = show
      sh.visible = show && !v.boat
      if (!show) return
      car.userData.run?.(v, dt, sky, distance, quality)
      let y = v.boat ? -1.35 + Math.sin(t * 1.2 + i) * 0.065 : roadHeight(v.x, v.z) + 0.075
      car.position.set(v.x, y, v.z)
      car.rotation.set(
        v.boat
          ? 0.026 * Math.sin(t)
          : Math.atan(
              (roadHeight(v.x - 1.5 * Math.sin(v.yaw), v.z - 1.5 * Math.cos(v.yaw)) -
                roadHeight(v.x + 1.5 * Math.sin(v.yaw), v.z + 1.5 * Math.cos(v.yaw))) /
                3,
            ),
        v.yaw,
        v.boat ? 0.04 * Math.sin(i + t) : 0,
        'YXZ',
      )
      sh.position.set(v.x, y + 0.006, v.z)
      sh.rotation.set(car.rotation.x - pi / 2, v.yaw, 0, 'YXZ')
    })
    courier.visible = !!s.tail
    if (s.tail) {
      let u = s.tail
      courier.position.set(u.x, 0.06, u.z)
      courier.rotation.y = u.yaw
      courier.userData.pose(t, t * 6, u.x >= 208 ? 0 : 2)
    }
    for (let i = 0; i < 3; i++) {
      let a = patrols[i],
        v = s.guards[i],
        zone = patrolZones[i]
      a.visible = zone.visible = !!v
      if (v) {
        a.position.set(v.x, 0.06, v.z)
        a.rotation.y = v.yaw
        a.userData.pose(t, t * 6.7, 2.6)
        zone.position.set(v.x, 0.15, v.z)
        zone.scale.setScalar(v.r)
      }
    }
    mirna.visible = inPort(s)
    mirna.position.set(ship.x, ship.y + (s.aboard ? 0 : 0.068 * Math.sin(t)), ship.z)
    mirna.rotation.x = s.aboard ? 0 : 0.011 * Math.sin(1.1 * t)
    mirna.userData.tick?.(t, sky, quality)
    const citizens = passers(p, s.walkers, t, dt, quality)
    birds(p, t, quality)
    const yaw = p.yaw,
      pitch = p.pitch,
      arm = s.lift ? 7.96 : ride ? 7.85 : swim ? 4.25 : 4.65
    look.set(p.x, p.y + (ride ? 1.77 : swim ? 1.22 : 1.41), p.z)
    let dx = Math.sin(yaw) * Math.cos(pitch),
      dz = Math.cos(yaw) * Math.cos(pitch),
      dy = Math.sin(pitch)
    const canopies = awnings.filter((q) => dist(q, p) < arm + 2.4)
    let safe = arm
    const floating = swim || !!ride?.boat
    const nearShip = mirna.visible && dist(p, ship) < 26
    let ceiling = Infinity
    for (let l = 0.17; l <= arm; l += 0.125) {
      let x = look.x + dx * l,
        y = look.y + dy * l,
        z = look.z + dz * l
      const tunnel = floating && bridgeAt(x, z, 0.14)
      if (tunnel) {
        const limit = vaultAt(x, z, 0.14) - 0.223
        if (limit < -0.34) {
          safe = l - 0.125
          break
        }
        ceiling = Math.min(ceiling, limit)
      }
      if (
        (nearShip && deckHit(x, y, z)) ||
        (!tunnel && ground(x, z) > y - 0.18) ||
        canopies.some((q) => {
          const d = Math.hypot(x - q.x, z - q.z)
          const h = y - q.base
          return (d < 0.18 && h < 3.78) || (d < 2.28 && h > 2.176 && h < 3.7 - 0.39 * d)
        }) ||
        nearby(x, z).some((q) => q.top > y - 0.17 && q.base < y + 0.17 && inside(q, x, z, 0.21))
      ) {
        safe = l - 0.125
        break
      }
    }
    armLen = Math.max(0.1, Math.min(safe, armLen + dt * 8))
    camPoint.copy(look).addScaledVector(new V(dx, dy, dz), armLen)
    camPoint.y = Math.max(-0.94, Math.min(ceiling, camPoint.y))
    camera.position.copy(camPoint)
    camera.lookAt(look)
    hero.visible = (!ride || !!ride.boat) && armLen > 0.91
    if (s.lift) {
      // Use the actual cabin interior at a covered platform. Once clear,
      // widen to an orbit that obeys the building and pylon collision test.
      if (armLen < 3.28) {
        camera.position.set(p.x, p.y + 1.693, p.z)
        camera.rotation.set(-pitch, yaw, 0, 'YXZ')
        hero.visible = heroShadow.visible = false
      } else {
        camera.position.y = Math.max(camera.position.y, altitude(camera.position.z) + 1.46)
        camera.lookAt(look)
      }
    }
    if (ride?.boat) {
      let hull = cars[s.ride].car
      hero.position.copy(hull.position)
      hero.quaternion.copy(hull.quaternion)
      hero.translateZ(0.5)
      hero.translateY(0.143)
      hero.userData.pose(t, 0, 0, false, false, false, true)
    }
    const angle = photo && !menu ? fov : 60
    if (camera.fov !== angle) {
      camera.fov = angle
      camera.updateProjectionMatrix()
    }
    if (photo && !menu) {
      camera.position.set(
        p.x,
        Math.min(floating ? vaultAt(p.x, p.z) - 0.145 : Infinity, p.y + (ride ? 2.2 : 1.65)),
        p.z,
      )
      camera.rotation.set(-pitch, yaw, 0, 'YXZ')
      hero.visible = heroShadow.visible = false
    }
    if (menu) {
      camera.position.set(-33.6 + Math.sin(t * 0.083) * 0.68, 4.2 + 0.08 * Math.sin(t * 0.18), 86)
      camera.lookAt(-59, 4.74, 28)
      hero.visible = heroShadow.visible = false
    }
    if (!menu && !photo && !ride) {
      for (const group of [citizens, people]) {
        for (const { npc, sh } of group.values()) {
          if (npc.visible && onSightLine(look, camera.position, npc.position))
            npc.visible = sh.visible = false
        }
      }
    }
    mats.cloth.userData.portrait.value = speaker ? 1 : 0
    let focalPlane = photo && focus
    if (speaker && people.has(speaker) && !photo && !menu && innerWidth >= 760) {
      hero.visible = heroShadow.visible = false
      const model = people.get(speaker).npc
      focalPlane = frameSpeaker(camera, model, p, s.cars, [...people.values(), ...citizens.values()], t)
    }
    camera.updateMatrixWorld()
    if (!quality) {
      // Low is a single, shadowless pass. Tight world-space bounds remove
      // long thin tiles that a bounding sphere would draw behind the camera.
      scope.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      for (const m of meshes) if (m.visible && !scope.intersectsBox(m.geometry.boundingBox)) m.visible = false
    }
    optimise(sky, quality)
    streets.reflect(p, camera, t, quality, sky)
    water(camera, t, sky, quality, ride, p)
    lens.render(scene, quality, sky, focalPlane)
  }
  function project(a, h = 2.5) {
    const v = new V(a.x, a.y + h, a.z).project(camera)
    return { x: (v.x + 1) * innerWidth * 0.5, y: (1 - v.y) * innerHeight * 0.5, behind: v.z > 1 || v.z < -1 }
  }
  return { render, project, graphics, renderer, scene, camera }
}
