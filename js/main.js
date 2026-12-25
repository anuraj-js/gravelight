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
import { loadScores, loadVolume, saveVolume, loadProfile, resetProgress, addScore } from './core/storage.js';
import { createScreens } from './ui/screens.js';
import { createSound } from './audio/sound.js';
import { drawBackground } from './render/background.js';
import { createShake, drawDarkness } from './render/effects.js';

const shake = createShake();
const sound = createSound(loadVolume());
const screens = createScreens(handleAction);

let mode = 'menu';   // 'menu', 'playing', 'paused' or 'over'

// Everything that belongs to one run is rebuilt by reset()
let state, player, monster, path, items, events;
let view = null;
let showHitbox = false;   // press H to toggle

// Menu background animation: a separate cheap loop, never two at once
let menuDistance = 0;
let menuLoopId = null;
let menuLast = 0;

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
  stopMenuLoop();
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

  drawBackground(view, distance, mode === 'menu');

  if (mode !== 'menu') {
    path.draw(view, distance, showHitbox, state.speed);
    items.draw(view, distance);
    monster.draw(view, alpha);
    player.draw(view, alpha);
  }

  if (mode !== 'menu') {
    // Light around the runner: wider with a lantern, tighter in a blackout
    const dark = events.darkness();
    const lit = state.lantern > 0;
    const normal = lit ? 540 : 430;
    const small = Math.max(260, state.speed * 1.1);   // still enough time to react
    const base = lit ? 0.3 : 0.55;
    drawDarkness(view, width * CONFIG.PLAYER_X_RATIO + 14, groundY - 30,
      normal + (small - normal) * dark,
      base + ((lit ? 0.7 : 0.96) - base) * dark);
  }

  if (events.text() && mode !== 'menu') {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(events.text(), width / 2, groundY - 190);
  }
  if (showHitbox && mode !== 'menu') {
    const box = player.getHitbox(view);
    ctx.strokeStyle = '#66ff99';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
  }
  ctx.restore();

  screens.setScore(mode === 'menu' ? '' : `Score ${score()}`);
}

const loop = createLoop(update, (alpha) => render(mode === 'playing' ? alpha : 1));

// --- Menu background loop (separate from the game loop) --------------------

function menuFrame(now) {
  menuLoopId = null;
  if (mode !== 'menu' || document.hidden) return;
  const dt = Math.min((now - menuLast) / 1000, CONFIG.MAX_FRAME);
  menuLast = now;
  menuDistance += CONFIG.MENU_SCROLL_SPEED * dt;
  render(1);
  menuLoopId = requestAnimationFrame(menuFrame);
}

function startMenuLoop() {
  if (menuLoopId !== null || document.hidden) return;
  menuLast = performance.now();
  menuLoopId = requestAnimationFrame(menuFrame);
}

function stopMenuLoop() {
  if (menuLoopId !== null) cancelAnimationFrame(menuLoopId);
  menuLoopId = null;
}

// --- Mode changes ----------------------------------------------------------

function startRun() {
  stopMenuLoop();
  reset();
  mode = 'playing';
  document.body.classList.add('playing');
  screens.hide();
  sound.unlock();
  loop.start();
}

function pause() {
  if (mode !== 'playing') return;
  mode = 'paused';
  loop.stop();
  document.body.classList.remove('playing');
  sound.pause();
  screens.show('pause');
}

function resume() {
  mode = 'playing';
  document.body.classList.add('playing');
  screens.hide();
  sound.unlock();
  loop.start();
}

function toMenu() {
  mode = 'menu';
  document.body.classList.remove('playing');
  reset();
  screens.show('menu');
  startMenuLoop();
}

// Every button on the page ends up here
function handleAction(action, value) {
  if (action === 'play') startRun();
  if (action === 'pause') pause();
  if (action === 'resume') resume();
  if (action === 'menu') toMenu();
  if (action === 'scores') screens.showScores(loadScores());
  if (action === 'shop') screens.show('shop');
  if (action === 'settings') screens.show('settings');
  if (action === 'help') screens.show('help');
  if (action === 'volume') {
    sound.setVolume(value);
    saveVolume(value);
  }
  if (action === 'get-volume') return sound.getVolume();
  if (action === 'get-coins') return loadProfile().coins;
  if (action === 'reset-progress') screens.openResetDialog();
  if (action === 'confirm-reset') {
    resetProgress();
    screens.show('settings');
  }
  if (mode === 'paused') sound.pause();   // tapping a button must not restart the wind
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
  // An open dialog takes priority over all other keys
  if (screens.isDialogOpen()) return;

  const inMenu = screens.isOpen();
  if ((e.code === 'Space' || e.code === 'Enter') && inMenu) {
    e.preventDefault();
    if (!e.repeat) screens.pressPrimary();
    return;
  }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (inMenu && screens.activeScreen() !== 'pause') {
      if (screens.activeScreen() !== 'menu') toMenu();
      return;
    }
    if (mode === 'playing') pause();
    else if (mode === 'paused') resume();
  }
  if (e.code === 'KeyH') showHitbox = !showHitbox;
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    if (mode === 'menu') startMenuLoop();
    return;
  }
  pause();
  sound.pause();
  stopMenuLoop();
});

// Stop older iPhones from scrolling the page, but only on the canvas
document.getElementById('game').addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

render(1);   // draw the scene behind the menu
startMenuLoop();