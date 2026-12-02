// Synthesised sound: every effect is built from oscillators and filtered noise at
// run time, so the game ships no audio files. The context starts on the first
// gesture, and the tune only starts once the player begins.
export function makeSound() {
  let ac = null;
  let quiet = false;
  let tuneId = null;

  function context() {
    if (ac) return ac;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      ac = new Ctor();
    } catch {
      return null;
    }
    return ac;
  }

  function note(freq, len, wave, vol, delay = 0, glideTo = 0) {
    if (quiet) return;
    const ctx = context();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo > 0) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + len);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + len + 0.05);
  }

  function patter(len, vol, cutoff, delay = 0) {
    if (quiet) return;
    const ctx = context();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const count = Math.max(1, Math.floor(ctx.sampleRate * len));
    const buf = ctx.createBuffer(1, count, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < count; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / count);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  /** A soft pluck when a seed goes in. */
  function planted() {
    note(392, 0.12, 'triangle', 0.15, 0, 587);
    note(587, 0.1, 'sine', 0.09, 0.05);
  }

  /** A splashy patter when the can tips. */
  function watered() {
    patter(0.3, 0.2, 1200);
    note(262, 0.18, 'sine', 0.07, 0.02, 165);
  }

  /** A bright chime when a crop is picked. */
  function harvested() {
    note(659, 0.14, 'triangle', 0.17);
    note(988, 0.2, 'triangle', 0.15, 0.09);
  }

  /** A tiny buzz when a pest is chased away. */
  function shooed() {
    note(185, 0.1, 'square', 0.06, 0, 370);
  }

  /** A sad low note when a crop wilts. */
  function wilted() {
    note(165, 0.35, 'sine', 0.11, 0, 110);
  }

  /** A coin clink when seeds or compost are bought. */
  function bought() {
    note(1046, 0.08, 'square', 0.05);
    note(1318, 0.12, 'square', 0.05, 0.07);
  }

  /** A warm thump when compost lands. */
  function fed() {
    note(220, 0.14, 'triangle', 0.13, 0, 330);
    patter(0.12, 0.08, 700, 0.03);
  }

  /** The day-end jingle: a short rising phrase. */
  function slept() {
    [392, 494, 587, 784].forEach((f, i) => note(f, 0.16, 'triangle', 0.12, i * 0.09));
  }

  /** The harvest-festival fanfare on victory. */
  function fanfare() {
    [392, 494, 587, 784, 587, 784, 988].forEach((f, i) => note(f, 0.22, 'triangle', 0.14, i * 0.12));
  }

  /** A gentle music-box loop over the garden (D major pentatonic), started on first play. */
  function startTune() {
    if (tuneId !== null || quiet) return;
    const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
    let step = 0;
    tuneId = window.setInterval(() => {
      if (quiet) return;
      const pick = scale[(step * 5 + 2) % scale.length];
      note(pick, 0.5, 'sine', 0.04);
      if (step % 4 === 3) note(pick / 2, 0.7, 'sine', 0.025);
      step += 1;
    }, 640);
  }

  function setQuiet(value) {
    quiet = value;
    if (quiet && tuneId !== null) {
      window.clearInterval(tuneId);
      tuneId = null;
    }
  }

  function wake() {
    context();
  }

  return {
    planted, watered, harvested, shooed, wilted, bought, fed, slept, fanfare,
    startTune, setQuiet, wake,
    get quiet() {
      return quiet;
    },
  };
}
