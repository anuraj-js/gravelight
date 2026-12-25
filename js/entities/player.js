import { CONFIG } from '../config.js';

const LEG = 12;   // length of the thigh and of the shin

export function createPlayer() {
  const player = {
    state: 'run',   // 'run', 'jump' or 'slide'
    lift: 0,        // height above the ground (not a screen position)
    previousLift: 0,
    velocity: 0,    // upward speed
    slideTimer: 0,
    jumpBuffer: 0,
    slideQueued: false,
    hurt: 0,        // seconds of stumble protection left
    phase: 0,       // where we are in the running cycle
    previousPhase: 0
  };

  function jump() {
    player.jumpBuffer = CONFIG.JUMP_BUFFER;   // used in update()
  }

  function startSlide() {
    player.state = 'slide';
    player.slideTimer = CONFIG.SLIDE_TIME;
  }

  function slide() {
    player.jumpBuffer = 0;
    if (player.state !== 'jump') {
      startSlide();
    } else {
      // Swiping down in mid-air drops fast, then slides on landing
      player.velocity = Math.min(player.velocity, -CONFIG.JUMP_SPEED);
      player.slideQueued = true;
    }
  }

  function stumble() {
    player.hurt = CONFIG.HURT_TIME;
  }

  function update(dt, speed) {
    player.hurt = Math.max(0, player.hurt - dt);
    player.previousPhase = player.phase;
    player.previousLift = player.lift;
    // The legs move in step with the distance covered
    player.phase += (speed * dt / CONFIG.STRIDE_LENGTH) * Math.PI * 2;

    // Jumping is allowed from running or sliding, never in mid-air
    if (player.jumpBuffer > 0 && player.state !== 'jump') {
      player.state = 'jump';
      player.velocity = CONFIG.JUMP_SPEED;
      player.jumpBuffer = 0;
      player.slideQueued = false;
    }
    player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);

    if (player.state === 'jump') {
      player.velocity -= CONFIG.GRAVITY * dt;
      player.lift += player.velocity * dt;
      if (player.lift <= 0) {          // landed
        player.lift = 0;
        player.velocity = 0;
        player.state = 'run';
        if (player.slideQueued) startSlide();
        player.slideQueued = false;
      }
    } else if (player.state === 'slide') {
      player.slideTimer -= dt;
      if (player.slideTimer <= 0) player.state = 'run';
    }
  }

  // The rectangle used for collisions (Stage 5)
  function getHitbox(view, lift = player.lift) {
    const width = CONFIG.PLAYER_WIDTH;
    const height = player.state === 'slide' ? CONFIG.SLIDE_HEIGHT : CONFIG.PLAYER_HEIGHT;
    return {
      x: view.width * CONFIG.PLAYER_X_RATIO,
      y: view.groundY - lift - height,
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

  // Leaning back with the legs out in front
  function drawSlide(ctx) {
    const line = (colour, width, points) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    line('#76705f', 6, [[0, -9], [12, -16], [20, -4]]);   // far leg, knee up
    line('#d9d4c4', 11, [[0, -9], [-10, -18]]);           // body
    line('#f0a640', 4, [[-9, -18], [-26, -22]]);          // scarf
    line('#d9d4c4', 6, [[0, -8], [13, -7], [25, -3]]);    // near leg
    line('#d9d4c4', 5, [[-7, -15], [-14, -4]]);           // arm on the ground

    ctx.fillStyle = '#d9d4c4';
    ctx.beginPath();
    ctx.arc(-13, -22, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(view, alpha) {
    const { ctx } = view;
    const lift = player.previousLift + (player.lift - player.previousLift) * alpha;
    const box = getHitbox(view, lift);
    const jumping = player.state === 'jump';
    // In the air the limbs hold one pose instead of cycling
    const phase = jumping ? 0.5 : player.previousPhase + (player.phase - player.previousPhase) * alpha;
    const bob = jumping ? 0 : Math.abs(Math.cos(phase)) * 2;

    ctx.save();
    // Put (0, 0) at the runner's feet, in the middle of the hitbox
    ctx.translate(box.x + box.width / 2, box.y + box.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    // Blink while recovering from a stumble
    if (Math.floor(player.hurt * 10) % 2) ctx.globalAlpha = 0.35;

    if (player.state === 'slide') {
      drawSlide(ctx);
      ctx.restore();
      return;
    }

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

  return { data: player, jump, slide, stumble, update, draw, getHitbox };
}
