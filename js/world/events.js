import { CONFIG } from '../config.js';

const WARN = 1;   // seconds of flickering before the lights go out

// Every so often: a blackout or a jump scare, no warning text at all
export function createEvents() {
  let timer = CONFIG.FIRST_EVENT;
  let blackout = null;
  let runTime = 0;
  let scareCooldown = 0;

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
      if (Math.random() < 0.5) {
        // Blackout if allowed; otherwise try a scare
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
          const types = ['tree', 'groundSpikes', 'dropBranch'];
          const type = types[Math.floor(Math.random() * types.length)];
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
        // Do not strike during a blackout or immediately after injury recovery starts
        if (blackout !== null || playerHurt > 0) {
          o.hit = true;       // harmless this time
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

  // No event warning text anymore
  const text = () => '';

  return { update, darkness, text };
}