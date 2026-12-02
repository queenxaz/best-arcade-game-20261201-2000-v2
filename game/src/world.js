// NEON BASTION — world state, entities, physics, collisions, scoring, upgrades.
import { waveSize, spawnInterval, composition, isBossWave, waveClearBonus } from './waves.js';
import { sfx } from './audio.js';

export const W = 960;
export const H = 640;
export const CORE = { x: W / 2, y: H / 2, r: 34 };

export const ENEMY_STATS = {
  drifter:  { hp: 2,  speed: 34, r: 13, score: 100, coreDmg: 8,  color: '#ff2d78' },
  dasher:   { hp: 1,  speed: 95, r: 10, score: 150, coreDmg: 6,  color: '#ff9f1c' },
  splitter: { hp: 3,  speed: 28, r: 15, score: 200, coreDmg: 10, color: '#3dff7a' },
  mini:     { hp: 1,  speed: 72, r: 7,  score: 50,  coreDmg: 4,  color: '#3dff7a' },
  weaver:   { hp: 2,  speed: 42, r: 12, score: 250, coreDmg: 8,  color: '#b967ff' },
  tank:     { hp: 12, speed: 20, r: 22, score: 400, coreDmg: 15, color: '#ff4d4d' },
  boss:     { hp: 70, speed: 16, r: 44, score: 5000, coreDmg: 30, color: '#ff2244' },
};

export const UPGRADES = [
  { id: 'rapid',     name: 'RAPID CYCLER',   desc: '+25% fire rate',                 apply: (p) => { p.fireRate *= 1.25; } },
  { id: 'twin',      name: 'TWIN BARRELS',   desc: '+1 projectile per shot',         apply: (p) => { p.projectiles += 1; } },
  { id: 'heavy',     name: 'HEAVY ROUNDS',   desc: '+40% bullet damage',             apply: (p) => { p.damage *= 1.4; } },
  { id: 'pierce',    name: 'PIERCING ROUNDS', desc: 'Bullets pierce +1 enemy',       apply: (p) => { p.pierce += 1; } },
  { id: 'thrusters', name: 'ION THRUSTERS',  desc: '+18% move speed',                apply: (p) => { p.speed *= 1.18; } },
  { id: 'magnet',    name: 'MAGNET COIL',    desc: 'Pickup radius x2.2',             apply: (p) => { p.magnet *= 2.2; } },
  { id: 'plating',   name: 'CORE PLATING',   desc: 'Repair the core +30 HP',         apply: (p, w) => { w.core.hp = Math.min(w.core.maxHp, w.core.hp + 30); } },
  { id: 'overcharge',name: 'OVERCHARGE',     desc: '+20% to all score',              apply: (p) => { p.scoreMult *= 1.2; } },
  { id: 'aegis',     name: 'AEGIS RING',     desc: 'Absorb one hit every wave',      apply: (p) => { p.shield = true; p.shieldPerWave = true; } },
  { id: 'ricochet',  name: 'RICOCHET ROUNDS', desc: 'Bullets bounce to a new target', apply: (p) => { p.ricochet = true; } },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld() {
  return {
    state: 'title', // title | playing | upgrade | paused | gameover
    time: 0,
    score: 0,
    wave: 1,
    kills: 0,
    shots: 0,
    hits: 0,
    bestCombo: 0,
    combo: 0,
    comboTimer: 0,
    shake: 0,
    slowmo: 0,
    core: { hp: 100, maxHp: 100, flash: 0 },
    player: {
      x: W / 2, y: H / 2 + 150, vx: 0, vy: 0, angle: -Math.PI / 2,
      hull: 3, maxHull: 3, invuln: 0, fireCd: 0, dashCd: 0, dashTime: 0,
      fireRate: 5.5, damage: 1, projectiles: 1, pierce: 0, speed: 260,
      magnet: 90, scoreMult: 1, shield: false, shieldPerWave: false, ricochet: false,
    },
    appliedUpgrades: [],
    enemies: [],
    bullets: [],
    enemyBullets: [],
    particles: [],
    pickups: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveActive: false,
    draft: null,
    boss: null,
    gameOver: null, // { score, wave, bestCombo, accuracy, kills }
    banner: null, // { text, sub, t }
  };
}

export function comboMult(world) {
  return Math.min(8, 1 + Math.floor(world.combo / 4));
}

export function startRun(world) {
  const fresh = createWorld();
  Object.assign(world, fresh);
  world.state = 'playing';
  beginWave(world, 1);
}

export function beginWave(world, wave) {
  world.wave = wave;
  world.state = 'playing';
  world.spawnQueue = composition(wave, Math.random);
  world.spawnTimer = 0.6;
  world.waveActive = true;
  world.boss = null;
  if (world.player.shieldPerWave) world.player.shield = true;
  world.banner = { text: `WAVE ${wave}`, sub: isBossWave(wave) ? '⚠ DREADNOUGHT APPROACHES ⚠' : `${waveSize(wave)} hostiles inbound`, t: 2.2 };
  if (isBossWave(wave)) sfx.bossWarn();
}

export function rollDraft(world, rng = Math.random) {
  const pool = [...UPGRADES];
  const picks = [];
  while (picks.length < 3 && pool.length) {
    const i = Math.floor(rng() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }
  world.draft = picks;
  world.state = 'upgrade';
}

export function applyUpgrade(world, index) {
  const up = world.draft && world.draft[index];
  if (!up) return;
  up.apply(world.player, world);
  world.appliedUpgrades.push(up.id);
  sfx.upgrade();
  world.draft = null;
  beginWave(world, world.wave + 1);
}

function spawnEnemy(world, type) {
  const st = ENEMY_STATS[type];
  // Spawn on a random edge, away from the player.
  let x, y, tries = 0;
  do {
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) { x = Math.random() * W; y = -20; }
    else if (edge === 1) { x = W + 20; y = Math.random() * H; }
    else if (edge === 2) { x = Math.random() * W; y = H + 20; }
    else { x = -20; y = Math.random() * H; }
    tries++;
  } while (tries < 8 && Math.hypot(x - world.player.x, y - world.player.y) < 220);
  const hp = type === 'boss' ? st.hp + world.wave * 8 : st.hp;
  const e = {
    type, x, y, vx: 0, vy: 0, hp, maxHp: hp, r: st.r, speed: st.speed,
    score: st.score, coreDmg: st.coreDmg, color: st.color,
    t: Math.random() * 10, phase: Math.random() * Math.PI * 2,
    nearMissed: false, shootCd: 1.5 + Math.random(), burstCd: 3, miniCd: 6, flash: 0,
  };
  world.enemies.push(e);
  if (type === 'boss') world.boss = e;
  return e;
}

export function burst(world, x, y, color, n, speed, life = 0.6, size = 3) {
  for (let i = 0; i < n; i++) {
    if (world.particles.length > 500) return;
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: life * (0.6 + Math.random() * 0.7), maxLife: life,
      size: size * (0.6 + Math.random() * 0.8), color,
    });
  }
}

export function floater(world, x, y, text, color, size = 15) {
  world.floaters.push({ x, y, text, color, size, life: 1.1 });
}

function addScore(world, base, x, y, label) {
  const mult = comboMult(world);
  const gained = Math.round(base * mult * world.player.scoreMult);
  world.score += gained;
  if (label !== false) floater(world, x, y, `+${gained}`, '#ffe14d', 14);
  return gained;
}

function killEnemy(world, e, idx) {
  world.enemies.splice(idx, 1);
  world.kills++;
  world.combo++;
  world.comboTimer = 2.5;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  addScore(world, e.score, e.x, e.y);
  burst(world, e.x, e.y, e.color, e.type === 'boss' ? 60 : e.type === 'tank' ? 26 : 14, 220);
  sfx.explosion(e.type === 'boss' || e.type === 'tank');
  if (e.type === 'boss') {
    world.shake = Math.max(world.shake, 14);
    world.slowmo = 0.35;
    floater(world, e.x, e.y - 40, 'DREADNOUGHT DESTROYED', '#ffe14d', 22);
    for (let i = 0; i < 6; i++) dropPickup(world, e.x, e.y, 'shard');
    dropPickup(world, e.x, e.y, 'heart');
    world.boss = null;
  } else if (e.type === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const m = spawnEnemy(world, 'mini');
      m.x = e.x + (i === 0 ? -14 : 14);
      m.y = e.y;
    }
  } else {
    if (Math.random() < 0.55) dropPickup(world, e.x, e.y, 'shard');
    if (world.player.hull < world.player.maxHull && Math.random() < 0.05) dropPickup(world, e.x, e.y, 'heart');
  }
  if (world.boss === e) world.boss = null;
}

function dropPickup(world, x, y, kind) {
  const a = Math.random() * Math.PI * 2;
  world.pickups.push({
    kind, x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
    t: 0, life: 9,
  });
}

function hurtPlayer(world, dmg = 1) {
  const p = world.player;
  if (p.invuln > 0 || world.state !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.0;
    floater(world, p.x, p.y - 24, 'AEGIS ABSORBED', '#7df9ff', 15);
    sfx.playerHit();
    burst(world, p.x, p.y, '#7df9ff', 16, 200);
    return;
  }
  p.hull -= dmg;
  p.invuln = 1.5;
  world.combo = 0;
  world.comboTimer = 0;
  world.shake = Math.max(world.shake, 10);
  sfx.playerHit();
  burst(world, p.x, p.y, '#ff4d6d', 24, 260);
  if (p.hull <= 0) endRun(world, 'Your ship was destroyed.');
}

function hurtCore(world, dmg, x, y) {
  world.core.hp -= dmg;
  world.core.flash = 0.4;
  world.shake = Math.max(world.shake, 8);
  sfx.coreHit();
  burst(world, x, y, '#ff2244', 22, 240);
  floater(world, CORE.x, CORE.y - 52, `CORE -${dmg}`, '#ff4d6d', 17);
  if (world.core.hp <= 0) {
    world.core.hp = 0;
    endRun(world, 'The core was breached.');
  }
}

function endRun(world, reason) {
  world.state = 'gameover';
  world.gameOver = {
    score: world.score,
    wave: world.wave,
    bestCombo: world.bestCombo,
    accuracy: world.shots ? Math.round((world.hits / world.shots) * 100) : 0,
    kills: world.kills,
    reason,
  };
  burst(world, world.player.x, world.player.y, '#7df9ff', 50, 320);
  sfx.gameOver();
}

function fireBullet(world, angle, speedMul = 1) {
  const p = world.player;
  const bx = p.x + Math.cos(angle) * 20;
  const by = p.y + Math.sin(angle) * 20;
  world.bullets.push({
    x: bx, y: by,
    vx: Math.cos(angle) * 560 * speedMul, vy: Math.sin(angle) * 560 * speedMul,
    dmg: p.damage, pierce: p.pierce, r: 4, bounced: false,
  });
  world.shots++;
}

function playerShoot(world) {
  const p = world.player;
  const n = p.projectiles;
  const spread = 0.11;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * spread;
    fireBullet(world, p.angle + off);
  }
  sfx.shoot();
  burst(world, p.x + Math.cos(p.angle) * 22, p.y + Math.sin(p.angle) * 22, '#7df9ff', 2, 60, 0.15, 2);
}

function nearestEnemy(world, x, y, maxDist, exclude) {
  let best = null; let bestD = maxDist;
  for (const e of world.enemies) {
    if (e === exclude) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

export function update(world, dt, inp) {
  world.time += dt;
  if (world.slowmo > 0) { world.slowmo -= dt; dt *= 0.35; }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.core.flash > 0) world.core.flash -= dt;
  if (world.banner) { world.banner.t -= dt; if (world.banner.t <= 0) world.banner = null; }
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  const p = world.player;
  // --- player movement ---
  let mx = (inp.keys.has('right') ? 1 : 0) - (inp.keys.has('left') ? 1 : 0);
  let my = (inp.keys.has('down') ? 1 : 0) - (inp.keys.has('up') ? 1 : 0);
  const ml = Math.hypot(mx, my);
  if (ml > 0) { mx /= ml; my /= ml; }
  const dashing = p.dashTime > 0;
  const spd = p.speed * (dashing ? 2.6 : 1);
  p.vx += (mx * spd - p.vx) * Math.min(1, dt * 10);
  p.vy += (my * spd - p.vy) * Math.min(1, dt * 10);
  p.x = Math.max(18, Math.min(W - 18, p.x + p.vx * dt));
  p.y = Math.max(18, Math.min(H - 18, p.y + p.vy * dt));
  p.angle = Math.atan2(inp.mouse.y - p.y, inp.mouse.x - p.x);
  if (p.invuln > 0) p.invuln -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.dashTime > 0) p.dashTime -= dt;
  if (inp.pressed.has('dash') && p.dashCd <= 0 && (mx || my)) {
    p.dashTime = 0.16;
    p.dashCd = 2.5;
    sfx.dash();
    burst(world, p.x, p.y, '#7df9ff', 10, 160, 0.3, 2);
  }
  // --- firing ---
  p.fireCd -= dt;
  if ((inp.mouse.down || inp.keys.has('fire')) && p.fireCd <= 0) {
    playerShoot(world);
    p.fireCd = 1 / p.fireRate;
  }

  // --- spawning ---
  if (world.spawnQueue.length) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnEnemy(world, world.spawnQueue.shift());
      world.spawnTimer = spawnInterval(world.wave) * (0.7 + Math.random() * 0.6);
    }
  } else if (world.enemies.length === 0 && world.waveActive) {
    world.waveActive = false;
    const bonus = waveClearBonus(world.wave);
    world.score += bonus;
    floater(world, W / 2, H / 2 - 90, `WAVE CLEAR  +${bonus}`, '#3dff7a', 22);
    sfx.waveClear();
    burst(world, CORE.x, CORE.y, '#3dff7a', 30, 200);
    rollDraft(world);
  }

  // --- enemies ---
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    const dxC = CORE.x - e.x, dyC = CORE.y - e.y;
    const dC = Math.hypot(dxC, dyC) || 1;
    const dxP = p.x - e.x, dyP = p.y - e.y;
    const dP = Math.hypot(dxP, dyP) || 1;
    let tx = dxC / dC, ty = dyC / dC;
    if (e.type === 'dasher') {
      // Charge the player when close, otherwise drift at the core.
      if (dP < 260) { tx = dxP / dP; ty = dyP / dP; }
    } else if (e.type === 'weaver') {
      const s = Math.sin(e.t * 3 + e.phase) * 0.7;
      tx = dxC / dC + -dyC / dC * s;
      ty = dyC / dC + dxC / dC * s;
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      e.shootCd -= dt;
      if (e.shootCd <= 0 && dP < 460) {
        e.shootCd = 2.2;
        world.enemyBullets.push({ x: e.x, y: e.y, vx: (dxP / dP) * 150, vy: (dyP / dP) * 150, r: 6 });
        sfx.enemyHit();
      }
    } else if (e.type === 'boss') {
      // Strafe at range, radial bursts, spawn minis.
      const want = 190;
      const radial = dC < want ? -0.6 : 0.5;
      tx = (dxC / dC) * radial + (-dyC / dC) * 0.8;
      ty = (dyC / dC) * radial + (dxC / dC) * 0.8;
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      e.burstCd -= dt;
      if (e.burstCd <= 0) {
        e.burstCd = 3.0;
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + e.t;
          world.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, r: 7 });
        }
        sfx.bossWarn();
      }
      e.miniCd -= dt;
      if (e.miniCd <= 0) {
        e.miniCd = 6;
        for (let k = 0; k < 2; k++) { const m = spawnEnemy(world, 'mini'); m.x = e.x; m.y = e.y; }
      }
    }
    const sp = e.type === 'dasher' && dP < 260 ? e.speed * 2.2 : e.speed;
    e.vx += (tx * sp - e.vx) * Math.min(1, dt * 3);
    e.vy += (ty * sp - e.vy) * Math.min(1, dt * 3);
    e.x += e.vx * dt;
    e.y += e.vy * dt;

    // Near miss: skim past the player without touching.
    if (!e.nearMissed && dP < 54 && dP > e.r + 14) {
      e.nearMissed = true;
      addScore(world, 25, e.x, e.y - 14, true);
      floater(world, e.x, e.y - 30, 'NEAR MISS', '#7df9ff', 13);
      sfx.nearMiss();
    }
    // Hit the core?
    if (dC < CORE.r + e.r) {
      hurtCore(world, e.coreDmg, e.x, e.y);
      world.enemies.splice(i, 1);
      if (world.boss === e) world.boss = null;
      continue;
    }
    // Hit the player?
    if (dP < e.r + 13 && p.invuln <= 0) {
      hurtPlayer(world, 1);
      world.enemies.splice(i, 1);
      burst(world, e.x, e.y, e.color, 16, 220);
      if (world.state !== 'playing') return;
      continue;
    }
  }

  // --- player bullets ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { world.bullets.splice(i, 1); continue; }
    let dead = false;
    for (let j = world.enemies.length - 1; j >= 0; j--) {
      const e = world.enemies[j];
      if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
        e.hp -= b.dmg;
        e.flash = 0.12;
        world.hits++;
        burst(world, b.x, b.y, e.color, 3, 120, 0.25, 2);
        sfx.enemyHit();
        if (e.hp <= 0) {
          killEnemy(world, e, j);
          if (world.state !== 'playing') return;
        }
        if (b.pierce > 0) {
          b.pierce--;
        } else if (p.ricochet && !b.bounced) {
          const next = nearestEnemy(world, b.x, b.y, 280, e);
          if (next) {
            b.bounced = true;
            const a = Math.atan2(next.y - b.y, next.x - b.x);
            const s = Math.hypot(b.vx, b.vy);
            b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s;
          } else { dead = true; }
        } else { dead = true; }
        break;
      }
    }
    if (dead) world.bullets.splice(i, 1);
  }

  // --- enemy bullets ---
  for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
    const b = world.enemyBullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { world.enemyBullets.splice(i, 1); continue; }
    if (Math.hypot(p.x - b.x, p.y - b.y) < 13 + b.r && p.invuln <= 0) {
      hurtPlayer(world, 1);
      world.enemyBullets.splice(i, 1);
      if (world.state !== 'playing') return;
    }
  }

  // --- pickups ---
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const pk = world.pickups[i];
    pk.t += dt;
    pk.life -= dt;
    if (pk.life <= 0) { world.pickups.splice(i, 1); continue; }
    const d = Math.hypot(p.x - pk.x, p.y - pk.y);
    if (d < p.magnet) {
      const pull = 420 * (1 - d / (p.magnet + 60));
      pk.vx += ((p.x - pk.x) / (d || 1)) * pull * dt * 4;
      pk.vy += ((p.y - pk.y) / (d || 1)) * pull * dt * 4;
    }
    pk.vx *= (1 - Math.min(1, dt * 2));
    pk.vy *= (1 - Math.min(1, dt * 2));
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    if (d < 24) {
      if (pk.kind === 'shard') {
        addScore(world, 25, pk.x, pk.y - 10, true);
        sfx.pickup();
        burst(world, pk.x, pk.y, '#ffe14d', 4, 100, 0.3, 2);
      } else {
        p.hull = Math.min(p.maxHull, p.hull + 1);
        floater(world, pk.x, pk.y - 12, '+1 HULL', '#3dff7a', 15);
        sfx.upgrade();
      }
      world.pickups.splice(i, 1);
    }
  }

  // --- particles ---
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { world.particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= (1 - Math.min(1, dt * 2.5));
    pt.vy *= (1 - Math.min(1, dt * 2.5));
  }
  // --- floaters ---
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 28 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
}
