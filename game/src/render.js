// NEON BASTION — canvas rendering: pre-rendered glow sprites (60fps), HUD, screens.
import { W, H, CORE, ENEMY_STATS, comboMult } from './world.js';

let bgCanvas = null;
const sprites = {};
export let cardRects = [];

function makeSprite(size, draw) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  draw(g, size / 2);
  return c;
}

function glowCircle(color, r) {
  return makeSprite(r * 4, (g, half) => {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, half);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color + 'cc');
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, half, 0, Math.PI * 2); g.fill();
  });
}

function poly(g, n, r, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}

export function initSprites() {
  for (const [type, st] of Object.entries(ENEMY_STATS)) {
    const r = st.r;
    sprites[type] = makeSprite((r + 14) * 2, (g) => {
      g.shadowColor = st.color; g.shadowBlur = 14;
      g.fillStyle = st.color;
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
      if (type === 'drifter') { poly(g, 3, r); g.fill(); g.stroke(); }
      else if (type === 'dasher') {
        g.beginPath(); g.moveTo(r + 6, 0); g.lineTo(-r, -r * 0.7); g.lineTo(-r * 0.4, 0); g.lineTo(-r, r * 0.7); g.closePath(); g.fill(); g.stroke();
      }
      else if (type === 'splitter' || type === 'mini') { poly(g, 6, r); g.fill(); g.stroke(); }
      else if (type === 'weaver') {
        poly(g, 5, r); g.fill(); g.stroke();
        g.fillStyle = '#05060f'; g.beginPath(); g.arc(0, 0, r * 0.4, 0, Math.PI * 2); g.fill();
      }
      else if (type === 'tank') {
        g.fillRect(-r, -r, r * 2, r * 2); g.strokeRect(-r, -r, r * 2, r * 2);
        g.fillStyle = '#05060f'; g.fillRect(-r * 0.5, -r * 0.5, r, r);
      }
      else if (type === 'boss') {
        poly(g, 8, r); g.fill(); g.stroke();
        g.fillStyle = '#05060f'; poly(g, 8, r * 0.55); g.fill();
        g.fillStyle = st.color; poly(g, 8, r * 0.28); g.fill();
      }
    });
  }
  sprites.player = makeSprite(72, (g) => {
    g.shadowColor = '#7df9ff'; g.shadowBlur = 12;
    g.fillStyle = '#7df9ff'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(18, 0); g.lineTo(-12, -11); g.lineTo(-6, 0); g.lineTo(-12, 11); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#05060f'; g.beginPath(); g.arc(2, 0, 4, 0, Math.PI * 2); g.fill();
  });
  sprites.bullet = makeSprite(24, (g) => {
    g.shadowColor = '#7df9ff'; g.shadowBlur = 8;
    g.fillStyle = '#bff6ff';
    g.beginPath(); g.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); g.fill();
  });
  sprites.ebullet = makeSprite(28, (g) => {
    g.shadowColor = '#ff4d6d'; g.shadowBlur = 8;
    g.fillStyle = '#ff4d6d';
    g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 2.5, 0, Math.PI * 2); g.fill();
  });
  sprites.shard = makeSprite(28, (g) => {
    g.shadowColor = '#ffe14d'; g.shadowBlur = 8;
    g.fillStyle = '#ffe14d';
    g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 0); g.lineTo(0, 7); g.lineTo(-5, 0); g.closePath(); g.fill();
  });
  sprites.heart = makeSprite(32, (g) => {
    g.shadowColor = '#ff5d8f'; g.shadowBlur = 8;
    g.fillStyle = '#ff5d8f';
    g.beginPath();
    g.moveTo(0, 8);
    g.bezierCurveTo(-11, -2, -8, -11, 0, -5);
    g.bezierCurveTo(8, -11, 11, -2, 0, 8);
    g.fill();
  });
  sprites.particle = glowCircle('#ffffff', 6);
  bgCanvas = makeBackground();
}

function makeBackground() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a0d24');
  grad.addColorStop(0.55, '#070818');
  grad.addColorStop(1, '#05060f');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Nebula blobs.
  const blobs = [
    [180, 140, 260, 'rgba(64, 32, 140, 0.20)'],
    [800, 120, 220, 'rgba(16, 90, 120, 0.16)'],
    [760, 520, 280, 'rgba(140, 24, 80, 0.14)'],
    [140, 520, 200, 'rgba(20, 60, 140, 0.14)'],
  ];
  for (const [x, y, r, col] of blobs) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Grid.
  g.strokeStyle = 'rgba(90, 120, 200, 0.07)';
  g.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y <= H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // Stars.
  for (let i = 0; i < 130; i++) {
    const x = Math.random() * W, y = Math.random() * H;
    const a = 0.15 + Math.random() * 0.5;
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.fillRect(x, y, Math.random() < 0.12 ? 2 : 1, Math.random() < 0.12 ? 2 : 1);
  }
  // Arena ring.
  g.strokeStyle = 'rgba(125, 249, 255, 0.14)';
  g.lineWidth = 2;
  g.beginPath(); g.arc(W / 2, H / 2, 150, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(125, 249, 255, 0.06)';
  g.beginPath(); g.arc(W / 2, H / 2, 230, 0, Math.PI * 2); g.stroke();
  return c;
}

function drawSprite(ctx, sprite, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align = 'center', font = 'bold', alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${font} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawCore(ctx, world) {
  const pulse = 1 + Math.sin(world.time * 3) * 0.05;
  const hpFrac = world.core.hp / world.core.maxHp;
  const col = hpFrac > 0.5 ? '#7df9ff' : hpFrac > 0.25 ? '#ffb01c' : '#ff2244';
  ctx.save();
  ctx.translate(CORE.x, CORE.y);
  // Glow.
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 90);
  grad.addColorStop(0, col + '55');
  grad.addColorStop(1, col + '00');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.fill();
  // Rotating outer ring.
  ctx.rotate(world.time * 0.5);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath(); ctx.arc(0, 0, CORE.r + 12, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(-world.time * 0.5);
  // Hex body.
  ctx.scale(pulse, pulse);
  ctx.shadowColor = col; ctx.shadowBlur = 20;
  ctx.fillStyle = '#0a1226';
  poly(ctx, 6, CORE.r);
  ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = col;
  poly(ctx, 6, CORE.r * 0.45);
  ctx.fill();
  if (world.core.flash > 0) {
    ctx.globalAlpha = world.core.flash * 1.6;
    ctx.fillStyle = '#ff2244';
    poly(ctx, 6, CORE.r + 6);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  text(ctx, 'CORE', CORE.x, CORE.y + CORE.r + 26, 11, col, 'center', 'bold', 0.9);
}

function drawHUD(ctx, world) {
  // Score, top centre.
  text(ctx, String(world.score).padStart(6, '0'), W / 2, 26, 30, '#ffffff');
  text(ctx, 'SCORE', W / 2, 48, 10, '#8fa0c0', 'center', 'bold');
  // Combo meter under the score.
  const mult = comboMult(world);
  if (world.combo > 1) {
    const wdt = 120;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(W / 2 - wdt / 2, 58, wdt, 5);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(W / 2 - wdt / 2, 58, wdt * (world.comboTimer / 2.5), 5);
    text(ctx, `COMBO x${mult}  (${world.combo})`, W / 2, 74, 12, '#ffe14d', 'center', 'bold');
  }
  // Core HP + hull, top-left.
  text(ctx, 'CORE', 20, 22, 11, '#8fa0c0', 'left', 'bold');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(20, 30, 150, 10);
  const frac = world.core.hp / world.core.maxHp;
  ctx.fillStyle = frac > 0.5 ? '#7df9ff' : frac > 0.25 ? '#ffb01c' : '#ff2244';
  ctx.fillRect(20, 30, 150 * frac, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(20, 30, 150, 10);
  text(ctx, `${Math.ceil(world.core.hp)}`, 176, 35, 11, '#ffffff', 'left', 'bold');
  // Hull hearts.
  for (let i = 0; i < world.player.maxHull; i++) {
    const hx = 28 + i * 26, hy = 58;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = i < world.player.hull ? '#ff5d8f' : 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(-9, -2, -6, -9, 0, -4);
    ctx.bezierCurveTo(6, -9, 9, -2, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  if (world.player.shield) text(ctx, '🛡 AEGIS', 20, 78, 11, '#7df9ff', 'left', 'bold');
  // Wave + hostiles, top-right.
  text(ctx, `WAVE ${world.wave}`, W - 20, 22, 16, '#ffffff', 'right', 'bold');
  const left = world.enemies.length + world.spawnQueue.length;
  text(ctx, left > 0 ? `${left} HOSTILE${left === 1 ? '' : 'S'} LEFT` : 'WAVE CLEAR', W - 20, 42, 11, '#8fa0c0', 'right', 'bold');
  // Boss HP bar.
  if (world.boss) {
    const b = world.boss;
    const bw = 320;
    text(ctx, 'DREADNOUGHT', W / 2, 92, 12, '#ff4d6d', 'center', 'bold');
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(W / 2 - bw / 2, 100, bw, 9);
    ctx.fillStyle = '#ff2244';
    ctx.fillRect(W / 2 - bw / 2, 100, bw * Math.max(0, b.hp / b.maxHp), 9);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.strokeRect(W / 2 - bw / 2, 100, bw, 9);
  }
  // Dash cooldown pip, bottom-left.
  const p = world.player;
  text(ctx, 'DASH', 20, H - 26, 11, '#8fa0c0', 'left', 'bold');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(64, H - 31, 90, 8);
  ctx.fillStyle = p.dashCd <= 0 ? '#7df9ff' : '#3a4a6a';
  ctx.fillRect(64, H - 31, 90 * (p.dashCd <= 0 ? 1 : 1 - p.dashCd / 2.5), 8);
  if (p.dashCd <= 0) text(ctx, 'READY [SHIFT]', 160, H - 26, 11, '#7df9ff', 'left', 'bold');
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(3, 4, 12, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const bob = Math.sin(world.time * 1.6) * 6;
  text(ctx, 'NEON', W / 2, 150 + bob, 64, '#7df9ff', 'center', 'bold');
  text(ctx, 'BASTION', W / 2, 210 + bob, 64, '#ff2d78', 'center', 'bold');
  text(ctx, '— DEFEND THE CORE —', W / 2, 258, 16, '#ffe14d', 'center', 'bold');
  text(ctx, 'Hostile swarms hunt the core at the centre. Shoot them down before they touch it.', W / 2, 300, 15, '#dfe6ff');
  text(ctx, 'Clear a wave, then draft 1 of 3 upgrades. Survive as long as you can.', W / 2, 324, 15, '#dfe6ff');
  // Controls card.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.strokeStyle = 'rgba(125,249,255,0.35)';
  ctx.lineWidth = 1;
  const cw = 460, ch = 108, cx = W / 2 - cw / 2, cy = 352;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeRect(cx, cy, cw, ch);
  text(ctx, 'WASD / ARROWS — move', W / 2, cy + 20, 14, '#ffffff');
  text(ctx, 'MOUSE — aim    •    HOLD CLICK / SPACE — fire', W / 2, cy + 44, 14, '#ffffff');
  text(ctx, 'SHIFT — dash    •    P — pause    •    M — mute', W / 2, cy + 68, 14, '#ffffff');
  text(ctx, 'Near misses pay +25  •  Shards score  •  3 hull hearts', W / 2, cy + 92, 13, '#8fa0c0');
  const blink = 0.6 + Math.sin(world.time * 5) * 0.4;
  text(ctx, '▶  PRESS ENTER OR CLICK TO START  ◀', W / 2, 512, 18, '#ffffff', 'center', 'bold', blink);
  if (best > 0) text(ctx, `BEST SCORE  ${best}`, W / 2, 548, 14, '#ffe14d', 'center', 'bold');
}

function drawUpgrade(ctx, world) {
  if (!world.draft) return;
  ctx.fillStyle = 'rgba(3, 4, 12, 0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `WAVE ${world.wave} CLEAR`, W / 2, 110, 30, '#3dff7a', 'center', 'bold');
  text(ctx, 'CHOOSE ONE UPGRADE  —  click a card or press 1 / 2 / 3', W / 2, 148, 15, '#dfe6ff');
  cardRects = [];
  const cw = 220, ch = 220, gap = 30;
  const total = cw * 3 + gap * 2;
  const x0 = W / 2 - total / 2, y0 = 200;
  const colors = ['#7df9ff', '#ffe14d', '#ff2d78'];
  world.draft.forEach((up, i) => {
    const x = x0 + i * (cw + gap);
    cardRects.push({ x, y: y0, w: cw, h: ch });
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = colors[i];
    ctx.lineWidth = 2;
    ctx.fillRect(x, y0, cw, ch);
    ctx.strokeRect(x, y0, cw, ch);
    text(ctx, `[ ${i + 1} ]`, x + cw / 2, y0 + 30, 13, colors[i], 'center', 'bold');
    // Wrap the name on two lines if long.
    const words = up.name.split(' ');
    const mid = Math.ceil(words.length / 2);
    text(ctx, words.slice(0, mid).join(' '), x + cw / 2, y0 + 78, 20, '#ffffff', 'center', 'bold');
    if (words.length > mid) text(ctx, words.slice(mid).join(' '), x + cw / 2, y0 + 104, 20, '#ffffff', 'center', 'bold');
    text(ctx, up.desc, x + cw / 2, y0 + 150, 13, '#c8d2ea');
    text(ctx, 'CLICK TO TAKE', x + cw / 2, y0 + 192, 11, colors[i], 'center', 'bold');
  });
  text(ctx, `Score ${world.score}  •  Wave ${world.wave + 1} next`, W / 2, 470, 14, '#8fa0c0');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 4, 12, 0.6)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, H / 2 - 20, 44, '#ffffff', 'center', 'bold');
  text(ctx, 'Press P or Esc to resume', W / 2, H / 2 + 30, 15, '#8fa0c0');
}

function drawGameOver(ctx, world, best, isNewBest) {
  ctx.fillStyle = 'rgba(3, 4, 12, 0.7)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'GAME OVER', W / 2, 130, 52, '#ff2244', 'center', 'bold');
  text(ctx, world.gameOver.reason, W / 2, 176, 15, '#dfe6ff');
  text(ctx, 'FINAL SCORE', W / 2, 230, 13, '#8fa0c0', 'center', 'bold');
  text(ctx, String(world.gameOver.score), W / 2, 272, 46, '#ffffff', 'center', 'bold');
  if (isNewBest) text(ctx, '★ NEW BEST SCORE ★', W / 2, 312, 15, '#ffe14d', 'center', 'bold');
  const rows = [
    ['WAVE REACHED', String(world.gameOver.wave)],
    ['ENEMIES DESTROYED', String(world.gameOver.kills)],
    ['BEST COMBO', `x${Math.min(8, 1 + Math.floor(world.gameOver.bestCombo / 4))}  (${world.gameOver.bestCombo} kills)`],
    ['SHOT ACCURACY', `${world.gameOver.accuracy}%`],
    ['BEST SCORE', String(best)],
  ];
  rows.forEach(([label, val], i) => {
    const y = 356 + i * 28;
    text(ctx, label, W / 2 - 150, y, 14, '#8fa0c0', 'left', 'bold');
    text(ctx, val, W / 2 + 150, y, 14, '#ffffff', 'right', 'bold');
  });
  const blink = 0.6 + Math.sin(world.time * 5) * 0.4;
  text(ctx, '▶  PRESS R OR CLICK TO PLAY AGAIN  ◀', W / 2, 540, 17, '#ffffff', 'center', 'bold', blink);
}

export function render(ctx, world, best, isNewBest) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  ctx.drawImage(bgCanvas, 0, 0);
  const p = world.player;
  // Core (always visible, even on title behind the overlay).
  drawCore(ctx, world);
  // Pickups.
  for (const pk of world.pickups) {
    const blink = pk.life < 2 ? (Math.sin(world.time * 12) > 0 ? 1 : 0.3) : 1;
    ctx.save(); ctx.globalAlpha = blink;
    drawSprite(ctx, pk.kind === 'shard' ? sprites.shard : sprites.heart, pk.x, pk.y, pk.t * 2);
    ctx.restore();
  }
  // Enemies.
  for (const e of world.enemies) {
    const ang = e.type === 'dasher' ? Math.atan2(e.vy, e.vx)
      : e.type === 'splitter' || e.type === 'mini' ? e.t * 2
      : e.type === 'boss' ? e.t * 0.4 : Math.atan2(e.vy, e.vx);
    drawSprite(ctx, sprites[e.type], e.x, e.y, ang);
    if (e.flash > 0) {
      ctx.save(); ctx.globalAlpha = e.flash * 5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if ((e.type === 'tank' || e.type === 'boss') && e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(e.x - 20, e.y - e.r - 12, 40, 4);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(e.x - 20, e.y - e.r - 12, 40 * Math.max(0, e.hp / e.maxHp), 4);
    }
  }
  // Enemy bullets.
  for (const b of world.enemyBullets) drawSprite(ctx, sprites.ebullet, b.x, b.y, 0);
  // Player bullets.
  for (const b of world.bullets) {
    drawSprite(ctx, sprites.bullet, b.x, b.y, Math.atan2(b.vy, b.vx));
  }
  // Player (skip drawing while dead on gameover).
  if (world.state !== 'gameover') {
    ctx.save();
    if (p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    // Engine flame.
    const flame = 8 + Math.sin(world.time * 30) * 3 + Math.hypot(p.vx, p.vy) * 0.02;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-12 - flame, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
    drawSprite(ctx, sprites.player, p.x, p.y, p.angle);
    if (p.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125,249,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 24 + Math.sin(world.time * 4) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  // Particles (additive).
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Floating texts.
  for (const f of world.floaters) {
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 'bold', Math.min(1, f.life));
  }
  // Wave banner (playing only — never over the title / upgrade screens).
  if (world.banner && world.state === 'playing') {
    const a = Math.min(1, world.banner.t);
    text(ctx, world.banner.text, W / 2, H / 2 - 120, 44, '#ffffff', 'center', 'bold', a);
    text(ctx, world.banner.sub, W / 2, H / 2 - 82, 15, '#ffe14d', 'center', 'bold', a);
  }
  ctx.restore();

  // HUD + screens (unshaken).
  if (world.state === 'playing' || world.state === 'paused' || world.state === 'upgrade') drawHUD(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world, best);
  else if (world.state === 'upgrade') drawUpgrade(ctx, world);
  else if (world.state === 'paused') drawPaused(ctx);
  else if (world.state === 'gameover') drawGameOver(ctx, world, best, isNewBest);
}
