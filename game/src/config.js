// PAPER SKY — tuning constants. One place for every number the game uses,
// so a rebalance is a single edit here, never a hunt through the code.
export const CONFIG = {
  width: 1280,
  height: 720,
  // plane
  planeX0: 220,
  planeY0: 360,
  planeRadius: 16,
  gravity: 420,          // px/s^2 pulling the plane down
  thrust: 900,           // px/s^2 from arrow keys / mouse pull
  drag: 0.92,            // per-step velocity damping (1/60 s steps)
  maxSpeed: 520,
  minX: 70,
  maxX: 520,
  minY: 46,
  maxY: 676,
  // world scroll (px/s); grows with the wave
  scrollBase: 150,
  scrollPerWave: 14,
  scrollMax: 330,
  // rings
  ringRadiusBase: 52,
  ringRadiusPerWave: -2,
  ringRadiusMin: 30,
  ringScore: 100,
  ringsPerWaveBase: 4,   // wave n needs ringsPerWaveBase + n rings
  ringSpawnGap: 1.15,    // seconds between ring spawns
  // stars
  starScore: 50,
  starRadius: 11,
  starCollectRadius: 30,
  // combo
  comboStep: 0.1,        // +0.1 multiplier per consecutive ring
  comboCap: 8,           // critic fix 1: multiplier never above 8x
  closeCallScore: 25,    // near-miss on a storm cloud (within 24px, no hit)
  closeCallRadius: 24,
  // updrafts
  updraftWidth: 76,
  updraftLift: 520,      // px/s^2 upward while inside
  updraftScorePerSec: 10,
  // storm clouds
  cloudRadiusBase: 46,
  cloudRadiusJitter: 16,
  cloudSpawnGap: 2.4,    // seconds between cloud spawns (shrinks with wave)
  cloudSpawnGapMin: 1.1,
  // birds
  birdRadius: 15,
  birdSpeed: 260,
  birdSpawnGap: 3.2,
  birdSpawnGapMin: 1.6,
  // wind gusts
  gustWarn: 0.5,         // critic fix 2: streaks show 0.5 s before force applies
  gustDuration: 1.4,
  gustGap: 6.0,
  gustStrength: 260,
  // waves
  waveClearBonusBase: 500,
  waveClearBonusPerWave: 100,
  // lives
  lives: 3,
  invulnSeconds: 2.0,
  // boss (every 5th wave)
  bossEvery: 5,
  bossGapHeight: 190,
  bossRingScore: 500,
  bossRingRadius: 72,
  // power-ups (critic fix 4: one guaranteed per wave)
  powerupDuration: 8,
  slowmoFactor: 0.5,
  slowmoDuration: 5,
};
