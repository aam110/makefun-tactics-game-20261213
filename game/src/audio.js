// Lanternfall Tactics sound: tiny WebAudio bells, flares and thunder. No audio files.
let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (err) {
    // Sound is garnish; a silent browser still plays the whole game.
  }
}

export const sfx = {
  select: () => tone(660, 0.08, "sine", 0.05),
  move: () => tone(330, 0.12, "triangle", 0.05, 440),
  hit: () => { tone(180, 0.18, "square", 0.06, 90); tone(880, 0.1, "sine", 0.04); },
  miss: () => tone(520, 0.16, "sine", 0.04, 240),
  heal: () => { tone(523, 0.14, "sine", 0.05); setTimeout(() => tone(784, 0.18, "sine", 0.05), 90); },
  thunder: () => tone(70, 0.5, "sawtooth", 0.05, 45),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "sine", 0.06), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.06), i * 160)),
};
