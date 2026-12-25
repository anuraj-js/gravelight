import { CONFIG } from '../config.js';

const WARN = 1;   // seconds of flickering before the lights go out

// Every so often: a falling tree or a blackout, always with a warning first
export function createEvents() {
  let timer = CONFIG.FIRST_EVENT;
  let blackout = null;   // seconds since a blackout started
  let message = '', messageTime = 0;

  function announce(text) {
    message = text;
    messageTime = 1.3;
  }

  // Returns a cue for the sound system: 'flicker', 'creak' or null
  function update(dt, path, distance, speed) {
    let cue = null;
    messageTime = Math.max(0, messageTime - dt);
    if (blackout !== null) {
      blackout += dt;
      if (blackout > WARN + CONFIG.BLACKOUT_TIME) blackout = null;
    }

    timer -= dt;
    if (timer <= 0) {
      timer = CONFIG.EVENT_GAP + Math.random() * 8;
      if (Math.random() < 0.5) {
        path.requestTree();   // added as a normal chunk, so spacing stays fair
      } else {
        blackout = 0;
        announce('The lights are failing…');
        cue = 'flicker';
      }
    }

    for (const o of path.obstacles()) {
      if (o.type === 'tree' && !o.warned && o.x - distance < speed * CONFIG.TREE_WARNING) {
        o.warned = true;
        announce('A tree is falling! Jump!');
        cue = 'creak';
      }
    }
    return cue;
  }

  // 0 = normal light, 1 = completely out, capped by CONFIG.DARKNESS_MAX
  function darkness() {
    if (blackout === null) return 0;
    let d = 0;
    if (blackout < WARN) {
      d = Math.floor(blackout * 8) % 2 ? 0.35 : 0;   // flicker
    } else {
      const left = WARN + CONFIG.BLACKOUT_TIME - blackout;
      d = Math.min(1, (blackout - WARN) * 5, left * 3);
    }
    return Math.min(CONFIG.DARKNESS_MAX, d);
  }

  return { update, darkness, text: () => (messageTime > 0 ? message : '') };
}