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
import { OUTFITS, UPGRADES } from './world/shopData.js';
import {
  loadScores, loadVolume, saveVolume, loadProfile, resetProgress,
  addScore, bankCoins, buyOutfit, equipOutfit, buyUpgrade, consumeUpgradeRun
} from './core/storage.js';
import { createScreens } from './ui/screens.js';
import { createSound } from './audio/sound.js';
import { drawBackground } from './render/background.js';
import { createShake, createInjuryFlash, drawDarkness } from './render/effects.js';

const shake = createShake();
const injuryFlash = createInjuryFlash();
const sound = createSound(loadVolume());
const screens = createScreens(handleAction);

let mode = 'menu';

let state, player, monster, path, items, events;
let view = null;
let showHitbox = false;

let menuDistance = 0;
let menuLoopId = null;
let menuLast = 0;

function reset() {
  shake.reset();   // clear any leftover screen shake
  const profile = loadProfile();
  const outfit = OUTFITS.find((o) => o.id === profile.equipped) || OUTFITS[0];
  state = {
    distance: 0, previous: 0, speed: CONFIG.SPEED,
    orbs: 0, orbGlow: 0, orbGlowTime: 0,
    pose: 'run', lantern: 0, banked: false,
    upgradeLevels: { shield: 0, magnet: 0, immortal: 0 }
  };
  player = createPlayer(outfit.palette);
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
  state.distance += state.speed * dt;
  shake.update(dt);
  injuryFlash.update(dt);
  player.update(dt, state.speed);
  monster.update(dt);
  sound.update(dt, state.speed, monster.data.closeness, player.data.state === 'run');

  if (player.data.state !== state.pose) {
    state.pose = player.data.state;
    if (state.pose === 'jump') sound.jump();
    if (state.pose === 'slide') sound.slide();
  }
  path.update(state.distance, state.speed, view.width);

  const cue = events.update(dt, path, state.distance, state.speed, player.data.hurt);
  if (cue) {
    sound[cue]();
    if (cue === 'scareAbove' || cue === 'scareGround') {
      shake.start();
    }
  }
  state.lantern = Math.max(0, state.lantern - dt);

  if (state.orbGlowTime > 0) {
    state.orbGlowTime = Math.max(0, state.orbGlowTime - dt);
    if (state.orbGlowTime === 0) state.orbGlow = 0;
  }

  const clean = player.data.state === 'run';
  const healed = player.updateInjury(dt, clean);
  if (player.data.injured) {
    monster.setFloor(CONFIG.INJURY_MONSTER_FLOOR);
  } else if (healed) {
    monster.setFloor(0);
  } else {
    monster.setFloor(0);
  }

  // Immortal plank coverage: cover gaps up to 160 units ahead; once planked, stays planked
  if (player.data.immortal > 0) {
    for (const o of path.obstacles()) {
      if (o.type === 'gap' && !o.planked && o.x < state.distance + 160) {
        o.planked = true;
      }
    }
  }

  const result = checkObstacles(path.obstacles(), state.distance, player.data, player.data.immortal > 0);
  if (result === 'hit') handleHit();
  if (result === 'fall') {
    if (player.data.immortal > 0) {
      // covered by planks; already marked
    } else {
      player.data.lift = player.data.previousLift = -30;
      return endRun('You fell');
    }
  }
  if (monster.hasCaught()) return endRun('The Hollow caught you');

  const { collected, lantern, picked } = items.update(dt, state.distance, path.obstacles(), player.data);
  if (collected) {
    sound.orb();
    state.orbs += collected;
    state.orbGlow = Math.min(CONFIG.ORB_GLOW_MAX, state.orbGlow + collected * CONFIG.ORB_GLOW_STEP);
    state.orbGlowTime = CONFIG.ORB_GLOW_TIME;
    const before = Math.floor((state.orbs - collected) / CONFIG.ORBS_PER_PUSH);
    const after = Math.floor(state.orbs / CONFIG.ORBS_PER_PUSH);
    if (after > before) monster.pushBack(CONFIG.ORB_PUSH * (after - before));
  }
  if (lantern) {
    state.lantern = CONFIG.LANTERN_TIME;
    monster.repel();
    sound.lantern();
  }
  for (const type of picked) {
    const lvl = state.upgradeLevels[type] || 0;
    const mult = CONFIG.UPGRADE_MULTIPLIERS[lvl];
    player.addPowerup(type, CONFIG.POWERUP_DURATION[type] * mult);
    sound.powerup();
  }

  screens.setPowerups(player.data.shield, player.data.magnet, player.data.immortal);
}

function handleHit() {
  if (player.data.hurt > 0) return;

  if (player.data.immortal > 0) return;
  if (player.data.shield > 0) {
    player.data.shield = 0;
    player.data.hurt = CONFIG.HURT_TIME;
    sound.stumble();
    shake.start();
    return;
  }

  player.stumble();
  shake.start();
  state.speed = Math.max(CONFIG.SPEED, state.speed * CONFIG.STUMBLE_SLOWDOWN);
  if (!player.data.injured) {
    player.setInjured(true);
    monster.setFloor(CONFIG.INJURY_MONSTER_FLOOR);
    monster.approach();
    injuryFlash.start();
    sound.pain();
  } else {
    sound.stumble();
    endRun('The Hollow caught you');
  }
}

const score = () => Math.floor(state.distance / 10) + state.orbs * CONFIG.ORB_POINTS;

function bankRun() {
  if (state.banked || state.orbs <= 0) return;
  state.banked = true;
  bankCoins(state.orbs);
}

function endRun(title) {
  bankRun();
  mode = 'over';
  loop.stop();
  stopMenuLoop();
  sound.death();
  screens.setPowerups(0, 0, 0);
  screens.showGameOver(title, score(), addScore(score()), state.orbs);
}

function render(alpha) {
  if (!view) return;
  const { ctx, width, height, groundY } = view;
  const distance = state.previous + (state.distance - state.previous) * alpha;

  ctx.save();
  if (mode !== 'menu') shake.apply(ctx);

  drawBackground(view, distance, mode === 'menu');

  if (mode !== 'menu') {
    path.draw(view, distance, showHitbox, state.speed);
    items.draw(view, distance, player.data);
    monster.draw(view, alpha);
    player.draw(view, alpha);

    const dark = events.darkness();
    const lit = state.lantern > 0;
    const glow = state.orbGlowTime > 0 ? state.orbGlow : 0;
    const normal = (lit ? 540 : 430) + glow;
    const small = Math.max(260, state.speed * 1.1);
    const base = lit ? 0.3 : 0.55;
    const alphaVal = base + ((lit ? 0.7 : 0.96) - base) * dark;
    drawDarkness(view, width * CONFIG.PLAYER_X_RATIO + 14, groundY - 30,
      normal + (small - normal) * dark,
      Math.min(CONFIG.DARKNESS_MAX, alphaVal));
  }

  if (showHitbox && mode !== 'menu') {
    const box = player.getHitbox(view);
    ctx.strokeStyle = '#66ff99';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
  }
  ctx.restore();

  if (mode !== 'menu') injuryFlash.draw(view);

  screens.setScore(mode === 'menu' ? '' : `Score ${score()}`);
  screens.setRunCoins(mode === 'playing' || mode === 'paused' ? state.orbs : 0);
}

const loop = createLoop(update, (alpha) => render(mode === 'playing' ? alpha : 1));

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

function startRun() {
  stopMenuLoop();
  reset();
  // Consume one run of each active upgrade and remember its level for this run
  state.upgradeLevels = {
    shield: consumeUpgradeRun('shield'),
    magnet: consumeUpgradeRun('magnet'),
    immortal: consumeUpgradeRun('immortal')
  };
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
  bankRun();
  mode = 'menu';
  document.body.classList.remove('playing');
  screens.setPowerups(0, 0, 0);
  reset();
  screens.show('menu');
  startMenuLoop();
}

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
  if (action === 'get-shop-data') {
    const p = loadProfile();
    return {
      coins: p.coins,
      outfits: OUTFITS,
      outfitsOwned: p.outfits,
      equipped: p.equipped,
      upgrades: UPGRADES,
      upgradesOwned: p.upgrades
    };
  }
  if (action === 'buy-outfit' && value?.id) {
    const outfit = OUTFITS.find((o) => o.id === value.id);
    if (outfit && buyOutfit(outfit.id, outfit.price)) {
      sound.buy();
      screens.show('shop');
    }
  }
  if (action === 'equip-outfit' && value?.id) {
    if (equipOutfit(value.id)) {
      screens.show('shop');
    }
  }
  if (action === 'buy-upgrade' && value?.id) {
    const level = Number(value.level);
    const price = Number(value.price);
    if (buyUpgrade(value.id, price, level, CONFIG.UPGRADE_RUNS)) {
      sound.buy();
      screens.show('shop');
    }
  }
  if (mode === 'paused') sound.pause();
}

for (const type of ['pointerdown', 'pointerup', 'keydown']) {
  window.addEventListener(type, sound.unlock);
}

const isPlaying = () => mode === 'playing';
setupInput({
  jump: () => { if (isPlaying()) player.jump(); },
  slide: () => { if (isPlaying()) player.slide(); }
});

window.addEventListener('keydown', (e) => {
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
  bankRun();
  pause();
  sound.pause();
  stopMenuLoop();
});

window.addEventListener('pagehide', bankRun);

document.getElementById('game').addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

render(1);
startMenuLoop();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}