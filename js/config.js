// All tuning numbers live here. Distances are in "world units", not screen pixels.
export const CONFIG = {
  STEP: 1 / 60,          // length of one game update, in seconds
  MAX_FRAME: 0.25,       // ignore huge time jumps after a lag spike
  MIN_VIEW_WIDTH: 560,   // at least this much width is always visible
  MIN_VIEW_HEIGHT: 360,  // and at least this much height
  MAX_DPR: 2,            // cap sharpness to save low-end phones
  GROUND_RATIO: 0.72,    // ground height, as a fraction of the screen
  PLAYER_X_RATIO: 0.22,  // runner position, as a fraction of the width
  SPEED: 220,            // starting speed, world units per second
  MAX_SPEED: 420,
  ACCELERATION: 4,       // speed gained every second

  FIRST_CHUNK: 500,      // empty runway before the first obstacle
  SPAWN_MARGIN: 200,     // build chunks this far past the right edge
  KEEP_BEHIND: 400,      // delete chunks this far behind the runner

  PLAYER_WIDTH: 28,      // hitbox size
  PLAYER_HEIGHT: 56,
  SLIDE_HEIGHT: 28,      // hitbox height while sliding
  STRIDE_LENGTH: 90,     // distance covered in one full running cycle

  JUMP_SPEED: 560,       // upward speed at take-off
  GRAVITY: 1700,         // pull back to the ground
  SLIDE_TIME: 0.65,      // seconds
  JUMP_BUFFER: 0.12,     // an early jump press is remembered this long
  SWIPE_DISTANCE: 24,    // screen pixels a finger must move

  FORGIVENESS: 4,        // collision box is this much smaller
  HURT_TIME: 0.8,        // no second hit during this time
  STUMBLE_SLOWDOWN: 0.75,
  SHAKE_TIME: 0.35,
  SHAKE_SIZE: 14,
  ORB_CHANCE: 0.6,       // chance an obstacle has orbs
  ORB_POINTS: 10,

  FIRST_EVENT: 12,           // seconds before the first haunted event
  EVENT_GAP: 14,             // minimum seconds between events
  EVENT_QUIET_CHANCE: 0.25,  // chance an event cycle is intentionally quiet (no blackout/scare)
  TREE_WARNING: 1.8,         // retained for legacy tree timing
  BLACKOUT_TIME: 1.6,
  LANTERN_EVERY: 4000,       // distance between lanterns
  LANTERN_TIME: 6,           // seconds of extra light
  LANTERN_PUSH: 0.5,         // how far the monster is driven back

  MONSTER_START: 0.2,        // 0 = far behind, 1 = caught
  MONSTER_GAIN: 0.35,        // closer by this much per stumble
  MONSTER_FALL_BACK: 0.03,   // further away per second of clean running
  MONSTER_EASE: 4,           // how quickly it glides to its new place

  DEFAULT_VOLUME: 80,        // 0 to 100, used when there is no saved volume
  MENU_SCROLL_SPEED: 55,     // world units per second for the animated menu

  ORB_GLOW_STEP: 10,         // each orb widens the glow by this many world units
  ORB_GLOW_MAX: 100,         // maximum extra glow radius
  ORB_GLOW_TIME: 3,          // seconds for the glow bonus to fade away
  ORBS_PER_PUSH: 10,         // every this many orbs...
  ORB_PUSH: 0.1,             // ...pushes the monster back by this much
  DARKNESS_MAX: 0.7,         // darkness alpha can never go above this

  INJURY_HEAL_TIME: 10,      // seconds of clean running to heal
  INJURY_MONSTER_FLOOR: 0.6, // monster stays at least this close while injured
  INJURY_MONSTER_GAIN: 0.25, // how close the monster gets when you are first injured
  INJURY_FLASH_TIME: 0.35,   // seconds of red edge flash on injury

  SCARE_MIN_RUN_TIME: 15,    // no jump scare before this many seconds of a run
  SCARE_GAP_MIN: 0.85,       // least time between the previous obstacle and a scare (seconds)
  SCARE_GAP_JITTER: 0.3,     // random extra time on top
  SCARE_REVEAL_TIME: 0.5,    // hazard stays hidden and harmless until TTA is this long
  SCARE_APPEAR_TIME: 0.15,   // must finish appearing within this many seconds
  SCARE_EVERY_MIN: 1.5,      // shortest wait before the next scare is due (seconds)
  SCARE_EVERY_MAX: 2.5,      // longest wait before the next scare is due (seconds)

  POWERUP_EVERY_MIN: 18,     // seconds minimum between pickups
  POWERUP_EVERY_MAX: 25,     // seconds maximum between pickups
  POWERUP_DURATION: {
    shield: 10,
    magnet: 8,
    immortal: 5
  },
  MAGNET_RADIUS: 180,        // world units pull radius
  POWERUP_SIZE: 24,          // pickup drawing radius (world units)

  UPGRADE_MULTIPLIERS: [1, 1.3, 1.6],   // level 0, 1, 2
  UPGRADE_RUNS: 5                       // one purchase lasts this many runs
};