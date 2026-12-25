import { CONFIG } from '../config.js';

const LEG = 12;   // length of the thigh and of the shin

export function createPlayer() {
  const player = {
    state: 'run',   // Stage 3 adds 'jump' and 'slide'
    lift: 0,        // height above the ground (not a screen position)
    phase: 0,       // where we are in the running cycle
    previousPhase: 0
  };

  function update(dt, speed) {
    player.previousPhase = player.phase;
    // The legs move in step with the distance covered
    player.phase += (speed * dt / CONFIG.STRIDE_LENGTH) * Math.PI * 2;
  }

  // The rectangle used for collisions (Stage 5)
  function getHitbox(view) {
    const width = CONFIG.PLAYER_WIDTH;
    const height = CONFIG.PLAYER_HEIGHT;
    return {
      x: view.width * CONFIG.PLAYER_X_RATIO,
      y: view.groundY - player.lift - height,
      width,
      height
    };
  }

  // One leg: hip to knee to foot. Angle 0 points straight down.
  function drawLeg(ctx, phase, colour) {
    const thigh = Math.sin(phase) * 0.7;
    const shin = thigh - Math.max(0, Math.cos(phase)) * 1.2;   // knee bends on the way forward
    const kneeX = Math.sin(thigh) * LEG;
    const kneeY = -24 + Math.cos(thigh) * LEG;

    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(kneeX + Math.sin(shin) * LEG, kneeY + Math.cos(shin) * LEG);
    ctx.stroke();
  }

  function drawArm(ctx, phase, colour) {
    const swing = Math.sin(phase) * 0.9;
    const elbowX = 4 + Math.sin(swing) * 10;
    const elbowY = -39 + Math.cos(swing) * 10;

    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(4, -39);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(elbowX + Math.sin(swing + 1.2) * 9, elbowY + Math.cos(swing + 1.2) * 9);
    ctx.stroke();
  }

  function draw(view, alpha) {
    const { ctx } = view;
    const box = getHitbox(view);
    const phase = player.previousPhase + (player.phase - player.previousPhase) * alpha;
    const bob = Math.abs(Math.cos(phase)) * 2;

    ctx.save();
    // Put (0, 0) at the runner's feet, in the middle of the hitbox
    ctx.translate(box.x + box.width / 2, box.y + box.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;

    // Far-side limbs first, in a darker colour
    drawLeg(ctx, phase + Math.PI, '#76705f');
    drawArm(ctx, phase, '#76705f');

    ctx.translate(0, -bob);

    // Body, leaning forward
    ctx.strokeStyle = '#d9d4c4';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(5, -40);
    ctx.stroke();

    // Head and hood
    ctx.fillStyle = '#d9d4c4';
    ctx.beginPath();
    ctx.arc(8, -48, 7, 0, Math.PI * 2);
    ctx.fill();

    // Scarf trailing behind
    ctx.strokeStyle = '#f0a640';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(5, -41);
    ctx.quadraticCurveTo(-8, -44, -18, -38 + Math.sin(phase * 2) * 3);
    ctx.stroke();

    ctx.translate(0, bob);
    ctx.lineWidth = 6;
    drawLeg(ctx, phase, '#d9d4c4');
    drawArm(ctx, phase + Math.PI, '#d9d4c4');
    ctx.restore();
  }

  return { data: player, update, draw, getHitbox };
}
