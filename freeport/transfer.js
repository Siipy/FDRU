// A transfer is one game, including the in-world album. It contains no
// preferences or other browser data. Never use a selected file as live state
// until it has been checked and the player has confirmed the replacement.
import { campaign, getStep } from './story.js'
import { gear, newGame } from './sim.js'
import { islands, vehicles, find, region } from './layout.js'
import { survey } from './diving.js'
import { locations } from './deck.js'
import { trip } from './funivia.js'

const format = 'FREEPORT / The night register'
const maxBytes = 5 * 1024 * 1024
export const encodeGame = (state) => JSON.stringify({ game: format, revision: 1, state })
const check = (value) => {
  if (!value) throw new Error('Invalid FREEPORT save')
}
const number = (x, lo = -1e10, hi = 1e10) => Number.isFinite(x) && x >= lo && x <= hi
const integer = (x, lo = 0, hi = 1e10) => Number.isInteger(x) && number(x, lo, hi)
const list = (value, limit) => Array.isArray(value) && value.length <= limit
const text = (x) => typeof x === 'string' && x.length > 0 && x.length <= 255
const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
function nums(o, keys) {
  check(obj(o) && keys.every((k) => number(o[k])))
}
function here(o) {
  check(obj(o) && number(o.x, -365, 365) && number(o.z, -410, 330))
}
function series(a, allowed) {
  check(list(a, allowed.length) && new Set(a).size === a.length && a.every((id) => allowed.includes(id)))
}
// A small bounded JSON tree. Values later used in labels must be plain text.
// The only inline media allowed in the format are local JPEG album entries.
function tree(v, level = 0) {
  check(level < 8)
  if (v === null || typeof v === 'boolean') return
  if (typeof v === 'number') return check(number(v))
  if (typeof v === 'string') {
    if (v.startsWith('data:image/jpeg;base64,')) {
      check(v.length <= 1500000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v))
    } else check(v.length <= 1024 && !/[<>&"\u0000-\u001f]/.test(v))
    return
  }
  check(Object.keys(v).length <= 320)
  for (const [k, x] of Object.entries(v)) {
    check(/^[a-zA-Z0-9_-]{1,36}$/.test(k) && !Object.hasOwn(Object.prototype, k) && k !== 'prototype')
    tree(x, level + 1)
  }
}
const checks = ['job', 'race', 'run', 'sail', 'cab', 'taxi', 'errand']
const returns = (r) => integer(r, -1, vehicles.length - 1) && (r === -1 || vehicles[r]?.boat)
export function decodeGame(raw) {
  check(typeof raw === 'string' && raw.length <= maxBytes)
  const pack = JSON.parse(raw)
  check(pack?.game === format && pack.revision === 1 && pack.state?.version === 1)
  const s = pack.state
  tree(s)
  const initial = newGame()
  check(Object.keys(initial).every((k) => Object.hasOwn(s, k)))
  check(Object.keys(s).every((k) => Object.hasOwn(initial, k) || k === 'guidance'))
  for (const k of ['cash', 'day', 'fish', 'jobs', 'fails']) check(integer(s[k]))
  for (const k of ['clock', 'hour', 'travel', 'wanted', 'liftOffset']) check(number(s[k], 0))
  check(s.day > 0 && s.hour < 24 && ['Rain', 'Clear'].includes(s.weather))
  check(
    typeof s.vault === 'boolean' &&
      typeof s.focus === 'boolean' &&
      [true, false, undefined].includes(s.guidance),
  )
  check(
    integer(s.ch, 0, campaign.length) &&
      integer(s.step, 0, s.ch === campaign.length ? 0 : campaign[s.ch].steps.length - 1),
  )
  check(
    obj(s.choices) &&
      Object.entries(s.choices).every(
        ([k, v]) =>
          ['ally', 'confidant', 'tape', 'ending'].includes(k) && integer(v, 0, k === 'ending' ? 2 : 1),
      ),
  )
  if (s.ch === campaign.length) check(integer(s.choices.ending, 0, 2))
  check(list(s.progress, 128))
  for (const beat of s.progress)
    check(list(beat, 2) && integer(beat[0]) && integer(beat[1]) && campaign[beat[0]]?.steps[beat[1]])
  check(integer(s.coat, 0, 6) && list(s.stock, 3) && s.stock.length === 3 && s.stock.every((n) => integer(n)))
  series(
    s.gear,
    gear.map((g) => g[0]),
  )
  series(
    s.cards,
    Array.from({ length: 16 }, (_, i) => 'card' + i).filter((id) => find(id)),
  )
  series(
    s.lamps,
    islands.map((a) => a.id),
  )
  series(
    s.shipNotes,
    locations.map((a) => a.id),
  )
  series(
    s.salvage,
    survey.map((a) => a.id),
  )
  check(obj(s.record) && Object.entries(s.record).every(([id, n]) => checks.includes(id) && number(n, 0)))
  check(
    obj(s.favours) &&
      Object.entries(s.favours).every(
        ([id, n]) => ['kitchen', 'garage', 'pressclub', 'orchard'].includes(id) && integer(n),
      ),
  )
  check(list(s.album, 8) && new Set(s.album.map((o) => o.i)).size === s.album.length)
  for (const a of s.album) {
    check(integer(a.i, 0, 7) && text(a.title) && text(a.place) && text(a.time))
    check(typeof a.data === 'string' && a.data.startsWith('data:image/jpeg;base64,'))
  }
  const p = s.player
  here(p)
  nums(p, ['y', 'floor', 'phase', 'speed', 'pitch', 'yaw', 'face', 'vy'])
  check(number(p.y, -75, 125) && typeof p.grounded === 'boolean' && (p.gait == null || number(p.gait)))
  check(
    list(s.cars, initial.cars.length) &&
      s.cars.length === initial.cars.length &&
      integer(s.ride, -1, vehicles.length - 1),
  )
  for (const [i, c] of s.cars.entries()) {
    const original = initial.cars[i]
    here(c)
    check(
      c.model === original.model && c.route === original.route && c.boat === original.boat && number(c.yaw),
    )
    if (c.route != null) nums(c, ['speed', 'at'])
    if (c.speed != null || i === s.ride) check(number(c.speed, -80, 80))
  }
  check(list(s.walkers, initial.walkers.length) && s.walkers.length === initial.walkers.length)
  for (const [i, w] of s.walkers.entries()) {
    here(w)
    nums(w, ['yaw', 'at', 'pace', 'wait'])
    check(w.path === initial.walkers[i].path && (w.face == null || number(w.face)))
  }
  if (s.waypoint !== null) {
    here(s.waypoint)
    check(text(s.waypoint.name) && number(s.waypoint.y))
    if (s.waypoint.id != null) check(text(s.waypoint.id))
  }
  if (s.job !== null) {
    const j = s.job
    check(checks.includes(j.kind) && text(j.name) && ['foot', 'car', 'boat'].includes(j.mode))
    check(list(j.stops, 32) && integer(j.index, 0, j.stops.length - 1))
    nums(j, ['time', 'pay', 'limit'])
    for (const q of j.stops) {
      here(q)
      check(number(q.y) && text(q.name))
    }
  }
  if (s.mission !== null) {
    const m = s.mission
    check(
      integer(m.reset, 0, s.step) && [!!m.tail, !!m.sneak, number(m.timer, 0)].filter(Boolean).length === 1,
    )
    if (m.tail) {
      check(number(m.at, 0))
      here(s.tail)
      nums(s.tail, ['yaw', 'y'])
      check(text(s.tail.name))
    }
  }
  check(!!s.mission?.tail === !!s.tail && !!s.tail === (getStep(s)?.action === 'tail'))
  check(list(s.guards, 3) && s.guards.length === (s.mission?.sneak ? 3 : 0))
  for (const g of s.guards) {
    here(g)
    nums(g, ['r', 'y', 'yaw'])
  }
  check([s.ride >= 0, s.aboard !== null, s.dive !== null, s.lift !== null].filter(Boolean).length <= 1)
  if (s.aboard !== null) {
    here(s.aboard)
    check(returns(s.aboard.ride) && number(s.aboard.yaw))
  }
  if (s.dive !== null) {
    const d = s.dive
    here(d.entry)
    check(returns(d.entry.ride))
    nums(d, ['age', 'pulse', 'stroke', 'capacity', 'air'])
    check(d.capacity > 0 && ['emergency', 'rising', 'torch'].every((k) => typeof d[k] === 'boolean'))
    series(
      d.bag,
      survey.map((a) => a.id),
    )
    if (d.echo) here(d.echo)
    if (d.path) here(d.path)
  }
  if (s.lift !== null)
    check(
      integer(s.lift.to, 0, 1) &&
        integer(s.lift.car, 0, 1) &&
        number(s.lift.elapsed, 0, trip) &&
        !s.job &&
        !s.mission,
    )
  return s
}

export function transferButtons(ui, notify) {
  const g = ui.g
  ui.add('<h3>Move to another browser</h3>')
  if (g.started || g.hasSave)
    ui.btn(
      'Download current save',
      () => {
        const a = document.createElement('a')
        const data = new Blob([encodeGame(g.state)], { type: 'application/json' })
        a.href = URL.createObjectURL(data)
        a.download = 'FREEPORT-Day-' + g.state.day + '-' + Date.now() + '.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        notify('Save exported · Keep the JSON file with your game')
      },
      'JSON',
    )
  const open = ui.btn(
    'Import a save',
    () => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json,application/json'
      input.onchange = async () => {
        const file = input.files[0]
        if (!file || !open.isConnected) return
        try {
          check(file.size <= maxBytes)
          const s = decodeGame(await file.text())
          if (!open.isConnected || ui.modal !== 'slots') return
          ui.panel(
            'import',
            'Day ' + s.day + '   /   ' + region(s.player) + '   /   €' + s.cash,
            campaign[s.ch]?.name || 'Free roam',
            'Import this game' +
              (s.album.length
                ? ' and its ' + s.album.length + ' saved photograph' + (s.album.length === 1 ? '' : 's')
                : '') +
              '? This replaces the autosave. Your three manual slots will stay as they are.',
          )
          ui.btn('Cancel', () => ui.slots())
          ui.btn(
            'Import and play',
            () => {
              if (!g.view) {
                notify('Wait for the harbour to finish loading.')
                return
              }
              g.state = s
              g.start()
            },
            '↵',
            true,
          )
        } catch {
          if (open.isConnected && ui.modal === 'slots')
            notify('This file is not a valid FREEPORT save. Your game is unchanged.')
        }
      }
      input.click()
    },
    'Choose file',
  )
}
