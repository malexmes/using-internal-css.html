// London Phone Snatcher: every number that shapes a run, in one place. Change these first when tuning.

/** Seconds in a run. */
export const RUN_SECONDS = 180;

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
};

/** How likely a grab works when the owner has seen the bike coming. */
export const ALERT_ODDS = .45;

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
  patrolRange: 26,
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
  cars: [0, 0, 1, 2, 3, 3], // pursuing cars wanted at each whole level of heat
  phoneMost: 2, // fewer on a phone: every car costs frames
  spawnNear: 75, // metres: never appear closer than this
  speed: 14.2, // m/s on a clear street; a sprinting bike does 15
  accel: 4.2, // m/s2
  near: 15, // metres: inside this the collar starts closing
  catchFast: 1.15, // seconds to be caught with a bumper at the back wheel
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
  filmSeconds: 2.6, // ... and after this long in all, the clip goes up
  heat: 1.2, // levels of heat the clip is worth
  loseRange: 80, // shaken off: this far away
  loseSeconds: 6, // ... for this long
  rest: 24, // seconds before another one turns up
};

/** Cashing in. */
export const DROP = {
  radius: 7.5, // metres from the door
  slow: 6.5, // m/s: no faster than this through the door
  beam: 46, // metres high
};

/** Falling off costs the best phone in the bag. */
export const SPILL_LOSES = 1;
