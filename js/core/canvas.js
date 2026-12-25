import { CONFIG } from '../config.js';

// Fits the canvas to the screen without stretching.
// Returns a "view" object that is updated in place on every resize.
export function setupCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  const view = { ctx, width: 0, height: 0, groundY: 0 };

  function resize() {
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;

    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);
    // One scale for both axes, so nothing gets stretched
    const scale = Math.min(cssW / CONFIG.MIN_VIEW_WIDTH, cssH / CONFIG.MIN_VIEW_HEIGHT);

    // Real pixel size of the canvas (this is what keeps it sharp)
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    // Visible area, measured in world units
    view.width = cssW / scale;
    view.height = cssH / scale;
    view.groundY = view.height * CONFIG.GROUND_RATIO;

    // From now on we can draw using world units
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    onResize(view);
  }

  // Runs on rotation, window resize and address bar changes
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  return view;
}
