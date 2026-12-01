// NEON VOID — the player starfighter: movement, aim, fire, dash, lives.
// One job: everything the ship is and does. Hit = lose a life + a flash
// of invulnerability; the ship is never a free hit twice in a row.

import { PLAYER_TUNE, VIEW_W, VIEW_H } from './config.js';

export function createPlayer() {
  return {
    x: VIEW_W / 2,
    y: VIEW_H - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER_TUNE.radius,
    lives: PLAYER_TUNE.lives,
    alive: true,
    invuln: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    fireTimer: 0,
    thrust: 0,
  };
}

export function resetPlayer(player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
}

export function updatePlayer(game, dt, input) {
  const p = game.player;
  if (!p.alive) return;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;

  // Aim at the mouse, always.
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);

  // Dash: Shift, short burst in the movement direction (or facing), with
  // brief invulnerability. Cooldown keeps it a decision, not a crutch.
  const wantDash = input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight');
  if (wantDash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const ax = input.axisX();
    const ay = input.axisY();
    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      p.dashDirX = ax / len;
      p.dashDirY = ay / len;
    } else {
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
    }
    p.dashTimer = PLAYER_TUNE.dashTime;
    p.dashCooldown = PLAYER_TUNE.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER_TUNE.dashTime + 0.15);
    game.burst(p.x, p.y, '#4df3ff', 10, 160);
  }

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDirX * PLAYER_TUNE.dashSpeed;
    p.vy = p.dashDirY * PLAYER_TUNE.dashSpeed;
  } else {
    const ax = input.axisX();
    const ay = input.axisY();
    p.thrust = ax !== 0 || ay !== 0 ? 1 : 0;
    p.vx += ax * PLAYER_TUNE.accel * dt;
    p.vy += ay * PLAYER_TUNE.accel * dt;
    const drag = Math.exp(-PLAYER_TUNE.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER_TUNE.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER_TUNE.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER_TUNE.maxSpeed;
    }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(p.radius + 4, Math.min(VIEW_W - p.radius - 4, p.x));
  p.y = Math.max(p.radius + 4, Math.min(VIEW_H - p.radius - 4, p.y));

  // Fire: hold click or Space. Rapid halves the interval; Spread fires
  // three shots in a fan; both can stack.
  p.fireTimer -= dt;
  const interval = game.power.rapid > 0 ? PLAYER_TUNE.rapidInterval : PLAYER_TUNE.fireInterval;
  if (input.firing() && p.fireTimer <= 0) {
    p.fireTimer = interval;
    fireBlaster(game);
  }
}

export function fireBlaster(game) {
  const p = game.player;
  const spread = game.power.spread > 0;
  const angles = spread ? [-0.22, 0, 0.22] : [0];
  for (const off of angles) {
    const a = p.angle + off;
    const nx = p.x + Math.cos(a) * (p.radius + 8);
    const ny = p.y + Math.sin(a) * (p.radius + 8);
    game.bullets.push({
      x: nx, y: ny,
      vx: Math.cos(a) * PLAYER_TUNE.bulletSpeed,
      vy: Math.sin(a) * PLAYER_TUNE.bulletSpeed,
      radius: PLAYER_TUNE.bulletRadius,
      damage: PLAYER_TUNE.bulletDamage,
      life: 1.4,
      dead: false,
    });
  }
  game.score.shotsFired += angles.length;
  game.audio.laser();
}

export function hurtPlayer(game, sourceX, sourceY) {
  const p = game.player;
  if (!p.alive || p.invuln > 0) return false;
  if (game.power.shield) {
    // Shield absorbs one hit, then breaks.
    game.power.shield = false;
    p.shieldRing = false;
    p.invuln = 1.0;
    game.score.addLabel(p.x, p.y - 24, 'SHIELD DOWN', '#5e8bff');
    game.burst(p.x, p.y, '#5e8bff', 16, 220);
    game.audio.playerHit();
    return true;
  }
  p.lives -= 1;
  p.invuln = PLAYER_TUNE.hitInvuln;
  game.shake = Math.min(game.shake + 10, 16);
  game.flashRed = 0.55;
  game.burst(p.x, p.y, '#ff3b30', 26, 300);
  game.audio.playerHit();
  if (p.lives <= 0) {
    p.alive = false;
    game.burst(p.x, p.y, '#4df3ff', 60, 420);
    game.audio.explosion();
  }
  return true;
}

export function drawPlayer(ctx, p, time) {
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Flicker while invulnerable so the player can read the safe window.
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(p.angle);
  // Thruster flame.
  if (p.thrust > 0 || p.dashTimer > 0) {
    const flame = 14 + Math.sin(time * 40) * 5 + (p.dashTimer > 0 ? 14 : 0);
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Ship: a swept arrowhead with a bright core.
  ctx.fillStyle = '#4df3ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8feff';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Shield ring while the shield power-up is held.
  if (p.shieldRing) {
    ctx.save();
    ctx.strokeStyle = '#5e8bff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7 + Math.sin(time * 5) * 0.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
