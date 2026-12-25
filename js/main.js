import { CONFIG } from './config.js';
import { setupCanvas } from './core/canvas.js';
import { createLoop } from './core/loop.js';
import { setupInput } from './core/input.js';
import { createPlayer } from './entities/player.js';
import { createMonster } from './entities/monster.js';
import { createEvents } from './world/events.js';
import { createPath } from './world/path.js';
import { createItems } from './world/items.js';
import { checkObstacles } from './world/collision.js';
import { loadScores, loadMuted, saveMuted, addScore } from './core/storage.js';
import { createScreens } from './ui/screens.js';
import { createSound } from './audio/sound.js';
import { createShake, drawDarkness } from './render/effects.js';

const shake = createShake();
const sound = createSound(loadMuted());
const screens = createScreens(handleAction);
screens.setMuted(loadMuted());

let mode = 'menu';   // 'menu', 'playing', 'paused' or 'over'

// Everything that belongs to one run is rebuilt by reset()
let state, player, monster, path, items, events;
let view = null;
let showHitbox = false;   // press H to toggle

function reset() {
  state = { distance: 0, previous: 0, speed: CONFIG.SPEED, orbs: 0, pose: 'run', lantern: 0 };
  player = createPlayer();
  monster = createMonster();
  path = createPath();
  items = createItems();
  events = createEvents();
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

  const cue = events.update(dt, path, state.distance, state.speed);
  if (cue) sound[cue]();
  state.lantern = Math.max(0, state.lantern - dt);

  const result = checkObstacles(path.obstacles(), state.distance, player.data);
  if (result === 'hit') stumble();
  if (result === 'fall') {
    player.data.lift = player.data.previousLift = -30;   // sink into the gap
    return endRun('You fell');
  }
  if (monster.hasCaught()) return endRun('The Hollow caught you');

  const { collected, lantern } = items.update(state.distance, path.obstacles(), player.data);
  if (collected) sound.orb();
  if (lantern) {
    state.lantern = CONFIG.LANTERN_TIME;
    monster.repel();
    sound.lantern();
  }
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
  mode = 'over';
  loop.stop();
  sound.death();
  screens.showGameOver(title, score(), addScore(score()));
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

  path.draw(view, distance, showHitbox, state.speed);
  items.draw(view, distance);
  monster.draw(view, alpha);
  player.draw(view, alpha);

  // Light around the runner: wider with a lantern, tighter in a blackout
  const dark = events.darkness();
  const lit = state.lantern > 0;
  const normal = lit ? 540 : 430;
  const small = Math.max(260, state.speed * 1.1);   // still enough time to react
  const base = lit ? 0.3 : 0.55;
  drawDarkness(view, width * CONFIG.PLAYER_X_RATIO + 14, groundY - 30,
    normal + (small - normal) * dark,
    base + ((lit ? 0.7 : 0.96) - base) * dark);

  if (events.text()) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(events.text(), width / 2, groundY - 190);
  }
  if (showHitbox) {
    const box = player.getHitbox(view);
    ctx.strokeStyle = '#66ff99';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
  }
  ctx.restore();

  screens.setScore(mode === 'menu' ? '' : `Score ${score()}`);
}

const loop = createLoop(update, (alpha) => render(mode === 'playing' ? alpha : 1));

function startRun() {
  reset();
  mode = 'playing';
  screens.hide();
  sound.unlock();
  loop.start();
}

function pause() {
  if (mode !== 'playing') return;
  mode = 'paused';
  loop.stop();
  sound.pause();
  screens.show('pause');
}

function resume() {
  mode = 'playing';
  screens.hide();
  sound.unlock();
  loop.start();
}

function toMenu() {
  mode = 'menu';
  reset();
  render(1);
  screens.show('menu');
}

// Every button on the page ends up here
function handleAction(action) {
  if (action === 'play') startRun();
  if (action === 'pause') pause();
  if (action === 'resume') resume();
  if (action === 'menu') toMenu();
  if (action === 'scores') screens.showScores(loadScores());
  if (action === 'mute') toggleMute();
  if (mode === 'paused') sound.pause();   // tapping a button must not restart the wind
}

function toggleMute() {
  const muted = sound.toggleMute();
  saveMuted(muted);
  screens.setMuted(muted);
}

// Start the audio on the first tap or key press
for (const type of ['pointerdown', 'pointerup', 'keydown']) {
  window.addEventListener(type, sound.unlock);
}

// Registered before the menu keys, so starting a run doesn't also jump
const isPlaying = () => mode === 'playing';
setupInput({
  jump: () => { if (isPlaying()) player.jump(); },
  slide: () => { if (isPlaying()) player.slide(); }
});

window.addEventListener('keydown', (e) => {
  if ((e.code === 'Space' || e.code === 'Enter') && screens.isOpen()) {
    e.preventDefault();
    if (!e.repeat) screens.pressPrimary();
  }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (mode === 'playing') pause();
    else if (mode === 'paused') resume();
  }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyH') showHitbox = !showHitbox;
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  pause();
  sound.pause();
});

// Stop older iPhones from scrolling the page
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

render(1);   // draw the scene behind the menu
