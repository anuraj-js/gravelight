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
  SWIPE_DISTANCE: 24     // screen pixels a finger must move
};
