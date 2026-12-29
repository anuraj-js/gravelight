import { CONFIG } from '../config.js';

const WARN = 1;   // seconds of flickering before the lights go out

// Blackouts happen here. Jump scares are scheduled in path.js.
export function createEvents() {
  let timer = CONFIG.FIRST_EVENT;
  let blackout = null;

  function update(dt, path, distance, speed, playerHurt = 0) {
    let cue = null;

    if (blackout !== null) {
      blackout += dt;
      if (blackout > WARN + CONFIG.BLACKOUT_TIME) blackout = null;
    }

    timer -= dt;
    if (timer <= 0) {
      timer = CONFIG.EVENT_GAP + Math.random() * 8;

      if (blackout === null && Math.random() < 0.4) {
        blackout = 0;
        cue = 'flicker';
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