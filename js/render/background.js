// Scenery only: nothing here affects the gameplay.

// Draw something once onto a hidden canvas, then reuse it (much faster)
function sprite(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  return canvas;
}

// A dead tree: each branch splits into two thinner ones
function branch(ctx, x, y, angle, length, depth) {
  const endX = x + Math.sin(angle) * length;
  const endY = y - Math.cos(angle) * length;
  ctx.lineWidth = depth * 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  if (depth > 1) {
    branch(ctx, endX, endY, angle - 0.55, length * 0.72, depth - 1);
    branch(ctx, endX, endY, angle + 0.45, length * 0.68, depth - 1);
  }
}

const tree = (colour) => sprite(220, 240, (ctx) => {
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  branch(ctx, 110, 240, 0.05, 80, 5);
});

const farTree = tree('#1d2342');
const nearTree = tree('#0b0d1a');

const fog = sprite(256, 64, (ctx) => {
  ctx.scale(1, 0.25);
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(160,170,200,0.35)');
  gradient.addColorStop(1, 'rgba(160,170,200,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
});

// Fixed "random" numbers, so scenery doesn't change from frame to frame
const noise = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

let fogOn = true;
let lastFrame = 0;
let average = 1 / 60;

// Turn the fog off for good if the device can't keep up
function checkSpeed() {
  const now = performance.now();
  const delta = (now - lastFrame) / 1000;
  lastFrame = now;
  if (delta > 0.2) return;   // ignore pauses
  average = average * 0.97 + delta * 0.03;
  if (average > 0.025) fogOn = false;
}

// Calls draw() for every repeat of a scrolling item that is on screen
function repeat(scroll, spacing, width, margin, draw) {
  const first = Math.floor((scroll - margin) / spacing);
  for (let i = first; i * spacing - scroll < width + margin; i++) {
    draw(i * spacing - scroll, i);
  }
}

export function drawBackground(view, distance, menuMode = false) {
  const { ctx, width, height, groundY } = view;
  const time = performance.now() / 1000;
  checkSpeed();

  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#070918');
  sky.addColorStop(1, '#2b2f55');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  ctx.fillStyle = '#cfd3ee';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(noise(i) * width, noise(i + 99) * (groundY - 120), 2, 2);
  }

  // Moon: gently pulses in the menu
  const moonPulse = menuMode ? Math.sin(time * 1.4) * 2 : 0;
  ctx.fillStyle = '#e8e2cc';
  ctx.beginPath();
  ctx.arc(width * 0.78, groundY - 200, 28 + moonPulse, 0, Math.PI * 2);
  ctx.fill();

  // Far things scroll slowly, which gives a sense of depth
  repeat(distance * 0.2, 130, width, 120, (x, i) => {
    const h = 110 + noise(i) * 60;
    ctx.drawImage(farTree, x - h * 0.45, groundY - h, h * 0.9, h);
  });
  repeat(distance * 0.5, 260, width, 160, (x, i) => {
    const h = 190 + noise(i + 7) * 80;
    ctx.drawImage(nearTree, x - h * 0.45, groundY - h, h * 0.9, h);
  });

  // Flickering lanterns on posts
  repeat(distance, 620, width, 80, (x, i) => {
    const flicker = 0.75 + Math.sin(time * 13 + i) * 0.1 + Math.sin(time * 31) * 0.08;
    ctx.fillStyle = '#15121a';
    ctx.fillRect(x - 3, groundY - 90, 6, 90);
    ctx.fillStyle = `rgba(255,170,70,${flicker * 0.18})`;
    ctx.beginPath();
    ctx.arc(x, groundY - 94, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,196,92,${flicker})`;
    ctx.fillRect(x - 5, groundY - 101, 10, 14);
  });

  // In the menu, a faint glimpse of the Hollow's eyes drifting in the dark
  if (menuMode) {
    const drift = (time * 18) % (width + 160) - 80;
    const blink = Math.sin(time * 0.9) > 0.92 ? 0 : 1;
    ctx.fillStyle = `rgba(255,74,61,${0.35 * blink})`;
    ctx.beginPath();
    ctx.arc(drift, groundY - 120 + Math.sin(time * 1.3) * 6, 3, 0, Math.PI * 2);
    ctx.arc(drift + 10, groundY - 121 + Math.sin(time * 1.3) * 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (fogOn) {
    repeat(distance * 0.7 + time * 15, 300, width, 250, (x) => {
      ctx.drawImage(fog, x - 220, groundY - 70, 440, 100);
    });
  }

  // Broken stone path
  ctx.fillStyle = '#17151a';
  ctx.fillRect(-20, groundY, width + 40, height - groundY + 20);
  repeat(distance, 90, width, 90, (x, i) => {
    const deep = 14 + noise(i) * 8;
    ctx.fillStyle = noise(i + 3) > 0.5 ? '#4a4752' : '#403d47';
    ctx.beginPath();
    ctx.moveTo(x + 2, groundY);
    ctx.lineTo(x + 86, groundY);
    ctx.lineTo(x + 82, groundY + deep);
    ctx.lineTo(x + 48, groundY + deep - 5);
    ctx.lineTo(x + 6, groundY + deep);
    ctx.fill();
    ctx.strokeStyle = '#17151a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 20 + noise(i + 5) * 45, groundY);
    ctx.lineTo(x + 30 + noise(i + 8) * 35, groundY + 12);
    ctx.stroke();
  });
}