// Wave director: what spawns, when, and how fast the pressure rises.
// Enemy types (stats live in world.js):
//   drifter  — slow triangle, walks at the core
//   dasher   — fast dart, charges at the player
//   splitter — green hex, splits into 2 minis on death
//   weaver   — sine weaver, shoots slow orbs at the player
//   tank     — big armoured square, soaks bullets
//   boss     — Dreadnought on every 5th wave

export function waveSize(wave) {
  return 6 + wave * 3;
}

export function spawnInterval(wave) {
  return Math.max(0.45, 1.5 - wave * 0.09);
}

// Returns an array of enemy type keys for this wave, shuffled.
export function composition(wave, rng) {
  const list = [];
  const total = waveSize(wave);
  // Drifters are the backbone of every wave.
  let drifters = Math.ceil(total * 0.55);
  let dashers = wave >= 2 ? Math.floor(total * 0.2) : 0;
  let splitters = wave >= 3 ? Math.floor(total * 0.12) : 0;
  let weavers = wave >= 4 ? Math.floor(total * 0.1) : 0;
  let tanks = wave >= 5 ? Math.floor(total * 0.08) : 0;
  let assigned = drifters + dashers + splitters + weavers + tanks;
  drifters += total - assigned; // fill the remainder with drifters
  const push = (type, n) => { for (let i = 0; i < n; i++) list.push(type); };
  push('drifter', drifters);
  push('dasher', dashers);
  push('splitter', splitters);
  push('weaver', weavers);
  push('tank', tanks);
  // Boss waves: the Dreadnought leads, escorts trickle in after it.
  if (wave % 5 === 0) list.unshift('boss');
  // Shuffle (Fisher-Yates), but keep a boss first if present.
  const start = list[0] === 'boss' ? 1 : 0;
  for (let i = list.length - 1; i > start; i--) {
    const j = start + Math.floor(rng() * (i - start + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function isBossWave(wave) {
  return wave % 5 === 0;
}

export function waveClearBonus(wave) {
  return 250 * wave;
}
