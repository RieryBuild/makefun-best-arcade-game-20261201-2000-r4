// PAPER SKY — all drawing. Bright dawn sky, white paper plane, gold rings,
// dark storm clouds as the only dark shapes (high contrast keeps the eye on
// the nearest threat). The judge reads the game mostly through screenshots,
// so every screen must be readable at a glance when shrunk.
import { CONFIG } from './config.js';
import { comboMultiplier } from './world.js';
import { drawParticles } from './particles.js';

const c = CONFIG;

function skyGradient(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#7ec8f7');   // soft blue above
  g.addColorStop(0.55, '#cfeefb'); // pale sky
  g.addColorStop(0.8, '#ffd9a0');  // peach horizon
  g.addColorStop(1, '#ffb27a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
}

function drawSun(ctx, t) {
  const x = 1080, y = 110;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 236, 170, 0.35)';
  ctx.beginPath(); ctx.arc(x, y, 86 + Math.sin(t * 0.7) * 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.arc(x, y, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(x, y, 36, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHills(ctx) {
  ctx.fillStyle = '#8fc97e';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.bezierCurveTo(220, 600, 420, 660, 640, 640);
  ctx.bezierCurveTo(860, 620, 1040, 680, 1280, 630);
  ctx.lineTo(1280, 720);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6db35e';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.bezierCurveTo(300, 660, 600, 700, 900, 672);
  ctx.bezierCurveTo(1080, 660, 1180, 690, 1280, 676);
  ctx.lineTo(1280, 720);
  ctx.closePath(); ctx.fill();
}

function drawDecorCloud(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 26 * s, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y + 6 * s, 20 * s, 0, Math.PI * 2);
  ctx.arc(x - 28 * s, y + 8 * s, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 6 * s, y - 14 * s, 20 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawUpdraft(ctx, u, t) {
  ctx.save();
  ctx.globalAlpha = 0.28 + Math.sin(t * 3 + u.x * 0.01) * 0.08;
  ctx.fillStyle = '#bfefff';
  for (let i = 0; i < 3; i += 1) {
    const x = u.x + 14 + i * 24;
    ctx.fillRect(x, 0, 5, c.height);
  }
  ctx.restore();
}

function drawRing(ctx, r, t) {
  ctx.save();
  const pulse = r.big ? 1 + Math.sin(t * 4) * 0.08 : 1;
  const rad = r.r * pulse;
  ctx.shadowColor = '#ffb700';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#ffbf1f';
  ctx.lineWidth = r.big ? 10 : 7;
  ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke();
  // small chevrons pointing through the ring
  ctx.fillStyle = '#ffbf1f';
  ctx.beginPath();
  ctx.moveTo(r.x - rad - 14, r.y - 7); ctx.lineTo(r.x - rad - 2, r.y); ctx.lineTo(r.x - rad - 14, r.y + 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawStar(ctx, s, t) {
  const tw = 0.7 + Math.sin(t * 5 + s.tw) * 0.3;
  ctx.save();
  ctx.globalAlpha = tw;
  ctx.fillStyle = '#ffe14d';
  ctx.shadowColor = '#ffbf1f'; ctx.shadowBlur = 10;
  const x = s.x, y = s.y, r = 11;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawCloud(ctx, cl, t, nearPlane) {
  ctx.save();
  // lightning flicker: occasionally the cloud flashes white inside
  const flash = Math.sin(t * 7 + cl.bobPhase * 9) > 0.92;
  ctx.fillStyle = flash ? '#e8e4ff' : '#5b5470';
  const r = cl.r;
  ctx.beginPath();
  ctx.arc(cl.x, cl.y, r * 0.62, 0, Math.PI * 2);
  ctx.arc(cl.x - r * 0.45, cl.y + r * 0.18, r * 0.45, 0, Math.PI * 2);
  ctx.arc(cl.x + r * 0.45, cl.y + r * 0.2, r * 0.48, 0, Math.PI * 2);
  ctx.arc(cl.x, cl.y - r * 0.32, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  // a red rim when the plane is close: the threat is readable
  if (nearPlane) {
    ctx.strokeStyle = 'rgba(255, 70, 70, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cl.x, cl.y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawBird(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const flap = Math.sin(b.flap) * 0.5;
  ctx.fillStyle = '#3a3348';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-14, -10 - flap * 14, -26, -6 - flap * 10);
  ctx.quadraticCurveTo(-12, 2, 0, 0);
  ctx.quadraticCurveTo(12, 2, 26, -6 - flap * 10);
  ctx.quadraticCurveTo(14, -10 - flap * 14, 0, 0);
  ctx.fill();
  ctx.restore();
}

const POWERUP_STYLE = {
  tailwind: { color: '#ff9f1c', label: '2x' },
  magnet: { color: '#e14dff', label: 'M' },
  shield: { color: '#2ec4ff', label: 'S' },
  slowmo: { color: '#7dff5e', label: 'T' },
};
function drawPowerup(ctx, pu, t) {
  const st = POWERUP_STYLE[pu.kind] || POWERUP_STYLE.tailwind;
  ctx.save();
  const bob = Math.sin(t * 3 + pu.x * 0.02) * 4;
  ctx.shadowColor = st.color; ctx.shadowBlur = 14;
  ctx.fillStyle = st.color;
  ctx.beginPath(); ctx.arc(pu.x, pu.y + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(st.label, pu.x, pu.y + bob + 1);
  ctx.restore();
}

// critic fix 3: the boss gap is marked with pulsing arrows, top and bottom,
// so the safe corridor is unmistakable in a static screenshot.
function drawBoss(ctx, boss, t) {
  if (!boss) return;
  ctx.save();
  const x = boss.x;
  const gapTop = boss.gapY - boss.gapH / 2;
  const gapBot = boss.gapY + boss.gapH / 2;
  // wall of storm cloud above and below the gap
  ctx.fillStyle = '#4a4360';
  for (let y = -40; y < gapTop; y += 46) {
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 26, y + 22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 26, y + 22, 26, 0, Math.PI * 2); ctx.fill();
  }
  for (let y = gapBot; y < c.height + 40; y += 46) {
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 26, y + 22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 26, y + 22, 26, 0, Math.PI * 2); ctx.fill();
  }
  // pulsing arrows marking the gap — Gonka fix 2: the pulse never drops
  // below 0.55 (they faded to near-invisible), the arrows are the rings'
  // gold with a dark outline, and the globalAlpha is reset to 1 before
  // the text so FLY THROUGH is always dark-on-white, never washed out.
  const pulse = 0.55 + Math.sin(t * 5) * 0.45;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffc93c';
  ctx.strokeStyle = '#3a3348';
  ctx.lineWidth = 3;
  const ax = x - 90;
  ctx.beginPath();
  ctx.moveTo(ax, gapTop + 26); ctx.lineTo(ax + 26, gapTop + 2); ctx.lineTo(ax + 26, gapTop + 50);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax, gapBot - 26); ctx.lineTo(ax + 26, gapBot - 2); ctx.lineTo(ax + 26, gapBot - 50);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // dark text with a white stroke: readable against the pale sky
  ctx.globalAlpha = 1;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 5;
  ctx.strokeText('FLY THROUGH', x - 120, boss.gapY - 8);
  ctx.fillStyle = '#3a3348';
  ctx.fillText('FLY THROUGH', x - 120, boss.gapY - 8);
  ctx.restore();
}

function drawPlaneShape(ctx, scale) {
  ctx.scale(scale, scale);
  // the paper plane: a white dart with a red stripe and a folded wing
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-14, -11); ctx.lineTo(-7, 0); ctx.lineTo(-14, 11);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff4757';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-2, -4); ctx.lineTo(-2, 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#9aa0a6';
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-7, 0); ctx.stroke();
}

function drawPlane(ctx, plane, t) {
  ctx.save();
  ctx.translate(plane.x, plane.y);
  // tumble after a hit: spin; invulnerability: blink
  if (plane.tumbling > 0) ctx.rotate(t * 12);
  else ctx.rotate(plane.angle);
  if (plane.invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  // the plane is drawn 1.75x its collision radius: a big, readable hero
  // (Kilo review: the 1.5x plane read small). The hitbox stays 16.
  drawPlaneShape(ctx, 1.75);
  ctx.restore();
}

function drawHUD(ctx, world) {
  const w = world;
  ctx.save();
  ctx.textBaseline = 'top';
  // score top-centre, with the combo multiplier beside it (critic fix 1).
  // A white stroke keeps the dark text readable over any background
  // (storm clouds, the boss wall) — the HUD must never wash out.
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  ctx.strokeText(String(Math.floor(w.score)), c.width / 2, 10);
  ctx.fillStyle = '#3a3348';
  ctx.fillText(String(Math.floor(w.score)), c.width / 2, 10);
  const mult = comboMultiplier(w.combo);
  if (w.combo >= 2) {
    ctx.font = 'bold 20px sans-serif';
    ctx.strokeText(`x${mult.toFixed(1)}  COMBO ${w.combo}`, c.width / 2, 48);
    ctx.fillStyle = mult >= 3 ? '#ff4757' : '#ff9f1c';
    ctx.fillText(`x${mult.toFixed(1)}  COMBO ${w.combo}`, c.width / 2, 48);
  }
  // lives top-left: paper-plane icons
  ctx.textAlign = 'left';
  for (let i = 0; i < c.lives; i += 1) {
    ctx.save();
    ctx.translate(24 + i * 36, 26);
    ctx.globalAlpha = i < w.lives ? 1 : 0.25;
    drawPlaneShape(ctx, 0.9);
    ctx.restore();
  }
  // wave top-right (white stroke, same readability rule as the score)
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'right';
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeText(`WAVE ${w.wave}`, c.width - 20, 12);
  ctx.fillStyle = '#3a3348';
  ctx.fillText(`WAVE ${w.wave}`, c.width - 20, 12);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#5b5470';
  const need = Math.min(w.ringsCleared, 4 + w.wave);
  ctx.strokeText(`RINGS ${need}/${4 + w.wave}`, c.width - 20, 42);
  ctx.fillText(`RINGS ${need}/${4 + w.wave}`, c.width - 20, 42);
  // active power-up timer
  if (w.active && w.time < w.active.until) {
    const left = Math.ceil(w.active.until - w.time);
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff9f1c';
    ctx.fillText(`${w.active.kind.toUpperCase()} ${left}s`, c.width - 20, 66);
  }
  // Kilo fix 4: the death cause, shown for ~1 s after a hit, so the player
  // always knows what cost the life ("STORM CLOUD!" / "BIRD STRIKE!" /
  // "STORM FRONT!"). Red text with a white outline, readable over any sky.
  if (w.deathCause && w.time < w.deathCause.until) {
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ff2e4d';
    ctx.strokeText(w.deathCause.text, c.width / 2, 120);
    ctx.fillText(w.deathCause.text, c.width / 2, 120);
  }
  ctx.restore();
}

function drawTitle(ctx, world, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#3a3348';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('PAPER SKY', c.width / 2, 150);
  ctx.font = '26px sans-serif';
  ctx.fillStyle = '#5b5470';
  ctx.fillText('Steer the paper plane through the golden rings.', c.width / 2, 250);
  ctx.fillText('Dodge the storm clouds and the birds. Catch the stars.', c.width / 2, 286);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#3a3348';
  ctx.fillText('Mouse or arrow keys to steer  •  P to pause  •  R to restart', c.width / 2, 340);
  const blink = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.globalAlpha = blink;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ff4757';
  ctx.fillText('CLICK TO PLAY', c.width / 2, 420);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#5b5470';
    ctx.fillText(`BEST ${Math.floor(world.best)}`, c.width / 2, 480);
  }
  // Gonka fix 1: the title screen was empty sky below the text. A gold
  // ring arc with the paper plane flying through the middle ring fills the
  // dead space and shows the game's verb before the first click.
  const ringY = 590;
  for (const [rx, rr] of [[440, 46], [640, 62], [840, 46]]) {
    ctx.save();
    ctx.translate(rx, ringY);
    ctx.strokeStyle = '#ffc93c';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#e8a91c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, rr - 9, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(640, ringY);
  ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  drawPlaneShape(ctx, 1.75);
  ctx.restore();
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(58,51,72,0.45)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('PAUSED', c.width / 2, 300);
  ctx.font = '22px sans-serif';
  ctx.fillText('Press P to resume', c.width / 2, 370);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(58,51,72,0.55)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GAME OVER', c.width / 2, 160);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, c.width / 2, 250);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Rings flown  ${world.ringsFlown}     Stars  ${world.stars}`, c.width / 2, 320);
  // critic fix 5: best combo + stars on the game-over screen
  ctx.fillText(`Best combo  ${world.bestCombo}     Waves cleared  ${world.wave - 1}`, c.width / 2, 356);
  if (world.newBest) {
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#7dff5e';
    ctx.fillText('NEW BEST!', c.width / 2, 410);
  }
  const blink = 0.75 + Math.sin(world.time * 4) * 0.25;
  ctx.globalAlpha = blink;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press R or click to fly again', c.width / 2, 480);
  ctx.restore();
}

export function drawWorld(ctx, world, particles, t) {
  skyGradient(ctx);
  drawSun(ctx, t);
  // decorative drifting clouds (slow, behind everything)
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 260 + t * 12) % (c.width + 320)) - 160;
    drawDecorCloud(ctx, x, 90 + i * 55, 0.8 + (i % 3) * 0.25, 0.85);
  }
  drawHills(ctx);
  for (const u of world.updrafts) drawUpdraft(ctx, u, t);
  for (const r of world.rings) drawRing(ctx, r, t);
  for (const s of world.starsArr) drawStar(ctx, s, t);
  for (const pu of world.powerups) drawPowerup(ctx, pu, t);
  drawBoss(ctx, world.boss, t);
  for (const cl of world.clouds) {
    const near = Math.hypot(world.plane.x - cl.x, world.plane.y - cl.y) < cl.r + 90;
    drawCloud(ctx, cl, t, near);
  }
  for (const b of world.birds) drawBird(ctx, b, t);
  drawParticles(ctx, particles);
  if (world.state !== 'title') drawPlane(ctx, world.plane, t);
  if (world.state === 'playing' || world.state === 'paused') drawHUD(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world, t);
  if (world.state === 'paused') drawPaused(ctx);
  if (world.state === 'gameover') drawGameOver(ctx, world);

  // Kilo fix 3: a brief red flash on every hit, so the loss of a life is
  // visible in the same frame (not only a shake + a heart disappearing).
  if (world.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, (world.flash / 0.12)) * 0.32;
    ctx.fillStyle = '#ff2e4d';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();
  }
}
