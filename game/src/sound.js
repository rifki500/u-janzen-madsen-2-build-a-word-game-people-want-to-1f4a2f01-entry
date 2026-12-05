// Tiny synthesized sounds: no audio files, everything is an oscillator.
// A short blip for a tap, a two-note chime when a thread spells a word, a
// low buzz when a thread breaks, and a little fanfare for a solved round.
let audio = null;

function ctx() {
  if (!audio) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio = null;
    }
  }
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  return audio;
}

function tone(freq, startIn, dur, type = 'sine', vol = 0.08) {
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + startIn;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sounds = {
  enabled: true,
  tap() {
    if (this.enabled) tone(520, 0, 0.07, 'triangle', 0.05);
  },
  back() {
    if (this.enabled) tone(300, 0, 0.06, 'triangle', 0.04);
  },
  word() {
    if (!this.enabled) return;
    tone(660, 0, 0.12, 'sine', 0.07);
    tone(880, 0.09, 0.18, 'sine', 0.07);
  },
  broken() {
    if (this.enabled) tone(140, 0, 0.16, 'sawtooth', 0.04);
  },
  solve() {
    if (!this.enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 'sine', 0.07));
  },
  timeout() {
    if (!this.enabled) return;
    tone(330, 0, 0.2, 'sine', 0.06);
    tone(220, 0.18, 0.3, 'sine', 0.06);
  },
  click() {
    if (this.enabled) tone(440, 0, 0.05, 'triangle', 0.04);
  },
};
