import { CONFIG } from '../config.js';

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
    reset() { time = 0; },
    apply(ctx) {
      const strength = (time / CONFIG.SHAKE_TIME) * CONFIG.SHAKE_SIZE;
      ctx.translate((Math.random() - 0.5) * strength, (Math.random() - 0.5) * strength);
    }
  };
}

// Red flash at the screen edges when injured; softer for reduced motion
export function createInjuryFlash() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0;

  return {
    start() { time = CONFIG.INJURY_FLASH_TIME; },
    update(dt) { time = Math.max(0, time - dt); },
    draw(view) {
      if (time <= 0) return;
      const { ctx, width, height } = view;
      const strength = (time / CONFIG.INJURY_FLASH_TIME) * (calm ? 0.25 : 0.6);
      const gradient = ctx.createRadialGradient(
        width / 2, height / 2, Math.min(width, height) * 0.35,
        width / 2, height / 2, Math.max(width, height) * 0.75
      );
      gradient.addColorStop(0, 'rgba(160,20,20,0)');
      gradient.addColorStop(1, `rgba(160,20,20,${strength})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
  };
}