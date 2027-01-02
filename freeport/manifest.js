import { board, leaveShip, readNote, boarding, locations, inPort } from './deck.js'
import { fx } from './audio.js'
export function logbook(ui) {
  const s = ui.s
  ui.panel(
    'logbook',
    'Ship’s papers   /   ' + s.shipNotes.length + ' of 4',
    'The first passenger',
    s.shipNotes.length === 4
      ? 'Four objects tell the story of the first night shift. Celia’s work coat is yours to wear in Room 6.'
      : 'Climb the marked port ladder while alongside in a stopped skiff or in the water. Search two decks for traces of the woman who paid for her fare with a loaf.',
  )
  for (const l of locations) {
    const got = s.shipNotes.includes(l.id)
    const hint = {
      ticket: 'A brass footrest',
      brass: 'A forgotten name',
      can: 'A round tin',
      log: 'The first page',
    }[l.id]
    const where = {
      ticket: 'Lower deck · Port seats',
      brass: 'Lower deck · Bow',
      can: 'Upper deck · Funnel',
      log: 'Upper deck · Wheelhouse',
    }[l.id]
    ui.add('<h3>' + where + '</h3><p>' + (got ? l.detail : hint) + '</p>')
  }
  ui.add(
    '<p class="detail">The stairs rise from the stern on the starboard side. Look for a blue ladder beside the life ring to get back to sea.</p>',
  )
  if (s.aboard)
    ui.btn(
      'Return to the water',
      () => {
        leaveShip(s)
        ui.close()
        ui.g.save()
      },
      'Disembark',
      true,
    )
  else if (inPort(s))
    ui.btn(
      'Pin the port ladder',
      () => {
        s.waypoint = { ...boarding }
        ui.close()
      },
      '◆',
      true,
    )
  ui.btn('Back to journal', () => ui.journal(), 'J')
}
export function inspectShip(ui, o, notify) {
  const s = ui.s
  if (o.id === 'enter') {
    if (board(s)) {
      ui.g.save()
      notify('Welcome aboard · Search the two decks. J opens the ship’s papers.')
    }
  } else if (o.id === 'exit') {
    leaveShip(s)
    ui.g.save()
    notify(s.ride >= 0 ? 'Back aboard your skiff' : 'Back in the water')
  } else {
    const reward = readNote(s, o.id)
    const done = s.shipNotes.length === 4
    ui.panel(
      'ship',
      'The first passenger   /   ' + s.shipNotes.length + ' of 4' + (reward ? '   /   +€' + reward : ''),
      o.name.replace('Revisit · ', ''),
      o.detail,
    )
    if (done && reward) {
      ui.add(
        '<p>That night someone kept the engine running for Celia. Forty years later Lia still calls the roll. A blue work coat is waiting at your lodgings.</p>',
      )
      fx('chapter')
    }
    ui.btn('Keep exploring', () => ui.close(), 'E', true)
    ui.btn('Open ship’s papers', () => logbook(ui), 'J')
    ui.g.save()
  }
}
