// Tiny procedural WebAudio sounds: soft glass steps, a star chime, a tide
// wash when the gates swap, and a finish arpeggio. No audio files, no network.

let audioContext = null;
let soundEnabled = true;

export function setSoundEnabled(enabled) {
  soundEnabled = enabled;
}

export function isSoundEnabled() {
  return soundEnabled;
}

function ensureContext() {
  if (!soundEnabled) return null;
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(frequency, seconds, type, volume, delay) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + (delay || 0);
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

export function playStep() {
  tone(320 + Math.random() * 90, 0.07, "sine", 0.035, 0);
}

export function playBump() {
  tone(120, 0.1, "triangle", 0.06, 0);
}

export function playStarChime() {
  tone(880, 0.16, "sine", 0.09, 0);
  tone(1318, 0.22, "sine", 0.08, 0.09);
}

export function playTideWash() {
  tone(196, 0.5, "sine", 0.05, 0);
  tone(294, 0.5, "sine", 0.04, 0.12);
}

export function playHintPing() {
  tone(659, 0.18, "triangle", 0.07, 0);
  tone(987, 0.24, "triangle", 0.06, 0.1);
}

export function playFinishFanfare() {
  [523, 659, 784, 1046].forEach((note, index) => {
    tone(note, 0.34, "triangle", 0.1, index * 0.13);
  });
}
