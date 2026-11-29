// EMBER CLASH — sound, all synthesized with WebAudio. No audio files: every
// effect is an oscillator or filtered noise burst, and the music is a quiet
// pentatonic loop that starts on the first player interaction.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  // A minor-pentatonic bass line and a sparse lead, one bar each, looped.
  const BASS = [110, 0, 110, 130.81, 0, 98, 0, 146.83, 110, 0, 130.81, 0, 164.81, 146.83, 130.81, 98];
  const LEAD = [440, 0, 523.25, 0, 659.25, 0, 587.33, 523.25, 0, 0, 587.33, 0, 659.25, 783.99, 659.25, 523.25];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.12;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  function noise(dur, vol, freq, slideTo) {
    if (!ctx || muted) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + dur);
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    src.stop(ctx.currentTime + dur + 0.02);
  }

  function startMusic() {
    if (!ctx || musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const bass = BASS[step % BASS.length];
      const lead = LEAD[step % LEAD.length];
      if (bass) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = bass;
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
        osc.connect(gain);
        gain.connect(musicGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.24);
      }
      if (lead && step % 2 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = lead;
        gain.gain.setValueAtTime(0.35, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(musicGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.32);
      }
      step += 1;
    }, 150);
  }

  return {
    /** Unlock audio on a user gesture and start the music loop. */
    unlock() {
      if (ensure()) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        startMusic();
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    jab() { noise(0.08, 0.5, 900, 300); tone(180, 0.08, 'square', 0.18, 90); },
    heavy() { noise(0.14, 0.7, 500, 120); tone(120, 0.16, 'sine', 0.5, 45); },
    special() { noise(0.3, 0.6, 400, 2400); tone(220, 0.3, 'sawtooth', 0.22, 880); },
    block() { tone(1400, 0.07, 'square', 0.16, 900); noise(0.05, 0.25, 3000, 2000); },
    whiff() { noise(0.09, 0.22, 1200, 400); },
    jump() { tone(300, 0.12, 'sine', 0.14, 620); },
    land() { noise(0.06, 0.3, 300, 120); },
    bell() { tone(880, 0.5, 'sine', 0.3); tone(1320, 0.4, 'sine', 0.16); },
    ko() { noise(0.5, 0.9, 200, 60); tone(70, 0.5, 'sine', 0.6, 30); },
    round() { tone(660, 0.12, 'square', 0.2); tone(990, 0.18, 'square', 0.2); },
  };
}
