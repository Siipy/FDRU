import { islands, find, dist, pi, region, ground, nearby, inside } from './layout.js'
import { fx } from './audio.js'
import { clock, teleport, rest } from './sim.js'

// The three lenses. Each panel is scrambled from its solved state.
const patterns = { fort: [0, 5, 7], luna: [1, 3, 4, 8], vela: [0, 1, 2, 4, 6, 7] }
const descriptions = {
  fort: 'The west garrison was the first to see the flood coming. Below the lamp someone has carved a figure eight, two rings that touch.',
  luna: 'A third of the lighthouse crew came here to raise the flag. A brass triangle with three sides is welded into the switch plate.',
  vela: 'Six shutter blades surround a glass eye. The last keeper left her wedding ring on the spindle.',
}
export function toggleLight(board, n) {
  const row = Math.floor(n / 3),
    col = n % 3
  for (let i = 0; i < 9; i++)
    if (Math.abs(Math.floor(i / 3) - row) + Math.abs((i % 3) - col) < 2) board[i] = !board[i]
  return board
}
export function scramble(id) {
  return patterns[id].reduce((b, n) => toggleLight(b, n), Array(9).fill(true))
}
function pin(ui, o) {
  ui.s.waypoint = { ...o }
  ui.close()
}
function circuit(ui, a) {
  let board = scramble(a.id),
    moves = 0
  ui.panel(
    'circuit',
    'The three lenses',
    a.name,
    'Light all nine lamps. Each switch flips itself and its neighbours above, below and to either side. Click a tile or use the numbered keys.',
  )
  let grid = document.createElement('section')
  grid.className = 'lamps'
  ui.list.appendChild(grid)
  let status = document.createElement('p'),
    tiles = []
  const draw = () => {
    tiles.forEach((b, i) => {
      b.classList.toggle('lit', board[i])
      b.setAttribute('aria-pressed', board[i])
    })
    status.textContent = board.filter(Boolean).length + ' of 9 lit  ·  ' + moves + ' switches'
  }
  for (let i = 0; i < 9; i++)
    tiles.push(
      ui.btn(
        String(i + 1),
        () => {
          toggleLight(board, i)
          moves++
          draw()
          if (board.every(Boolean)) {
            ui.s.lamps.push(a.id)
            ui.s.cash += 95
            fx('chapter')
            ui.g.save()
            station(ui, a)
          }
        },
        '',
        false,
        false,
        grid,
      ),
    )
  ui.list.appendChild(status)
  ui.btn('Reset panel', () => circuit(ui, a), '↻')
  ui.btn('Read the logbook', () => {
    status.textContent =
      'Start over and press these keys in any order: ' + patterns[a.id].map((n) => n + 1).join(' · ')
  })
  draw()
}
export function station(ui, spot) {
  const a = islands.find((a) => a.id === spot.id),
    s = ui.s
  if (!s.lamps.includes(a.id)) {
    circuit(ui, a)
    return
  }
  ui.panel(
    'text',
    'The three lenses  /  ' + s.lamps.length + ' of 3',
    a.name + ' · ' + a.code,
    descriptions[a.id] +
      ' The light is on. Each working station earns €95. The keeper left a vault by the west breakwater.',
  )
  for (let b of islands) if (!s.lamps.includes(b.id)) ui.btn('Pin ' + b.name, () => pin(ui, find(b.id)), '◆')
  if (!s.vault) ui.btn('Mark the keepers’ vault', () => pin(ui, find('vault')), '◆', s.lamps.length === 3)
  if (s.vault) passage(ui)
  ui.btn('Leave', () => ui.close(), 'Esc')
}
export function vault(ui) {
  const s = ui.s
  if (s.vault) {
    ui.panel(
      'ferry',
      'Keepers’ guild',
      'Night launch',
      'Your brass token pays for a crossing to the three islands or berth six.',
    )
    passage(ui)
    return
  }
  ui.panel(
    'vault',
    'The three lenses  /  ' + s.lamps.length + ' of 3',
    'Keepers’ vault',
    'An engraved compass points along the coast. “Visit each island. Read the station numbers from the setting sun towards the rising sun.”',
  )
  if (s.lamps.length < 3) {
    for (let a of islands)
      if (!s.lamps.includes(a.id)) ui.btn('Pin ' + a.name, () => pin(ui, find(a.id)), '◆')
    return
  }
  for (let n of ['683', '836', '638', '368'])
    ui.btn(n.split('').join(' · '), () => {
      if (n !== '836') {
        ui.panel(
          'text',
          'Locked',
          'The keeper’s clue',
          'Sunset is in the west. The digits are in the island log in your journal.',
        )
        ui.btn('Try again', () => vault(ui), 'E')
        return
      }
      s.vault = true
      s.cash += 400
      fx('chapter')
      ui.g.save()
      ui.panel(
        'text',
        'The three lenses  /  Complete',
        'A token and €400',
        'The vault opens. A map shows the last night launches. The token in your hand is good for free passage from any lamp station or this vault.',
      )
      ui.btn('View routes', () => vault(ui), 'E', true)
    })
}
function passage(ui) {
  let s = ui.s
  for (let o of [...islands.map((a) => find(a.id)), find('berth'), find('vault')]) {
    if (dist(s.player, o) < 8) continue
    ui.btn(
      'Sail to ' + o.name.split(' · ')[0],
      () => {
        teleport(s, { x: o.x, z: o.z - 2, y: 0 }, pi)
        s.waypoint = null
        rest(s, 0.4)
        ui.close()
      },
      'Free',
      false,
      !!s.mission || !!s.job,
    )
  }
  if (s.job || s.mission) ui.add('<p>Finish the active challenge to sail with the keepers.</p>')
}

export const assignments = [
  ['The clock face', -25, 24, -20, 36, 90],
  ['Arsenale gantry', 248, 16, 104, 30, 95],
  ['West light', -127, 16, 110, 40, 95],
  ['North bell', -14, 23, -141, 32, 80],
  ['Three crowns', -213, 5, 236, 35, 120],
  ['Luna lamp', -7, 7, 234, 32, 90],
  ['Punta Vela light', 185, 16, 238, 38, 120],
  ['Mirna at anchor', -63, 4, 150, 36, 120],
]
export function photoTarget(s) {
  if (s.dive) return null
  let p = s.player
  for (let [i, [title, x, y, z, range]] of assignments.entries()) {
    if (i === 7 && (s.ch < 9 || (s.ch === 9 && s.step < 3))) continue
    let d = Math.hypot(x - p.x, z - p.z),
      alt = p.y + (s.ride < 0 ? 1.65 : 2.2)
    if (d > range || d < 5) continue
    let dif = p.yaw - Math.atan2(p.x - x, p.z - z)
    if (Math.cos(dif) < 0.984 || Math.abs(p.pitch - Math.atan2(alt - y, d)) > 0.18) continue
    let hidden = false
    for (let j = 2; j < d - 5; j += 1) {
      const u = p.x + ((x - p.x) * j) / d,
        v = p.z + ((z - p.z) * j) / d,
        h = alt + ((y - alt) * j) / d
      if (
        ground(u, v) > h ||
        nearby(u, v).some(
          (a) => inside(a, u, v) && a.top > h && a.base < h && Math.hypot(x - a.x, z - a.z) > 5,
        )
      ) {
        hidden = true
        break
      }
    }
    if (!hidden) return { title, i }
  }
}
export function shoot(ui, notify, download = false) {
  const s = ui.s,
    cv = ui.g.view.renderer.domElement
  ui.g.render()
  const shot = photoTarget(s)
  if (download) {
    const a = document.createElement('a')
    a.href = cv.toDataURL('image/jpeg', 0.95)
    a.download = 'Freeport-Day-' + s.day + '-' + Date.now() + '.jpg'
    a.click()
    notify('Postcard saved to downloads')
    return
  }
  if (!shot) {
    notify('Frame a commission subject or use X to download a personal shot.')
    return
  }
  const target = s.album.find((v) => v.i === shot.i)
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round((512 * cv.height) / cv.width)
  c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height)
  const entry = {
    i: shot.i,
    title: shot.title,
    place: region(s.player),
    time: clock(s) + (ui.g.finder.preview ? ' · Study' : ''),
    data: c.toDataURL('image/jpeg', 0.82),
  }
  if (target) Object.assign(target, entry)
  else {
    s.album.push(entry)
    s.cash += s.favours.pressclub ? 90 : 65
    if (s.album.length === assignments.length) s.cash += 350
  }
  fx('chapter')
  ui.g.save()
  notify(
    target
      ? 'Plate replaced'
      : shot.title +
          ' · +€' +
          ((s.favours.pressclub ? 90 : 65) + (s.album.length === assignments.length ? 350 : 0)),
  )
}
export function portfolio(ui) {
  let s = ui.s
  ui.panel(
    'portfolio',
    'Sol’s commission  /  ' + s.album.length + ' of 8',
    'City portraits',
    'Press V to raise the camera. Centre a subject within range. Press E to file your shot for €65. A complete album earns €350. Use X for a personal JPEG of any view.',
    false,
    true,
  )
  for (let [i, [title, x, y, z, d]] of assignments.entries()) {
    let a = s.album.find((v) => v.i === i),
      row = document.createElement('div')
    row.className = 'row'
    ui.list.appendChild(row)
    if (a) {
      let img = new Image()
      img.width = 188
      img.alt = title
      img.src = a.data
      row.appendChild(img)
    }
    let line = document.createElement('div')
    line.textContent =
      title + (a ? ' · ' + a.place + ' ' + a.time : i === 7 ? ' · After the rescue' : ' · Within ' + d + ' m')
    row.appendChild(line)
    ui.btn('Pin subject', () => pin(ui, { x, y, z, name: title }), '◆', false, false, row)
  }
  ui.btn('Back to journal', () => ui.journal())
}
