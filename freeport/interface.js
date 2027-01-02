import { transferButtons } from './transfer.js'
import { boardLift, arrive, trip, terminal } from './funivia.js'
import { surveyLog, surfaceReport, retrieve, gauge } from './survey.js'
import { survey, nearSite, found } from './diving.js'
import { deckAction, inPort, boarding } from './deck.js'
import { inspectShip, logbook } from './manifest.js'
import { projects } from './coop.js'
import { station, vault, portfolio, photoTarget } from './extra.js'
import {
  islands,
  spots,
  find,
  ward,
  region,
  ground,
  altitude,
  dist,
  clamp,
  valid,
  pi,
  locals,
  vehDefs,
} from './layout.js'
import {
  clock,
  current,
  target,
  eligible,
  advance,
  fail,
  teleport,
  gear,
  goods,
  price,
  rest,
  jobSpec,
  beginJob,
  nearbyCar,
  useVehicle,
} from './sim.js'
import { getStep, campaign, scraps, finale } from './story.js'
import { drawChart, visiblePOI } from './chart.js'
import { levels, fx } from './audio.js'
export const $ = (id) => document.getElementById(id)
const msg = (id, str) => {
  if ($(id).innerHTML !== str) $(id).innerHTML = str
}
let timeout
export function toast(str) {
  $('toast').textContent = str
  $('toast').classList.add('on')
  clearTimeout(timeout)
  timeout = setTimeout(() => $('toast').classList.remove('on'), 3200)
}
const actions = ['job', 'race', 'run', 'sail', 'cab', 'taxi'],
  names = ['Amber', 'Lagoon', 'Vermilion', 'Ink', 'Chalk', 'Olive', 'Shipwright']
const gossip = {
  lia: 'Pensione Sei has kept a bed for the last passenger since my grandfather ran this quay. Room and board, no questions.',
  ves: 'There’s a skiff beside the pier where you came in. Press F near the rail to take it. You can climb out of the water anywhere.',
  pia: 'Try fishing off the piers. The exchange pays on the spot. A braided line changes everything.',
  ivo: 'Infrared film? Our survey lens picks out old photographs on the map. Ask at the Officina.',
  nona: 'Every four hours the prices change. The hill market loves coffee and the fish exchange pays dearly for saffron.',
  teo: 'There’s a ladder of roofs along the canal. Start on the stone stairs and take the gaps at a run.',
  ren: 'A good run of deliveries pays for new shoes in a day. Look for the P across from the ferry.',
  mar: 'Every yellow bus sign takes you to the other districts. I keep a car on the road just east of here, too.',
  sol: 'I’ve lost a roll of film. Sixteen prints scattered from the north cliffs to the breakwater. Each one tells a little more of the story.',
}
export class Interface {
  constructor(game) {
    this.g = game
    this.modal = ''
    this.speaker = null
    this.locked = false
    this.next = 0
    this.stamp = 0
    this.photos = 0
    this.zoom = 1
    $('guide').onclick = () => this.guide()
    $('config').onclick = () => this.settings()
    $('veil').addEventListener('click', (e) => {
      if (e.target === $('veil')) this.close()
    })
  }
  get s() {
    return this.g.state
  }
  panel(type, num, title, desc = '', talk = false, wide = false) {
    this.modal = type
    this.speaker = null
    this.meter = null
    $('toast').classList.remove('on')
    this.g.release()
    this.g.clear()
    $('veil').hidden = false
    $('veil').className = talk ? 'talk' : ''
    $('hud').hidden = true
    let panel = $('panel')
    panel.className = wide ? 'wide' : ''
    panel.innerHTML =
      '<button class="close" aria-label="Close">ESC &nbsp; ×</button><div class="num">' +
      num +
      '</div><h2>' +
      title +
      '</h2>' +
      (desc ? '<p class="' + (talk ? 'quote' : '') + '">' + desc + '</p>' : '')
    panel.querySelector('button').onclick = () => this.close()
    panel.scrollTop = 0
    this.list = panel
    this.buttons = []
  }
  add(html) {
    this.list.insertAdjacentHTML('beforeend', html)
  }
  btn(label, click, detail = '', main = false, disabled = false, parent = this.list) {
    let b = document.createElement('button')
    b.innerHTML = '<div>' + label + '</div>' + (detail ? '<span>' + detail + '</span>' : '')
    if (main) b.className = 'main'
    b.disabled = disabled
    b.onclick = () => {
      fx('ui')
      click()
    }
    parent.appendChild(b)
    this.buttons.push(b)
    return b
  }
  close() {
    let was = this.modal
    this.modal = ''
    this.speaker = null
    this.meter = null
    $('veil').hidden = true
    this.g.clear()
    $('hud').hidden = !this.g.started
    if (this.g.started && was) {
      this.g.save()
      if (this.g.opts.lock && this.g.lockedBefore) this.g.capture()
    }
  }
  key(code) {
    if (
      code === 'Escape' ||
      (code === 'KeyM' && this.modal === 'map') ||
      (code === 'KeyJ' && this.modal === 'journal')
    ) {
      this.close()
      return
    }
    if (this.modal === 'map' && code === 'Slash') {
      $('lookup').focus()
      return
    }
    let i = Number(code.replace('Digit', '')) - 1
    if (i >= 0 && i < 9) this.buttons.filter((b) => !b.hidden)[i]?.click()
    else if (['Space', 'Enter', 'KeyE'].includes(code)) {
      let active = document.activeElement
      if (this.buttons.includes(active)) active.click()
      else if (
        this.modal === 'timing' ||
        this.buttons.length === 1 ||
        ['ship', 'surface', 'text'].includes(this.modal) ||
        this.modal === 'fail'
      )
        this.buttons[0]?.click()
    }
  }
  guide() {
    this.panel('guide', 'Field guide', 'Moving through Freeport')
    for (let [k, v] of [
      ['W A S D', 'Walk · steer · reverse'],
      ['Mouse or arrows', 'Look around · drag to orbit'],
      ['Click scene / Esc', 'Capture / release mouse'],
      ['Shift / C', 'Sprint / walk slowly'],
      ['Space', 'Jump · brake · timed actions'],
      ['E / 1–9', 'Interact · choose replies'],
      ['F', 'Enter or leave car / skiff'],
      ['Q', 'Dive from water or skiff · surface'],
      ['C / Space', 'Descend / rise on a dive'],
      ['R / L', 'Ping sonar / switch dive torch'],
      ['M', 'Chart, routes, search & waypoints'],
      ['Drag / wheel on chart', 'Pan / zoom around cursor'],
      ['J', 'Journal, jobs & recovery'],
      ['P / Esc', 'Pause & settings'],
      ['V / wheel', 'Photo mode / zoom'],
      ['T / R in photo mode', 'Preview time of day / weather'],
      ['B in photo mode', 'Focus at centre · Balanced or High'],
      ['E / X', 'File a commission / download JPEG'],
      ['H', 'Hide or show HUD'],
    ])
      this.add(
        '<div class="row"><strong>' + k + '</strong><div style="text-align:right">' + v + '</div></div>',
      )
    this.add(
      '<p>The yellow diamond follows the story. Blue marks are optional. Step through shop doors to trade. Swim up to any quay to climb out. Visit a B stop for the bus or a ▲ for the cable car. All districts are open from the start.</p>',
    )
    this.btn('Got it', () => this.close(), '↵', true)
  }
  settings() {
    let g = this.g,
      o = g.opts
    this.panel('settings', 'System  /  ' + (g.started ? 'Paused' : 'Freeport'), 'Settings')
    for (let [label, k, values, names] of [
      ['Graphics', 'quality', [0, 1, 2], ['Low', 'Balanced', 'High + reflections']],
      ['Sound', 'volume', [0, 0.25, 0.5, 0.75, 1], ['Off', '25%', '50%', '75%', '100%']],
      ['Score', 'music', [false, true], ['Off', 'On']],
      ['Click to capture mouse', 'lock', [false, true], ['Off', 'On']],
      ['Look sensitivity', 'sense', [0.6, 1, 1.5, 2], ['Slow', 'Normal', 'Fast', 'Faster']],
    ]) {
      let i = values.indexOf(o[k])
      this.btn(
        label,
        () => {
          o[k] = values[(i + 1) % values.length]
          g.settings(k)
          this.settings()
        },
        names[i] + '  ›',
      )
    }
    this.add(
      '<p class="detail">Balanced adds shadows and bloom. High adds contact shading and reflections on water and wet streets. Choose Low for slower hardware.</p>',
    )
    this.btn('Controls', () => this.guide(), '↗')
    if (g.started) {
      this.btn('Field journal', () => this.journal(), 'J')
      this.btn('Save & return to title', () => this.g.title())
    }
    this.btn('Saved games', () => this.slots(), '3 slots')
    if (g.hasSave)
      this.btn('Start over', () => {
        this.panel(
          'reset',
          'New game',
          'Replace this save?',
          'Your autosave will be replaced. Copies stored in the three manual slots will be kept.',
        )
        this.btn('Keep progress', () => this.close(), '', true)
        this.btn('Erase this save and restart', () => g.start(true))
      })
    this.btn(g.started ? 'Return to city' : 'Back', () => this.close(), 'Esc', true)
  }
  slots() {
    const g = this.g
    this.panel(
      'slots',
      'Local storage',
      'Saved games',
      'Keep up to three separate copies of your progress on this device. Loading one replaces the current autosave.',
    )
    for (let i = 1; i <= 3; i++) {
      let copy = g.slot(i)
      this.add('<h3>' + i + ' · ' + (copy ? campaign[copy.ch]?.name || 'Free roam' : 'Empty') + '</h3>')
      if (copy) {
        this.add(
          '<div class="detail">Day ' + copy.day + ' · ' + region(copy.player) + ' · €' + copy.cash + '</div>',
        )
        this.btn('Load slot ' + i, () => {
          this.panel(
            'confirm',
            'Load saved game',
            'Load slot ' + i + '?',
            'Your current autosave will be replaced.',
          )
          this.btn('Cancel', () => this.slots())
          this.btn('Load game', () => g.restore(i), '↵', true)
        })
      }
      if (g.started)
        this.btn(
          copy ? 'Overwrite slot ' + i : 'Save in slot ' + i,
          () => {
            let write = () => {
              if (g.backup(i)) {
                this.slots()
                toast('Game saved in slot ' + i)
              }
            }
            if (!copy) {
              write()
              return
            }
            this.panel(
              'confirm',
              'Manual save',
              'Replace slot ' + i + '?',
              'The previous copy in this slot will be lost.',
            )
            this.btn('Cancel', () => this.slots())
            this.btn('Replace', write)
          },
          '',
          !copy,
        )
    }
    transferButtons(this, toast)
    this.btn('Back', () => this.settings())
  }
  map() {
    const s = this.s
    this.panel('map', 'Navigation  /  ' + region(s.player), 'City chart', '', false, true)
    $('panel').classList.add('atlas')
    this.add(`<div class="cols">
      <div class="mapArea">
        <div class="mapFrame">
          <canvas id="chart" width="1280" height="1060" aria-label="Chart of Freeport. Click to place a pin or select a destination in the list."></canvas>
          <div class="mapTools">
            <button id="homeChart" title="Centre on you" aria-label="Centre on you">◎</button>
            <button id="zoomIn" title="Zoom in" aria-label="Zoom in">+</button>
            <button id="zoomOut" title="Zoom out" aria-label="Zoom out">−</button>
          </div>
          <span id="tip" hidden></span>
        </div>
        <div class="routeRow"><button id="routeSwitch"></button><div id="trace"></div></div>
        <div class="detail mapKeys">Click to pin &nbsp; · &nbsp; Drag to pan &nbsp; · &nbsp; Wheel to zoom</div>
      </div>
      <div class="destinationFinder">
        <input type="search" id="lookup" placeholder="Find a person, place or activity" aria-label="Search destinations" autocomplete="off" maxlength="64">
        <aside id="dest" class="maplist"></aside>
      </div></div>`)
    const el = $('chart'),
      tip = $('tip'),
      search = $('lookup')
    let origin = null,
      cam = null,
      down = null
    const pixel = (e) => {
      const box = el.getBoundingClientRect()
      return [
        ((e.clientX - box.left) * el.width) / box.width,
        ((e.clientY - box.top) * el.height) / box.height,
      ]
    }
    const redraw = () => {
      tip.hidden = true
      cam = drawChart(el, s, true, this.zoom, origin)
      $('zoomIn').disabled = this.zoom >= 5
      $('zoomOut').disabled = this.zoom <= 1
      $('routeSwitch').textContent = s.guidance === false ? 'Guidance off' : 'Guidance on'
      $('routeSwitch').setAttribute('aria-pressed', String(s.guidance !== false))
      const label = { walk: 'Walk', skiff: 'Skiff', drive: 'Drive' }
      $('trace').textContent = cam.route.length
        ? cam.route.map((l) => label[l.mode] + ' ' + Math.round(l.metres) + ' m').join('  →  ')
        : 'Dotted line · Direct bearing'
    }
    const pin = (o) => {
      if (!o) return
      s.waypoint = { ...o }
      this.close()
      toast('Pinned · ' + o.name)
    }
    const setScale = (scale, anchor) => {
      const before = cam.point(...anchor)
      this.zoom = clamp(scale, 1, 5)
      let k = (cam.k * this.zoom) / cam.zoom
      origin =
        this.zoom === 1
          ? null
          : {
              x: clamp(before.x - (anchor[0] - cam.w * 0.5) / k, -350, 350),
              z: clamp(before.z - (anchor[1] - cam.h * 0.5) / k, -394, 318),
            }
      redraw()
    }
    $('homeChart').onclick = () => {
      origin = { x: s.player.x, z: s.player.z }
      this.zoom = Math.max(this.zoom, 1.75)
      redraw()
    }
    $('routeSwitch').onclick = () => {
      s.guidance = s.guidance === false
      redraw()
    }
    $('zoomIn').onclick = () => setScale(this.zoom * 1.5, [cam.w * 0.5, cam.h * 0.5])
    $('zoomOut').onclick = () => setScale(this.zoom / 1.5, [cam.w * 0.5, cam.h * 0.5])
    el.onwheel = (e) => {
      e.preventDefault()
      setScale(this.zoom * Math.exp(-e.deltaY * 0.0024), pixel(e))
    }
    el.onpointerdown = (e) => {
      if (e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      down = { x: e.clientX, y: e.clientY, cx: cam.cx, cz: cam.cz, drag: false }
      tip.hidden = true
    }
    el.onpointercancel = () => {
      down = null
      el.classList.remove('panning')
    }
    el.onpointerleave = () => {
      tip.hidden = true
    }
    el.onpointermove = (e) => {
      const [px, py] = pixel(e)
      if (down) {
        const dx = e.clientX - down.x,
          dz = e.clientY - down.y
        if (!down.drag && Math.hypot(dx, dz) < 4) return
        down.drag = true
        el.classList.add('panning')
        origin = {
          x: clamp(down.cx - (dx * el.width) / el.clientWidth / cam.k, -350, 350),
          z: clamp(down.cz - (dz * el.height) / el.clientHeight / cam.k, -394, 318),
        }
        redraw()
        return
      }
      const q = cam.pick(px, py)
      tip.hidden = !q
      if (!q) return
      tip.textContent = q.name.replace('Map pin · ', '') + ' · ' + Math.round(dist(s.player, q)) + ' m'
      tip.style.left = clamp(px * 0.5 + 16, 6, el.clientWidth - tip.offsetWidth - 6) + 'px'
      tip.style.top = clamp(py * 0.5 - tip.offsetHeight - 9, 6, el.clientHeight - tip.offsetHeight - 6) + 'px'
    }
    el.onpointerup = (e) => {
      if (!down) return
      if (!down.drag) pin(cam.pick(...pixel(e)))
      down = null
      el.classList.remove('panning')
    }
    this.list = $('dest')
    const link = (o) => this.btn(o.name, () => pin(o), Math.round(dist(s.player, o)) + ' m')
    if (s.waypoint)
      this.btn(
        'Clear pin',
        () => {
          s.waypoint = null
          this.close()
        },
        '×',
        true,
      )
    if (current(s))
      this.btn(
        'Story · ' + current(s).name,
        () => {
          s.waypoint = null
          s.focus = true
          this.close()
        },
        '◆',
        true,
      )
    if (s.job) link(s.job.stops[s.job.index])
    if (inPort(s)) link(boarding)
    if (s.dive || s.cars[s.ride]?.boat || s.player.y < -0.76) this.addDiveSites(pin)
    for (let [title, items] of [
      ['Services', ['home', 'shop', 'market', 'café']],
      ['Jobs & recreation', [...actions, 'fish']],
      ['Cooperatives', ['coop']],
      ['Islands', ['lamp', 'vault']],
      ['Transport', ['bus', 'lift']],
      ['Residents', ['person', 'records', 'radio']],
    ]) {
      this.add('<h3>' + title + '</h3>')
      spots
        .filter((a) => items.includes(a.kind))
        .sort((a, b) => dist(s.player, a) - dist(s.player, b))
        .forEach(link)
    }
    if (!s.dive && !s.cars[s.ride]?.boat && s.player.y >= -0.76) this.addDiveSites(pin)
    this.add('<div class="empty" hidden>No destinations found</div>')
    const normalize = (str) =>
      str
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    const filter = () => {
      const term = normalize(search.value.trim())
      let match = 0,
        group = null
      for (const entry of this.list.children) {
        if (entry.tagName === 'H3') {
          entry.hidden = true
          group = entry
          continue
        }
        if (entry.tagName !== 'BUTTON') continue
        const found = normalize(entry.textContent + ' ' + (group?.textContent || '')).includes(term)
        entry.hidden = !found
        if (found) {
          match++
          if (group) group.hidden = false
        }
      }
      this.list.querySelector('.empty').hidden = match !== 0
      this.list.scrollTop = 0
    }
    search.oninput = filter
    search.onkeydown = (e) => {
      e.stopPropagation()
      if (e.code === 'Enter') {
        e.preventDefault()
        this.list.querySelector('button:not([hidden])')?.click()
      }
      if (e.code === 'Escape') {
        e.preventDefault()
        if (search.value) {
          search.value = ''
          filter()
        } else this.close()
      }
    }
    el.width = Math.floor(el.clientWidth * 2)
    el.height = Math.floor(el.clientHeight * 2)
    redraw()
  }
  addDiveSites(pin) {
    const s = this.s
    this.add('<h3>Dive sites · ' + s.salvage.length + ' / ' + survey.length + '</h3>')
    for (const o of [...survey].sort(
      (a, b) => Number(found(s, a)) - Number(found(s, b)) || dist(s.player, a) - dist(s.player, b),
    )) {
      this.btn(o.name, () => pin(o), found(s, o) ? '✓' : Math.round(dist(s.player, o)) + ' m')
    }
  }
  journal() {
    let s = this.s,
      a = getStep(s),
      ch = campaign[s.ch],
      m = s.mission
    this.panel(
      'journal',
      'Day ' + s.day + '   /   ' + clock(s) + '   /   €' + s.cash,
      'Field journal',
      '',
      false,
      true,
    )
    this.add('<div class="cols"><aside id="notes"></aside><aside id="tools"></aside></div>')
    this.list = $('notes')
    this.add(
      '<div class="num">' +
        (a ? 'Chapter ' + (s.ch + 1) + ' / 12' : 'Afterword') +
        '</div><h2>' +
        (ch?.name || finale(s)[0]) +
        '</h2>',
    )
    this.add('<p>' + (a ? a.goal : finale(s).slice(1).join(' ')) + '</p>')
    if (a) {
      this.btn(
        s.focus ? 'Hide story guidance' : 'Follow the story',
        () => {
          s.focus = !s.focus
          s.waypoint = null
          this.close()
        },
        '◆',
        true,
      )
      if (m)
        this.btn('Restart current challenge', () =>
          this.event(fail(s, 'Challenge reset. No progress outside this section was lost.')),
        )
    }
    if (s.job)
      this.btn(
        'Cancel ' + s.job.name,
        () => {
          s.job = null
          this.journal()
        },
        '×',
      )
    this.add('<h3>Case notes</h3>')
    if (!s.progress.length)
      this.add(
        '<p>04.12. The Mirna left berth six before I could turn around. A phone keeps ringing near the end of the pier.</p>',
      )
    for (let [c, i] of s.progress.slice().reverse()) {
      let step = getStep({ ...s, ch: c, step: i })
      this.add(
        '<div class="detail">' +
          (c + 1) +
          ' · ' +
          campaign[c].name +
          ' / ' +
          step.goal +
          '</div><p>' +
          step.text +
          (step.choice ? '<br><b>↳ ' + step.answers[s.choices[step.choice]] + '</b>' : '') +
          '</p>',
      )
    }
    this.list = $('tools')
    this.add(
      '<div class="num">Your log</div><p>' +
        s.cards.length +
        ' / 16 photographs  ·  ' +
        s.jobs +
        ' jobs  ·  ' +
        s.fish +
        ' fish<br>' +
        (s.travel / 1000).toFixed(1) +
        ' km travelled</p>',
    )
    if (s.aboard) this.btn('Ship’s papers and clues', () => logbook(this), s.shipNotes.length + ' / 4', true)
    this.btn('City chart', () => this.map(), 'M')
    this.btn('Below the tide · Survey log', () => surveyLog(this), s.salvage.length + ' / ' + survey.length)
    this.btn('Photo archive', () => this.gallery(), s.cards.length + ' / 16')
    this.btn('Sol’s camera assignments', () => portfolio(this), s.album.length + ' / 8')
    if (inPort(s) && !s.aboard)
      this.btn('The first passenger · Mirna', () => logbook(this), s.shipNotes.length + ' / 4')
    this.btn('City cooperatives', () => projects(this), Object.keys(s.favours).length + ' / 4')
    this.btn(
      'The three lenses',
      () => {
        this.panel(
          'lenses',
          'Island log',
          'The three lenses',
          'Sail south from the city and bring three old navigation lamps back online. A forgotten vault by the west breakwater holds the keepers’ pay.',
        )
        for (let a of islands)
          this.btn(
            a.name,
            () => {
              s.waypoint = { ...find(a.id) }
              this.close()
            },
            s.lamps.includes(a.id) ? 'Lit · ' + a.code : 'Pin station',
          )
        this.btn(
          'Keepers’ vault',
          () => {
            s.waypoint = { ...find('vault') }
            this.close()
          },
          s.vault ? 'Unlocked' : 'Pin vault',
        )
      },
      s.lamps.length + ' / 3',
    )
    if (s.gear.includes('radio')) {
      this.btn(
        'Request a parcel',
        () => this.offer('job'),
        '+€85',
        false,
        !!s.job || !!s.aboard || !!s.dive || !!s.lift || !!s.mission,
      )
      this.btn(
        'Call a vehicle',
        () => this.call(),
        s.player.y < 0 ? 'Skiff' : 'Car',
        false,
        s.ride !== -1 || !!s.aboard || !!s.dive || !!s.lift || !!s.mission,
      )
    }
    this.btn(
      'Return to Room 6',
      () => {
        if (s.mission) fail(s, 'Reset')
        s.job = null
        s.waypoint = null
        teleport(s, find('home'), pi)
        rest(s, 2)
        this.close()
        toast('Recovered at home · Two hours passed')
      },
      'Recovery',
    )
    this.add('<div class="detail">Recovery cancels jobs and resets active timed or patrol sections.</div>')
    this.add('<h3>Inventory</h3><p>' + goods.map((n, i) => n + ' × ' + s.stock[i]).join(' · ') + '</p>')
    this.add(
      '<p>' +
        gear
          .filter(([id]) => s.gear.includes(id))
          .map((g) => g[1])
          .join(', ') +
        '</p>',
    )
    for (let [k, t] of Object.entries(s.record))
      this.add('<div class="row">' + jobSpec(k, s)[0] + '<strong>' + t.toFixed(1) + 's</strong></div>')
    this.btn('Saved games', () => this.slots(), '3 slots')
    this.btn('Settings', () => this.settings(), 'P')
    this.btn('Save now', () => {
      this.close()
      if (this.g.save()) toast('Progress saved locally')
    })
  }
  gallery() {
    let s = this.s
    this.panel(
      'gallery',
      'Lost film  /  ' + s.cards.length + ' of 16',
      'The other passengers',
      'Each photograph pays €25. Four unlock the passengers’ channel. All sixteen unlock the olive coat and a €300 reward.',
    )
    for (let id of s.cards)
      this.add(
        '<div class="detail">' +
          region(find(id)) +
          ' / Print ' +
          (1 + Number(id.slice(4))) +
          '</div><p>' +
          scraps[Number(id.slice(4))] +
          '</p>',
      )
    this.btn('Back to journal', () => this.journal())
  }
  call() {
    let s = this.s,
      p = s.player,
      boat = p.y < 0
    for (let l of [3.6, 5.5, 8, 12])
      for (let a = 0; a < 6.2; a += 0.47) {
        let x = p.x + Math.cos(a) * l,
          z = p.z + Math.sin(a) * l
        if (!valid({ x, z }, boat ? 'boat' : 'car') || s.cars.some((v) => dist(v, { x, z }) < 3.4)) continue
        let car = s.cars
          .filter((v) => !!v.boat === boat && v.route == null)
          .sort((a, b) => dist(p, b) - dist(p, a))[0]
        Object.assign(car, { x, z, yaw: p.yaw })
        this.close()
        toast('Your ' + vehDefs[car.model][0] + ' has arrived')
        return
      }
    toast('Find open ground or deep water.')
  }
  offer(kind) {
    let s = this.s,
      [name, time, pay, mode, stops] = jobSpec(kind, s),
      busy = s.job || s.mission
    if (s.favours.garage) pay += 30
    let desc = {
      run: 'Climb the stone steps and jump east across three roofs. Sprint before takeoff.',
      race: 'Take the car beside the starting line. Cut through the canal loop and return along the seafront.',
      taxi: 'Collect a passenger on the pier. Take a skiff around the west headland.',
      sail: 'Race a skiff around the outer harbour. Keep the long pier to your right on the return leg.',
      cab: 'Pick up a traveller and drive them across town in any car.',
      job: 'Carry a package to the destination. Use any transport and finish on foot.',
      errand: '“I forgot a parcel on my rounds. Can you get it there for me? I’ll pay.”',
    }[kind]
    this.panel('offer', 'Port jobs  /  €' + pay, name, desc)
    this.add(
      '<div class="row">Finish<strong>' +
        stops.at(-1).name +
        ' · ' +
        region(stops.at(-1)) +
        '</strong></div><div class="row">Time limit<strong>' +
        time +
        ' s</strong></div>',
    )
    if (busy) this.add('<p>Finish or cancel your active challenge in the journal first.</p>')
    this.btn(
      'Accept job',
      () => {
        beginJob(s, kind)
        this.close()
      },
      '+€' + pay,
      true,
      !!busy,
    )
  }
  timing(verb, done, fish = false) {
    const s = this.s,
      width = fish && s.gear.includes('rod') ? 0.38 : fish ? 0.21 : 0.275
    this.panel(
      'timing',
      fish ? 'Rod & line' : 'Precision',
      '' + verb,
      'Press Space or click as the needle crosses the green band.',
    )
    this.add(
      '<div class="meter"><div style="left:' +
        (1 - width) * 50 +
        '%;width:' +
        width * 100 +
        '%"></div><b id="needle"></b></div>',
    )
    this.meter = { at: performance.now(), v: 0, width }
    this.btn(
      verb,
      () => {
        if (Math.abs(this.meter.v - 0.5) <= width * 0.5) done()
        else {
          this.panel(
            'miss',
            'Missed the window',
            'Try again?',
            fish ? 'The fish slipped off the line.' : 'The mechanism slipped back to its starting position.',
          )
          this.btn('Retry', () => this.timing(verb, done, fish), '↵', true)
        }
      },
      'Space',
      true,
    )
  }
  mission() {
    let s = this.s,
      a = getStep(s),
      o = current(s)
    let go = (answer = 0) => {
      let ev = advance(s, answer)
      this.close()
      this.event(ev)
    }
    const read = () => {
      let title = a.id === 'tail' ? 'Delivery tube' : o.name.split(' · ')[0],
        ch = campaign[s.ch]
      let text = a.text
      if (s.ch === 1 && a.id === 'home' && s.choices.confidant === 0)
        text = 'Lia has left a note. “The time on your ticket opens the lock.” ' + text
      this.panel(a.answers || a.intro ? 'choice' : 'text', s.ch + 1 + ' / ' + ch.name, title, text, true)
      if (o.kind === 'person') this.speaker = o.id
      if (a.intro) {
        this.btn(
          'Answer the phone',
          () => {
            this.panel(
              'text',
              'Unknown caller / 04.12',
              'Daro',
              '“Did she wait for you? The Mirna, I mean. Listen, you’re the only passenger they haven’t paid to forget. Find the ticket under the crates. If I’m gone by sunrise, get it to my sister.”',
              true,
            )
            this.btn('Keep the phone', () => go(), 'E', true)
          },
          '1',
          true,
        )
        this.btn(
          'Inspect the luggage',
          () => {
            this.panel(
              'text',
              'Luggage tag',
              'One way',
              'A coat in your size. An empty medicine box with the name Lia Varga on the side. In the lining, someone has stitched a date from three years ago.',
              true,
            )
            this.btn('Back to the phone', read, 'E')
          },
          '2',
        )
        this.btn('Walk away', () => this.close(), '3')
      } else if (a.answers) {
        if (a.question) this.add('<h3>' + a.question + '</h3>')
        a.answers.forEach((txt, i) => {
          const locked = a.choice === 'ending' && i === 2 && s.cards.length < 4
          this.btn(
            txt + (locked ? ' · Find 4 photographs' : ''),
            () => {
              if (a.right != null && a.right !== i) {
                this.panel('miss', 'Try again', 'No match', a.hint, true)
                this.btn('Try again', read, 'E', true)
              } else go(i)
            },
            String(i + 1),
            false,
            locked,
          )
        })
      } else
        this.btn(
          a.action === 'timing' ? a.verb : s.ch === 11 && s.step === 3 ? 'Take the vote' : 'Continue',
          () => (a.action === 'timing' ? this.timing(a.verb, () => go()) : go()),
          'E',
          true,
        )
    }
    read()
  }
  event(e) {
    if (!e) return
    if (e.type === 'recovered') {
      this.g.camera = false
      fx('chapter')
      surfaceReport(this, e)
      return
    }
    if (e.type === 'station') {
      this.g.camera = false
      this.g.save()
    }
    fx(e.type)
    if (e.type === 'ending') {
      this.panel('ending', 'Freeport   /   The end', e.text[0], e.text.slice(1).join(' '))
      this.add(
        '<p class="detail">All twelve chapters complete · Your city remains open. Find the rest of the film, take jobs, trade or head out to sea.</p>',
      )
      this.btn('Continue free roam', () => this.close(), '↵', true)
      this.g.save()
    } else if (e.type === 'fail') {
      this.panel('fail', 'Checkpoint saved', 'A second chance', e.text)
      this.btn(
        'Return to checkpoint',
        () => {
          teleport(this.s, current(this.s))
          this.close()
        },
        'E',
        true,
      )
      this.btn('Stay here', () => this.close(), 'Esc')
    } else if (e.text) toast(e.text)
  }
  nearby() {
    if (this.s.lift) return { kind: 'journey', name: 'Skip to arrival' }
    if (this.s.dive) return null
    const s = this.s,
      p = s.player
    if (eligible(s))
      return { kind: 'campaign', name: getStep(s).action === 'photo' ? 'Take photograph' : getStep(s).goal }
    const ship = deckAction(s)
    if (ship || s.aboard) return ship
    if (s.ride !== -1) return null
    let best = 2.73,
      obj = null
    for (let a of spots) {
      if (a.kind === 'clue' || a.kind === 'story' || s.cards.includes(a.id) || Math.abs(a.y - p.y) > 1.95)
        continue
      let d = dist(p, a)
      if (d < best) {
        best = d
        obj = a
      }
    }
    if (!obj && s.walkers.some((a) => dist(a, p) < 2.31))
      return { kind: 'resident', name: 'Talk to a passer-by' }
    return obj
  }
  interact() {
    if (this.s.dive) {
      retrieve(this, toast)
      return
    }
    let s = this.s,
      o = this.nearby()
    if (!o) {
      toast(s.ride !== -1 ? 'F · Leave vehicle' : 'Move closer to a person, shop or marker.')
      return
    }
    const { kind, id, name } = o
    if (kind === 'journey') {
      this.event(arrive(s))
      return
    }
    if (kind === 'lift') {
      const to = id === 'funivia' ? 1 : 0
      const busy = s.mission || s.job
      this.panel(
        'lift',
        'Funivia   /   ' + terminal(1 - to),
        'To ' + terminal(to),
        'Ride over the terraced gardens of Altabella. Turn with the mouse or the arrow keys. Use V for a clear photograph. The city covers short fares.',
      )
      if (busy) this.add('<p>Finish or cancel your active challenge in the journal first.</p>')
      this.btn(
        'Board the cable car',
        () => {
          if (boardLift(s, id)) fx('station')
          this.close()
        },
        '€3 · ' + trip + ' sec',
        true,
        !!busy,
      )
      return
    }
    if (kind === 'deck') {
      inspectShip(this, o, toast)
      return
    }
    if (kind === 'coop') {
      projects(this, o)
      return
    }
    if (kind === 'lamp') {
      station(this, o)
      return
    }
    if (kind === 'vault') {
      vault(this)
      return
    }
    if (kind === 'campaign') {
      this.mission()
      return
    }
    if (actions.includes(kind)) {
      this.offer(kind)
      return
    }
    if (kind === 'card') {
      s.cards.push(id)
      let full = s.cards.length === 16
      s.cash += full ? 325 : 25
      this.panel(
        'text',
        'Lost film   /   ' + s.cards.length + ' of 16',
        full ? 'A full roll · €325' : 'Print ' + (Number(id.slice(4)) + 1) + '  ·  €25',
        scraps[Number(id.slice(4))],
        true,
      )
      this.btn('Keep photograph', () => this.close(), 'E', true)
      this.g.save()
      return
    }
    if (kind === 'person' || kind === 'resident' || kind === 'radio' || kind === 'records') {
      let key = kind === 'radio' ? 'ivo' : kind === 'records' ? 'nona' : id
      let line =
        gossip[key] ||
        [
          'The bus costs five. If you’re short the driver will still get you there.',
          'I saw a light moving off the west headland. You get a good view from the breakwater.',
          'Take the steps on the south bank of the canal. You can see straight into Radio Marea from up there.',
          'A skiff is faster than walking. Watch out for the bridge foundations.',
        ][ward(s.player.x, s.player.z)]
      if (s.ch >= 7 && key === 'mar')
        line = s.choices.ally
          ? 'Sol’s story did us some good. But the youngest deckhand won’t talk to me any more.'
          : 'The register is under my floorboards. You gave us time to get our people clear.'
      if (s.ch === 12 && key === 'lia')
        line = s.choices.tape
          ? 'He’s back on the water. I like to stand here and watch him come in.'
          : 'Vesna’s good, isn’t she? Daro watches from this very spot every morning.'
      this.panel(
        'text',
        region(s.player),
        name === 'Talk to a passer-by' ? 'Local resident' : name,
        line,
        true,
      )
      if (Object.hasOwn(locals, key)) this.speaker = key
      this.btn('Say goodbye', () => this.close(), 'E', true)
      this.btn('Any work nearby?', () => this.offer('errand'), '2')
      if (key === 'pia') this.btn('Ask about the divers’ collection', () => surveyLog(this), '3')
      if (key === 'sol') this.btn('Discuss the photo commission', () => portfolio(this), '3')
      if (key === 'ves' || key === 'pia')
        this.btn(
          'Ask about the keepers',
          () => {
            this.panel(
              'text',
              'The three lenses',
              'Night passage',
              '“The three islands to the south used to guide ships in. Get all three lamps working and you’ll know how to open the vault at the west breakwater. Take my skiff.”',
              true,
            )
            this.btn(
              'Mark the nearest lamp',
              () => {
                s.waypoint = { ...find('luna') }
                this.close()
              },
              'E',
              true,
            )
          },
          '3',
        )
      return
    }
    if (kind === 'fish') {
      this.timing(
        'Reel in',
        () => {
          const night = s.hour < 7 || s.hour >= 19,
            i = Math.floor(Math.random() * 3),
            pay = (night ? 25 : 14) * (s.gear.includes('rod') ? 2 : 1) + i * 7 + (s.favours.kitchen ? 12 : 0)
          s.cash += pay
          s.fish++
          rest(s, 0.34)
          this.close()
          toast(['Sea bream', 'Red mullet', 'Sea bass'][i] + ' sold  ·  +€' + pay)
          fx('chapter')
        },
        true,
      )
      return
    }
    const busy = s.job || s.mission
    this.panel('service', region(s.player) + '   /   €' + s.cash, name)
    if (kind === 'bus') {
      this.add('<p>Flat fare €5. Twenty minutes to any other stop. The city covers short fares.</p>')
      if (busy) this.add('<div class="detail">Finish or cancel the active challenge first.</div>')
      for (let a of spots.filter((a) => a.kind === 'bus' && a.id !== id)) {
        this.btn(
          a.name + ' · ' + (Number(a.id.slice(4)) + 1),
          () => {
            s.cash = Math.max(0, s.cash - 5)
            rest(s, 0.33)
            teleport(s, a)
            this.close()
            toast('Linea 4 · ' + region(a))
          },
          Math.round(dist(a, s.player)) + ' m',
          false,
          !!busy,
        )
      }
    }
    if (kind === 'home') {
      this.add('<p>Room 6 · Your key works all year. Rest to change the light and refresh the market.</p>')
      for (let h of [8, 13, 18, 23])
        this.btn(
          'Rest until ' + h.toString().padStart(2, '0') + ':00',
          () => {
            rest(s, (h - s.hour + 24) % 24 || 24)
            this.close()
          },
          'Free',
          false,
          !!busy,
        )
      this.btn(
        'Change jacket',
        () => {
          const wardrobe = [0, 1, 2, 3, 4]
          if (s.cards.length === 16) wardrobe.push(5)
          if (s.shipNotes.length === 4) wardrobe.push(6)
          s.coat = wardrobe[(wardrobe.indexOf(s.coat) + 1) % wardrobe.length]
          this.interact()
        },
        names[s.coat],
      )
      this.btn('Save & leave', () => this.close(), '↵', true)
    }
    if (kind === 'shop')
      for (let [k, label, cost, desc] of gear) {
        let owned = s.gear.includes(k)
        this.btn(
          label + '<small>' + desc + '</small>',
          () => {
            s.gear.push(k)
            s.cash -= cost
            this.g.save()
            this.interact()
          },
          owned ? 'Owned' : '€' + cost,
          false,
          owned || s.cash < cost,
        )
      }
    if (kind === 'market') {
      this.add(
        '<p>Travel between markets to sell your stock. Prices move every four hours. Your bag holds twelve items.</p>',
      )
      goods.forEach((n, i) => {
        let v = price(s, id, i),
          nStock = s.stock.reduce((a, b) => a + b, 0)
        let row = document.createElement('div')
        row.className = 'row'
        row.innerHTML = '<div>' + n + ' × ' + s.stock[i] + '</div>'
        this.list.appendChild(row)
        for (let d of [1, -1])
          this.btn(
            (d > 0 ? 'Buy €' : 'Sell €') + v,
            () => {
              s.stock[i] += d
              s.cash -= d * v
              this.g.save()
              this.interact()
            },
            '',
            false,
            d > 0 ? nStock >= 12 || s.cash < v : s.stock[i] === 0,
            row,
          )
      })
    }
    if (kind === 'café') {
      this.add(
        '<p>“Old photos? Let me draw you a map.” The owner knows where to find one lost photograph. An espresso buys a tip.</p>',
      )
      this.btn(
        'Order espresso & mark photograph',
        () => {
          let a = spots
            .filter((a) => a.kind === 'card' && !s.cards.includes(a.id))
            .sort((a, b) => dist(s.player, a) - dist(s.player, b))[0]
          s.waypoint = { ...a }
          s.cash -= 8
          this.close()
          toast('A lead marked on your chart')
        },
        '€8',
        true,
        s.cash < 8 || s.cards.length === 16,
      )
    }
  }
  update(t) {
    if (this.meter) {
      let a = this.meter
      a.v = 0.5 - 0.49 * Math.cos((performance.now() - a.at) * 0.00316)
      $('needle').style.left = 100 * a.v + '%'
    }
    if (this.modal || !this.g.started || $('hud').hidden) return
    let s = this.s,
      p = s.player,
      q = target(s),
      v = s.cars[s.ride],
      a = getStep(s),
      c = campaign[s.ch],
      near = this.nearby(),
      j = s.job,
      m = s.mission
    $('hud').classList.toggle('camera', this.g.camera)
    $('hud').classList.toggle('diving', !!s.dive)
    if (s.dive && !this.g.camera) {
      gauge(this, msg, t)
      return
    }
    if (this.g.camera) {
      const assignment = photoTarget(s),
        evidence = a?.action === 'photo' && eligible(s)
      $('reticle').hidden = false
      const finder = this.g.finder,
        scene = finder.scene(s),
        lens = Math.round(12 / Math.tan((this.g.fov * Math.PI) / 360))
      const focus = this.g.opts.quality > 0
      msg(
        'mission',
        '<small>City portraits · ' +
          s.album.length +
          ' / 8</small>' +
          region(p) +
          ' · ' +
          lens +
          ' mm' +
          (focus && finder.focus ? ' · Centre focus' : ''),
      )
      msg(
        'finder',
        '<small>' +
          (finder.preview ? 'Lighting preview' : 'Live view') +
          '</small>' +
          (finder.name === 'Live' ? clock(scene) : finder.name) +
          ' &nbsp;·&nbsp; ' +
          scene.weather,
      )
      msg(
        'keys',
        '<kbd>Wheel</kbd> Zoom <kbd>T</kbd> Light <kbd>R</kbd> Weather ' +
          (focus ? '<kbd>B</kbd> Focus ' : '') +
          '<kbd>X</kbd> Download <kbd>V</kbd> Exit',
      )
      msg('alert', '')
      msg(
        'prompt',
        evidence
          ? '<kbd>E</kbd> Take evidence photograph'
          : assignment
            ? '<kbd>E</kbd> ' + assignment.title
            : '',
      )
      return
    }
    let hint = ''
    if (s.waypoint) hint = '<small>Personal waypoint</small>' + q.name
    else if (j)
      hint =
        '<small>' +
        j.name +
        ' · ' +
        Math.ceil(j.time) +
        's</small>' +
        q.name +
        '<span>' +
        { car: 'Drive', boat: 'Use a skiff', foot: 'Arrive on foot' }[j.mode] +
        ' · ' +
        (j.index + 1) +
        ' / ' +
        j.stops.length +
        '</span>'
    else if (a && s.focus) {
      hint = '<small>' + String(s.ch + 1).padStart(2, '0') + '  /  ' + c.name + '</small>' + a.goal
      if (a.action === 'photo')
        hint += '<span>Stand 6–38 m away and centre the subject. Use the mouse or arrow keys.</span>'
      if (a.action === 'boat' && !v?.boat) hint += '<span>F · Board a skiff at the water’s edge</span>'
      if (a.id === 'panel' || a.id === 'panel2')
        hint += '<span>Use the stairs at the canal edge. Hold Shift and jump between roofs.</span>'
      if (!s.ch && !s.step) hint += '<span>Follow the ring or explore the city freely.</span>'
    }
    $('reticle').hidden = a?.action !== 'photo' || !s.focus || !!s.waypoint || !!s.job
    if (s.lift) {
      $('reticle').hidden = true
      hint =
        '<small>Funivia   /   ' +
        Math.ceil(trip - s.lift.elapsed) +
        ' s</small>To ' +
        terminal(s.lift.to) +
        '<span>Turn with the mouse or arrow keys</span>'
    } else if (s.aboard)
      hint =
        '<small>Mirna  /  ' +
        (s.player.y > 3.4 ? 'Upper deck' : 'Passenger deck') +
        '</small>The first passenger · ' +
        s.shipNotes.length +
        ' / 4<span>J · Ship’s papers and clues</span>'
    else if (inPort(s) && dist(p, boarding) < 22 && !s.mission && !near)
      hint =
        '<small>The first passenger</small>Port ladder<span>Stop beside the blue ladder at the stern.</span>'
    const afloat = !s.aboard && (v?.boat || (p.y < -1.92 && p.grounded))
    const site = afloat && !s.mission && !j && nearSite(s, 19)
    if (site && !near && (!s.waypoint || s.waypoint.id === site.id))
      hint =
        '<small>Below the tide  /  ' +
        s.salvage.length +
        ' of 7</small>' +
        site.name +
        ' · ' +
        Math.round(dist(p, site)) +
        ' m<span>' +
        (v?.boat ? 'Stop the skiff, then press Q' : 'Q · Start a dive') +
        ' · J for survey log</span>'
    msg('mission', hint)
    msg(
      'money',
      (v ? Math.round(Math.abs(v.speed) * 3.6) + ' km/h &nbsp; ' : '') +
        s.weather +
        ' &nbsp; ' +
        clock(s) +
        '<b>€' +
        s.cash +
        '</b>',
    )
    msg('place', s.aboard ? 'Mirna' : region(p))
    let car = nearbyCar(s)
    msg(
      'prompt',
      near
        ? '<kbd>E</kbd>' + near.name
        : v
          ? p.speed < 1
            ? '<kbd>F</kbd> Leave ' + vehDefs[v.model][0]
            : ''
          : car >= 0
            ? '<kbd>F</kbd> Board ' + vehDefs[s.cars[car].model][0]
            : '',
    )
    msg(
      'keys',
      s.lift
        ? '<kbd>V</kbd> Camera <kbd>M</kbd> Chart <kbd>P</kbd> Menu'
        : afloat
          ? '<kbd>Q</kbd> Dive <kbd>M</kbd> Chart <kbd>J</kbd> Journal <kbd>P</kbd> Menu'
          : s.clock < 40 && !v
            ? '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Run <kbd>Click</kbd> Look <kbd>M</kbd> Map'
            : '<kbd>V</kbd> Camera <kbd>M</kbd> Chart <kbd>J</kbd> Journal <kbd>P</kbd> Menu',
    )
    let warn = m?.timer
      ? 'Time left   ' + Math.ceil(m.timer) + 's'
      : m?.tail
        ? m.at >= tailEnd(s)
          ? 'Search the courier’s drop'
          : 'Keep 5–30 m distance'
        : m?.sneak
          ? 'Stay clear of patrols'
          : ''
    if (s.wanted > 0) warn += ' · Alert ' + Math.round(s.wanted * 100) + '%'
    msg('alert', warn)
    if (t > this.stamp + 0.084) {
      drawChart($('mini'), s)
      this.stamp = t
    }
    if (s.lift) {
      msg('labels', '')
      return
    }
    let pins = []
    const label = (o, h, txt, kind = '') => {
      let { x, y, behind } = this.g.view.project(o, h)
      if (behind || x < 26 || x > innerWidth - 26 || y < 40 || y > innerHeight + 40) return
      pins.push(
        '<div class="pin ' +
          kind +
          '" style="left:' +
          Math.round(x) +
          'px;top:' +
          Math.round(y) +
          'px">' +
          (txt ? '<span>' + txt + '</span>' : '') +
          '<em></em></div>',
      )
    }
    if (
      inPort(s) &&
      !s.aboard &&
      !s.mission &&
      dist(p, boarding) < 47 &&
      dist(p, boarding) > 3.61 &&
      q?.name !== boarding.name
    )
      label(boarding, 3.81, 'Port ladder', 'side')
    if (!s.aboard && q && dist(q, p) > 2.6)
      label(
        q,
        a?.action === 'photo' && q === current(s)
          ? a.height || 1.2
          : q.id === 'case'
            ? 1.24
            : q.kind === 'person'
              ? 2.32
              : 1.87,
        Math.round(dist(q, p)) + ' m',
        s.waypoint ? 'side' : '',
      )
    for (let o of spots) {
      let d = dist(p, o)
      if (d > 22 || d < 2.6 || o === q || !visiblePOI(s, o) || o.kind === 'card' || a?.action === 'photo')
        continue
      label(o, 2.07, d < 10 ? o.name.split(' · ')[0] : '', 'side')
    }
    for (let guard of s.guards) label(guard, 2.5, 'Patrol', 'danger')
    msg('labels', pins.join(''))
  }
}
function tailEnd(s) {
  return s.tail?.x >= 207.99 ? 0 : Infinity
}
