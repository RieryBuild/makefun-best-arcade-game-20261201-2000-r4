// PAPER SKY — boot + fixed-step loop. Wires input, world, render, particles
// and audio; handles title / playing / paused / gameover, and the ?shot=
// screenshot scenes (fast-forward with the autopilot, then __shotReady).
import { CONFIG } from './config.js';
import { createWorld, startGame, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { createParticles, spawnBurst, spawnTrail, spawnGustStreaks, stepParticles } from './particles.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { autopilotInput, setupShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '7', 10);
const shotScene = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const world = createWorld(seed);
world.__stepWorld = stepWorld; // shots.js uses it to fast-forward scenes
window.__world = world; // playtest / debug hook: the live game state
try { world.best = parseInt(localStorage.getItem('papersky-best') || '0', 10) || 0; } catch { world.best = 0; }

const particles = createParticles();
const audio = createAudio();
const input = createInput(canvas);
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function handleEvents() {
  for (const ev of world.events) {
    if (ev.type === 'ring') { spawnBurst(particles, ev.x, ev.y, '#ffbf1f', ev.big ? 30 : 16, 180); audio.ring(); }
    else if (ev.type === 'star') { spawnBurst(particles, ev.x, ev.y, '#ffe14d', 10, 120); audio.star(); }
    else if (ev.type === 'miss') { audio.miss(); }
    else if (ev.type === 'hit') { spawnBurst(particles, ev.x, ev.y, '#5b5470', 24, 200); audio.thunder(); }
    else if (ev.type === 'shield') { spawnBurst(particles, ev.x, ev.y, '#2ec4ff', 18, 160); audio.powerup(); }
    else if (ev.type === 'closecall') { audio.closecall(); }
    else if (ev.type === 'powerup') { spawnBurst(particles, ev.x, ev.y, '#7dff5e', 16, 150); audio.powerup(); }
    else if (ev.type === 'waveclear') { spawnBurst(particles, ev.x, ev.y, '#ffbf1f', 26, 200); audio.waveclear(); }
    else if (ev.type === 'boss') { audio.boss(); }
    else if (ev.type === 'bossclear') { spawnBurst(particles, ev.x, ev.y, '#ffe14d', 24, 200); audio.ring(); }
    else if (ev.type === 'gust') { spawnGustStreaks(particles, ev.x, ev.y, ev.dir); }
    else if (ev.type === 'gameover') { audio.gameover(); try { localStorage.setItem('papersky-best', String(Math.floor(world.best))); } catch { /* no storage */ } }
  }
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  // state transitions from input
  if (input.pausePressed) {
    input.pausePressed = false;
    if (world.state === 'playing') world.state = 'paused';
    else if (world.state === 'paused') world.state = 'playing';
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (world.state === 'gameover' || world.state === 'paused') startGame(world);
  }
  if (input.started) {
    input.started = false;
    audio.unlock();
    if (world.state === 'title') startGame(world);
    else if (world.state === 'gameover') startGame(world);
  }
  if (world.state === 'playing' || world.state === 'title') {
    acc += dt;
    let n = 0;
    // ?autoplay=1 drives the plane with the autopilot (playtest hook)
    const stepInput = params.get('autoplay') === '1' ? autopilotInput(world) : input;
    while (acc >= STEP && n < 5) {
      stepWorld(world, stepInput, STEP);
      handleEvents();
      acc -= STEP;
      n += 1;
    }
    stepParticles(particles, dt);
    // a short trail behind the plane while flying
    if (world.state === 'playing' && Math.random() < 0.7) {
      spawnTrail(particles, world.plane.x - 18, world.plane.y + 4, 'rgba(46,196,255,0.7)');
    }
  }
  drawWorld(ctx, world, particles, now / 1000);
  requestAnimationFrame(frame);
}

if (shotScene) {
  // screenshot mode: configure the scene, fast-forward with the autopilot,
  // render one frame, then signal readiness (shot.mjs waits for this).
  const steps = setupShot(world, shotScene);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, autopilotInput(world), STEP);
    handleEvents();
    stepParticles(particles, STEP);
  }
  drawWorld(ctx, world, particles, 1.2);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
