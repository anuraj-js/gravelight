import { CONFIG } from '../config.js';
import { CHUNKS, TYPES, EDGE_WAIT } from './chunks.js';

// x positions here are "distance along the run", where the runner is at `distance`.
export function createPath() {
  let chunks = [];
  let nextStart = CONFIG.FIRST_CHUNK;   // safe runway at the beginning
  let last = null;
  let treeWanted = false;

  function pickChunk(speed) {
    const progress = (speed - CONFIG.SPEED) / (CONFIG.MAX_SPEED - CONFIG.SPEED);
    const level = progress < 0.2 ? 0 : progress < 0.55 ? 1 : 2;
    const options = CHUNKS.filter((c) => c.level <= level && c !== last);
    last = options[Math.floor(Math.random() * options.length)];
    return last;
  }

  function spawn(speed) {
    let x = nextStart;
    const steps = treeWanted ? [['tree', 1.2]] : pickChunk(speed).steps;
    treeWanted = false;
    const obstacles = steps.map(([type, wait]) => {
      x += wait * speed;                 // time turned into distance
      const obstacle = { type, x, ...TYPES[type] };
      x += obstacle.width;
      return obstacle;
    });
    const end = x + EDGE_WAIT * speed;
    chunks.push({ end, obstacles });
    nextStart = end;                     // the next chunk attaches here
  }

  function update(distance, speed, viewWidth) {
    // Add chunks while they are still off the right edge
    const ahead = viewWidth * (1 - CONFIG.PLAYER_X_RATIO) + CONFIG.SPAWN_MARGIN;
    while (nextStart < distance + ahead) spawn(speed);
    // Delete chunks that are far behind
    chunks = chunks.filter((c) => c.end > distance - CONFIG.KEEP_BEHIND);
  }

  const obstacles = () => chunks.flatMap((c) => c.obstacles);

  const requestTree = () => { treeWanted = true; };

  function draw(view, distance, showHitbox, speed) {
    const { ctx, width, height, groundY } = view;
    const offset = width * CONFIG.PLAYER_X_RATIO - distance;

    for (const o of obstacles()) {
      const x = o.x + offset;
      if (x > width || x + o.width < 0) continue;   // off screen
      const top = groundY - o.bottom - o.height;

      if (o.type === 'gap') {
        ctx.fillStyle = '#05060c';
        ctx.fillRect(x, groundY, o.width, height - groundY);
      } else if (o.type === 'root') {
        ctx.fillStyle = '#7a5a3a';
        ctx.beginPath();
        ctx.ellipse(x + o.width / 2, groundY, o.width / 2, o.height, 0, Math.PI, 0);
        ctx.fill();
      } else if (o.type === 'spikes') {
        ctx.fillStyle = '#9aa3b2';
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        for (let i = 0; i < 4; i++) {
          ctx.lineTo(x + i * 11 + 5.5, top);
          ctx.lineTo(x + (i + 1) * 11, groundY);
        }
        ctx.fill();
      } else if (o.type === 'tree') {
        // Drops from above and lands 0.8 seconds before you reach it
        const fall = Math.max(0, Math.min(1, ((o.x - distance) / speed - 0.8) / 0.8));
        const y = top - fall * 260;
        ctx.fillStyle = '#5a4332';
        ctx.fillRect(x, y, o.width, o.height);
        ctx.strokeStyle = '#b08a60';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 8, y + 6, o.width - 16, o.height - 12);
      } else {   // branch: a dead trunk hanging from above
        ctx.fillStyle = '#4b3a2c';
        ctx.fillRect(x, 0, o.width, groundY - o.bottom);
        ctx.fillStyle = '#7a5a3a';
        ctx.fillRect(x, groundY - o.bottom - 10, o.width, 10);
      }

      if (showHitbox && o.type !== 'gap') {
        ctx.strokeStyle = '#ff6677';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, top, o.width, o.height);
      }
    }
  }

  return { update, draw, obstacles, requestTree };
}
