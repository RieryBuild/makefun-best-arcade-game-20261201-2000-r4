// PAPER SKY — game state, spawning, collisions, scoring, waves, boss.
// Pure: no DOM, no canvas, no audio. The Node logic tests import this
// directly; the browser (main.js) calls stepWorld once per fixed step and
// reads world.events to spawn particles and play sounds.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { createPlane, stepPlane, circleHit, dist, clamp } from './physics.js';

const c = CONFIG;

function scrollSpeed(wave) {
  return Math.min(c.scrollBase + c.scrollPerWave * (wave - 1), c.scrollMax);
}
function ringRadius(wave) {
  return Math.max(c.ringRadiusBase + c.ringRadiusPerWave * (wave - 1), c.ringRadiusMin);
}
function cloudGap(wave) {
  return Math.max(c.cloudSpawnGap - (wave - 1) * 0.18, c.cloudSpawnGapMin);
}
function birdGap(wave) {
  return Math.max(c.birdSpawnGap - (wave - 1) * 0.2, c.birdSpawnGapMin);
}
function ringsNeeded(wave) { return c.ringsPerWaveBase + wave; }
export function comboMultiplier(combo) {
  return Math.min(1 + combo * c.comboStep, c.comboCap);
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    state: 'title',           // title | playing | paused | gameover
    time: 0, waveTime: 0,
    wave: 1, score: 0, combo: 0, bestCombo: 0, best: 0, newBest: false,
    lives: c.lives, ringsCleared: 0, ringsFlown: 0, stars: 0,
    plane: createPlane(),
    rings: [], starsArr: [], clouds: [], birds: [], updrafts: [],
    powerups: [], gusts: [],
    boss: null,               // { x, gapY, gapH, passed, ringSpawned }
    active: null,             // { kind, until } — active power-up effect
    slowmo: 0,
    ringTimer: 0.6, starTimer: 1.2, cloudTimer: 1.8, birdTimer: 3.0,
    updraftTimer: 5.0, gustTimer: 4.0, powerupAt: 9,
    powerupGiven: false,
    updraftScore: 0,          // fractional updraft score accumulator
    lastRingY: null,       // Kilo fix 1: previous ring height (reachable chains)
    flash: 0,              // Kilo fix 3: seconds of hit screen-flash left
    deathCause: null,      // Kilo fix 4: { text, until } shown after a hit
    events: [],
  };
}

export function startGame(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  fresh.best = world.best;
  fresh.state = 'playing';
  Object.assign(world, fresh);
}

function emit(world, type, x, y, extra) {
  world.events.push({ type, x, y, ...(extra || {}) });
}

function spawnRing(world, big) {
  const r = big ? c.bossRingRadius : ringRadius(world.wave);
  // Kilo review fix 1: consecutive rings must be reachable — the next ring's
  // height is within +-200 px of the previous ring, so the combo (the main
  // scoring driver) rewards skill, not luck. A 500 px jump in 1.15 s was
  // geometrically impossible to chase.
  let y;
  if (world.lastRingY == null) y = world.rng.range(90, 630);
  else y = clamp(world.lastRingY + world.rng.range(-200, 200), 90, 630);
  world.lastRingY = y;
  world.rings.push({
    x: 1350, y, r,
    big: !!big, passed: false, missed: false, prevX: 1350,
  });
}
function spawnStar(world, nearCloud) {
  let x = 1350, y = world.rng.range(80, 640);
  if (nearCloud) {
    // stars often sit near a storm cloud: the risk/reward
    const cl = world.clouds[world.clouds.length - 1];
    if (cl) { x = cl.x + world.rng.range(-30, 90); y = clamp(cl.y + world.rng.range(-90, 90), 70, 650); }
  }
  world.starsArr.push({ x, y, taken: false, tw: world.rng.range(0, 6.28) });
}
function spawnCloud(world) {
  world.clouds.push({
    x: 1350, y: world.rng.range(90, 630),
    r: c.cloudRadiusBase + world.rng.range(0, c.cloudRadiusJitter),
    bobPhase: world.rng.range(0, 6.28), bobAmp: world.rng.range(6, 18),
    speed: world.rng.range(-12, 22), scored: false,
  });
}
function spawnBird(world) {
  world.birds.push({
    x: 1350, y: world.rng.range(80, 640),
    flap: world.rng.range(0, 6.28), speed: c.birdSpeed + world.rng.range(0, 60),
    vy: world.rng.range(-30, 30),
  });
}
function spawnUpdraft(world) {
  world.updrafts.push({ x: 1350, w: c.updraftWidth, strength: c.updraftLift, life: 9 });
}
function spawnPowerup(world) {
  const kinds = ['tailwind', 'magnet', 'shield', 'slowmo'];
  world.powerups.push({
    x: 1350, y: world.rng.range(100, 620),
    kind: world.rng.pick(kinds), taken: false,
  });
  world.powerupGiven = true;
}
function spawnGust(world) {
  // critic fix 2: the streaks appear first (warn), the force follows 0.5 s later
  const dir = world.rng.pick(['left', 'right', 'up', 'down']);
  world.gusts.push({
    x: world.rng.range(200, 1100), y: world.rng.range(100, 620),
    dir, strength: c.gustStrength,
    warn: c.gustWarn, dur: c.gustDuration, active: false,
  });
}
function startBoss(world) {
  world.boss = {
    x: 1450, gapY: world.rng.range(240, 480), gapH: c.bossGapHeight,
    passed: false, ringSpawned: false,
  };
  emit(world, 'boss', world.boss.x, world.boss.gapY);
}

function loseLife(world, cause) {
  // a shield power-up absorbs one hit instead of costing a life
  if (world.active && world.active.kind === 'shield' && world.time < world.active.until) {
    world.active = null;
    world.plane.invuln = c.invulnSeconds;
    world.plane.tumbling = 0.5;
    world.flash = 0.12;
    emit(world, 'shield', world.plane.x, world.plane.y);
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.plane.invuln = c.invulnSeconds;
  world.plane.tumbling = 0.8;
  world.active = null;
  // Kilo fix 3 (screen flash) + fix 4 (death-cause text): every death has
  // a visible cause, readable in the same frame as the hit.
  world.flash = 0.12;
  world.deathCause = { text: cause || 'STORM CLOUD!', until: world.time + 1.0 };
  emit(world, 'hit', world.plane.x, world.plane.y);
  if (world.lives <= 0) {
    world.state = 'gameover';
    world.newBest = world.score > world.best;
    if (world.newBest) world.best = world.score;
    emit(world, 'gameover', world.plane.x, world.plane.y);
  }
}

function clearWave(world) {
  const bonus = c.waveClearBonusBase + c.waveClearBonusPerWave * world.wave;
  world.score += bonus;
  emit(world, 'waveclear', world.plane.x, world.plane.y, { bonus, wave: world.wave });
  world.wave += 1;
  world.waveTime = 0;
  world.ringsCleared = 0;
  world.powerupGiven = false;
  world.powerupAt = world.rng.range(7, 14);
  if (world.wave % c.bossEvery === 0) startBoss(world);
}

function applyPowerup(world, kind) {
  const until = world.time + (kind === 'slowmo' ? c.slowmoDuration : c.powerupDuration);
  world.active = { kind, until };
  if (kind === 'slowmo') world.slowmo = c.slowmoDuration;
  emit(world, 'powerup', world.plane.x, world.plane.y, { kind });
}

export function stepWorld(world, input, dt) {
  world.events = [];
  if (world.state === 'title') {
    // ambient drift behind the title screen
    world.time += dt;
    for (const cl of world.clouds) { cl.x -= 40 * dt; }
    world.clouds = world.clouds.filter((cl) => cl.x > -120);
    if (world.clouds.length < 4 && world.rng.next() < dt * 0.5) spawnCloud(world);
    return;
  }
  if (world.state !== 'playing') return;

  // slow-mo stretches real time into game time
  const gdt = world.slowmo > 0 ? dt * c.slowmoFactor : dt;
  if (world.slowmo > 0) world.slowmo -= dt;
  world.time += gdt;
  world.waveTime += gdt;
  if (world.flash > 0) world.flash -= dt;
  const scroll = scrollSpeed(world.wave);
  const mult = comboMultiplier(world.combo) * (world.active && world.active.kind === 'tailwind' && world.time < world.active.until ? 2 : 1);
  const p = world.plane;

  // --- gusts: warn first, then push ---
  for (const g of world.gusts) {
    if (g.warn > 0) { g.warn -= dt; if (g.warn <= 0) { g.active = true; emit(world, 'gust', g.x, g.y, { dir: g.dir }); } }
    else if (g.active) {
      g.dur -= dt;
      const f = g.strength * dt;
      if (g.dir === 'left') p.vx -= f;
      if (g.dir === 'right') p.vx += f;
      if (g.dir === 'up') p.vy -= f;
      if (g.dir === 'down') p.vy += f;
    }
  }
  world.gusts = world.gusts.filter((g) => g.dur > 0);

  // --- plane ---
  stepPlane(p, input, gdt);

  // --- updraft lift + trickle score ---
  for (const u of world.updrafts) {
    if (p.x > u.x - 10 && p.x < u.x + u.w + 10) {
      p.vy -= u.strength * gdt;
      world.updraftScore += c.updraftScorePerSec * gdt;
      if (world.updraftScore >= 1) {
        world.score += Math.floor(world.updraftScore);
        world.updraftScore -= Math.floor(world.updraftScore);
      }
    }
  }

  // --- spawning (paused during a boss approach) ---
  const bossActive = world.boss && !world.boss.passed;
  if (!bossActive) {
    world.ringTimer -= gdt;
    if (world.ringTimer <= 0) { spawnRing(world, false); world.ringTimer = c.ringSpawnGap; }
    world.starTimer -= gdt;
    if (world.starTimer <= 0) {
      spawnStar(world, world.clouds.length > 0 && world.rng.next() < 0.5);
      if (world.rng.next() < 0.35) spawnStar(world, false);
      world.starTimer = world.rng.range(1.4, 2.6);
    }
    world.cloudTimer -= gdt;
    if (world.cloudTimer <= 0) { spawnCloud(world); world.cloudTimer = cloudGap(world.wave); }
    world.birdTimer -= gdt;
    if (world.birdTimer <= 0) { spawnBird(world); world.birdTimer = birdGap(world.wave); }
    world.updraftTimer -= gdt;
    if (world.updraftTimer <= 0) { spawnUpdraft(world); world.updraftTimer = world.rng.range(7, 12); }
    world.gustTimer -= gdt;
    if (world.gustTimer <= 0) { spawnGust(world); world.gustTimer = c.gustGap + world.rng.range(0, 3); }
    // critic fix 4: one power-up guaranteed per wave
    if (!world.powerupGiven && world.waveTime >= world.powerupAt) spawnPowerup(world);
  }

  // --- move everything left ---
  const move = (o, extra) => { o.x -= (scroll + (extra || 0)) * gdt; };
  for (const r of world.rings) { r.prevX = r.x; move(r); }
  for (const s of world.starsArr) move(s);
  for (const cl of world.clouds) { move(cl, cl.speed); cl.y += Math.sin(world.time * 1.4 + cl.bobPhase) * cl.bobAmp * gdt; }
  for (const b of world.birds) { move(b, b.speed); b.y += Math.sin(world.time * 6 + b.flap) * 26 * gdt + b.vy * gdt; b.flap += gdt * 10; }
  for (const u of world.updrafts) { move(u); u.life -= gdt; }
  for (const pu of world.powerups) move(pu);
  if (world.boss) world.boss.x -= scroll * gdt;

  // --- magnet: stars drift toward the plane ---
  if (world.active && world.active.kind === 'magnet' && world.time < world.active.until) {
    for (const s of world.starsArr) {
      if (s.taken) continue;
      const d = dist(s.x, s.y, p.x, p.y);
      if (d < 260 && d > 1) { s.x += ((p.x - s.x) / d) * 320 * gdt; s.y += ((p.y - s.y) / d) * 320 * gdt; }
    }
  }

  // --- ring pass / miss (crossing test) ---
  for (const r of world.rings) {
    if (r.passed || r.missed) continue;
    if (r.prevX >= p.x && r.x < p.x) {
      if (Math.abs(p.y - r.y) < r.r) {
        r.passed = true;
        world.combo += 1;
        world.bestCombo = Math.max(world.bestCombo, world.combo);
        world.ringsCleared += 1;
        world.ringsFlown += 1;
        const pts = Math.round((r.big ? c.bossRingScore : c.ringScore) * comboMultiplier(world.combo));
        world.score += pts;
        emit(world, 'ring', r.x, r.y, { pts, combo: world.combo, big: r.big });
        if (!r.big && world.ringsCleared >= ringsNeeded(world.wave)) clearWave(world);
        else if (r.big) clearWave(world);
      } else {
        r.missed = true;
        world.combo = 0;
        emit(world, 'miss', r.x, r.y);
      }
    }
  }

  // --- stars ---
  for (const s of world.starsArr) {
    if (s.taken) continue;
    if (circleHit(p.x, p.y, c.planeRadius, s.x, s.y, c.starCollectRadius)) {
      s.taken = true;
      world.stars += 1;
      world.score += c.starScore;
      emit(world, 'star', s.x, s.y, { pts: c.starScore });
    }
  }

  // --- storm clouds: hit or close call ---
  if (p.invuln <= 0) {
    for (const cl of world.clouds) {
      if (circleHit(p.x, p.y, c.planeRadius, cl.x, cl.y, cl.r * 0.82)) { loseLife(world, 'STORM CLOUD!'); break; }
    }
  }
  if (world.state === 'playing') {
    for (const b of world.birds) {
      if (p.invuln <= 0 && circleHit(p.x, p.y, c.planeRadius, b.x, b.y, c.birdRadius + 6)) { loseLife(world, 'BIRD STRIKE!'); break; }
    }
  }
  if (world.state === 'playing') {
    for (const cl of world.clouds) {
      if (!cl.scored && dist(p.x, p.y, cl.x, cl.y) < cl.r + c.planeRadius + c.closeCallRadius) {
        // only counts when the plane is actually beside the cloud, not far above/below
        if (Math.abs(p.y - cl.y) < cl.r + 30) {
          cl.scored = true;
          world.score += c.closeCallScore;
          emit(world, 'closecall', p.x, p.y, { pts: c.closeCallScore });
        }
      }
    }
  }

  // --- power-ups ---
  for (const pu of world.powerups) {
    if (pu.taken) continue;
    if (circleHit(p.x, p.y, c.planeRadius, pu.x, pu.y, 26)) {
      pu.taken = true;
      applyPowerup(world, pu.kind);
    }
  }
  // shield absorbs one hit: it is consumed instead of a life
  // (handled by checking active shield before loseLife — see below)

  // --- boss wall crossing ---
  if (world.boss && !world.boss.passed) {
    const b = world.boss;
    if (b.x < p.x && b.x + scroll * gdt >= p.x - 1) {
      // the wall just crossed the plane: inside the gap or a hit
      const inGap = p.y > b.gapY - b.gapH / 2 && p.y < b.gapY + b.gapH / 2;
      b.passed = true;
      if (inGap) emit(world, 'bossclear', p.x, p.y);
      else if (p.invuln <= 0) loseLife(world, 'STORM FRONT!');
    }
    if (b.passed && !b.ringSpawned && b.x < p.x - 120) {
      b.ringSpawned = true;
      spawnRing(world, true);
    }
  }

  // --- cleanup off-screen ---
  const off = (o) => o.x < -140;
  world.rings = world.rings.filter((r) => !off(r) && !r.missed);
  world.starsArr = world.starsArr.filter((s) => !off(s) && !s.taken);
  world.clouds = world.clouds.filter((cl) => !off(cl));
  world.birds = world.birds.filter((b) => !off(b));
  world.updrafts = world.updrafts.filter((u) => !off(u) && u.life > 0);
  world.powerups = world.powerups.filter((pu) => !off(pu) && !pu.taken);
  if (world.boss && world.boss.x < -300) world.boss = null;

  // --- power-up expiry ---
  if (world.active && world.time >= world.active.until) world.active = null;
}
