// Photogenic pre-seeded states for the screenshots (?scene=title|action|frenzy|gameover).
// These build on the live world: the renders are the game's own code, just staged.
import { createWorld, startRun, beginWave, ENEMY_STATS, burst, floater, mulberry32, W, H, CORE } from './world.js';
import { input } from './input.js';

function stagedEnemy(world, type, x, y, rng) {
  const st = ENEMY_STATS[type];
  const e = {
    type, x, y, vx: 0, vy: 0, hp: st.hp, maxHp: st.hp, r: st.r, speed: st.speed,
    score: st.score, coreDmg: st.coreDmg, color: st.color,
    t: rng() * 10, phase: rng() * Math.PI * 2,
    nearMissed: false, shootCd: 1.5, burstCd: 2, miniCd: 5, flash: 0,
  };
  world.enemies.push(e);
  if (type === 'boss') world.boss = e;
  return e;
}

function seedBullets(world, rng, n) {
  const p = world.player;
  for (let i = 0; i < n; i++) {
    const a = p.angle + (rng() - 0.5) * 0.5;
    const d = 40 + rng() * 180;
    world.bullets.push({
      x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d,
      vx: Math.cos(a) * 560, vy: Math.sin(a) * 560,
      dmg: 1, pierce: 0, r: 4, bounced: false,
    });
  }
}

export function applyScene(world, scene) {
  const rng = mulberry32(1337);
  if (scene === 'title') {
    Object.assign(world, createWorld());
    world.state = 'title';
    // A few drifters drifting past the core behind the title card.
    startRun(world);
    world.state = 'title';
    stagedEnemy(world, 'drifter', 200, 180, rng);
    stagedEnemy(world, 'drifter', 760, 460, rng);
    stagedEnemy(world, 'weaver', 820, 160, rng);
    return;
  }
  if (scene === 'action') {
    startRun(world);
    world.wave = 2;
    world.score = 2450;
    world.combo = 6;
    world.comboTimer = 2.0;
    world.kills = 18;
    world.player.x = 300; world.player.y = 420;
    world.player.angle = -0.6;
    input.mouse.x = 620; input.mouse.y = 240;
    stagedEnemy(world, 'drifter', 620, 240, rng);
    stagedEnemy(world, 'drifter', 700, 330, rng);
    stagedEnemy(world, 'dasher', 560, 180, rng);
    stagedEnemy(world, 'splitter', 740, 420, rng);
    stagedEnemy(world, 'weaver', 420, 200, rng);
    stagedEnemy(world, 'mini', 660, 290, rng);
    seedBullets(world, rng, 5);
    burst(world, 620, 240, '#ff2d78', 18, 220);
    burst(world, 700, 330, '#ff9f1c', 10, 180);
    floater(world, 620, 210, '+100', '#ffe14d', 15);
    floater(world, 560, 160, 'NEAR MISS', '#7df9ff', 13);
    world.spawnQueue = ['drifter', 'dasher', 'drifter'];
    world.banner = { text: 'WAVE 2', sub: '8 hostiles inbound', t: 2.2 };
    world.core.hp = 86;
    return;
  }
  if (scene === 'frenzy') {
    startRun(world);
    world.wave = 5;
    world.score = 18400;
    world.combo = 21;
    world.comboTimer = 2.2;
    world.kills = 96;
    world.player.x = 340; world.player.y = 470;
    world.player.angle = -0.9;
    world.player.projectiles = 2;
    world.player.shield = true;
    input.mouse.x = 600; input.mouse.y = 220;
    const boss = stagedEnemy(world, 'boss', 620, 220, rng);
    boss.hp = Math.floor(boss.maxHp * 0.55);
    stagedEnemy(world, 'drifter', 700, 300, rng);
    stagedEnemy(world, 'drifter', 520, 140, rng);
    stagedEnemy(world, 'dasher', 760, 180, rng);
    stagedEnemy(world, 'dasher', 480, 260, rng);
    stagedEnemy(world, 'splitter', 780, 430, rng);
    stagedEnemy(world, 'weaver', 380, 180, rng);
    stagedEnemy(world, 'tank', 700, 480, rng);
    stagedEnemy(world, 'mini', 660, 260, rng);
    stagedEnemy(world, 'mini', 560, 300, rng);
    seedBullets(world, rng, 8);
    burst(world, 620, 220, '#ff2244', 30, 260);
    burst(world, 700, 300, '#ff2d78', 14, 200);
    burst(world, 480, 260, '#ff9f1c', 14, 200);
    floater(world, 620, 170, '+5000', '#ffe14d', 18);
    world.spawnQueue = ['drifter', 'tank', 'dasher'];
    world.core.hp = 64;
    world.banner = { text: 'WAVE 5', sub: '⚠ DREADNOUGHT APPROACHES ⚠', t: 2.0 };
    return;
  }
  if (scene === 'gameover') {
    startRun(world);
    world.score = 21340;
    world.wave = 7;
    world.kills = 132;
    world.bestCombo = 26;
    world.shots = 640;
    world.hits = 431;
    world.core.hp = 0;
    world.state = 'gameover';
    world.gameOver = {
      score: 21340, wave: 7, bestCombo: 26,
      accuracy: 67, kills: 132, reason: 'The core was breached.',
    };
    return;
  }
}
