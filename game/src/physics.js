// PAPER SKY — plane physics + collision helpers. Pure: no DOM, no canvas,
// so the Node logic tests import this directly.
import { CONFIG } from './config.js';

// A fresh plane at the start position.
export function createPlane() {
  return {
    x: CONFIG.planeX0, y: CONFIG.planeY0,
    vx: 0, vy: 0,
    angle: 0,          // bank angle, derived from vertical velocity
    invuln: 0,         // seconds of post-hit invulnerability left
    tumbling: 0,       // seconds of tumble animation left after a hit
  };
}

// One fixed step. Input: { up, down, left, right, mouseX, mouseY, mouseActive }.
// Mouse steers (the plane banks toward the pointer); arrows thrust. Gravity
// always pulls down; drag damps velocity. The plane stays inside the sky.
export function stepPlane(plane, input, dt) {
  const c = CONFIG;
  let ax = 0, ay = c.gravity;
  if (input.mouseActive) {
    // steer toward the pointer: accelerate proportional to the offset,
    // capped so the plane never teleports across the screen
    ax += clamp((input.mouseX - plane.x) * 6, -c.thrust, c.thrust);
    ay += clamp((input.mouseY - plane.y) * 6, -c.thrust, c.thrust);
  } else {
    if (input.left) ax -= c.thrust;
    if (input.right) ax += c.thrust;
    if (input.up) ay -= c.thrust * 1.25;
    if (input.down) ay += c.thrust * 0.8;
  }
  plane.vx += ax * dt;
  plane.vy += ay * dt;
  // drag (per-step damping, applied as a rate so it is frame-rate stable)
  const damp = Math.pow(c.drag, dt * 60);
  plane.vx *= damp;
  plane.vy *= damp;
  // clamp speed
  const sp = Math.hypot(plane.vx, plane.vy);
  if (sp > c.maxSpeed) {
    plane.vx = (plane.vx / sp) * c.maxSpeed;
    plane.vy = (plane.vy / sp) * c.maxSpeed;
  }
  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;
  // keep the plane inside the sky; a soft bounce off the bounds
  if (plane.x < c.minX) { plane.x = c.minX; plane.vx = Math.abs(plane.vx) * 0.4; }
  if (plane.x > c.maxX) { plane.x = c.maxX; plane.vx = -Math.abs(plane.vx) * 0.4; }
  if (plane.y < c.minY) { plane.y = c.minY; plane.vy = Math.abs(plane.vy) * 0.4; }
  if (plane.y > c.maxY) { plane.y = c.maxY; plane.vy = -Math.abs(plane.vy) * 0.4; }
  // bank angle follows vertical velocity, capped
  plane.angle = clamp(plane.vy / 900, -0.45, 0.45);
  if (plane.invuln > 0) plane.invuln -= dt;
  if (plane.tumbling > 0) plane.tumbling -= dt;
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Circle-vs-circle hit test (plane vs cloud/bird/star/ring edge).
export function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx, dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

// Distance between two points.
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
