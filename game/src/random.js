// NEON VOID — seeded random numbers (mulberry32). One job: every random
// choice in the game flows through here so a fixed seed replays exactly.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function chance(rng, p) {
  return rng() < p;
}

export function edgeSpawn(rng, w, h, margin) {
  // Returns a point just outside one of the four screen edges.
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: range(rng, 0, w), y: -margin };
  if (side === 1) return { x: w + margin, y: range(rng, 0, h) };
  if (side === 2) return { x: range(rng, 0, w), y: h + margin };
  return { x: -margin, y: range(rng, 0, h) };
}
