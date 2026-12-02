// PAPER SKY — screenshot scenes (?shot=) + the autopilot that flies them.
// The autopilot steers toward the nearest ring and away from clouds/birds;
// it also drives the 120 s practice score in the playtest.
import { CONFIG } from './config.js';

// Steer the plane: hold a mid-screen x (so rings take longer to reach the
// plane, giving time to align), aim at the nearest ring's height, and push
// away from any storm cloud or bird close ahead. Avoidance wins over
// ring-chasing when a threat is very close. Returns an input object.
export function autopilotInput(world) {
  const p = world.plane;
  const holdX = 300;
  let ty = p.y;
  for (const r of world.rings) {
    if (!r.passed && !r.missed && r.x > p.x - 10) { ty = r.y; break; }
  }
  // repulsion from threats close ahead; a very close threat overrides the ring
  let dodge = 0;
  for (const cl of world.clouds) {
    const dx = cl.x - p.x;
    if (dx > -20 && dx < 260 && Math.abs(cl.y - p.y) < cl.r + 80) {
      const away = (p.y < cl.y ? -1 : 1) * 180;
      ty += away;
      if (dx < 130) dodge = away;
    }
  }
  for (const b of world.birds) {
    const dx = b.x - p.x;
    if (dx > -20 && dx < 220 && Math.abs(b.y - p.y) < 100) {
      ty += (p.y < b.y ? -1 : 1) * 150;
    }
  }
  if (dodge !== 0) ty = p.y + dodge; // a close threat owns the steering
  ty = Math.max(80, Math.min(640, ty));
  return { up: false, down: false, left: false, right: false, mouseX: holdX, mouseY: ty, mouseActive: true };
}

// Configure a world for a screenshot scene. Returns the number of fixed
// steps the caller should fast-forward (with the autopilot) before the shot.
export function setupShot(world, scene) {
  const stepWorld = world.__stepWorld; // injected by main.js (avoids a cycle)
  if (scene === 'title') {
    world.state = 'title';
    return 0;
  }
  if (scene === 'gameover') {
    world.state = 'playing';
    world.score = 12840;
    world.ringsFlown = 23;
    world.stars = 41;
    world.bestCombo = 12;
    world.wave = 4;
    world.lives = 0;
    world.state = 'gameover';
    world.newBest = true;
    return 0;
  }
  if (scene === 'boss') {
    world.state = 'playing';
    world.wave = 5;
    world.score = 8420;
    world.combo = 6;
    world.ringsFlown = 18;
    world.boss = { x: 760, gapY: 360, gapH: CONFIG.bossGapHeight, passed: false, ringSpawned: false };
    world.plane.x = 220; world.plane.y = 360;
    return 0;
  }
  // 'cover' (default): wave 2, mid-flight, autopilot for ~4 s
  world.state = 'playing';
  world.wave = 2;
  world.score = 3120;
  world.combo = 4;
  world.ringsCleared = 4; // HUD consistency: combo 4 means 4 rings flown
  return 240;
}
