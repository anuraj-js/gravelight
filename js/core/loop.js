import { CONFIG } from '../config.js';

// Fixed-timestep loop: update() always advances by the same amount of time,
// while render() runs once per screen refresh.
export function createLoop(update, render) {
  let frameId = null;
  let last = 0;
  let accumulator = 0;   // time not yet simulated

  function frame(now) {
    const delta = Math.max(0, Math.min((now - last) / 1000, CONFIG.MAX_FRAME));
    last = now;
    accumulator += delta;

    // frameId becomes null if update() calls stop()
    while (frameId !== null && accumulator >= CONFIG.STEP) {
      update(CONFIG.STEP);
      accumulator -= CONFIG.STEP;
    }

    // alpha (0 to 1) says how far we are between two updates
    render(accumulator / CONFIG.STEP);
    if (frameId !== null) frameId = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (frameId !== null) return;   // already running
      last = performance.now();       // don't count the time spent paused
      frameId = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  };
}
