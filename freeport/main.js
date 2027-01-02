import { changeDepth, sonar } from './diving.js'
import { shoot } from './extra.js'
import { viewfinder } from './viewfinder.js'
import { createView } from './view.js'
import { find, pi, clamp, dist, recoverRoom } from './layout.js'
import { getStep } from './story.js'
import { eligible, newGame, jump, stepSim, useVehicle } from './sim.js'
import { Interface, $, toast } from './interface.js'
import { levels, soundStart, soundFrame, fx, pauseAudio } from './audio.js'
const storageKey = 'freeport-night-1'
function load(k) {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}
let keys = {},
  drag = false,
  free = 0,
  time = 0,
  stamp = 0,
  lastMenu = -1,
  lastSpeaker = null,
  lastSave = 0,
  hideUntil = 0
const cv = $('world'),
  saved = load(storageKey),
  software = (() => {
    const canvas = document.createElement('canvas'),
      gl = canvas.getContext('webgl2'),
      dbg = gl?.getExtension('WEBGL_debug_renderer_info')
    return dbg && /SwiftShader|llvmpipe/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
  })()
const game = {
  camera: false,
  fov: 56,
  finder: viewfinder(),
  render(dt = 0) {
    const photo = this.camera && this.started
    const state = photo ? this.finder.scene(this.state) : this.state
    this.view.render(state, time, dt, !this.started, photo, this.fov, photo && this.finder.focus, ui.speaker)
  },
  state: saved?.version === 1 ? { ...newGame(), ...saved } : newGame(),
  started: false,
  hasSave: saved?.version === 1,
  view: null,
  lockedBefore: false,
  opts: {
    quality: software ? 0 : 2,
    volume: 0.75,
    music: true,
    lock: true,
    sense: 1,
    ...load(storageKey + '-opts'),
  },
  slot(index) {
    return load(storageKey + '-' + index)
  },
  backup(index) {
    try {
      localStorage.setItem(storageKey + '-' + index, JSON.stringify(this.state))
      return true
    } catch {
      toast('This browser has no more local storage space.')
      return false
    }
  },
  restore(index) {
    const data = this.slot(index)
    if (data?.version !== 1) return
    this.state = { ...newGame(), ...data }
    this.start()
  },
  save() {
    if (!this.started) return false
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.state))
      this.hasSave = true
      lastSave = time
      return true
    } catch {
      toast('Storage unavailable. Keep this tab open to keep progress.')
      return false
    }
  },
  settings(k) {
    try {
      localStorage.setItem(storageKey + '-opts', JSON.stringify(this.opts))
    } catch {}
    if (k === 'quality') {
      this.view?.graphics(this.opts.quality)
      lastMenu = -1
    }
    levels(this.opts.volume, this.opts.music)
  },
  clear() {
    keys = {}
    drag = false
  },
  capture() {
    if (this.started && this.opts.lock && document.pointerLockElement !== cv)
      cv.requestPointerLock?.()?.catch(() => {})
  },
  release() {
    if (document.pointerLockElement === cv) {
      this.lockedBefore = true
      document.exitPointerLock?.()
    }
  },
  start(reset = false) {
    if (!this.view) return
    if (reset) this.state = newGame()
    if (this.state.ride < 0 && !this.state.dive && !this.state.aboard && !this.state.lift)
      recoverRoom(this.state.player)
    this.camera = false
    this.started = true
    ui.close()
    $('launch').hidden = true
    $('hud').hidden = false
    soundStart()
    this.settings()
    this.save()
    this.capture()
    lastMenu = -1
  },
  title() {
    this.save()
    this.started = false
    this.lockedBefore = false
    ui.close()
    this.release()
    pauseAudio(true)
    $('launch').hidden = false
    $('play').textContent = 'Continue'
    $('status').textContent = 'Saved on this device'
    lastMenu = -1
  },
}
const ui = new Interface(game)
$('play').onclick = () => game.start()
function look(dx, dy) {
  let p = game.state.player
  p.yaw -= dx
  p.pitch = clamp(p.pitch + dy, -0.95, 1.27)
  free = time + 1.6
}
cv.addEventListener(
  'wheel',
  (e) => {
    if (game.camera && !ui.modal) {
      e.preventDefault()
      game.fov = clamp(game.fov + e.deltaY * 0.04, 22, 75)
    }
  },
  { passive: false },
)
cv.addEventListener('mousedown', (e) => {
  if (!game.started || ui.modal) return
  drag = true
  if (e.button === 0 && game.opts.lock) game.capture()
})
cv.addEventListener('contextmenu', (e) => e.preventDefault())
addEventListener('mouseup', () => (drag = false))
addEventListener('mousemove', (e) => {
  if (!game.started || ui.modal || (!drag && document.pointerLockElement !== cv)) return
  look(e.movementX * 0.0026 * game.opts.sense, e.movementY * 0.0024 * game.opts.sense)
})
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === cv) game.lockedBefore = true
  else if (!ui.modal) {
    game.lockedBefore = false
    hideUntil = performance.now() + 200
  }
})
addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return
  const k = e.code
  if (['Space', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Enter', 'KeyW'].includes(k))
    e.preventDefault()
  if (ui.modal) {
    if (!e.repeat) ui.key(k)
    return
  }
  if (!game.started) {
    if (k === 'Enter' && !e.repeat) game.start()
    return
  }
  keys[k] = true
  if (e.repeat) return
  if (k === 'KeyV' || (game.camera && k === 'Escape')) {
    game.camera = !game.camera
    game.fov = 56
    game.finder.reset()
    $('hud').hidden = false
    return
  }
  if (game.camera && game.finder.adjust(k, game.opts.quality)) return
  if (game.camera && ['KeyX', 'KeyE'].includes(k)) {
    if (k === 'KeyE' && getStep(game.state)?.action === 'photo' && eligible(game.state)) {
      game.camera = false
      ui.interact()
    } else shoot(ui, toast, k === 'KeyX')
    return
  }
  if (k === 'KeyQ') {
    game.camera = false
    const s = game.state,
      had = !!s.dive
    toast(changeDepth(s))
    if (s.dive) {
      fx(had ? 'ui' : 'splash')
      game.save()
    }
    return
  }
  if (game.state.dive && !game.camera) {
    const d = game.state.dive
    if (k === 'KeyR') {
      if (d.pulse <= 0.02 && !d.rising) fx('sonar')
      toast(sonar(game.state))
      return
    }
    if (k === 'KeyL') {
      d.torch = !d.torch
      fx('ui')
      toast('Torch ' + (d.torch ? 'on' : 'off'))
      return
    }
  }
  if (k === 'KeyM') ui.map()
  if (k === 'KeyJ') ui.journal()
  if (k === 'KeyP' || (k === 'Escape' && performance.now() > hideUntil)) ui.settings()
  if (k === 'KeyH') $('hud').hidden = !$('hud').hidden
  if (k === 'KeyF') {
    game.camera = false
    toast(useVehicle(game.state))
    fx('ui')
  }
  if (k === 'KeyE') ui.interact()
  if (k === 'Space') jump(game.state)
})
addEventListener('keyup', (e) => delete keys[e.code])
addEventListener('pagehide', () => game.save())
addEventListener('blur', () => {
  game.clear()
  game.save()
})
document.addEventListener('visibilitychange', () => {
  if (game.started) {
    pauseAudio(document.hidden)
    if (document.hidden && !ui.modal) ui.settings()
  }
})
function tick(dt) {
  const s = game.state
  if (!game.started || ui.modal) return
  if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown)
    look(
      (+!!keys.ArrowRight - +!!keys.ArrowLeft) * dt * 2.4,
      (+!!keys.ArrowDown - +!!keys.ArrowUp) * dt * 1.8,
    )
  keys.free = time < free
  const events = [],
    underwater = !!s.dive
  for (let left = dt; left > 0; left -= 1 / 90) stepSim(s, keys, Math.min(left, 1 / 90), events)
  if (underwater && !s.dive) {
    game.camera = false
    game.save()
  }
  for (let e of events) ui.event(e)
  if (time > lastSave + 7) game.save()
}
function frame(now) {
  const dt = clamp((now - stamp) * 0.001, 0.001, software ? 0.25 : 0.12)
  stamp = now
  time += dt
  tick(dt)
  const speaker = ui.speaker ?? null
  if (
    (game.started && !ui.modal) ||
    lastMenu < 0 ||
    speaker !== lastSpeaker ||
    ((!game.started || speaker) && !software && time - lastMenu > (speaker ? 0.031 : 0.05))
  ) {
    lastSpeaker = speaker
    if (game.started || !software) game.render(dt)
    lastMenu = time
  }
  ui.update(time)
  if (game.started) soundFrame(game.state, dist(game.state.player, find('case')), !!ui.modal)
  requestAnimationFrame(frame)
}
addEventListener('resize', () => {
  lastMenu = -1
  if (ui.modal === 'map') ui.map()
})
try {
  // The first painted frame is captured from the game at full resolution.
  // Software GL can go straight to play without compiling a second menu view.
  const stage = async (percent, label) => {
    $('loading').firstElementChild.style.width = percent + '%'
    $('status').textContent = label
    await new Promise((resolve) => setTimeout(resolve, 18))
  }
  await stage(8, 'Reading harbour chart')
  game.view = await createView(cv, game.opts.quality, stage)
  await stage(96, 'Opening the port')
  if (!software) {
    game.view.render(game.state, 0, 0.033, true)
    $('launch').classList.add('live')
  }
  $('loading').hidden = true
  lastMenu = 0
  $('status').textContent = game.hasSave
    ? 'Local save  ·  Day ' + game.state.day
    : 'Single player   /   Local autosave'
  $('play').disabled = false
  $('play').textContent = game.hasSave ? 'Continue' : 'Step ashore'
  if (game.hasSave)
    $('tag').textContent =
      game.state.ch === 12
        ? 'The night line is open. The city is yours.'
        : 'Return to your investigation in Freeport.'
  requestAnimationFrame(frame)
} catch (e) {
  console.error(e)
  $('loading').hidden = true
  $('status').textContent = 'Check WebGL 2 and reload over HTTP.'
  $('play').textContent = 'Unable to load harbour'
}
