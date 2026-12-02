// NEON BASTION — boot, frame loop, state machine.
import { createWorld, startRun, applyUpgrade, update } from './world.js';
import { input, bindInput, endFrame, consume } from './input.js';
import { render, initSprites, cardRects } from './render.js';
import { ensureAudio, toggleMute, isMuted } from './audio.js';
import { applyScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const BEST_KEY = 'neon-bastion-best';

const world = createWorld();
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let isNewBest = false;
let last = performance.now();
let fps = 60;
let frames = 0;
let fpsTime = 0;

initSprites();
bindInput(canvas);

const params = new URLSearchParams(location.search);
const scene = params.get('scene');
if (scene) {
  applyScene(world, scene);
  if (scene === 'gameover') {
    if (world.gameOver.score > best) { best = world.gameOver.score; isNewBest = true; }
  }
}

// First gesture unlocks audio.
addEventListener('pointerdown', ensureAudio, { once: true });
addEventListener('keydown', ensureAudio, { once: true });

// Debug/test hooks (used by the local Playwright run only).
window.__game = { world, input, get best() { return best; }, get fps() { return fps; } };

function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function frame(now) {
  const rawDt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  frames++;
  fpsTime += rawDt;
  if (fpsTime >= 0.5) { fps = Math.round(frames / fpsTime); frames = 0; fpsTime = 0; }

  if (consume('mute')) toggleMute();

  if (world.state === 'title') {
    if (consume('confirm') || input.mouse.clicked) {
      ensureAudio();
      startRun(world);
    }
  } else if (world.state === 'playing') {
    if (consume('pause')) { world.state = 'paused'; }
    else update(world, rawDt, input);
    if (world.state === 'gameover' && world.gameOver.score > best) {
      best = world.gameOver.score;
      localStorage.setItem(BEST_KEY, String(best));
      isNewBest = true;
    }
  } else if (world.state === 'upgrade') {
    let pick = -1;
    if (consume('card1')) pick = 0;
    else if (consume('card2')) pick = 1;
    else if (consume('card3')) pick = 2;
    else if (input.mouse.clicked) {
      cardRects.forEach((r, i) => { if (inRect(input.mouse.clickX, input.mouse.clickY, r)) pick = i; });
    }
    if (pick >= 0) applyUpgrade(world, pick);
    if (consume('pause')) { /* ignore pause while drafting */ }
  } else if (world.state === 'paused') {
    if (consume('pause') || consume('confirm')) world.state = 'playing';
    if (consume('restart')) startRun(world);
  } else if (world.state === 'gameover') {
    if (consume('restart') || consume('confirm') || input.mouse.clicked) {
      isNewBest = false;
      ensureAudio();
      startRun(world);
    }
  }

  render(ctx, world, best, isNewBest);
  if (isMuted()) {
    ctx.save();
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa0c0';
    ctx.fillText('MUTED [M]', canvas.width - 14, canvas.height - 14);
    ctx.restore();
  }
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
