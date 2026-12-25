import { CONFIG } from '../config.js';

export function playerBox(distance, player) {
  const height = player.state === 'slide' ? CONFIG.SLIDE_HEIGHT : CONFIG.PLAYER_HEIGHT;
  const f = CONFIG.FORGIVENESS;
  return {
    left: distance + f,
    right: distance + CONFIG.PLAYER_WIDTH - f,
    bottom: player.lift,
    top: player.lift + height - f
  };
}

export function checkObstacles(obstacles, distance, player, immortal = false) {
  const box = playerBox(distance, player);
  const centre = distance + CONFIG.PLAYER_WIDTH / 2;

  for (const o of obstacles) {
    if (o.scare && !o.revealed) continue;

    if (o.type === 'gap') {
      if (immortal || o.planked) continue;   // covered while immortal
      if (player.lift <= 0 && centre > o.x && centre < o.x + o.width) return 'fall';
    } else if (!o.hit && player.hurt <= 0 &&
               box.right > o.x && box.left < o.x + o.width &&
               box.top > o.bottom && box.bottom < o.bottom + o.height) {
      o.hit = true;
      return 'hit';
    }
  }
  return null;
}