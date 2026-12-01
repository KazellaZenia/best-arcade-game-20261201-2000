// NEON VOID — game loop and state machine: title / playing / paused / over.
// One job: own the game object, step the simulation, run collisions, and
// draw the right screen. Every other module does one piece of this.

import {
  VIEW_W, VIEW_H, GATE_X, GATE_Y, GATE_R, WAVES,
} from './config.js';
import { makeRng } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createScore } from './score.js';
import { createPlayer, resetPlayer, updatePlayer, hurtPlayer } from './player.js';
import { createPowerState, updatePowerUps, maybeDropPowerUp } from './powerups.js';
import {
  createWaveState, startWave, updateWaves, updateBetweenWaves, checkGateHits,
} from './waves.js';
import { updateEnemies, spawnMinis } from './enemies.js';
import {
  createStarfield, drawWorld, drawTitle, drawPaused, drawGameOver, updateHud,
} from './render.js';
import { applyShot } from './shots.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const game = {
    canvas,
    ctx,
    rng: makeRng((Math.random() * 0xffffffff) >>> 0),
    input: createInput(canvas),
    audio: createAudio(),
    score: createScore(),
    player: createPlayer(),
    power: createPowerState(),
    waves: createWaveState(),
    stars: createStarfield(makeRng(1337), 130),
    enemies: [],
    bullets: [],
    orbs: [],
    particles: [],
    mode: 'title',
    time: 0,
    shake: 0,
    flashRed: 0,
    flashWhite: 0,
    hitStop: 0,
    frozen: false,

    burst(x, y, color, n, speed) {
      for (let i = 0; i < n; i++) {
        const a = this.rng() * Math.PI * 2;
        const sp = speed * (0.3 + this.rng() * 0.7);
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 1.5 + this.rng() * 2.5,
          color,
          life: 0.4 + this.rng() * 0.4,
          maxLife: 0.8,
        });
      }
    },

    resetRun() {
      this.score.reset();
      resetPlayer(this.player);
      this.power = createPowerState();
      this.waves = createWaveState();
      this.enemies = [];
      this.bullets = [];
      this.orbs = [];
      this.particles = [];
      this.shake = 0;
      this.flashRed = 0;
      this.flashWhite = 0;
      this.hitStop = 0;
      this.frozen = false;
    },

    startRun() {
      this.resetRun();
      this.mode = 'playing';
      startWave(this, 1);
    },

    endRun(victory) {
      if (this.mode === 'over') return;
      this.mode = 'over';
      if (victory) this.waves.cleared = WAVES.length;
      this.score.saveBest();
      if (victory) this.audio.waveHorn();
    },

    killEnemy(e) {
      e.dead = true;
      this.score.addKill(e.score, e.x, e.y);
      this.burst(e.x, e.y, e.color, e.type === 'warden' ? 60 : 16, e.type === 'warden' ? 380 : 240);
      this.audio.killPop(this.score.combo);
      if (e.type === 'splitter') spawnMinis(this, e);
      if (e.type === 'warden') {
        this.hitStop = 0.04;
        this.shake = Math.min(this.shake + 12, 18);
        this.audio.explosion();
      }
      maybeDropPowerUp(this, e.x, e.y);
    },

    tick(dt) {
      this.time += dt;
      if (this.flashRed > 0) this.flashRed = Math.max(0, this.flashRed - dt * 1.8);
      if (this.flashWhite > 0) this.flashWhite = Math.max(0, this.flashWhite - dt * 2.2);
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
      if (this.mode !== 'playing') return;

      updatePlayer(this, dt, this.input);
      updateEnemies(this, dt);
      updatePowerUps(this, dt);
      updateWaves(this, dt);
      updateBetweenWaves(this, dt);
      this.score.update(dt);

      // Bullets fly, then die off-screen.
      for (const b of this.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0 || b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20) b.dead = true;
      }

      // Bullets vs enemies.
      for (const b of this.bullets) {
        if (b.dead) continue;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - b.x;
          const dy = e.y - b.y;
          const rr = e.radius + b.radius;
          if (dx * dx + dy * dy < rr * rr) {
            b.dead = true;
            e.hp -= b.damage;
            this.score.shotsHit += 1;
            this.burst(b.x, b.y, '#ffe45e', 4, 140);
            if (e.hp <= 0) this.killEnemy(e);
            break;
          }
        }
      }
      this.bullets = this.bullets.filter((b) => !b.dead);

      // Enemy orbs fly, then fade.
      for (const orb of this.orbs) {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        orb.life -= dt;
        if (orb.life <= 0 || orb.x < -30 || orb.x > VIEW_W + 30 || orb.y < -30 || orb.y > VIEW_H + 30) {
          orb.dead = true;
        }
      }

      // Enemies vs player: a touch costs a life and destroys the enemy;
      // a bomber detonates instead.
      const p = this.player;
      if (p.alive) {
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const rr = e.radius + p.radius;
          if (dx * dx + dy * dy < rr * rr) {
            if (e.type === 'bomber') {
              e.dead = true;
              this.burst(e.x, e.y, '#ff3b30', 30, 320);
              this.audio.explosion();
              this.shake = Math.min(this.shake + 8, 16);
            } else {
              e.dead = true;
              this.burst(e.x, e.y, e.color, 14, 220);
            }
            hurtPlayer(this, e.x, e.y);
            break;
          }
          // Bomber proximity fuse: detonate when close, even without touch.
          if (e.type === 'bomber') {
            const d = Math.hypot(dx, dy);
            if (d < 95) {
              e.dead = true;
              this.burst(e.x, e.y, '#ff3b30', 30, 320);
              this.audio.explosion();
              this.shake = Math.min(this.shake + 8, 16);
              hurtPlayer(this, e.x, e.y);
              break;
            }
          }
        }
        // Orbs vs player.
        for (const orb of this.orbs) {
          if (orb.dead) continue;
          const dx = orb.x - p.x;
          const dy = orb.y - p.y;
          const rr = orb.radius + p.radius;
          if (dx * dx + dy * dy < rr * rr) {
            orb.dead = true;
            hurtPlayer(this, orb.x, orb.y);
            break;
          }
        }
      }
      this.orbs = this.orbs.filter((o) => !o.dead);
      this.enemies = this.enemies.filter((e) => !e.dead);

      // Particles drift and fade.
      for (const pt of this.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.life -= dt;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);

      checkGateHits(this);
      if (!p.alive && this.mode === 'playing') this.endRun(false);
    },

    render() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shake > 0.2) {
        ctx.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);
      }
      if (this.mode === 'title') {
        drawTitle(ctx, this, this.time);
      } else {
        drawWorld(ctx, this, this.time);
        if (this.mode === 'paused') drawPaused(ctx, this.time);
        if (this.mode === 'over') drawGameOver(ctx, this);
      }
      ctx.restore();
      updateHud(this);
    },
  };
  return game;
}

function boot() {
  const canvas = document.getElementById('game-canvas');
  const game = createGame(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 1);
  if (shot) {
    // Deterministic screenshot state: set up, settle, freeze.
    if (!applyShot(game, shot, seed)) {
      game.mode = 'title';
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    const input = game.input;

    // Global keys, available in every mode.
    if (input.wasPressed('KeyM')) game.audio.toggleMute();
    if (game.mode === 'title' && (input.mouseClicked || input.wasPressed('Enter') || input.wasPressed('Space'))) {
      game.audio.resume();
      game.startRun();
    } else if (game.mode === 'playing' && input.wasPressed('KeyP')) {
      game.mode = 'paused';
    } else if (game.mode === 'paused' && input.wasPressed('KeyP')) {
      game.mode = 'playing';
    } else if (game.mode === 'over' && input.wasPressed('KeyR')) {
      game.audio.resume();
      game.startRun();
    }

    if (game.mode === 'playing' && !game.frozen) {
      if (game.hitStop > 0) {
        game.hitStop -= dt;
      } else {
        game.tick(dt);
      }
    } else if (game.mode === 'title' || game.mode === 'over') {
      // Keep the backdrop alive behind the screens.
      game.time += dt;
    }
    game.render();
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
