import { CONFIG } from '../config.js';

const WARN = 1;   // seconds of flickering before the lights go out
const SCARE_TYPES = ['tree', 'groundSpikes', 'dropBranch'];

// Every so often: a blackout or a jump scare, no warning text at all
export function createEvents() {
  let timer = CONFIG.FIRST_EVENT;
  let blackout = null;
  let runTime = 0;
  let scareCooldown = 0;

  // Shuffled bag: all three hazards appear before any repeats
  let scareBag = [];

  function refillBag() {
    scareBag = [...SCARE_TYPES];
    for (let i = scareBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [scareBag[i], scareBag[j]] = [scareBag[j], scareBag[i]];
    }
  }

  function nextScareType() {
    if (scareBag.length === 0) refillBag();
    return scareBag.pop();
  }

  function update(dt, path, distance, speed, playerHurt = 0) {
    runTime += dt;
    scareCooldown = Math.max(0, scareCooldown - dt);
    let cue = null;

    if (blackout !== null) {
      blackout += dt;
      if (blackout > WARN + CONFIG.BLACKOUT_TIME) blackout = null;
    }

    timer -= dt;
    if (timer <= 0) {
      timer = CONFIG.EVENT_GAP + Math.random() * 8;

      // Sometimes do nothing at all so empty stretches are not always a scare
      if (Math.random() < CONFIG.EVENT_QUIET_CHANCE) {
        // Quiet cycle: no blackout, no scare
      } else if (Math.random() < 0.5) {
        // Blackout if allowed
        if (blackout === null) {
          blackout = 0;
          cue = 'flicker';
        }
      } else {
        // Jump scare if allowed by all gates
        const canScare = runTime >= CONFIG.SCARE_MIN_RUN_TIME &&
                         blackout === null &&
                         playerHurt <= 0 &&
                         scareCooldown <= 0;
        if (canScare) {
          const type = SCARE_TYPES[Math.floor(Math.random() * SCARE_TYPES.length)];
          if (path.requestScare(type)) {
            scareCooldown = CONFIG.SCARE_RETRY_GAP;
          }
        }
      }
    }

    // Reveal and trigger cue at 0.5s TTA
    for (const o of path.obstacles()) {
      if (!o.scare || o.revealed) continue;
      const tta = (o.x - (distance + CONFIG.PLAYER_WIDTH - CONFIG.FORGIVENESS)) / speed;
      if (tta <= CONFIG.SCARE_REVEAL_TIME && tta > 0) {
        if (blackout !== null || playerHurt > 0) {
          o.hit = true;
          o.revealed = true;
          continue;
        }
        o.revealed = true;
        o.appearStart = 0;
        cue = o.fromAbove ? 'scareAbove' : 'scareGround';
      }
    }

    // Animate appear quickly within SCARE_APPEAR_TIME
    for (const o of path.obstacles()) {
      if (!o.scare || !o.revealed) continue;
      if (o.appear === undefined) o.appear = 0;
      const tta = (o.x - (distance + CONFIG.PLAYER_WIDTH - CONFIG.FORGIVENESS)) / speed;
      if (tta < CONFIG.SCARE_REVEAL_TIME) {
        const elapsed = CONFIG.SCARE_REVEAL_TIME - tta;
        o.appear = Math.min(1, elapsed / CONFIG.SCARE_APPEAR_TIME);
      }
    }

    return cue;
  }

  function darkness() {
    if (blackout === null) return 0;
    let d = 0;
    if (blackout < WARN) {
      d = Math.floor(blackout * 8) % 2 ? 0.35 : 0;
    } else {
      const left = WARN + CONFIG.BLACKOUT_TIME - blackout;
      d = Math.min(1, (blackout - WARN) * 5, left * 3);
    }
    return Math.min(CONFIG.DARKNESS_MAX, d);
  }

  const text = () => '';

  return { update, darkness, text };
}