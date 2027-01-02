// The night register. Chapter numbers and step indices are part of save format 1.
const beat = (id, goal, text, options = {}) => ({ id, goal, text, ...options })
const ask = (question, answers, right, hint) => ({ question, answers, right, hint })
const chapter = (name, pay, ...steps) => ({ name, pay, steps })
export const campaign = [
  chapter(
    'The last passenger',
    45,
    beat(
      'case',
      'Answer the phone on the quay',
      'A cracked screen lights up under a luggage tag. Your name is on the tag. Behind you, the ferry’s wake has already closed.',
      { intro: true },
    ),
    beat(
      'ticket',
      'Search the freight crates',
      'A ticket stub, damp on one edge. MIRNA · 04.12 · CARBON 06. On the back someone has drawn a little door with a six over it.',
    ),
    beat(
      'board',
      'Check the departure slate',
      'In chalk, under BERTH SIX, you find a cancellation. The date is three winters ago. The clerk has been watching you read it.',
    ),
    beat(
      'lia',
      'Find the clerk at the red parasols',
      'I tore that stub myself. The Mirna slipped out without clearance just now. If you heard Daro on that phone, tell him his sister is done covering for him. He paid for your room up the street.',
      { choice: 'confidant', answers: ['Show Lia the luggage tag', 'Keep Daro’s call private'] },
    ),
  ),
  chapter(
    'Carbon paper',
    65,
    beat(
      'home',
      'Step inside Pensione Sei',
      'Under the pillow is a brass key and an invoice for transporting 43 people. The city says the old ferry never ran. A note reads “Time first. Copy second.”',
    ),
    beat(
      'locker',
      'Decode the pier locker',
      'The key turns halfway. Four notches on the cylinder want the departure time. The brass tag already carries the copy number.',
      ask(
        'Set the four wheels',
        ['0 6 1 2', '0 4 1 2', '1 2 0 6'],
        1,
        'The torn ticket reads MIRNA · 04.12 · CARBON 06.',
      ),
    ),
    beat(
      'print',
      'Develop the negative at the night hatch',
      'The photo shows 43 shipyard workers on a deck. Each holds a rent book. Someone has scratched an X through the signature in the corner.',
    ),
    beat(
      'sol',
      'Take the print to Sol by the canal',
      'I took this. The council pays relocation grants to families on the night register. Strike the ferry from the books and the port can sell their homes as vacant. I need proof of a crossing, not a picture of a queue.',
    ),
  ),
  chapter(
    'The black box',
    95,
    beat(
      'pia',
      'Meet Pia at the west basin',
      'The Mirna dropped her recorder on the way out. I set a blue float. Take a skiff or swim. The wire is caught on the mooring, so start at buoy four.',
    ),
    beat(
      'buoy',
      'Inspect buoy four by water',
      'Two cables. The heavy one hums with the waves. A thin one points west under the water. A red tag says “Release at low tension.”',
    ),
    beat(
      'wreck',
      'Recover the recorder',
      'The recorder knocks against a chain. There’s a brief pause between the swells.',
      { action: 'timing', verb: 'Cut the thin cable' },
    ),
    beat(
      'ves',
      'Bring the recorder to the pilot',
      'My voice. “Four twelve, berth six clear.” Someone wiped the coordinates. See these dents? That recorder was hit with a riveting hammer. I know who still uses one.',
    ),
  ),
  chapter(
    'The long way round',
    105,
    beat(
      'mar',
      'Question Marin at the union yard',
      'Daro brought the hammer back imprinted with a serial number. He thought the recorder contained names. He’s trying to protect us. The orange inspection van makes a stop at the real register every morning.',
    ),
    beat(
      'gate',
      'Wait at the gate for the courier',
      'A courier steps out with a leather tube. Follow on foot. Stay between 5 and 30 metres while they cross the yard. Duck into a side lane if they turn.',
      { startTail: true },
    ),
    beat(
      'tail',
      'Shadow the courier on foot',
      'Under a stone, a paper slip. “Daily copies to the bell keeper.” There is an oil stain the shape of a thumb on the seal.',
      { action: 'tail' },
    ),
    beat(
      'seal',
      'Match the oil stain to the seal',
      'The seal says PORT ESTATES. Beside the thumbprint is a second mark, a number punched backwards into the wax. A mirror makes it 17.',
      { proof: 'Seal 17' },
    ),
  ),
  chapter(
    'Above the laundry',
    110,
    beat(
      'ivo',
      'Visit Radio Marea',
      'That number is a transmitter channel. I wired two repeaters into the roof lights so the dockers could call home during the strike. One’s dead, one’s lying. Start at the canal stairs.',
    ),
    beat(
      'stairs',
      'Find the stone stair by the north quay',
      'The first relay is at the top. Cross two gaps to the east. Start each jump back from the edge and hold Shift.',
    ),
    beat(
      'panel',
      'Tune repeater A on the roof',
      'Channel 17 is live. The second relay must transmit the complement. A faded plate on the housing says “Paired channels always add up to 50.”',
    ),
    beat(
      'panel2',
      'Leap east and pair repeater B',
      'Through the static, a woman is counting names in pairs. The city filed two lists under the same number.',
      ask(
        'Select the complementary channel',
        ['17 MHz', '67 MHz', '33 MHz'],
        2,
        'Subtract the first channel from fifty.',
      ),
    ),
    beat(
      'ivo',
      'Deliver the recorded count',
      'Listen again. That’s Alma, the parish archivist. And that tap, tap, tap is her old adding machine. She used to let me feed the paper.',
    ),
  ),
  chapter(
    'A city in duplicate',
    130,
    beat(
      'nona',
      'Climb to the hill archive',
      'The clerk’s copy has names. The company’s has blank lines. My signature is on both. They had me sign through carbon paper. Get me the date on San Giusto’s bell before you judge me.',
    ),
    beat(
      'tower',
      'Frame San Giusto from the square',
      'The enlarged inscription reads “Recast after the flood · 2019”. The reflection in Sol’s photo shows a cracked bell. The people were here before the flood.',
      { action: 'photo', height: 18 },
    ),
    beat(
      'teo',
      'Ask the keeper about the flood',
      'I kept the old bell tongue. There’s a passenger number punched into it. Every worker who paid for the repair got a number, even the ones the port swears never lived here.',
    ),
    beat(
      'archive',
      'Choose who holds the register',
      'Two signed sheets, one envelope. Sol can bring the sale to a halt tonight, but publication may cost the crew their licences. Marin can rebuild the list in private. It will take longer.',
      { choice: 'ally', answers: ['Trust the union with the originals', 'Give Sol the signed pages'] },
    ),
  ),
  chapter(
    'Proof of address',
    145,
    beat(
      'ren',
      'Speak to Ren before the ovens cool',
      'They used my flour bags as mail sacks. I wrote street numbers in chalk. Your new friends need the route, and the city is about to rinse the pavements.',
      {
        alt: 'sol',
        other:
          'The ink on the register is fresh. My editor needs a second source before the injunction. Get a photo of the customs ledger before they close up.',
      },
    ),
    beat(
      'bakery',
      'Pick up Ren’s bread van orders',
      'Three orders before the street cleaners arrive. Deliver in order. Any transport is fine. If the chalk washes away, come back for fresh bags.',
      {
        timer: 145,
        reset: 1,
        alt: 'customs',
        other:
          'A guard is turning the floodlights on. The ledger is on a stand in the old yard. Photograph it and bring the print to the hatch before the afternoon edition.',
        otherGoal: 'Start the press deadline at customs',
      },
    ),
    beat(
      'hospital',
      'Drop bread at the aid station',
      'The clinic signs for six loaves and stamps the bag with the address of a condemned house.',
      {
        alt: 'ledger',
        altAction: 'photo',
        other: 'The ledger lists a handling fee paid by Port Estates on the night of the voyage.',
        otherGoal: 'Photograph the ledger stand',
      },
    ),
    beat(
      'key',
      'Collect a neighbour’s signature',
      'The woman who signs for the second order is in Sol’s picture. She has kept every rent receipt since the flood.',
      {
        alt: 'print',
        other:
          'The developer bites. An empty line turns black. Six, twelve, seventeen. The paper was bleached after signing.',
        otherGoal: 'Develop the proof at the print hatch',
      },
    ),
    beat(
      'lia',
      'Deliver the last bag to Lia',
      'You walked the night line. The route itself proves the families lived here. I can put names to the ticket numbers.',
      {
        alt: 'sol',
        other:
          'It’s going on the front page. We’ve got the injunction. The crew will have to answer questions now, too.',
        otherGoal: 'File the story with Sol',
      },
    ),
  ),
  chapter(
    'The silent yard',
    155,
    beat(
      'mar',
      'Get a shift badge from Marin',
      'Estates are stripping the cable out of the old sirens. No warning, no evacuation, and after the next storm they can condemn the whole ward. I need to know which circuit is still live.',
    ),
    beat(
      'gate',
      'Enter the restricted yard on foot',
      'Watch the moving patrol circles on your chart. Stay outside them. Keep to the south lane, then approach from the east if you need cover. A full alert sends you back to the gate.',
      { sneak: true },
    ),
    beat(
      'ledger',
      'Read the patrol desk log',
      'Breaker 2 feeds the yard cranes. Breaker 3 rings the storm bell. The siren and the cranes cannot run at the same time.',
    ),
    beat(
      'seal',
      'Isolate the crane circuit',
      'The inspector’s seal is still warm. One pull on a lever will switch the yard over to storm power.',
      ask(
        'Which lever do you open to cut crane power?',
        ['Breaker 3', 'Breaker 2', 'Both'],
        1,
        'Leave the storm circuit powered.',
      ),
    ),
    beat(
      'drum',
      'Splice in the spare at the cable drum',
      'The wire shakes like a plucked string. For a second, every bell in the harbour answers.',
      { action: 'timing', verb: 'Close the splice' },
    ),
  ),
  chapter(
    'Red weather',
    165,
    beat(
      'teo',
      'Check the storm forecast with Teo',
      'The tide is running backwards under the bridges. There’s time to close both sluices if someone can synchronise them. Get to the west control. I’ll keep the tower open.',
    ),
    beat(
      'valve',
      'Prime the west sluice',
      'Turn slowly through the green. Once the latch engages you have 75 seconds to reach the east sluice and get the siren turning.',
      { action: 'timing', timer: 75, reset: 1, verb: 'Set the latch' },
    ),
    beat(
      'power',
      'Throw the east sluice lever',
      'The pumps shudder into life. Water pours down the channel. The old siren is waiting for a signal on the other side of the canal.',
    ),
    beat(
      'siren',
      'Sound the warning across the canal',
      'Across the rooftops, shutters slam. The water stops a hand below Ren’s ovens. Over the radio a voice breaks through. “Mirna to shore. We can see the light, but the channel is wrong.”',
    ),
  ),
  chapter(
    'False lights',
    185,
    beat(
      'ves',
      'Trace the distress call with Vesna',
      'Estates moved the channel light. Daro’s holding offshore with the last witnesses on board. Take a skiff from the pier, check the outer bell and lead them back. I’ll keep the east basin clear.',
    ),
    beat(
      'launch',
      'Board a skiff by the suitcase pier',
      'Set a course for the outer bell. Look for a red marker beyond the west quay. The bell’s anchor might be fouled.',
      { action: 'boat' },
    ),
    beat(
      'buoy2',
      'Reach the outer bell by skiff',
      'You pull a false light out of its housing. Beyond it, a familiar horn. A ferry emerges from the spray, dead in the water.',
      { action: 'boat' },
    ),
    beat(
      'ferry',
      'Draw alongside the Mirna',
      'Daro’s hands shake as he passes you a bag of medicine. “Get this ashore for my sister. Tell her I was wrong about the passengers. They want to testify.”',
      { action: 'boat' },
    ),
    beat(
      'lia',
      'Return to Lia with the medicine',
      'She counts the packets twice. “He filled the prescription. Three years on the run and he still remembers the dose.” She slips a key into your palm.',
    ),
  ),
  chapter(
    'The missing minute',
    205,
    beat(
      'beacon',
      'Unlock the lighthouse log',
      'A reel of tape is spliced into a loop. One minute of dead air, over and over. The date on the box matches the flood.',
    ),
    beat(
      'relay',
      'Reconstruct the missing minute',
      'The log lists a call at 04.11, a crossing one minute later, and a bell two minutes after the crossing.',
      ask(
        'Choose the correct sequence for playback',
        ['11 · 12 · 14', '11 · 13 · 14', '12 · 14 · 15'],
        0,
        'Begin with the call, add one, then add two.',
      ),
    ),
    beat(
      'booth',
      'Play the reel down the hill phone',
      '“Cancel the passenger service, keep the maintenance run. Same people, different ledger.” The voice belongs to the chair of Port Estates. Daro answers with the order to sail.',
    ),
    beat(
      'lia',
      'Decide how much of the tape survives',
      'If they hear my brother take that order they’ll know he helped hide the crossing. If they don’t, he can keep the boat. I’ve spent three years trying to decide if that’s worth it.',
      { choice: 'tape', answers: ['Keep the whole exchange', 'Cut Daro’s reply and protect him'] },
    ),
  ),
  chapter(
    'A harbour of names',
    250,
    beat(
      'nona',
      'Ask Alma to certify the evidence',
      'I thought my signature would be the end of it. Now I want it to be the beginning. Take my statement to the radio. Whatever you choose, give those people the right to answer.',
    ),
    beat(
      'press',
      'Set up a live link at Radio Marea',
      'Ivo leaves two faders up. One is the council chamber. The other is an open line to the night boat. A third channel is marked with the little door on your ticket.',
      {
        choice: 'ending',
        answers: [
          'Broadcast to the city',
          'Send a sealed case to the court',
          'Open the passengers’ own channel',
        ],
      },
    ),
    beat(
      'siren',
      'Carry the signal to the bell tower',
      'The meter swings with each gust off the water. Lock the carrier and hold the bridge open long enough for a reply.',
      { action: 'timing', verb: 'Lock the carrier' },
    ),
    beat(
      'berth',
      'Return to berth six for the vote',
      'Forty-three lights flicker on the deck. The first voice on the line gives a name, an address, and the colour of the front door. Then another voice joins in.',
    ),
  ),
]
export const scraps = [
  'A child on the Mirna’s anchor. The reverse says “Lia, before she learned to whistle.”',
  'A rusted crane lifts a concert piano through a balcony window.',
  'Someone wrote “the best place for bream” in blue biro. Beneath it, a list of debts.',
  'The first school dinner after the flood. Forty-three plates.',
  'A line of cypress trees. Each shadow ends at a white stone.',
  'Marin in a suit two sizes too big, shaking hands with the chair of Port Estates.',
  'On the back of the photo, a hand-drawn wiring diagram for a pirate radio.',
  'The clock stopped at twelve past four. A pigeon is asleep on the hour hand.',
  'A clothesline of rent books hung out to dry.',
  'Ivo standing on a roof with his first antenna. He looks terrified.',
  'Alma’s adding machine behind a glass counter. A label says “FOR SALE”.',
  'An empty berth, six small chalk handprints on the stone.',
  'There used to be a door under the tower. The handle is polished silver.',
  'The old beacon in the snow. Pia’s wetsuit is hanging from the rail.',
  'A brass key next to a ferry token. The key opens a little green door.',
  'Forty-three people looking straight into the lens. Daro, for once, is smiling.',
]
export function getStep(s) {
  const a = campaign[s.ch]?.steps[s.step]
  if (!a || !a.alt || s.choices.ally !== 1) return a
  return {
    ...a,
    id: a.alt,
    text: a.other,
    goal: a.otherGoal || 'Get Sol’s second assignment',
    action: a.altAction,
  }
}
export function finale(s) {
  const { ally, ending, tape, confidant } = s.choices
  return [
    [
      'Every window open',
      'The council hears the recording over breakfast. By lunchtime the auction is off. By nightfall, forty-three new brass names are screwed into the doors.',
    ],
    [
      'Under seal',
      'The court freezes the sale. It takes nine months to hear the last witness. The city gives the families permanent leases and leaves the company’s name on the quay.',
    ],
    [
      'The night line',
      'Each passenger gets a minute of airtime and a share in a cooperative. The old timetable goes back up. At 04.12, forty-three people turn up to take the first shift.',
    ],
  ][ending].concat(
    (ally
      ? 'Sol wins her libel case, though the paper loses its biggest advertiser.'
      : 'Marin turns the union office into a tenants’ kitchen.') +
      ' ' +
      (tape
        ? 'Daro keeps his licence. An unanswered question dogs him every time he boards.'
        : 'Daro gives up his licence and testifies. Vesna takes the helm.') +
      ' ' +
      (confidant
        ? 'Lia never asks whose name was on the tag.'
        : 'Lia saves a place at the family table for you.'),
  )
}
