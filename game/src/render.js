// NEON VOID — rendering: starfield, gate, entities, particles, HUD.
// One job: every pixel the player sees. The HUD top bar is DOM (crisp
// text at any scale); the field, banners and screens are canvas.

import {
  COLORS, GATE_X, GATE_Y, GATE_R, VIEW_W, VIEW_H, HUD_STRINGS,
} from './config.js';
import { drawEnemyShape } from './enemies.js';
import { drawPlayer } from './player.js';
import { drawPowerUps } from './powerups.js';

export function createStarfield(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW_W,
      y: rng() * VIEW_H,
      z: 0.25 + rng() * 0.75,
      r: 0.6 + rng() * 1.6,
      tw: rng() * Math.PI * 2,
    });
  }
  return stars;
}

export function drawBackground(ctx, stars, time) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Faint nebula wash.
  const neb = ctx.createRadialGradient(VIEW_W * 0.8, VIEW_H * 0.2, 40, VIEW_W * 0.8, VIEW_H * 0.2, 520);
  neb.addColorStop(0, 'rgba(90, 20, 160, 0.20)');
  neb.addColorStop(1, 'rgba(5, 1, 13, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const neb2 = ctx.createRadialGradient(VIEW_W * 0.15, VIEW_H * 0.85, 30, VIEW_W * 0.15, VIEW_H * 0.85, 460);
  neb2.addColorStop(0, 'rgba(20, 90, 140, 0.16)');
  neb2.addColorStop(1, 'rgba(5, 1, 13, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Parallax starfield: slow drift, twinkle.
  for (const s of stars) {
    const x = (s.x - time * 6 * s.z + VIEW_W) % VIEW_W;
    const a = 0.35 + 0.55 * Math.abs(Math.sin(time * 1.4 + s.tw));
    ctx.globalAlpha = a * s.z;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawGate(ctx, game, time) {
  const gate = game.waves.gate;
  const hurt = gate < 30;
  const pulse = 1 + Math.sin(time * (hurt ? 6 : 2.2)) * 0.04;
  ctx.save();
  ctx.translate(GATE_X, GATE_Y);
  ctx.scale(pulse, pulse);
  // Outer glow ring.
  ctx.strokeStyle = hurt ? '#ff3b30' : COLORS.gateRing;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, GATE_R + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(0, 0, GATE_R + 20 + Math.sin(time * 2) * 4, 0, Math.PI * 2);
  ctx.stroke();
  // Rotating arc segments.
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const a0 = time * 0.6 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, GATE_R, a0, a0 + Math.PI * 0.45);
    ctx.stroke();
  }
  // Core: integrity shown as a filled disc that shrinks with damage.
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.gateCore;
  ctx.beginPath();
  ctx.arc(0, 0, GATE_R - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurt ? '#ff3b30' : '#ff2fd6';
  ctx.globalAlpha = 0.25 + (gate / 100) * 0.65;
  ctx.beginPath();
  ctx.arc(0, 0, (GATE_R - 8) * (0.25 + (gate / 100) * 0.75), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GATE', 0, -8);
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`${Math.ceil(gate)}%`, 0, 10);
  ctx.restore();
}

export function drawWorld(ctx, game, time) {
  drawBackground(ctx, game.stars, time);
  drawGate(ctx, game, time);
  // Enemy orbs (spinner / warden shots).
  for (const orb of game.orbs) {
    ctx.save();
    ctx.fillStyle = orb.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawPowerUps(ctx, game.power.drops, time);
  for (const e of game.enemies) drawEnemyShape(ctx, e);
  // Bullets.
  for (const b of game.bullets) {
    ctx.save();
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawPlayer(ctx, game.player, time);
  // Particles.
  for (const pt of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Floating score labels.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const label of game.score.labels) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, label.life * 1.4));
    ctx.fillStyle = label.color;
    ctx.font = 'bold 17px monospace';
    ctx.fillText(label.text, label.x, label.y);
    ctx.restore();
  }
  // Wave banner.
  const wave = game.waves;
  if (wave.bannerTimer > 0 && wave.banner) {
    const a = Math.min(1, wave.bannerTimer);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(wave.banner, VIEW_W / 2, 152);
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '15px monospace';
    ctx.fillText('defend the gate — chain kills for combo', VIEW_W / 2, 184);
    ctx.restore();
  }
  // Danger vignette when the gate is nearly gone.
  if (game.waves.gate < 30 && game.mode === 'playing') {
    const v = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42,
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75,
    );
    const pulse = 0.22 + Math.sin(time * 5) * 0.08;
    v.addColorStop(0, 'rgba(255, 59, 48, 0)');
    v.addColorStop(1, `rgba(255, 59, 48, ${pulse})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Hit flashes.
  if (game.flashRed > 0) {
    ctx.fillStyle = `rgba(255, 59, 48, ${game.flashRed * 0.28})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.flashWhite > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${game.flashWhite * 0.7})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawTitle(ctx, game, time) {
  drawBackground(ctx, game.stars, time);
  // No gate on the title screen: it sits behind the controls text.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bob = Math.sin(time * 1.6) * 6;
  ctx.fillStyle = '#ff2fd6';
  ctx.font = 'bold 84px monospace';
  ctx.shadowColor = '#ff2fd6';
  ctx.shadowBlur = 34;
  ctx.fillText(HUD_STRINGS.title, VIEW_W / 2, 218 + bob);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#4df3ff';
  ctx.font = 'bold 19px monospace';
  ctx.fillText(HUD_STRINGS.subtitle, VIEW_W / 2, 288);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '17px monospace';
  ctx.fillText(HUD_STRINGS.tagline, VIEW_W / 2, 322);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '16px monospace';
  HUD_STRINGS.controls.forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, 386 + i * 26);
  });
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffe45e';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(HUD_STRINGS.startPrompt, VIEW_W / 2, 540);
  }
  ctx.restore();
}

export function drawPaused(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 1, 13, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 54px monospace';
  ctx.fillText(HUD_STRINGS.paused, VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '18px monospace';
  ctx.fillText(HUD_STRINGS.resumePrompt, VIEW_W / 2, VIEW_H / 2 + 34);
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  const s = game.score;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 1, 13, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = game.waves.victory ? '#7dff5e' : '#ff3b30';
  ctx.font = 'bold 56px monospace';
  ctx.fillText(game.waves.victory ? 'VICTORY' : HUD_STRINGS.gameOver, VIEW_W / 2, 168);
  if (game.waves.victory) {
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '18px monospace';
    ctx.fillText(HUD_STRINGS.victory, VIEW_W / 2, 214);
  }
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '17px monospace';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 268);
  ctx.fillStyle = '#ffe45e';
  ctx.font = 'bold 64px monospace';
  ctx.fillText(String(s.value), VIEW_W / 2, 326);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '19px monospace';
  const rows = [
    `BEST  ${s.best}`,
    `WAVES CLEARED  ${game.waves.cleared} / 12`,
    `KILLS  ${s.kills}`,
    `ACCURACY  ${s.accuracy()}%`,
    `GATE  ${Math.ceil(game.waves.gate)}%`,
  ];
  rows.forEach((row, i) => {
    ctx.fillText(row, VIEW_W / 2, 402 + i * 30);
  });
  if (Math.floor(performance.now() / 600) % 2 === 0) {
    ctx.fillStyle = '#4df3ff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(HUD_STRINGS.retryPrompt, VIEW_W / 2, 600);
  }
  ctx.restore();
}

// The DOM top bar: score centre, lives top-left, wave top-right, gate bar
// under the score, combo beside the score, best score underneath.
export function updateHud(game) {
  const s = game.score;
  const p = game.player;
  const wave = game.waves;
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  };
  set('hud-score', String(s.value));
  set('hud-best', `BEST ${s.best}`);
  set('hud-wave', `WAVE ${wave.number === 0 ? Math.max(1, wave.cleared + 1) : wave.number} / 12`);
  set('hud-lives', '▲'.repeat(Math.max(0, p.lives)) + '·'.repeat(Math.max(0, 3 - p.lives)));
  const combo = s.combo > 1 ? `x${s.combo}` : '';
  set('hud-combo', combo);
  const gateFill = document.getElementById('hud-gate-fill');
  if (gateFill) {
    const pct = Math.max(0, Math.min(100, wave.gate));
    gateFill.style.width = `${pct}%`;
    gateFill.style.background = pct < 30 ? '#ff3b30' : '#ff2fd6';
  }
  const comboEl = document.getElementById('hud-combo');
  if (comboEl) comboEl.style.visibility = combo ? 'visible' : 'hidden';
  const muteEl = document.getElementById('hud-mute');
  if (muteEl) muteEl.textContent = game.audio.muted ? 'MUTED (M)' : 'SOUND ON (M)';
}
