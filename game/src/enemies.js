// NEON VOID — the 8 enemy types: spawn, movement, firing, death, drawing.
// One job: everything an enemy is and does. The gate is the target they
// all dive for; the player is the obstacle in their way.

import {
  ENEMY_TYPES, GATE_X, GATE_Y, GATE_R, VIEW_W, VIEW_H,
} from './config.js';
import { edgeSpawn, range } from './random.js';

let nextId = 1;

export function spawnEnemy(game, type, x, y) {
  const def = ENEMY_TYPES[type];
  const enemy = {
    id: nextId++,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    radius: def.radius,
    score: def.score,
    drain: def.drain,
    color: def.color,
    shape: def.shape,
    t: 0,
    seed: game.rng(),
    fireTimer: range(game.rng, 1.5, 2.8),
    blink: 0,
    dead: false,
  };
  // Point the velocity at the gate, with a small random spread.
  const dx = GATE_X - x;
  const dy = GATE_Y - y;
  const d = Math.hypot(dx, dy) || 1;
  const spread = range(game.rng, -0.25, 0.25);
  const ang = Math.atan2(dy, dx) + spread;
  enemy.vx = Math.cos(ang) * def.speed;
  enemy.vy = Math.sin(ang) * def.speed;
  game.enemies.push(enemy);
  return enemy;
}

export function spawnAtEdge(game, type) {
  const p = edgeSpawn(game.rng, VIEW_W, VIEW_H, 30);
  return spawnEnemy(game, type, p.x, p.y);
}

export function spawnMinis(game, parent) {
  for (let i = 0; i < 2; i++) {
    const mini = spawnEnemy(game, 'mini', parent.x + (i === 0 ? -14 : 14), parent.y);
    mini.vx = (i === 0 ? -1 : 1) * 60;
    mini.vy = range(game.rng, -30, 30);
  }
}

export function updateEnemies(game, dt) {
  const player = game.player;
  for (const e of game.enemies) {
    e.t += dt;
    if (e.blink > 0) e.blink -= dt;
    if (e.type === 'weaver') {
      // Sine weave across the dive line.
      const px = -e.vy;
      const py = e.vx;
      const len = Math.hypot(px, py) || 1;
      const wobble = Math.sin(e.t * 4 + e.seed * 6) * 90;
      e.x += (e.vx + (px / len) * wobble) * dt;
      e.y += (e.vy + (py / len) * wobble) * dt;
    } else if (e.type === 'bomber') {
      // Accelerates as it nears the player or the gate, blinking to warn.
      const tx = player.alive ? player.x : GATE_X;
      const ty = player.alive ? player.y : GATE_Y;
      const dx = tx - e.x;
      const dy = ty - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const near = d < 170;
      e.blink = near ? 0.12 : 0;
      const sp = near ? e.speed * 1.9 : e.speed;
      e.x += (dx / d) * sp * dt;
      e.y += (dy / d) * sp * dt;
    } else if (e.type === 'spinner') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && player.alive) {
        e.fireTimer = 2.6;
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        game.orbs.push({
          x: e.x, y: e.y,
          vx: (dx / d) * 110, vy: (dy / d) * 110,
          radius: 7, life: 6, color: '#c05eff',
        });
      }
    } else if (e.type === 'warden') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 3.0;
        // Radial burst of slow orbs.
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + e.seed;
          game.orbs.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * 95, vy: Math.sin(a) * 95,
            radius: 8, life: 7, color: '#ffd94d',
          });
        }
        game.audio.explosion();
      }
    } else {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
    // Keep enemies inside a generous margin so they cannot orbit forever.
    if (e.x < -60) e.x = -60;
    if (e.x > VIEW_W + 60) e.x = VIEW_W + 60;
    if (e.y < -60) e.y = -60;
    if (e.y > VIEW_H + 60) e.y = VIEW_H + 60;
  }
  game.enemies = game.enemies.filter((e) => !e.dead);
}

export function drawEnemyShape(ctx, e) {
  const r = e.radius;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  if (e.blink > 0 && Math.floor(e.t * 12) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  switch (e.shape) {
    case 'ring': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#05010d';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'dart': {
      const a = Math.atan2(e.vy, e.vx);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(r + 6, 0);
      ctx.lineTo(-r, -r * 0.8);
      ctx.lineTo(-r * 0.4, 0);
      ctx.lineTo(-r, r * 0.8);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'diamond': {
      ctx.rotate(Math.sin(e.t * 2) * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, -r - 4);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r + 4);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#05010d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hex': {
      ctx.rotate(e.t * 0.8);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#05010d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'square': {
      ctx.rotate(Math.PI / 4 + Math.sin(e.t) * 0.15);
      ctx.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
      ctx.strokeStyle = '#eaf6ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
      // Shield ring: 3 hits shown as ring segments.
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * e.hp) / e.maxHp);
      ctx.stroke();
      break;
    }
    case 'star': {
      ctx.rotate(e.t * 2.2);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 === 0 ? r + 5 : r * 0.45;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bomb': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#05010d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(4, -r - 7);
      ctx.stroke();
      break;
    }
    case 'warden': {
      ctx.rotate(Math.sin(e.t * 0.7) * 0.2);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        ctx.moveTo(0, 0);
        ctx.lineTo(px, py);
      }
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = '#2a1a05';
      ctx.fill();
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      // HP arc above the boss.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 12, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * e.hp) / e.maxHp);
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
