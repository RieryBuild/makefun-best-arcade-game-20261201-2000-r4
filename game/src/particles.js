// PAPER SKY — particles: trail, ring bursts, star sparkles, cloud puffs,
// gust streaks. Visual only; the game logic never reads this.
export function createParticles() {
  return { list: [] };
}

export function spawnBurst(particles, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 140) * (0.4 + Math.random() * 0.8);
    particles.list.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
      size: 2 + Math.random() * 4, color, gravity: 60,
    });
  }
}

export function spawnTrail(particles, x, y, color) {
  particles.list.push({
    x, y, vx: -30, vy: 0, life: 0.45, maxLife: 0.45,
    size: 3 + Math.random() * 2, color, gravity: 0,
  });
}

// critic fix 2: gust streaks — spawned 0.5 s before the gust force applies,
// so the player sees the wind coming and can react.
export function spawnGustStreaks(particles, x, y, dir) {
  for (let i = 0; i < 14; i += 1) {
    const ox = (Math.random() - 0.5) * 160;
    const oy = (Math.random() - 0.5) * 120;
    particles.list.push({
      x: x + ox, y: y + oy, vx: 0, vy: 0, life: 0.5, maxLife: 0.5,
      size: 14 + Math.random() * 18, color: 'rgba(255,255,255,0.55)',
      gravity: 0, streak: dir,
    });
  }
}

export function stepParticles(particles, dt) {
  for (const pt of particles.list) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += (pt.gravity || 0) * dt;
  }
  particles.list = particles.list.filter((pt) => pt.life > 0);
}

export function drawParticles(ctx, particles) {
  for (const pt of particles.list) {
    const a = Math.max(pt.life / pt.maxLife, 0);
    ctx.globalAlpha = a;
    if (pt.streak) {
      // a short line showing the wind direction
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const dx = pt.streak === 'left' ? -pt.size : pt.streak === 'right' ? pt.size : 0;
      const dy = pt.streak === 'up' ? -pt.size : pt.streak === 'down' ? pt.size : 0;
      ctx.moveTo(pt.x - dx / 2, pt.y - dy / 2);
      ctx.lineTo(pt.x + dx / 2, pt.y + dy / 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
