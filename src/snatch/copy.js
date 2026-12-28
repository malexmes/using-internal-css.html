// London Phone Snatcher: every word the player reads. Handsets and people are invented; any likeness is a coincidence.

export const TITLE = 'London Phone Snatcher';
export const STRAP = 'Mind your phone.';
export const FICTION = 'A work of fiction. Keep your own phone away from the kerb.';
/** Who made it, and where the source, the licence and the feedback page are. Change these in a fork. */
export const MAKER = 'Andrew Jude Rajanathan';
export const BYLINE = 'A game by ' + MAKER;
export const REPO = 'https://github.com/malexmes/london-phone-snatcher';

/** name, worth in pounds, how common, tracked: its owner can see where it is. */
export const HANDSETS = [
  { name: 'Brick 110', worth: 15, common: 5, note: 'The battery lasts a fortnight' },
  { name: 'Hand-me-down', worth: 35, common: 8, note: 'Cracked corner to corner' },
  { name: 'Tamar A3', worth: 110, common: 12, note: 'Sensible' },
  { name: 'Tamar Nine', worth: 320, common: 11, note: 'Last year’s best' },
  { name: 'Lumen Air', worth: 480, common: 10, note: 'Thin as a biscuit' },
  { name: 'Quince 7', worth: 640, common: 10, note: 'Everybody has one' },
  { name: 'Lumen Ultra', worth: 820, common: 6, note: 'Three cameras and a torch' },
  { name: 'Quince 7 Titan', worth: 1150, common: 4, note: 'Costs more than the bike' },
  { name: 'Origami Fold', worth: 1400, common: 2, note: 'Folds. Mostly.' },
  { name: 'Work phone', worth: 80, common: 7, tracked: true, note: 'The IT desk can see where it is' },
];

/** What the owner is doing, by how they hold it. */
export const DOING = {
  down: ['Texting', 'Scrolling', 'Reading the group chat', 'Checking the map', 'Watching a video', 'Mid-reply', 'Ordering dinner', 'Losing at a word game'],
  call: ['On a call', 'On hold', 'Telling a long story', 'On a work call'],
  sit: ['Sat scrolling', 'Sat texting', 'Sat with a podcast'],
  up: ['Looking about', 'Watching the road', 'Has seen you'],
};

/** Who they look like, by the crowd's cast (src/people/cast.js). */
export const WHO = {
  office_man: 'Office worker', suit_man: 'Suit', office_woman: 'Office worker', trench_woman: 'Commuter', student_f: 'Student', student_m: 'Student', hoodie_man: 'Lad in a hoodie', puffer_woman: 'Commuter',
  hijab_woman: 'Shopper', old_man: 'Pensioner', old_woman: 'Pensioner', builder: 'Builder', runner_man: 'Runner', runner_woman: 'Runner', tourist_man: 'Tourist', tourist_woman: 'Tourist', dad: 'Dad', mum: 'Mum',
  shopper_woman: 'Shopper', bomber_man: 'Local', chore_man: 'Local', biker_woman: 'Local', gilet_man: 'Finance sort', boss_woman: 'Boss', teen: 'Teenager', sweeper: 'Street sweeper',
};

/** Shouted after the bike. */
export const SHOUTS = ['Oi!', 'My phone!', 'Come back!', 'Thief!', 'You what?', 'I was mid-text!', 'That’s my boarding pass!', 'Not again!', 'Unbelievable!', 'I’ve not backed that up!'];
export const KEPT = ['Get off!', 'Not today!', 'Nice try!', 'Hands off!'];
export const KNOCKED = ['Watch it!', 'You maniac!', 'Mind out!'];
/** Shouted by the spotter, the courier with a camera on his helmet. An invented character: no real person is meant. */
export const SPOTTED = ['Thief on a hire bike!', 'Phones away, everyone!', 'Hold on to your phones!', 'That one, on the bike!', 'Mind your phones!', 'Smile, you’re on camera!'];

/** The heat meter, by whole level. */
export const HEAT_WORDS = ['Nobody’s looking', 'Somebody shouted', 'Reported', 'Wanted', 'All units', 'Every unit in the borough'];

export const SAY = {
  go: 'Go!',
  clean: 'Clean',
  rough: 'Snatched',
  kept: 'They held on',
  whiff: 'Nothing there',
  knock: 'That was a person',
  tracked: ['Tracked phone', 'It is telling its owner where you are. Cash it in.'],
  patrol: ['Patrol car', 'They saw the bag.'],
  pursuit: ['Police', 'Lose them. Cars cannot follow through parks and alleys.'],
  lost: ['Lost them', ''],
  shy: ['The door stays shut', 'Not with a siren this close.'],
  shyFilm: ['The door stays shut', 'Not with a camera outside.'],
  spotter: ['A courier has clocked you', 'He films thieves and warns the street. Lose him.'],
  filmed: ['On camera', 'The clip is up and the heat with it.'],
  shook: ['Courier shaken off', ''],
  film: 'Filming you',
  empty: ['Nothing to sell', 'Fill the bag first.'],
  fast: ['Too fast', 'Roll up slowly.'],
  banked: 'Cashed in',
  spill: ['You came off', 'The best phone in the bag is gone.'],
  spillEmpty: ['You came off', ''],
  collar: 'Police on you',
  last: 'Thirty seconds',
};

/** How a run ends. */
export const ENDS = {
  time: ['Time', 'The shift is over.'],
  nicked: ['Nicked', 'The bag goes to the evidence room. What you cashed in is yours.'],
};

/** Banked pounds needed for each rank, lowest first. */
export const RANKS = [
  [0, 'Window shopper'], [300, 'Chancer'], [1200, 'Light-fingered'], [3000, 'Known to police'], [6000, 'Menace of the kerb'], [10000, 'Scourge of the borough'], [16000, 'The one in the papers'],
];

export const HOW = [
  ['Ride close', 'Pass within arm’s reach of anybody holding a phone.'],
  ['Wait for green', 'A green marker means their head is down. Amber means they are looking: it may not come away.'],
  ['Cash it in', 'Phones in the bag are worth nothing until you reach a fence, the green beam. Roll in slowly.'],
  ['Watch the heat', 'Every grab is noticed by somebody. Police cars and the courier with the camera keep to the road: you do not have to.'],
];

export const TIPS = [
  'Faster passes pay more.', 'Grabs in a row build a chain. A fumble breaks it.', 'A work phone is tracked: heat climbs until you sell it.', 'Come off the bike and you drop your best phone.', 'Ringing the bell makes people look up. Do not ring the bell.',
  'Parks, alleys and the wrong way down a one-way street all lose a police car.', 'The fence will not open the door with a siren outside.', 'What is still in the bag at the end counts for half.',
];

/** Where a run can start: name, lat, lon, facing in degrees, the piece of map it needs, a line for the menu. */
/** Who you ride as. The first is what a new player gets.
 *  body: anybody in src/people/cast.js; pal: which of their sets of colours; tone: colours of your own by slot (skin, hair, top, jacket, bottom, shoes, acc, acc2).
 *  Without a body it is the city's own rider. The arms seen from the saddle take their colours from the body. Nobody here is a real person. */
export const RIDERS = [
  { id: 'man', name: 'Man', body: 'hoodie_man', pal: 1, tone: { top: 0x1c1d21, bottom: 0x3b3e45, shoes: 0xf2f1ec, acc: 0xa6dc3a } },
  { id: 'woman', name: 'Woman' },
];
export const PATCHES = [
  { id: 'westend', name: 'West End', at: [51.51005, -.13456, 60], line: 'Theatres, tourists and a phone in every hand.' },
  { id: 'sjw', name: 'St John’s Wood', at: [51.5326, -.1687, 330], piece: 'north', line: 'The High Street, Lord’s and Abbey Road.' },
  { id: 'primrose', name: 'Primrose Hill', at: [51.5406, -.1572, 240], piece: 'north', line: 'The hill, the zoo and Regent’s Park Road.' },
  { id: 'swiss', name: 'Swiss Cottage', at: [51.5433, -.1747, 340], piece: 'north', line: 'Finchley Road at rush hour.' },
  { id: 'hampstead', name: 'Hampstead', at: [51.5559, -.1781, 160], piece: 'north', line: 'The village, the Heath and the long way down.' },
  { id: 'southbank', name: 'South Bank', at: [51.5062, -.1166, 250], line: 'The river walk, and nowhere for a police car to follow.' },
];

/** Fences: name, lat, lon. The door is put on the nearest street. */
export const FENCES = [
  ['Lock-up, Soho', 51.5136, -.1337], ['Back door, Covent Garden', 51.5123, -.1226], ['Arches, Waterloo', 51.5033, -.1128], ['Mews, Mayfair', 51.5101, -.1466], ['Yard, Fitzrovia', 51.5192, -.1372],
  ['Stall, Borough', 51.5052, -.0912], ['Garage, Pimlico', 51.4902, -.1403], ['Mews, Kensington', 51.4977, -.1752], ['Lock-up, King’s Cross', 51.5301, -.1226], ['Yard, Marylebone', 51.5196, -.1541],
  ['Cellar, Westminster', 51.4975, -.1322], ['Arches, Bankside', 51.5065, -.1001], ['Lock-up, Holborn', 51.5176, -.1183], ['Mews, Belgravia', 51.4985, -.1541],
  ['Garage, St John’s Wood', 51.5338, -.1702], ['Mews, Primrose Hill', 51.5412, -.1557], ['Lock-up, Swiss Cottage', 51.5441, -.1741], ['Yard, Finchley Road', 51.5492, -.1829], ['Back lane, Hampstead', 51.5566, -.1768],
  ['Garage, South End Green', 51.5543, -.1662], ['Mews, Maida Vale', 51.5289, -.1832], ['Lock-up, Belsize Park', 51.5489, -.1652], ['Yard, Abbey Road', 51.5372, -.1795], ['Boathouse, Regent’s Park', 51.5265, -.1575],
];
