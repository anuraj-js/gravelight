import { CONFIG } from './config.js';
import { setupCanvas } from './core/canvas.js';
import { createLoop } from './core/loop.js';

const hud = document.getElementById('hud');
const pauseScreen = document.getElementById('pause');

// Game state is kept separate from screen size, so rotating never resets it
const state = { distance: 0, previous: 0, time: 0 };

const view = setupCanvas(document.getElementById('game'), () => render(1));

function update(dt) {
  state.previous = state.distance;
  state.distance += CONFIG.SPEED * dt;   // speed x time
  state.time += dt;
}

function render(alpha) {
  if (!view) return;
  draw(view, alpha);
}

function draw({ ctx, width, height, groundY }, alpha) {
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

  // Placeholder runner with a small bob
  const x = width * CONFIG.PLAYER_X_RATIO;
  const bob = Math.abs(Math.sin(distance / 30)) * 6;
  ctx.fillStyle = '#f0a640';
  ctx.fillRect(x, groundY - 56 - bob, 32, 56);

  hud.textContent = `Distance ${Math.floor(distance / 10)} m`;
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
pauseScreen.addEventListener('pointerdown', resume);
window.addEventListener('keydown', resume);

// Stop older iPhones from scrolling the page
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

if (document.hidden) pause();
else loop.start();
