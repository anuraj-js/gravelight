import { CONFIG } from './config.js';
import { setupCanvas } from './core/canvas.js';
import { createLoop } from './core/loop.js';
import { setupInput } from './core/input.js';
import { createPlayer } from './entities/player.js';
import { createMonster } from './entities/monster.js';
import { createPath } from './world/path.js';
import { createItems } from './world/items.js';
import { checkObstacles } from './world/collision.js';
import { createSound } from './audio/sound.js';
import { createShake } from './render/effects.js';

const hud = document.getElementById('hud');
const overlay = document.getElementById('pause');
const message = overlay.querySelector('p');
const shake = createShake();
const sound = createSound();

// Everything that belongs to one run is rebuilt by reset()
let state, player, monster, path, items;
let view = null;
let showHitbox = false;   // press H to toggle

function reset() {
  state = { distance: 0, previous: 0, speed: CONFIG.SPEED, orbs: 0, pose: 'run', over: false, overAt: 0 };
  player = createPlayer();
  monster = createMonster();
  path = createPath();
  items = createItems();
}
reset();

view = setupCanvas(document.getElementById('game'), (v) => { view = v; render(1); });

function update(dt) {
  state.speed = Math.min(CONFIG.MAX_SPEED, state.speed + CONFIG.ACCELERATION * dt);
  state.previous = state.distance;
  state.distance += state.speed * dt;   // speed x time
  shake.update(dt);
  player.update(dt, state.speed);
  monster.update(dt);
  sound.update(dt, state.speed, monster.data.closeness, player.data.state === 'run');

  // Play a sound when the runner starts a jump or a slide
  if (player.data.state !== state.pose) {
    state.pose = player.data.state;
    if (state.pose === 'jump') sound.jump();
    if (state.pose === 'slide') sound.slide();
  }
  path.update(state.distance, state.speed, view.width);

  const result = checkObstacles(path.obstacles(), state.distance, player.data);
  if (result === 'hit') stumble();
  if (result === 'fall') {
    player.data.lift = player.data.previousLift = -30;   // sink into the gap
    return endRun('You fell');
  }
  if (monster.hasCaught()) return endRun('The Hollow caught you');

  const collected = items.update(state.distance, path.obstacles(), player.data);
  if (collected) sound.orb();
  state.orbs += collected;
}

function stumble() {
  player.stumble();
  sound.stumble();
  shake.start();
  state.speed = Math.max(CONFIG.SPEED, state.speed * CONFIG.STUMBLE_SLOWDOWN);
  monster.approach();
}

const score = () => Math.floor(state.distance / 10) + state.orbs * CONFIG.ORB_POINTS;

function endRun(title) {
  state.over = true;
  state.overAt = performance.now();
  loop.stop();
  sound.death();
  showOverlay(`${title}<br><small>Score ${score()}. Tap or press a key to run again</small>`);
}

function render(alpha) {
  if (!view) return;
  const { ctx, width, height, groundY } = view;
  // Blend between the last two updates for smooth motion
  const distance = state.previous + (state.distance - state.previous) * alpha;

  ctx.save();
  shake.apply(ctx);

  // Sky (drawn a little oversized so shaking shows no edges)
  ctx.fillStyle = '#141a33';
  ctx.fillRect(-20, -20, width + 40, height + 40);

  ctx.fillStyle = '#d9d4c4';
  ctx.beginPath();
  ctx.arc(width * 0.78, groundY - 200, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#23211f';
  ctx.fillRect(-20, groundY, width + 40, height - groundY + 20);

  ctx.fillStyle = '#4a4640';
  for (let x = -(distance % 90); x < width; x += 90) {
    ctx.fillRect(x, groundY, 70, 14);
  }

  path.draw(view, distance, showHitbox);
  items.draw(view, distance);
  monster.draw(view, alpha);
  player.draw(view, alpha);
  if (showHitbox) {
    const box = player.getHitbox(view);
    ctx.strokeStyle = '#66ff99';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
  }
  ctx.restore();

  hud.textContent = `Score ${score()}  |  Orbs ${state.orbs}`;
}

const loop = createLoop(update, (alpha) => render(state.over ? 1 : alpha));

function showOverlay(html) {
  message.innerHTML = html;
  overlay.hidden = false;
}

function pause() {
  sound.pause();
  if (state.over) return;
  loop.stop();
  showOverlay('Paused<br><small>Tap or press any key</small>');
}

function resume(e) {
  if (overlay.hidden || document.hidden || e?.repeat) return;
  if (state.over) {
    if (performance.now() - state.overAt < 600) return;   // avoid an accidental restart
    reset();
  }
  overlay.hidden = true;
  loop.start();
}

document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// Registered before "resume", so the key that unpauses doesn't also jump
const isPlaying = () => overlay.hidden;
setupInput({
  jump: () => { if (isPlaying()) player.jump(); },
  slide: () => { if (isPlaying()) player.slide(); }
});
overlay.addEventListener('pointerdown', resume);
window.addEventListener('keydown', resume);
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyH') showHitbox = !showHitbox;
});

// Start the audio on the first tap or key press
for (const type of ['pointerdown', 'pointerup', 'keydown']) {
  window.addEventListener(type, sound.unlock);
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat) sound.toggleMute();
});

// Stop older iPhones from scrolling the page
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

if (document.hidden) pause();
else loop.start();
