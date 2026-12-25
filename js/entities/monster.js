import { CONFIG } from '../config.js';

// "closeness" runs from 0 (far behind) to 1 (caught you)
export function createMonster() {
  const monster = {
    target: CONFIG.MONSTER_START,      // where it is heading
    closeness: CONFIG.MONSTER_START,   // where it is now
    previous: CONFIG.MONSTER_START,
    time: 0
  };

  // Called on every stumble
  function approach() {
    monster.target = Math.min(1, monster.target + CONFIG.MONSTER_GAIN);
  }

  // The lantern drives it back, unless it has already got you
  function repel() {
    if (monster.target < 1) monster.target = Math.max(0, monster.target - CONFIG.LANTERN_PUSH);
  }

  function update(dt) {
    monster.time += dt;
    monster.previous = monster.closeness;
    // Clean running makes it fall back, unless it has already got you
    if (monster.target < 1) {
      monster.target = Math.max(0, monster.target - CONFIG.MONSTER_FALL_BACK * dt);
    }
    // Glide towards the target instead of jumping there
    monster.closeness += (monster.target - monster.closeness) * Math.min(1, CONFIG.MONSTER_EASE * dt);
  }

  const hasCaught = () => monster.closeness > 0.97;

  function draw(view, alpha) {
    const { ctx, width, groundY } = view;
    const closeness = monster.previous + (monster.closeness - monster.previous) * alpha;
    const playerX = width * CONFIG.PLAYER_X_RATIO;
    // Even when far away, its eyes and claws stay on screen
    const front = 34 + (playerX - 24) * closeness;
    const float = Math.sin(monster.time * 5) * 5;

    ctx.save();
    ctx.translate(front, groundY + float);

    // Ragged cloak
    ctx.fillStyle = '#05040a';
    ctx.strokeStyle = '#4d3566';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -100);
    ctx.quadraticCurveTo(12, -60, -8, -8);
    for (let i = 1; i <= 5; i++) {
      const wave = Math.sin(monster.time * 8 + i) * 6;
      ctx.lineTo(-8 - i * 16 + 8, -26 + wave);
      ctx.lineTo(-8 - i * 16, -6 + wave);
    }
    ctx.quadraticCurveTo(-70, -100, -12, -100);
    ctx.fill();
    ctx.stroke();

    // Reaching claws
    ctx.beginPath();
    const reach = Math.sin(monster.time * 6) * 5;
    for (const finger of [-8, 0, 8]) {
      ctx.moveTo(-10, -52);
      ctx.lineTo(10 + reach, -48);
      ctx.lineTo(22 + reach, -48 + finger);
    }
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#ff4a3d';
    ctx.beginPath();
    ctx.arc(-22, -78, 4, 0, Math.PI * 2);
    ctx.arc(-8, -77, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Push the monster back by a fixed amount (used by orb milestones)
  function pushBack(amount) {
    if (monster.target < 1) {
      monster.target = Math.max(0, monster.target - amount);
    }
  }

  return { data: monster, approach, repel, update, draw, hasCaught, pushBack };
}
