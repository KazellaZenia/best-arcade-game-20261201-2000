// NEON VOID — score, combo multiplier, floating labels, best score.
// One job: every point the player earns and every number the HUD shows.

import { COMBO_MAX, COMBO_WINDOW } from './config.js';

const BEST_KEY = 'neonvoid.best';

export function createScore() {
  let best = 0;
  try {
    best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    best = 0;
  }
  return {
    value: 0,
    best,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    labels: [],

    reset() {
      this.value = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.kills = 0;
      this.shotsFired = 0;
      this.shotsHit = 0;
      this.labels = [];
    },

    // A kill inside the combo window raises the multiplier; a kill after
    // the window lapses restarts it at x1. Returns points awarded.
    addKill(base, x, y) {
      if (this.comboTimer > 0) {
        this.combo = Math.min(this.combo + 1, COMBO_MAX);
      } else {
        this.combo = 1;
      }
      this.comboTimer = COMBO_WINDOW;
      this.kills += 1;
      const mult = Math.max(1, this.combo);
      const points = base * mult;
      this.value += points;
      if (this.value > this.best) this.best = this.value;
      this.addLabel(x, y, `+${points}${mult > 1 ? ' x' + mult : ''}`, '#ffe45e');
      return points;
    },

    addLabel(x, y, text, color) {
      this.labels.push({ x, y, text, color, life: 1.0 });
    },

    update(dt) {
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 0;
      }
      for (const label of this.labels) {
        label.y -= 34 * dt;
        label.life -= dt * 0.9;
      }
      this.labels = this.labels.filter((l) => l.life > 0);
    },

    accuracy() {
      if (this.shotsFired === 0) return 0;
      return Math.round((this.shotsHit / this.shotsFired) * 100);
    },

    saveBest() {
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Best score is nice to have, never load-bearing.
      }
    },
  };
}
