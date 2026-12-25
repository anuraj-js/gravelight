import { CONFIG } from '../config.js';

const LEG = 12;   // length of the thigh and of the shin

export const DEFAULT_PALETTE = {
  body: '#d9d4c4',
  far: '#76705f',
  scarf: '#f0a640',
  wound: '#8c2f2f'
};

export function createPlayer(palette = DEFAULT_PALETTE) {
  const colors = { ...DEFAULT_PALETTE, ...palette };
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
    previousPhase: 0,
    injured: false,
    cleanTime: 0    // seconds of clean running while injured
  };

  function jump() {
    player.jumpBuffer = CONFIG.JUMP_BUFFER;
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
      player.velocity = Math.min(player.velocity, -CONFIG.JUMP_SPEED);
      player.slideQueued = true;
    }
  }

  function stumble() {
    player.hurt = CONFIG.HURT_TIME;
  }

  function setInjured(value) {
    player.injured = value;
    if (!value) player.cleanTime = 0;
  }

  function heal() {
    player.injured = false;
    player.cleanTime = 0;
  }

  function update(dt, speed) {
    player.hurt = Math.max(0, player.hurt - dt);
    player.previousPhase = player.phase;
    player.previousLift = player.lift;
    player.phase += (speed * dt / CONFIG.STRIDE_LENGTH) * Math.PI * 2;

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
      if (player.lift <= 0) {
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

  // Advance the injury clean-run timer; main.js decides when a hit happened
  function updateInjury(dt, clean) {
    if (!player.injured) return false;
    if (clean) player.cleanTime += dt;
    if (player.cleanTime >= CONFIG.INJURY_HEAL_TIME) {
      heal();
      return true;   // healed
    }
    return false;
  }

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

  function drawLeg(ctx, phase, colour, limp = false) {
    // Limping: one leg drags and the stride is uneven
    const drag = limp ? (Math.sin(phase) > 0 ? 0.35 : 0.05) : 0;
    const thigh = Math.sin(phase) * (0.7 - drag * 0.5);
    const shin = thigh - Math.max(0, Math.cos(phase)) * (1.2 + drag);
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

  // Thin wound marks drawn over the outfit; no heavy gore
  function drawWounds(ctx) {
    ctx.strokeStyle = colors.wound;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(1, -36); ctx.lineTo(4, -32);
    ctx.moveTo(5, -24); ctx.lineTo(8, -21);
    ctx.moveTo(6, -44); ctx.lineTo(9, -42);
    ctx.stroke();
  }

  // A torn edge on the outfit when injured
  function drawTear(ctx) {
    ctx.fillStyle = '#141008';
    ctx.beginPath();
    ctx.moveTo(-2, -28);
    ctx.lineTo(3, -25);
    ctx.lineTo(-1, -21);
    ctx.closePath();
    ctx.fill();
  }

  function drawSlide(ctx) {
    const line = (colour, width, points) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };

    // Slight hunch while injured: shift body and head down/forward a bit
    const hunch = player.injured ? 2 : 0;

    // Far leg, knee up
    line(colors.far, 6, [[0, -9], [12, -16 + hunch], [20, -4]]);
    // Body
    line(colors.body, 11, [[0, -9], [-10 + hunch, -18 + hunch]]);
    // Scarf trailing back
    line(colors.scarf, 4, [[-9 + hunch, -18 + hunch], [-26, -22]]);
    // Near leg stretched forward
    line(colors.body, 6, [[0, -8], [13, -7], [25, -3]]);
    // Arm on the ground
    line(colors.body, 5, [[-7 + hunch, -15 + hunch], [-14, -4]]);

    // Head
    ctx.fillStyle = colors.body;
    ctx.beginPath();
    ctx.arc(-13 + hunch, -22 + hunch, 6, 0, Math.PI * 2);
    ctx.fill();

    if (player.injured) {
      // Torn outfit edge on the torso
      ctx.fillStyle = '#141008';
      ctx.beginPath();
      ctx.moveTo(-6, -16);
      ctx.lineTo(-2, -14);
      ctx.lineTo(-5, -11);
      ctx.closePath();
      ctx.fill();

      // Thin wound marks on the torso and forward leg
      ctx.strokeStyle = colors.wound;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -17);
      ctx.lineTo(-3, -15);
      ctx.moveTo(3, -10);
      ctx.lineTo(6, -8);
      ctx.stroke();
    }
  }

  function draw(view, alpha) {
    const { ctx } = view;
    const lift = player.previousLift + (player.lift - player.previousLift) * alpha;
    const box = getHitbox(view, lift);
    const jumping = player.state === 'jump';
    const phase = jumping ? 0.5 : player.previousPhase + (player.phase - player.previousPhase) * alpha;
    const limp = player.injured && !jumping && player.state === 'run';
    const bob = jumping ? 0 : Math.abs(Math.cos(phase)) * 2;

    ctx.save();
    ctx.translate(box.x + box.width / 2, box.y + box.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    if (Math.floor(player.hurt * 10) % 2) ctx.globalAlpha = 0.35;

    if (player.state === 'slide') {
      drawSlide(ctx);
      ctx.restore();
      return;
    }

    // Far-side limbs first, in a darker colour
    drawLeg(ctx, phase + Math.PI, colors.far, limp);
    drawArm(ctx, phase, colors.far);

    ctx.translate(0, -bob);

    // Hunched posture while injured
    const hunch = player.injured ? 4 : 0;
    ctx.strokeStyle = colors.body;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(5 + hunch, -40 + hunch * 0.3);
    ctx.stroke();

    ctx.fillStyle = colors.body;
    ctx.beginPath();
    ctx.arc(8 + hunch, -48 + hunch * 0.5, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colors.scarf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(5 + hunch, -41 + hunch * 0.3);
    ctx.quadraticCurveTo(-8, -44, -18, -38 + Math.sin(phase * 2) * 3);
    ctx.stroke();

    if (player.injured) {
      drawTear(ctx);
      drawWounds(ctx);
    }

    ctx.translate(0, bob);
    ctx.lineWidth = 6;
    drawLeg(ctx, phase, colors.body, limp);
    drawArm(ctx, phase + Math.PI, colors.body);
    ctx.restore();
  }

  return {
    data: player,
    jump, slide, stumble,
    setInjured, heal, updateInjury,
    update, draw, getHitbox
  };
}