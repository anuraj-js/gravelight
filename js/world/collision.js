import { CONFIG } from '../config.js';

// Works in run coordinates (distance and height above ground), not screen pixels.
export function playerBox(distance, player) {
  const height = player.state === 'slide' ? CONFIG.SLIDE_HEIGHT : CONFIG.PLAYER_HEIGHT;
  const f = CONFIG.FORGIVENESS;   // shrink the box so near misses don't count
  return {
    left: distance + f,
    right: distance + CONFIG.PLAYER_WIDTH - f,
    bottom: player.lift,
    top: player.lift + height - f
  };
}

// Returns 'fall', 'hit' or null
export function checkObstacles(obstacles, distance, player) {
  const box = playerBox(distance, player);
  const centre = distance + CONFIG.PLAYER_WIDTH / 2;

  for (const o of obstacles) {
    // Hidden jump scare hazards are harmless until revealed
    if (o.scare && !o.revealed) continue;

    if (o.type === 'gap') {
      if (player.lift <= 0 && centre > o.x && centre < o.x + o.width) return 'fall';
    } else if (!o.hit && player.hurt <= 0 &&
               box.right > o.x && box.left < o.x + o.width &&
               box.top > o.bottom && box.bottom < o.bottom + o.height) {
      o.hit = true;   // each obstacle can only trip you once
      return 'hit';
    }
  }
  return null;
}