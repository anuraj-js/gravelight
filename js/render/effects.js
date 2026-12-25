import { CONFIG } from '../config.js';

// A circle of light around the runner; everything outside it is darker
export function drawDarkness(view, x, y, radius, alpha) {
  const { ctx, width, height } = view;
  const gradient = ctx.createRadialGradient(x, y, radius * 0.55, x, y, radius);
  gradient.addColorStop(0, 'rgba(2,3,8,0)');
  gradient.addColorStop(1, `rgba(2,3,8,${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(-20, -20, width + 40, height + 40);
}

export function createShake() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0;

  return {
    start() { if (!calm) time = CONFIG.SHAKE_TIME; },
    update(dt) { time = Math.max(0, time - dt); },
    // Call between ctx.save() and ctx.restore()
    apply(ctx) {
      const strength = (time / CONFIG.SHAKE_TIME) * CONFIG.SHAKE_SIZE;
      ctx.translate((Math.random() - 0.5) * strength, (Math.random() - 0.5) * strength);
    }
  };
}
