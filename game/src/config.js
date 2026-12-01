// NEON VOID — tuning tables: waves, enemies, power-ups, HUD strings.
// One job: every number the game balances on lives here, so tuning never
// means hunting through logic files.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GATE_X = VIEW_W / 2;
export const GATE_Y = VIEW_H / 2;
export const GATE_R = 46;

export const COLORS = {
  bg: '#05010d',
  grid: '#12082b',
  player: '#4df3ff',
  playerCore: '#e8feff',
  bullet: '#ffe45e',
  gateRing: '#ff2fd6',
  gateCore: '#3b0a5e',
  text: '#eaf6ff',
  dim: '#8fa8c8',
  danger: '#ff3b30',
  gold: '#ffd94d',
};

export const PLAYER_TUNE = {
  radius: 13,
  accel: 2600,
  maxSpeed: 340,
  drag: 3.2,
  fireInterval: 0.16,
  rapidInterval: 0.08,
  bulletSpeed: 640,
  bulletRadius: 4,
  bulletDamage: 1,
  dashSpeed: 900,
  dashTime: 0.18,
  dashCooldown: 1.6,
  hitInvuln: 1.5,
  lives: 3,
};

export const COMBO_WINDOW = 2.0;
export const COMBO_MAX = 8;
export const GATE_MAX = 100;
export const POWERUP_DROP_CHANCE = 0.12;
export const POWERUP_LIFE = 9;

// Enemy types: shape is drawn by enemies.js; every type is a distinct
// silhouette + colour so the player can tell them apart at a glance.
export const ENEMY_TYPES = {
  drifter:  { hp: 1,  speed: 26, radius: 14, score: 50,   drain: 6,  color: '#ff4fd8', shape: 'ring' },
  dart:     { hp: 1,  speed: 96, radius: 10, score: 80,   drain: 4,  color: '#35e0ff', shape: 'dart' },
  weaver:   { hp: 2,  speed: 55, radius: 12, score: 120,  drain: 6,  color: '#7dff5e', shape: 'diamond' },
  splitter: { hp: 2,  speed: 40, radius: 16, score: 150,  drain: 8,  color: '#ffb02e', shape: 'hex' },
  shielded: { hp: 3,  speed: 32, radius: 16, score: 200,  drain: 10, color: '#5e8bff', shape: 'square' },
  spinner:  { hp: 2,  speed: 45, radius: 13, score: 180,  drain: 8,  color: '#c05eff', shape: 'star' },
  bomber:   { hp: 1,  speed: 62, radius: 13, score: 160,  drain: 12, color: '#ff3b30', shape: 'bomb' },
  warden:   { hp: 20, speed: 22, radius: 42, score: 2000, drain: 25, color: '#ffd94d', shape: 'warden' },
  mini:     { hp: 1,  speed: 70, radius: 8,  score: 25,   drain: 3,  color: '#ffb02e', shape: 'mini' },
};

// 12 escalating waves. `spawn` is [type, count] pairs; `gap` is seconds
// between spawn batches; `name` is the banner the player sees.
export const WAVES = [
  { name: 'FIRST CONTACT',  spawn: [['drifter', 6]], gap: 0.9 },
  { name: 'DART RUN',       spawn: [['drifter', 6], ['dart', 6]], gap: 0.8 },
  { name: 'WEAVE PATTERN',  spawn: [['weaver', 8], ['drifter', 4]], gap: 0.75 },
  { name: 'SWARM SURGE',    spawn: [['dart', 10], ['weaver', 6], ['drifter', 6]], gap: 0.6 },
  { name: 'SPLIT DECISION', spawn: [['splitter', 8], ['dart', 6], ['weaver', 4]], gap: 0.6 },
  { name: 'THE WARDEN',     spawn: [['warden', 1], ['drifter', 6], ['dart', 4]], gap: 0.7 },
  { name: 'SHIELDED LINE',  spawn: [['shielded', 8], ['splitter', 4], ['weaver', 6]], gap: 0.55 },
  { name: 'SPINNER STORM',  spawn: [['spinner', 8], ['dart', 8], ['drifter', 4]], gap: 0.5 },
  { name: 'BOMBER ALLEY',   spawn: [['bomber', 8], ['shielded', 4], ['weaver', 6]], gap: 0.5 },
  { name: 'VOID PRESSURE',  spawn: [['dart', 12], ['spinner', 6], ['splitter', 6]], gap: 0.45 },
  { name: 'LAST LIGHT',     spawn: [['bomber', 8], ['shielded', 8], ['spinner', 6], ['weaver', 6]], gap: 0.45 },
  { name: 'WARDEN PRIME',   spawn: [['warden', 1], ['bomber', 6], ['shielded', 6], ['dart', 10]], gap: 0.4 },
];

export const POWERUP_TYPES = {
  rapid:  { label: 'RAPID FIRE', color: '#ffe45e', duration: 8,  key: 'R' },
  spread: { label: 'SPREAD SHOT', color: '#35e0ff', duration: 8,  key: 'S' },
  shield: { label: 'SHIELD', color: '#5e8bff', duration: 0,  key: 'H' },
  magnet: { label: 'MAGNET', color: '#ff4fd8', duration: 10, key: 'M' },
  bomb:   { label: 'NOVA BOMB', color: '#ff3b30', duration: 0,  key: 'B' },
};
export const POWERUP_ORDER = ['rapid', 'spread', 'shield', 'magnet', 'bomb'];

export const HUD_STRINGS = {
  title: 'NEON VOID',
  subtitle: '12 WAVES · 8 ENEMY TYPES · 5 POWER-UPS · 3 LIVES · 1 HIGH-SCORE CHASE',
  tagline: 'Defend the star-gate. Chain kills to raise your combo. Do not let the void in.',
  controls: [
    'WASD / ARROWS — move',
    'MOUSE — aim · CLICK / SPACE — fire',
    'SHIFT — dash (brief invulnerability)',
    'P — pause · M — mute · R — retry',
  ],
  startPrompt: 'CLICK OR PRESS ENTER TO LAUNCH',
  paused: 'PAUSED',
  resumePrompt: 'Press P to resume',
  gameOver: 'GAME OVER',
  retryPrompt: 'Press R to retry',
  waveBanner: (n, name) => `WAVE ${n} — ${name}`,
  waveClear: (n) => `WAVE ${n} CLEARED`,
  victory: 'GATE SECURED — ALL 12 WAVES CLEARED',
};
