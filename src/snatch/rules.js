// London Phone Snatcher: every number that shapes a run, in one place. Change these first when tuning.

/** Seconds in a run. */
export const RUN_SECONDS = 300;

/** An arrest this early in a run costs the bag, not the run: nobody's go is over in less than three minutes. */
export const LET_OFF = {
  seconds: 180, // ... after the start of the run
  calm: 10, // seconds before the police or the courier come back
};

/**
 * The level of a run, 1 to 5. Every phone taken raises it, and it never comes down: the street gets angrier and the police keener, from easy to very hard, and quickly.
 * Below, a pair of numbers [a, b] is what something is at level 1 and at level 5; each phone taken moves it a step from the first to the second.
 */
export const LEVEL = {
  phones: 11, // phones taken at which it is as hard as it gets
  at: [0, 2, 5, 8, 11], // phones taken at which levels 1 to 5 begin
};
/** How far along a run is, 0 (easy) to 1 (very hard), for so many phones taken. */
export const hardness = taken => Math.min(1, Math.max(0, taken) / LEVEL.phones);
/** The level, 1 to 5, for so many phones taken. */
export const level = taken => LEVEL.at.filter(n => taken >= n).length;
/** What a pair [at level 1, at level 5] comes to, k of the way along. */
export const at = (pair, k) => pair[0] + (pair[1] - pair[0]) * k;

/** Reaching for a phone. Metres are measured from the saddle. */
export const REACH = {
  side: 2.7, // how far out to either side an arm (and a generous game) can reach
  back: 1.1, // how far behind the saddle a mark may already be
  ahead: 2.3, // how far ahead of the saddle a grab can start when standing still
  lead: .17, // extra metres ahead for each m/s: thumbs need time
  cooldown: .55, // seconds between grabs
  whiff: .8, // seconds lost after grabbing at nothing
};

/** What a phone pays, on top of the handset's own worth. */
export const PAY = {
  speed: .5, // up to this much extra for a pass at full sprint
  topSpeed: 15, // m/s that counts as full sprint
  combo: .25, // extra for each clean grab in a row
  comboMost: 8, // the chain stops growing here
  comboSeconds: 9, // a chain breaks after this long without a grab
  unbanked: .5, // share of the bag that still counts when the clock runs out
  heat: .2, // extra on the next phone for each whole level of heat: the more wanted, the more it pays
};

/** How likely a grab works when the owner has seen the bike coming and does not make a struggle of it. */
export const ALERT_ODDS = .45;

/** The struggle: on some grabs the owner holds on, and it is a tug of war for a moment (struggle.js). Pairs are [level 1, level 5]. */
export const STRUGGLE = {
  odds: { up: [.5, .95], down: [.08, .6], call: [.12, .7] }, // how often an owner holds on, by what they were doing. Somebody on a bench never does.
  taps: { down: [5, 10], up: [6, 11] }, // the tapping kind: taps of Pull needed, from somebody with their head down and from somebody looking. Eleven in two seconds is about as fast as a thumb goes.
  seconds: [2.6, 2.1], // ... and how long there is for them
  zone: { down: [.3, .18], up: [.22, .14] }, // the timing kind: how much of the bar is green
  sweep: [1.05, .7], // ... and the seconds the needle takes to cross it. At the top the needle is on green for a tenth of a second.
  sweeps: 3, // crossings before the phone is lost
  fights: [.35, 1], // how often losing to somebody who can fight means a fight
  mashOdds: .55, // how often it is the tapping kind
  slow: .1, // how slowly the world runs while it lasts
  drag: 3, // m/s: a hand on the phone brings the bike down to this
  bonus: .25, // extra for a phone won this way
};

/** The fight, when a struggle is lost to somebody who will have one. Pairs are [level 1, level 5]: the more phones taken, the more they throw, the faster, and the more it costs. */
export const FIGHT = {
  never: /^(old_|teen|mum|dad)/, // who never fights, by their name in the cast (src/people/cast.js). Nor does anybody with a pram or on a bench.
  swings: [2, 5], // the most they throw before they have had enough
  window: [1.35, .7], // seconds to dodge or block the first one
  quicker: .93, // each one after it leaves this share of the time before. The last of five at the top leaves half a second: no less, or nobody could answer it.
  chain: [1, 3], // how many in a row must be dodged or blocked before there is a moment to shove
  shove: [1.1, .55], // seconds to shove in
  walk: [3, 6], // m/s: how fast they come over
  punch: [1.6, 3.4], // m/s: what the one that floors the rider sends her back with
  hitPhones: [1, 2], // one that lands costs this many phones, the best first
  hitCash: [.1, .25], // ... or this share of the cash, when the bag is empty
  beatenCash: [.2, .5], // floored: the whole bag goes, and this share of the cash
  heat: [.4, 1], // a fight in the street is noticed
  beaten: 2, // this many land and the rider is down
  slow: .45, // how slowly the world runs while a punch is on its way
  reach: .85, // metres between the two
  view: .95, // radians: how far round to one side the camera stands, so that both can be seen
  patience: 9, // seconds they will wait for the rider to get up
  pull: 2.2, // m/s: how hard the rider is pulled off the bike
  step: 4.5, // m/s: a dodge
  push: 3.4, // m/s: what a shove sends them back with
};

/** Heat: 0 nobody cares, 5 every unit in the borough. */
export const HEAT = {
  clean: .25, // a grab nobody saw coming
  rough: .5, // a grab from somebody who was looking
  held: .4, // tried, and they kept hold of it
  witness: .05, // for each person near who was looking up, at most `witnesses` of them
  witnesses: 4,
  witnessRange: 14, // metres
  knock: .2, // rode into somebody
  knockEvery: 1.2, // seconds: a pile-up counts once
  patrol: .9, // passed a police car while carrying
  patrolRange: [26, 60], // metres at which a patrol car notices the bag, [level 1, level 5]
  seen: [1, 1.8], // times the heat every crime adds, [level 1, level 5]: the more phones taken, the more is seen
  floor: [0, 1.6], // heat is never below this, [level 1, level 5]
  slower: [1, 3], // times slower heat cools, [level 1, level 5]
  tracked: .035, // per second while a tracked phone is in the bag
  trackedFloor: 1.4, // heat cannot fall below this while it is there
  grace: 5, // seconds after the last crime before heat begins to fall
  cool: 1 / 8, // levels per second once it does
  coolRange: 85, // ... but only while no pursuing car is nearer than this
  banked: 1.5, // levels taken off by cashing in
  most: 5,
};

/** Police. */
export const POLICE = {
  // by whole level of heat, 0 to 5: the more wanted, the more cars, the harder they drive and the sooner a hand is on the collar
  cars: [0, 0, 1, 2, 3, 3], // pursuing cars wanted
  speed: [13.4, 13.4, 13.4, 14.2, 15, 15.7], // m/s on a clear street. A bike does 9.8 pedalling and 15 on boost
  accel: [4, 4, 4, 4.6, 5.4, 6.2], // m/s2: how hard they come out of a corner
  near: [15, 15, 15, 17, 19, 21], // metres: inside this the collar starts closing
  quick: [1, 1, 1, 1.1, 1.22, 1.35], // times faster the collar closes
  spawnNear: [75, 75, 75, 70, 65, 60], // metres: never appear closer than this
  // on top of that, by the level of the run, [level 1, level 5]: every phone taken makes them keener
  faster: [0, 1.3], // m/s added to their speed
  wider: [0, 6], // metres added to `near`
  keener: [1, 1.5], // times faster again the collar closes
  nearer: [0, 15], // metres closer they may appear
  more: [0, 1], // extra cars in a pursuit
  phoneMost: 2, // fewer on a phone: every car costs frames
  catchFast: 1.15, // seconds to be caught with a bumper at the back wheel, at the lowest level
  catchSlow: 4.2, // seconds at the edge of `near`
  drain: .32, // of the collar meter per second once clear
  afoot: 1.5, // times faster when the rider is off the bike
  afootRange: 26,
  fenceShy: 70, // the fence will not open the door with a siren this near
};

/** The spotter: a delivery rider with a camera on his helmet who goes after thieves. He cannot arrest anybody. */
export const SPOTTER = {
  from: 1, // the heat at which he turns up
  speed: 12.4, // m/s: quicker than a bike that is only pedalling (9.8), slower than one on boost
  accel: 5, // m/s2
  spawnNear: 70, // metres: never appears closer than this
  shoutRange: 26, // everybody this near him looks up when he shouts
  shoutEvery: 4.5, // seconds between shouts
  filmRange: 16, // metres: inside this the camera has the rider's face
  filmSeconds: [2.6, 1.5], // ... and after this long in all, the clip goes up, [level 1, level 5]
  heat: 1.2, // levels of heat the clip is worth
  loseRange: 80, // shaken off: this far away
  loseSeconds: 6, // ... for this long
  rest: [24, 10], // seconds before another one turns up, [level 1, level 5]
};

/** Cashing in. */
export const DROP = {
  radius: 7.5, // metres from the door
  slow: 6.5, // m/s: no faster than this through the door
  beam: 46, // metres high
};

/** Falling off costs the best phone in the bag. */
export const SPILL_LOSES = 1;
