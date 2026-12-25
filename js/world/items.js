import { CONFIG } from '../config.js';
import { playerBox } from './collision.js';

const RADIUS = 7;

// Soul orbs are placed along the safe route past an obstacle
export function createItems() {
  let orbs = [];

  function update(distance, obstacles, player) {
    for (const o of obstacles) {
      if (o.stocked) continue;
      o.stocked = true;
      if (Math.random() > CONFIG.ORB_CHANCE) continue;

      const middle = o.x + o.width / 2;
      // Low under a branch, in an arc over everything else
      const heights = o.type === 'branch' ? [14, 14, 14] : [60, 85, 60];
      heights.forEach((h, i) => orbs.push({ x: middle + (i - 1) * 40, h }));
    }

    const box = playerBox(distance, player);
    let collected = 0;
    orbs = orbs.filter((orb) => {
      const touching = orb.x + RADIUS > box.left && orb.x - RADIUS < box.right &&
                       orb.h + RADIUS > box.bottom && orb.h - RADIUS < box.top;
      if (touching) collected++;
      return !touching && orb.x > distance - CONFIG.KEEP_BEHIND;
    });
    return collected;
  }

  function draw(view, distance) {
    const { ctx, width, groundY } = view;
    const offset = width * CONFIG.PLAYER_X_RATIO - distance;

    for (const orb of orbs) {
      const x = orb.x + offset;
      if (x < -20 || x > width + 20) continue;
      // Two circles make a cheap glow (no slow shadow blur)
      for (const [r, colour] of [[RADIUS * 1.8, 'rgba(120,230,210,0.2)'], [RADIUS, '#a8f5e4']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, groundY - orb.h, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return { update, draw };
}
