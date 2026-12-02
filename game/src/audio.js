// All sound is synthesised with WebAudio — no audio files. Each effect is a
// short oscillator blip; a soft pentatonic pluck plays on harvest.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    dig() { tone(140, 0.12, 'triangle', 0.14, 70); },
    plant() { tone(520, 0.1, 'sine', 0.1, 760); },
    water() { tone(900, 0.25, 'sine', 0.07, 420); },
    harvest() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.12), i * 70)); },
    coin() { tone(1180, 0.09, 'square', 0.06, 1560); tone(1560, 0.14, 'square', 0.05); },
    weed() { tone(300, 0.1, 'sawtooth', 0.06, 180); },
    pest() { tone(220, 0.2, 'sawtooth', 0.07, 110); },
    error() { tone(160, 0.15, 'square', 0.06, 120); },
    goal() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.11), i * 90)); },
    rain() { tone(500, 0.4, 'sine', 0.03, 300); },
  };
}
