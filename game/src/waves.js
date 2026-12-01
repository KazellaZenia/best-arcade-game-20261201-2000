// NEON VOID — waves and the star-gate: composition, banners, escalation.
// One job: the 12-wave arc. Enemies spawn in batches from the edges and
// dive for the gate; anything that reaches it drains gate integrity.

import { WAVES, GATE_MAX, GATE_X, GATE_Y, GATE_R, HUD_STRINGS } from './config.js';
import { spawnAtEdge } from './enemies.js';

export function createWaveState() {
  return {
    number: 0,
    queue: [],
    spawnTimer: 0,
    gap: 0.8,
    banner: '',
    bannerTimer: 0,
    gate: GATE_MAX,
    betweenWaves: 0,
    cleared: 0,
    victory: false,
  };
}

export function startWave(game, n) {
  const wave = game.waves;
  const def = WAVES[n - 1];
  wave.number = n;
  wave.gap = def.gap;
  wave.spawnTimer = 0.6;
  wave.queue = [];
  for (const [type, count] of def.spawn) {
    for (let i = 0; i < count; i++) wave.queue.push(type);
  }
  // Shuffle the queue so the wave arrives mixed, not in type blocks.
  for (let i = wave.queue.length - 1; i > 0; i--) {
    const j = Math.floor(game.rng() * (i + 1));
    [wave.queue[i], wave.queue[j]] = [wave.queue[j], wave.queue[i]];
  }
  wave.banner = HUD_STRINGS.waveBanner(n, def.name);
  wave.bannerTimer = 2.4;
  game.audio.waveHorn();
}

export function updateWaves(game, dt) {
  const wave = game.waves;
  if (wave.bannerTimer > 0) wave.bannerTimer -= dt;
  if (wave.number === 0) return;
  if (wave.queue.length > 0) {
    wave.spawnTimer -= dt;
    if (wave.spawnTimer <= 0) {
      wave.spawnTimer = wave.gap;
      // Spawn up to 3 per batch so later waves arrive in a real surge.
      const batch = wave.number >= 7 ? 3 : wave.number >= 4 ? 2 : 1;
      for (let i = 0; i < batch && wave.queue.length > 0; i++) {
        spawnAtEdge(game, wave.queue.shift());
      }
    }
    return;
  }
  // Wave clears when the queue is empty and nothing is left alive.
  if (game.enemies.length === 0 && game.orbs.length === 0) {
    if (wave.number >= WAVES.length) {
      wave.victory = true;
      game.endRun(true);
      return;
    }
    wave.cleared = wave.number;
    wave.banner = HUD_STRINGS.waveClear(wave.number);
    wave.bannerTimer = 2.0;
    wave.number = 0;
    wave.betweenWaves = 2.2;
  }
}

export function updateBetweenWaves(game, dt) {
  const wave = game.waves;
  if (wave.number !== 0) return;
  if (wave.betweenWaves > 0) {
    wave.betweenWaves -= dt;
    if (wave.betweenWaves <= 0) {
      startWave(game, wave.cleared + 1);
    }
  }
}

// An enemy that touches the gate drains integrity and is destroyed.
export function checkGateHits(game) {
  const wave = game.waves;
  for (const e of game.enemies) {
    const d = Math.hypot(e.x - GATE_X, e.y - GATE_Y);
    if (d < GATE_R + e.radius * 0.6) {
      e.dead = true;
      wave.gate = Math.max(0, wave.gate - e.drain);
      game.burst(GATE_X, GATE_Y, '#ff2fd6', 18, 260);
      game.audio.gateAlarm();
      game.flashRed = Math.max(game.flashRed, 0.25);
      game.score.addLabel(GATE_X, GATE_Y - GATE_R - 14, `GATE -${e.drain}%`, '#ff3b30');
      if (wave.gate <= 0) {
        game.endRun(false);
        return;
      }
    }
  }
  game.enemies = game.enemies.filter((e) => !e.dead);
}
