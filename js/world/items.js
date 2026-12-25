import { CONFIG } from '../config.js';
import { playerBox } from './collision.js';

const RADIUS = 7;
const POWERUP_TYPES = ['shield', 'magnet', 'immortal'];

export function createItems() {
  let orbs = [];
  let powerups = [];
  let nextLantern = CONFIG.LANTERN_EVERY;
  let powerupTimer = CONFIG.POWERUP_EVERY_MIN +
    Math.random() * (CONFIG.POWERUP_EVERY_MAX - CONFIG.POWERUP_EVERY_MIN);
  let powerupPending = false;

  function spawnPowerup(obstacle) {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const middle = obstacle.x + obstacle.width / 2;
    const h = obstacle.type === 'branch' ? 14 : 90;
    powerups.push({ x: middle, h, type });
  }

  function update(dt, distance, obstacles, player) {
    // Count down; when it hits 0, mark that a power-up is owed
    powerupTimer -= dt;
    if (powerupTimer <= 0) {
      powerupTimer = CONFIG.POWERUP_EVERY_MIN +
        Math.random() * (CONFIG.POWERUP_EVERY_MAX - CONFIG.POWERUP_EVERY_MIN);
      powerupPending = true;
    }

    for (const o of obstacles) {
      if (o.stocked) continue;
      o.stocked = true;

      // Do not put items on jump scare hazards
      if (o.type === 'tree' || o.type === 'groundSpikes' || o.type === 'dropBranch') continue;

      // Place the owed power-up on this safe obstacle if it is still ahead
      if (powerupPending && o.x > distance + 80) {
        spawnPowerup(o);
        powerupPending = false;
      }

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

    if (player.magnet > 0) {
      const px = distance + CONFIG.PLAYER_WIDTH / 2;
      const py = player.lift + CONFIG.PLAYER_HEIGHT / 2;
      for (const orb of orbs) {
        if (orb.lantern) continue;
        const dx = px - orb.x;
        const dy = py - orb.h;
        const distSq = dx * dx + dy * dy;
        if (distSq < CONFIG.MAGNET_RADIUS * CONFIG.MAGNET_RADIUS) {
          // Strong pull toward the player so fast runs still collect the orb
          orb.x += dx * 0.35;
          orb.h += dy * 0.35;
        }
      }
    }

    orbs = orbs.filter((orb) => {
      const touching = orb.x + RADIUS > box.left && orb.x - RADIUS < box.right &&
                       orb.h + RADIUS > box.bottom && orb.h - RADIUS < box.top;
      const pulledIn = player.magnet > 0 && !orb.lantern &&
        (orb.x - (distance + CONFIG.PLAYER_WIDTH / 2)) ** 2 +
        (orb.h - (player.lift + CONFIG.PLAYER_HEIGHT / 2)) ** 2 <
        (CONFIG.MAGNET_RADIUS * 0.55) ** 2;

      if ((touching || pulledIn) && orb.lantern) lantern = true;
      else if (touching || pulledIn) collected++;
      return !(touching || pulledIn) && orb.x > distance - CONFIG.KEEP_BEHIND;
    });

    powerups = powerups.filter((p) => {
      const half = CONFIG.POWERUP_SIZE / 2;
      const touching = p.x + half > box.left && p.x - half < box.right &&
                       p.h + half > box.bottom && p.h - half < box.top;
      if (touching) picked.push(p.type);
      return !touching && p.x > distance - CONFIG.KEEP_BEHIND;
    });

    return { collected, lantern, picked };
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
      for (const [r, colour] of [[RADIUS * 1.8, 'rgba(120,230,210,0.2)'], [RADIUS, '#a8f5e4']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, groundY - orb.h, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const p of powerups) {
      const x = p.x + offset;
      if (x < -30 || x > width + 30) continue;
      const y = groundY - p.h;
      const r = CONFIG.POWERUP_SIZE / 2;
      const pulse = 0.85 + Math.sin(performance.now() / 200) * 0.15;

      const colour = p.type === 'shield' ? '#78beff' :
                     p.type === 'magnet' ? '#ff78be' : '#ffdc78';
      const glow = p.type === 'shield' ? 'rgba(120,190,255,0.28)' :
                   p.type === 'magnet' ? 'rgba(255,120,190,0.28)' : 'rgba(255,220,120,0.28)';

      ctx.fillStyle = glow;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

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