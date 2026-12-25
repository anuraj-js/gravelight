import { CONFIG } from '../config.js';
import { playerBox } from './collision.js';

const RADIUS = 7;

// Soul orbs are placed along the safe route past an obstacle
export function createItems() {
  let orbs = [];
  let nextLantern = CONFIG.LANTERN_EVERY;

  function update(distance, obstacles, player) {
    for (const o of obstacles) {
      if (o.stocked) continue;
      o.stocked = true;
      if (o.type === 'tree') continue;
      if (o.x > nextLantern) {   // a lantern now and then, instead of orbs
        orbs.push({ x: o.x + o.width / 2, h: o.type === 'branch' ? 14 : 80, lantern: true });
        nextLantern = o.x + CONFIG.LANTERN_EVERY * (1 + Math.random() * 0.5);
        continue;
      }
      if (Math.random() > CONFIG.ORB_CHANCE) continue;

      const middle = o.x + o.width / 2;
      // Low under a branch, in an arc over everything else
      const heights = o.type === 'branch' ? [14, 14, 14] : [60, 85, 60];
      heights.forEach((h, i) => orbs.push({ x: middle + (i - 1) * 40, h }));
    }

    const box = playerBox(distance, player);
    let collected = 0;
    let lantern = false;
    orbs = orbs.filter((orb) => {
      const touching = orb.x + RADIUS > box.left && orb.x - RADIUS < box.right &&
                       orb.h + RADIUS > box.bottom && orb.h - RADIUS < box.top;
      if (touching && orb.lantern) lantern = true;
      else if (touching) collected++;
      return !touching && orb.x > distance - CONFIG.KEEP_BEHIND;
    });
    return { collected, lantern };
  }

  function draw(view, distance) {
    const { ctx, width, groundY } = view;
    const offset = width * CONFIG.PLAYER_X_RATIO - distance;

    for (const orb of orbs) {
      const x = orb.x + offset;
      if (x < -20 || x > width + 20) continue;
      if (orb.lantern) {
        const y = groundY - orb.h;
        ctx.fillStyle = 'rgba(255,190,80,0.25)';
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffc45c';
        ctx.fillRect(x - 6, y - 8, 12, 16);
        ctx.fillStyle = '#3a2a1a';
        ctx.fillRect(x - 8, y - 12, 16, 4);
        continue;
      }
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
