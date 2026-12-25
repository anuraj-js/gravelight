import { CONFIG } from '../config.js';

// Turns key presses and swipes into two actions: jump and slide.
export function setupInput(actions) {
  const keys = { Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', ArrowDown: 'slide', KeyS: 'slide' };
  const onScreen = () => document.body.classList.contains('playing');

  window.addEventListener('keydown', (e) => {
    const action = keys[e.code];
    if (!action || !onScreen()) return;   // only intercept while playing
    e.preventDefault();                   // stop the page from scrolling
    if (!e.repeat) actions[action]();     // ignore a held-down key
  });

  let start = null;   // where the current swipe began

  window.addEventListener('pointerdown', (e) => {
    if (!onScreen()) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });

  // Act as soon as the finger has moved far enough, without waiting for it to lift
  window.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id || !onScreen()) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dy) < CONFIG.SWIPE_DISTANCE || Math.abs(dy) < Math.abs(dx)) return;

    actions[dy < 0 ? 'jump' : 'slide']();
    start = null;   // one action per swipe
  });

  const end = () => { start = null; };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}