// NEON VOID — power-ups: drops, drift, timers, effects.
// One job: the five drops that change how the ship plays, and the clocks
// that run them out. Rapid / Spread / Shield / Magnet / Bomb.

import { POWERUP_TYPES, POWERUP_ORDER, POWERUP_DROP_CHANCE, POWERUP_LIFE, VIEW_W, VIEW_H } from './config.js';
import { chance, pick, range } from './random.js';

export function createPowerState() {
  return {
    rapid: 0,
    spread: 0,
    shield: false,
    magnet: 0,
    drops: [],
  };
}

export function maybeDropPowerUp(game, x, y) {
  if (!chance(game.rng, POWERUP_DROP_CHANCE)) return;
  const type = pick(game.rng, POWERUP_ORDER);
  const def = POWERUP_TYPES[type];
  game.power.drops.push({
    type,
    label: def.label,
    color: def.color,
    key: def.key,
    x,
    y,
    vx: range(game.rng, -18, 18),
    vy: range(game.rng, 10, 34),
    life: POWERUP_LIFE,
    t: game.rng() * Math.PI * 2,
    dead: false,
  });
}

export function updatePowerUps(game, dt) {
  const power = game.power;
  if (power.rapid > 0) power.rapid -= dt;
  if (power.spread > 0) power.spread -= dt;
  if (power.magnet > 0) power.magnet -= dt;
  const p = game.player;
  const pull = power.magnet > 0 && p.alive ? 240 : 0;
  for (const drop of power.drops) {
    drop.t += dt;
    drop.life -= dt;
    if (pull > 0 && p.alive) {
      const dx = p.x - drop.x;
      const dy = p.y - drop.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < pull) {
        drop.vx += (dx / d) * 420 * dt;
        drop.vy += (dy / d) * 420 * dt;
      }
    }
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
    drop.x = Math.max(14, Math.min(VIEW_W - 14, drop.x));
    drop.y = Math.max(14, Math.min(VIEW_H - 14, drop.y));
    if (drop.life <= 0) drop.dead = true;
    // Pickup: touch the drop with the ship.
    if (p.alive) {
      const d = Math.hypot(p.x - drop.x, p.y - drop.y);
      if (d < p.radius + 16) {
        drop.dead = true;
        applyPowerUp(game, drop.type);
      }
    }
  }
  power.drops = power.drops.filter((d) => !d.dead);
}

export function applyPowerUp(game, type) {
  const def = POWERUP_TYPES[type];
  const p = game.player;
  if (type === 'rapid') game.power.rapid = def.duration;
  if (type === 'spread') game.power.spread = def.duration;
  if (type === 'shield') {
    game.power.shield = true;
    p.shieldRing = true;
  }
  if (type === 'magnet') game.power.magnet = def.duration;
  if (type === 'bomb') {
    // Nova bomb: clears every small enemy on screen and pays their score.
    let cleared = 0;
    for (const e of game.enemies) {
      if (e.type === 'warden') continue;
      e.dead = true;
      game.score.addKill(e.score, e.x, e.y);
      game.burst(e.x, e.y, e.color, 10, 200);
      cleared += 1;
    }
    game.flashWhite = 0.35;
    game.shake = Math.min(game.shake + 8, 14);
    game.audio.explosion();
    game.score.addLabel(p.x, p.y - 30, `NOVA BOMB — ${cleared} CLEARED`, '#ff3b30');
  }
  if (type !== 'bomb') {
    game.score.addLabel(p.x, p.y - 30, def.label, def.color);
  }
  game.burst(p.x, p.y, def.color, 14, 200);
  game.audio.powerChime();
}

export function drawPowerUps(ctx, drops, time) {
  for (const drop of drops) {
    // Blink in the last two seconds so the player reads the expiry.
    if (drop.life < 2 && Math.floor(time * 8) % 2 === 0) continue;
    const bob = Math.sin(drop.t * 3) * 3;
    ctx.save();
    ctx.translate(drop.x, drop.y + bob);
    ctx.fillStyle = drop.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#05010d';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(drop.key, 0, 1);
    ctx.restore();
  }
}
