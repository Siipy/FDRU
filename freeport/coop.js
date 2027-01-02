// Neighbour-run enterprises stay open in the same save, including after the vote.
import { find, dist, pi } from './layout.js'
import { Batch, sign } from './mesh.js'
import { fx } from './audio.js'
const plans = [
  {
    id: 'kitchen',
    title: 'The long table',
    label: 'TAVOLA',
    price: 175,
    return: 65,
    goal: 'Catch 2 fish at the piers',
    check: (s) => s.fish >= 2,
    pitch:
      '“The men used to eat off their knees on the steps. Help me reopen the canteen. I can feed the whole early shift on yesterday’s catch.”',
    gain: 'The kitchen buys every fish for an extra €12. Collect your share here after each new day.',
  },
  {
    id: 'garage',
    title: 'Keys for all',
    label: 'AUTOS',
    price: 350,
    return: 118,
    goal: 'Complete a paid job or trial',
    check: (s) => s.jobs > 0,
    pitch:
      '“There are people in this district who can rebuild a motor with a spoon. Let’s give them tools, a badge and a set of their own keys.”',
    gain: 'Your mechanics sponsor each completed side job with an extra €30. Collect your share here each day.',
  },
  {
    id: 'pressclub',
    title: 'The contact sheet',
    label: 'STAMPA',
    price: 225,
    return: 80,
    goal: 'File 2 of Sol’s photographs with V and E',
    check: (s) => s.album.length >= 2,
    pitch:
      '“The old paper used to print pictures from the port every Friday. People still come to this corner to look for themselves. I’d like to give them a reason.”',
    gain: 'The darkroom pays €25 extra per new camera assignment. Your share is paid here daily.',
  },
  {
    id: 'orchard',
    title: 'Olive & stone',
    label: 'OLIVA',
    price: 195,
    return: 72,
    goal: 'Supply 3 units of olives from a market',
    check: (s) => s.stock[1] >= 3,
    pitch:
      '“My grandfather built this press. We’ll put it back together if you bring the first harvest and help pay for the roof.”',
    gain: 'The growers supply you with one free unit of olives per day you collect. Leave room in your bag.',
  },
]
export function projects(ui, item) {
  const s = ui.s
  if (!item) {
    ui.panel(
      'partners',
      'Neighbourhoods',
      'City cooperatives',
      'Back a project and watch its stall reopen. Collect your share in person. Each stall holds up to three days’ proceeds.',
    )
    for (let p of plans) {
      const o = find(p.id),
        d = dist(s.player, o),
        active = s.favours[p.id]
      ui.btn(
        p.title +
          '<small>' +
          (active ? 'Open · €' + due(s, p) + ' waiting' : p.goal + ' · €' + p.price) +
          '</small>',
        () => {
          s.waypoint = { ...o }
          ui.close()
        },
        Math.round(d) + ' m',
      )
    }
    ui.btn('Back to journal', () => ui.journal())
    return
  }
  const p = plans.find((a) => a.id === item.id),
    open = s.favours[p.id]
  ui.panel('partners', 'Local shares   /   €' + s.cash, p.title, open ? p.gain : p.pitch, true)
  if (!open) {
    ui.add('<p>' + p.goal + ' and invest €' + p.price + '.</p><div class="detail">' + p.gain + '</div>')
    ui.btn(
      'Reopen the stall',
      () => {
        if (!p.check(s) || s.cash < p.price || s.favours[p.id]) return
        if (p.id === 'orchard') s.stock[1] -= 3
        s.cash -= p.price
        s.favours[p.id] = s.day
        fx('chapter')
        ui.g.save()
        projects(ui, item)
      },
      '€' + p.price,
      true,
      s.cash < p.price || !p.check(s),
    )
  } else {
    let amt = due(s, p)
    ui.btn(
      'Collect daily proceeds',
      () => {
        if (p.id === 'orchard' && s.stock.reduce((a, b) => a + b, 0) < 12) s.stock[1]++
        s.cash += amt
        s.favours[p.id] = s.day
        ui.g.save()
        projects(ui, item)
      },
      '€' + amt,
      true,
      !amt,
    )
  }
  ui.btn('All cooperatives', () => projects(ui))
  ui.btn('Leave', () => ui.close(), 'Esc')
}
function due(s, p) {
  return Math.min(3, Math.max(0, s.day - s.favours[p.id])) * p.return
}
export function stalls(scene, mats) {
  const kiosks = []
  for (let [i, p] of plans.entries()) {
    const { x, z: front, y } = find(p.id),
      z = front - 2,
      b = new Batch(mats),
      box = b.box.bind(b),
      ink = 0x102836,
      tint = [0xb13b2a, 0xe49d34, 0x275974, 0x607949][i]
    box(x, y + 0.5, z, 4.85, 1, 2.23, 0x73442a)
    box(x, y + 1.05, z, 5.14, 0.14, 2.54, 0xd7ac7a)
    for (let side of [-1, 1]) {
      for (let f of [-1, 1]) box(x + side * 2.37, y + 1.95, z + f, 0.12, 2.13, 0.12, ink)
      b.put(
        'pane',
        x,
        y + 0.54,
        z + side * 1.13,
        2.8,
        0.5,
        1,
        0xffffff,
        sign(mats, p.label),
        0,
        side === 1 ? 0 : pi,
      )
    }
    b.finish(scene)
    let closed = new Batch(mats)
    for (let j = 0; j < 8; j++) closed.box(x, y + 1.16 + j * 0.2, z, 4.6, 0.174, 2.08, 0x775a3f)
    let boarded = closed.finish(scene)
    let open = new Batch(mats)
    for (let j = -6; j <= 6; j++) {
      let color = j % 2 ? tint : 0xfff2cd
      open.box(x + j * 0.43, y + 3.23, z, 0.432, 0.13, 3.34, color, 'paint', 0.11)
      open.box(x + j * 0.43, y + 2.95, z + 1.64, 0.432, 0.32, 0.086, color)
    }
    for (let j = -3; j <= 3; j++) {
      let u = x + j * 0.59
      if (i === 1) open.put('cyl', u, y + 1.53, z, 0.78, 0.42, 0.78, ink, 'paint', 0, 0, pi / 2)
      else if (i === 2) {
        open.box(u, y + 1.4, z, 0.54, 0.63, 0.13, 0xf5e4c7, 'paint', -0.19)
        open.box(u, y + 1.41, z, 0.46, 0.55, 0.18, j % 2 ? tint : ink, 'paint', -0.19)
      } else {
        open.box(u, y + 1.22, z, 0.53, 0.18, 1, 0xb57c4b)
        for (let k = 0; k < 7; k++)
          open.put(
            'leaf',
            u + 0.14 * ((k % 2) - 0.5),
            y + 1.42,
            z - 0.44 + k * 0.14,
            i ? 0.21 : 0.45,
            0.18,
            0.21,
            i ? (k % 2 ? 0x849654 : 0x333c27) : 0xb8ccd1,
          )
      }
    }
    kiosks.push({ boarded, trading: open.finish(scene), p })
  }
  return (s) => {
    for (let { p, boarded, trading } of kiosks) {
      let active = !!s.favours?.[p.id]
      for (let a of boarded) a.visible = !active
      for (let a of trading) a.visible = active
    }
  }
}
