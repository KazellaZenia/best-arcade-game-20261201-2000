// NEON VOID — deterministic screenshot states (?shot=<name>&seed=1).
// One job: put the game into a fixed, readable frame for each screenshot.
// The game is also fully playable with no query param at all.

import { VIEW_W, VIEW_H, GATE_X, GATE_Y } from './config.js';
import { makeRng, range } from './random.js';
import { spawnEnemy } from './enemies.js';
import { startWave } from './waves.js';

const FIXED_DT = 1 / 60;

function placeSwarm(game, specs) {
  // Deterministic mid-field placements: enemies already diving, spread
  // across the arena so the frame reads dense from every corner.
  const spots = [
    [180, 130], [420, 90], [700, 120], [980, 100], [1140, 220],
    [120, 380], [300, 520], [560, 620], [820, 560], [1060, 480],
    [240, 260], [900, 300], [640, 200], [1120, 620], [80, 620],
  ];
  specs.forEach(([type, count], i) => {
    for (let k = 0; k < count; k++) {
      const spot = spots[(i * 3 + k) % spots.length];
      const e = spawnEnemy(game, type, spot[0] + range(game.rng, -30, 30), spot[1] + range(game.rng, -20, 20));
      e.t = range(game.rng, 0, 2);
    }
  });
}

function settle(game, ticks) {
  // Run the real simulation a fixed number of ticks so bullets, orbs and
  // enemies sit in natural mid-flight positions, then freeze.
  for (let i = 0; i < ticks; i++) game.tick(FIXED_DT);
  game.frozen = true;
}

export function applyShot(game, name, seed) {
  game.rng = makeRng(seed || 1);
  game.resetRun();
  if (name === 'start') {
    startWave(game, 1);
    placeSwarm(game, [['drifter', 4]]);
    game.mode = 'playing';
    settle(game, 30);
    return true;
  }
  if (name === 'mid') {
    // Wave 4 swarm, combo x4, one power-up on screen, gate 88%.
    game.score.value = 12400;
    game.score.best = 12400;
    game.score.combo = 4;
    game.score.comboTimer = 1.5;
    game.score.kills = 61;
    game.waves.gate = 88;
    game.waves.number = 4;
    game.waves.banner = 'WAVE 4 — SWARM SURGE';
    game.waves.bannerTimer = 2.4;
    game.waves.queue = [];
    placeSwarm(game, [['dart', 5], ['weaver', 4], ['drifter', 4]]);
    game.power.drops.push({
      type: 'rapid', label: 'RAPID FIRE', color: '#ffe45e', key: 'R',
      x: 860, y: 300, vx: 0, vy: 18, life: 8, t: 0, dead: false,
    });
    game.player.x = 640;
    game.player.y = 560;
    // A few bullets already in flight toward the swarm, on lanes that
    // clear the placed enemies so no kill label covers the banner.
    for (let i = 0; i < 2; i++) {
      game.bullets.push({
        x: 600 + i * 80, y: 540,
        vx: 0, vy: -640, radius: 4, damage: 1, life: 1.2, dead: false,
      });
    }
    game.mode = 'playing';
    settle(game, 25);
    return true;
  }
  if (name === 'boss') {
    // Wave 6 Warden + adds, gate 62%, combo x6, shield held, 2 lives.
    game.score.value = 31200;
    game.score.best = 31200;
    game.score.combo = 6;
    game.score.comboTimer = 1.5;
    game.score.kills = 128;
    game.waves.gate = 62;
    game.waves.number = 6;
    game.waves.banner = 'WAVE 6 — THE WARDEN';
    game.waves.bannerTimer = 2.4;
    game.waves.queue = [];
    const warden = spawnEnemy(game, 'warden', GATE_X + 260, 190);
    warden.fireTimer = 1.2;
    placeSwarm(game, [['drifter', 4], ['dart', 2]]);
    game.player.x = 620;
    game.player.y = 590;
    game.player.lives = 2;
    game.player.invuln = 0;
    game.power.shield = true;
    game.player.shieldRing = true;
    game.mode = 'playing';
    settle(game, 45);
    return true;
  }
  if (name === 'over') {
    // Game-over screen with the final score visible.
    game.score.value = 24850;
    game.score.best = 31200;
    game.score.kills = 143;
    game.score.shotsFired = 200;
    game.score.shotsHit = 156;
    game.waves.gate = 12;
    game.waves.cleared = 5;
    game.waves.number = 6;
    game.player.lives = 0;
    game.player.alive = false;
    placeSwarm(game, [['drifter', 3], ['dart', 2]]);
    game.mode = 'over';
    settle(game, 20);
    return true;
  }
  return false;
}
