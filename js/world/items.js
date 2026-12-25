import { CONFIG } from '../config.js';
import { playerBox } from './collision.js';

const RADIUS = 7;
const TYPES = ['shield', 'magnet', 'immortal'];

export function createItems() {
  let orbs = [];
  let powerups = [];
  let nextLantern = CONFIG.LANTERN_EVERY;
  let powerupTimer = CONFIG.POWERUP_EVERY_MIN + Math.random() * (CONFIG.POWERUP_EVERY_MAX - CONFIG.POWERUP_EVERY_MIN);

  function spawnPowerup(obstacle, distance) {
    const type = TYPES[Math.floor(Math.random() * TYPES.length)];
    // Place over the safe arc of the obstacle (same safe route as orbs)
    const middle = obstacle.x + obstacle.width / 2;
    const h = obstacle.type === 'branch' ? 14 : 90;
    powerups.push({ x: middle, h, type, collected: false });
  }

  function update(dt, distance, obstacles, player) {
    // Countdown to next power-up; only place along safe obstacle routes
    powerupTimer -= dt;
    if (powerupTimer <= 0) {
      const safe = obstacles.find((o) => !o.stocked && o.type !== 'tree' &&
        o.type !== 'groundSpikes' && o.type !== 'dropBranch' &&
        o.x > distance + 200 && o.x < distance + 900);
      if (safe) {
        spawnPowerup(safe, distance);
        powerupTimer = CONFIG.POWERUP_EVERY_MIN +
          Math.random() * (CONFIG.POWERUP_EVERY_MAX - CONFIG.POWERUP_EVERY_MIN);
      }
    }

    for (const o of obstacles) {
      if (o.stocked) continue;
      o.stocked = true;
      if (o.type === 'tree' || o.type === 'groundSpikes' || o.type === 'dropBranch') continue;
      if (o.x > nextLantern) {
        orbs.push({ x: o.x + o.width / 2, h: o.type === 'branch' ? 14 : 80, lantern: true });
        nextLantern = o.x + CONFIG.LANTERN_EVERY * (1 + Math.random() * 0.5);
        continue;
      }
      if (Math.random() > CONFIG.ORB_CHANCE) continue;

      const middle = o.x + o.width / 2;
      const heights = o.type === 'branch' ? [14, 14, 14] : [60, 85, 60];
      heights.forEach((h, i) => orbs.push({ x: middle + (i - 1) * 40, h }));
    }

    const box = playerBox(distance, player);
    let collected = 0;
    let lantern = false;
    const picked = [];

    // Magnet pulls orbs within radius before normal pickup check
    if (player.magnet > 0) {
      for (const orb of orbs) {
        if (orb.lantern) continue;
        const dx = orb.x - (distance + CONFIG.PLAYER_WIDTH / 2);
        const dy = orb.h - (player.lift + CONFIG.PLAYER_HEIGHT / 2);
        if (dx * dx + dy * dy < CONFIG.MAGNET_RADIUS * CONFIG.MAGNET_RADIUS) {
          orb.x += dx * -0.15;
          orb.h += dy * -0.15;
        }
      }
    }

    orbs = orbs.filter((orb) => {
      const touching = orb.x + RADIUS > box.left && orb.x - RADIUS < box.right &&
                       orb.h + RADIUS > box.bottom && orb.h - RADIUS < box.top;
      if (touching && orb.lantern) lantern = true;
      else if (touching) collected++;
      return !touching && orb.x > distance - CONFIG.KEEP_BEHIND;
    });

    // Power-up pickups
    powerups = powerups.filter((p) => {
      const px = p.x;
      const touching = px + CONFIG.POWERUP_SIZE / 2 > box.left &&
                       px - CONFIG.POWERUP_SIZE / 2 < box.right &&
                       p.h + CONFIG.POWERUP_SIZE / 2 > box.bottom &&
                       p.h - CONFIG.POWERUP_SIZE / 2 < box.top;
      if (touching) picked.push(p.type);
      return !touching && px > distance - CONFIG.KEEP_BEHIND;
    });

    return { collected, lantern, picked };
  }

  function draw(view, distance, player) {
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
      for (const [r, colour] of [[RADIUS * 1.8, 'rgba(120,230,210,0.2)'], [RADIUS, '#a8f5e4']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, groundY - orb.h, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw power-ups
    for (const p of powerups) {
      const x = p.x + offset;
      if (x < -30 || x > width + 30) continue;
      const y = groundY - p.h;
      const r = CONFIG.POWERUP_SIZE / 2;
      const glow = Math.sin(performance.now() / 200) * 0.15 + 0.85;

      // Outer glow
      ctx.fillStyle = p.type === 'shield' ? `rgba(120,190,255,${0.25 * glow})` :
                      p.type === 'magnet' ? `rgba(255,120,190,${0.25 * glow})` :
                      `rgba(255,220,120,${0.25 * glow})`;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Icon circle
      ctx.fillStyle = p.type === 'shield' ? '#78beff' :
                      p.type === 'magnet' ? '#ff78be' : '#ffdc78';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Simple code-drawn icon
      ctx.strokeStyle = '#141008';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (p.type === 'shield') {
        ctx.moveTo(x, y - r * 0.5);
        ctx.lineTo(x + r * 0.5, y - r * 0.2);
        ctx.lineTo(x + r * 0.4, y + r * 0.4);
        ctx.lineTo(x, y + r * 0.6);
        ctx.lineTo(x - r * 0.4, y + r * 0.4);
        ctx.lineTo(x - r * 0.5, y - r * 0.2);
        ctx.closePath();
      } else if (p.type === 'magnet') {
        ctx.arc(x, y, r * 0.4, Math.PI, 0);
        ctx.moveTo(x - r * 0.4, y);
        ctx.lineTo(x - r * 0.4, y + r * 0.4);
        ctx.moveTo(x + r * 0.4, y);
        ctx.lineTo(x + r * 0.4, y + r * 0.4);
      } else {
        ctx.moveTo(x, y - r * 0.5);
        ctx.lineTo(x, y + r * 0.5);
        ctx.moveTo(x - r * 0.4, y);
        ctx.lineTo(x + r * 0.4, y);
      }
      ctx.stroke();
    }
  }

  return { update, draw };
}