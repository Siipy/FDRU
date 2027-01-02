let ctx, master, noise, eng, motor, wind, windGain
let track, marina
let playing = false,
  vol = 1,
  music = true,
  last = 0,
  ring = 0,
  zone = 0
export function soundStart() {
  if (!ctx) {
    track = new Audio(new URL('./assets/tide.mp3', import.meta.url))
    marina = new Audio(new URL('./assets/marina.mp3', import.meta.url))
    track.loop = marina.loop = true
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    let buf = noise.getChannelData(0)
    for (let i = 0; i < buf.length; i++) buf[i] = Math.random() * 2 - 1
    eng = ctx.createOscillator()
    eng.type = 'triangle'
    motor = ctx.createGain()
    motor.gain.value = 0
    eng.connect(motor)
    motor.connect(master)
    eng.start()
    wind = ctx.createBufferSource()
    wind.buffer = noise
    wind.loop = true
    let f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 660
    windGain = ctx.createGain()
    windGain.gain.value = 0
    wind.connect(f)
    f.connect(windGain)
    windGain.connect(master)
    wind.start()
  }
  ctx.resume().catch(() => {})
  playing = true
  levels(vol, music)
  for (let a of [marina, track]) a.play().catch(() => {})
}
export function levels(volume, song) {
  vol = volume
  music = song
  if (!ctx) return
  master.gain.value = vol
  marina.volume = vol * 0.78
  track.volume = song ? vol * 0.23 : 0
}
export function pauseAudio(paused) {
  if (!playing) return
  if (paused) {
    ctx.suspend()
    track.pause()
    marina.pause()
  } else soundStart()
}
function cue(hz, end, dur, amp = 0.1, wait = 0, type = 'sine') {
  if (!ctx) return
  let src,
    f,
    t = ctx.currentTime + wait,
    g = ctx.createGain()
  g.connect(master)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(amp, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  if (type === 'noise') {
    src = ctx.createBufferSource()
    src.buffer = noise
    f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    src.connect(f)
    f.connect(g)
  } else {
    src = ctx.createOscillator()
    src.type = type
    src.connect(g)
    f = src
  }
  f.frequency.setValueAtTime(hz, t)
  f.frequency.exponentialRampToValueAtTime(end, t + dur)
  src.start(t)
  src.stop(t + dur + 0.03)
}
export function fx(type) {
  if (type === 'station') {
    cue(1348, 1336, 0.94, 0.064)
    cue(2728, 2698, 0.49, 0.028)
    cue(170, 79, 0.199, 0.17, 0.067, 'noise')
  } else if (type === 'sonar') {
    cue(1027, 888, 0.82, 0.094)
    cue(1004, 863, 0.91, 0.039, 0.415)
    cue(987, 847, 1.1, 0.016, 0.84)
  } else if (type === 'air') {
    cue(338, 327, 0.26, 0.137)
    cue(338, 327, 0.26, 0.137, 0.31)
  } else if (type === 'horn') {
    cue(330, 311, 0.45, 0.09, 0, 'triangle')
    cue(410, 405, 0.42, 0.08, 0, 'triangle')
  } else if (type === 'chapter' || type === 'ending') {
    cue(550, 552, 1.4, 0.13)
    cue(824, 824, 1.3, 0.084, 0.12)
  } else if (type === 'advance') cue(680, 890, 0.35, 0.065)
  else if (['land', 'bump', 'fail'].includes(type)) {
    cue(123, 42, 0.32, 0.22)
    cue(990, 95, 0.25, 0.24, 0, 'noise')
  } else if (type === 'splash' || type === 'climb') cue(4100, 250, 0.61, 0.23, 0, 'noise')
  else cue(810, 530, 0.08, 0.047)
}
export function soundFrame(s, near, paused) {
  if (!ctx) return
  let t = ctx.currentTime,
    p = s.player,
    v = s.cars[s.ride],
    wet = s.weather === 'Rain'
  motor.gain.setTargetAtTime(
    s.lift && !paused ? 0.043 : !v || paused ? 0 : 0.064 + 0.056 * (p.speed / 23),
    t,
    0.15,
  )
  eng.frequency.setTargetAtTime(
    s.lift ? 75 + Math.sin(t * 2.67) : 41 + p.speed * 4.6 + Math.sin(t * 21) * 1.5,
    t,
    0.09,
  )
  if (s.dive) {
    windGain.gain.setTargetAtTime(paused ? 0.006 : 0.083 + p.speed * 0.011, t, 0.28)
    marina.volume = 0
    track.volume *= 0.91
    zone = 0
    if (!paused && t > last) {
      last = t + 2.8 - p.speed * 0.19
      cue(143, 443, 1.17, 0.191, 0, 'noise')
      for (let j = 0; j < 6; j++) {
        const hz = 211 + Math.random() * 139
        cue(hz, hz * 2.33, 0.082, 0.036, 0.166 + j * 0.112 + Math.random() * 0.063)
      }
    }
    return
  }
  windGain.gain.setTargetAtTime((s.lift ? 0.092 : 0) + (wet ? 0.24 : 0.014 + p.speed * 0.004), t, 0.3)
  if (!v && p.grounded && p.speed > 0.6 && t > last && !paused) {
    last = t + (p.y < 0 ? 0.56 : Math.max(0.21, 0.97 / p.speed))
    if (p.y < 0) cue(1700, 470, 0.48, 0.16, 0, 'noise')
    else {
      cue(1300, 92, 0.131, 0.204, 0, 'noise')
      cue(104, 59, 0.112, 0.09)
    }
  }
  if (t > ring && !s.ch && !s.step && near < 28 && !paused) {
    ring = t + 3.63
    for (let k = 0; k < 3; k++) cue(920, 980, 0.31, 0.16 * (1 - near / 30), k * 0.25)
  }
  // Let the waterfront breathe between musical passages on long walks.
  const shift = s.clock % 204
  const h = music
    ? (paused ? 0.055 : v ? 0.29 : s.mission || s.job?.kind === 'run' ? 0.23 : shift < 68 ? 0.17 : 0) * vol
    : 0
  track.volume += 0.05 * (h - track.volume)
  if (t > zone) {
    zone = t + 7
    marina.volume = vol * (p.z > 20 || Math.abs(p.x - 82) < 20 ? 0.92 : 0.34)
  }
}
