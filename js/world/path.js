import { CONFIG } from '../config.js';
import { CHUNKS, TYPES, EDGE_WAIT, INNER_WAIT } from './chunks.js';
const SCARE_TYPES = ['tree', 'groundSpikes', 'dropBranch'];

// x positions here are "distance along the run", where the runner is at `distance`.
export function createPath() {
  let chunks = [];
  let nextStart = CONFIG.FIRST_CHUNK;
  let last = null;
  let scareRequest = null;   // { type, fromAbove } or null
  // distance covered in the first SCARE_MIN_RUN_TIME seconds
  const t = CONFIG.SCARE_MIN_RUN_TIME;
  let nextScareAt = CONFIG.SPEED * t + 0.5 * CONFIG.ACCELERATION * t * t;

  function pickChunk(speed) {
    const progress = (speed - CONFIG.SPEED) / (CONFIG.MAX_SPEED - CONFIG.SPEED);
    const level = progress < 0.2 ? 0 : progress < 0.55 ? 1 : 2;
    const options = CHUNKS.filter((c) => c.level <= level && c !== last);
    last = options[Math.floor(Math.random() * options.length)];
    return last;
  }

  function spawn(speed) {
    let x = nextStart;
    const steps = pickChunk(speed).steps;
    const obstacles = [];
    let minWait = 0;

    const add = (type, wait, extra = {}) => {
      x += wait * speed;
      const obstacle = { type, x, ...TYPES[type], ...extra };
      x += obstacle.width;
      obstacles.push(obstacle);
    };

    for (const [type, wait] of steps) {
      add(type, Math.max(wait, minWait));
      minWait = 0;

      if (x >= nextScareAt) {
        const scareType = SCARE_TYPES[Math.floor(Math.random() * SCARE_TYPES.length)];
        const gap = Math.max(INNER_WAIT, CONFIG.SCARE_GAP_MIN) +
          Math.random() * CONFIG.SCARE_GAP_JITTER;

        add(scareType, gap, {
          scare: true,
          fromAbove: scareType !== 'groundSpikes',
          revealed: false,
          warned: true
        });

        minWait = INNER_WAIT;
        nextScareAt = x + speed * (CONFIG.SCARE_EVERY_MIN +
          Math.random() * (CONFIG.SCARE_EVERY_MAX - CONFIG.SCARE_EVERY_MIN));
      }
    }

    const end = x + EDGE_WAIT * speed;
    chunks.push({ end, obstacles });
    nextStart = end;
  }

  function update(distance, speed, viewWidth) {
    const ahead = viewWidth * (1 - CONFIG.PLAYER_X_RATIO) + CONFIG.SPAWN_MARGIN;
    while (nextStart < distance + ahead) spawn(speed);
    chunks = chunks.filter((c) => c.end > distance - CONFIG.KEEP_BEHIND);
  }

  const obstacles = () => chunks.flatMap((c) => c.obstacles);

  function requestScare(type) {
    if (scareRequest) return false;
    scareRequest = { type, fromAbove: type !== 'groundSpikes' };
    return true;
  }

  const requestTree = () => requestScare('tree');

  function draw(view, distance, showHitbox, speed) {
    const { ctx, width, height, groundY } = view;
    const offset = width * CONFIG.PLAYER_X_RATIO - distance;

    for (const o of obstacles()) {
      const x = o.x + offset;
      if (x > width || x + o.width < 0) continue;
      const top = groundY - o.bottom - o.height;

      // Jump scare hazards stay hidden until revealed
      if (o.scare && !o.revealed) continue;

      if (o.type === 'gap') {
        ctx.fillStyle = '#05060c';
        ctx.fillRect(x, groundY, o.width, height - groundY);

        if (o.planked) {
          const plankH = 7;
          ctx.fillStyle = '#7a5a3a';
          ctx.fillRect(x - 3, groundY - plankH, o.width + 6, plankH);
          ctx.strokeStyle = '#b08a60';
          ctx.lineWidth = 2;
          const count = Math.max(2, Math.round(o.width / 18));
          for (let i = 0; i <= count; i++) {
            const px = x - 3 + (o.width + 6) * (i / count);
            ctx.beginPath();
            ctx.moveTo(px, groundY - plankH);
            ctx.lineTo(px, groundY);
            ctx.stroke();
          }
          ctx.fillStyle = '#2a1e12';
          for (let i = 0; i < count; i++) {
            const px = x + 6 + (o.width - 12) * (i / count);
            ctx.beginPath();
            ctx.arc(px, groundY - plankH / 2, 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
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
      } else if (o.type === 'groundSpikes') {
        const rise = o.appear ?? 1;
        const h = o.height * rise;
        ctx.fillStyle = '#b8c0cf';
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        for (let i = 0; i < 4; i++) {
          ctx.lineTo(x + i * 12 + 6, groundY - h);
          ctx.lineTo(x + (i + 1) * 12, groundY);
        }
        ctx.fill();
      } else if (o.type === 'tree') {
        let y = top;
        if (o.scare) {
          const rise = o.appear ?? 1;
          y = top - (1 - rise) * 220;
        } else {
          const fall = Math.max(0, Math.min(1, ((o.x - distance) / speed - 0.8) / 0.8));
          y = top - fall * 260;
        }
        ctx.fillStyle = '#5a4332';
        ctx.fillRect(x, y, o.width, o.height);
        ctx.strokeStyle = '#b08a60';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 8, y + 6, o.width - 16, o.height - 12);
      } else if (o.type === 'dropBranch') {
        const drop = o.appear ?? 1;
        const y = groundY - o.bottom - o.height - (1 - drop) * 140;
        ctx.fillStyle = '#4b3a2c';
        ctx.fillRect(x, y, o.width, o.height);
        ctx.fillStyle = '#7a5a3a';
        ctx.fillRect(x, y + o.height - 8, o.width, 8);
      } else {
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

  return { update, draw, obstacles, requestTree, requestScare };
}