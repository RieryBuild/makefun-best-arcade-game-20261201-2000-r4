// PAPER SKY — synthesized sounds (WebAudio, no audio files). Created lazily
// on the first user gesture, so the game never needs a network request and
// never autoplays before the player interacts.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    ring() { tone(880, 0.18, 'sine', 0.14); tone(1320, 0.22, 'sine', 0.08); },
    star() { tone(1568, 0.12, 'triangle', 0.1); },
    miss() { tone(220, 0.2, 'sawtooth', 0.06, 160); },
    thunder() { tone(70, 0.5, 'sawtooth', 0.16, 40); },
    closecall() { tone(2000, 0.06, 'square', 0.05); },
    powerup() { tone(523, 0.12, 'sine', 0.12); tone(784, 0.16, 'sine', 0.12); },
    waveclear() { tone(523, 0.14, 'sine', 0.12); tone(659, 0.14, 'sine', 0.12); tone(784, 0.24, 'sine', 0.12); },
    boss() { tone(110, 0.6, 'sawtooth', 0.12, 55); },
    gameover() { tone(392, 0.3, 'sine', 0.12); tone(311, 0.3, 'sine', 0.12); tone(233, 0.5, 'sine', 0.12); },
  };
}
