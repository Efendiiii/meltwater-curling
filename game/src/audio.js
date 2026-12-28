// Small synthesized rink sounds: stone rumble, granite clack, brush swish.
let ctx = null;
let rumble = null;

export function wakeAudio() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { ctx = null; }
}

function noiseBuffer() {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function stoneClack(strength = 0.5) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.setValueAtTime(1900 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
  gain.gain.setValueAtTime(0.16 * strength + 0.02, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.16);
}

export function setRumble(level) {
  if (!ctx) return;
  if (level <= 0.01) {
    if (rumble) { rumble.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15); const r = rumble; setTimeout(() => r.src.stop(), 220); rumble = null; }
    return;
  }
  if (!rumble) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination); src.start();
    rumble = { src, gain };
  }
  rumble.gain.gain.linearRampToValueAtTime(Math.min(0.11, level * 0.11), ctx.currentTime + 0.08);
}

export function crowdCheer() {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (let i = 0; i < 5; i++) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + i * 130, t + i * 0.07);
    gain.gain.setValueAtTime(0.0001, t + i * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.05, t + i * 0.07 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.55);
  }
}
