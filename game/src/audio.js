// Synthesised sound: engine hum, ring chime, scrape and crash. No assets.
export function createAudio(muteButton) {
  let ctx = null, engine = null, muted = false;
  const ensure = () => {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth'; osc.frequency.value = 62;
      filter.type = 'lowpass'; filter.frequency.value = 320;
      gain.gain.value = 0;
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      engine = { osc, gain, filter };
    } catch (e) { ctx = null; }
    return ctx;
  };
  const beep = (freq, dur, type = 'sine', vol = 0.12, slide = 0) => {
    if (muted || !ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  };
  muteButton.onclick = () => {
    muted = !muted;
    muteButton.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
    if (engine) engine.gain.gain.value = 0;
  };
  return {
    start() { ensure(); beep(440, 0.28, 'triangle', 0.14, 440); },
    ring(streak) { beep(760 + streak * 60, 0.22, 'triangle', 0.13, 380); },
    miss() { beep(240, 0.18, 'sine', 0.07, -70); },
    scrape() { beep(160, 0.3, 'square', 0.1, -60); },
    crash() { beep(200, 0.8, 'sawtooth', 0.16, -170); if (engine) engine.gain.gain.value = 0; },
    setEngine(speed, boost, flying) {
      if (!engine || muted) return;
      engine.osc.frequency.value = 52 + speed * 0.16 + (boost ? 22 : 0);
      engine.filter.frequency.value = 260 + speed * 1.5;
      engine.gain.gain.value = flying ? 0.028 : 0;
    },
  };
}
