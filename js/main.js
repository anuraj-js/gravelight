import { CONFIG } from './config.js';
import { setupCanvas } from './core/canvas.js';
import { createLoop } from './core/loop.js';
import { setupInput } from './core/input.js';
import { createPlayer } from './entities/player.js';
import { createPath } from './world/path.js';

const hud = document.getElementById('hud');
const pauseScreen = document.getElementById('pause');

// Game state is kept separate from screen size, so rotating never resets it
const state = { distance: 0, previous: 0, time: 0, speed: CONFIG.SPEED };
const player = createPlayer();
const path = createPath();
let showHitbox = false;   // press H to toggle

const view = setupCanvas(document.getElementById('game'), () => render(1));

function update(dt) {
  state.speed = Math.min(CONFIG.MAX_SPEED, state.speed + CONFIG.ACCELERATION * dt);
  state.previous = state.distance;
  state.distance += state.speed * dt;   // speed x time
  state.time += dt;
  player.update(dt, state.speed);
  path.update(state.distance, state.speed, view.width);
}

function render(alpha) {
  if (!view) return;
  draw(view, alpha);
}

function draw(view, alpha) {
  const { ctx, width, height, groundY } = view;
  // Blend between the last two updates for smooth motion
  const distance = state.previous + (state.distance - state.previous) * alpha;

  // Sky
  ctx.fillStyle = '#141a33';
  ctx.fillRect(0, 0, width, height);

  // Moon
  ctx.fillStyle = '#d9d4c4';
  ctx.beginPath();
  ctx.arc(width * 0.78, groundY - 200, 28, 0, Math.PI * 2);
  ctx.fill();

  // Ground
  ctx.fillStyle = '#23211f';
  ctx.fillRect(0, groundY, width, height - groundY);

  // Scrolling stones
  ctx.fillStyle = '#4a4640';
  for (let x = -(distance % 90); x < width; x += 90) {
    ctx.fillRect(x, groundY, 70, 14);
  }

  path.draw(view, distance, showHitbox);
  player.draw(view, alpha);

  if (showHitbox) {
    const box = player.getHitbox(view);
    ctx.strokeStyle = '#66ff99';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
  }

  hud.textContent = `Distance ${Math.floor(distance / 10)} m` + (showHitbox ? `  |  speed ${Math.round(state.speed)}` : '');
}

const loop = createLoop(update, render);

function pause() {
  loop.stop();
  pauseScreen.hidden = false;
}

function resume() {
  if (pauseScreen.hidden || document.hidden) return;
  pauseScreen.hidden = true;
  loop.start();
}

// Pause automatically when the tab or app goes into the background
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
// Registered before "resume", so the key that unpauses doesn't also jump
const isPlaying = () => pauseScreen.hidden;
setupInput({
  jump: () => { if (isPlaying()) player.jump(); },
  slide: () => { if (isPlaying()) player.slide(); }
});

pauseScreen.addEventListener('pointerdown', resume);
window.addEventListener('keydown', resume);
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyH') showHitbox = !showHitbox;
});

// Stop older iPhones from scrolling the page
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

if (document.hidden) pause();
else loop.start();
