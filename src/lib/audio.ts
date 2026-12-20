let audioCtx: AudioContext | null = null;
let muted = false;

export function setMuted(val: boolean): void {
  muted = val;
}

export function isMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCue(
  cue: 'bid' | 'sold' | 'unsold' | 'tick' | 'bucket' | 'three' | 'buzzer' | 'champion'
): void {
  if (muted) return;
  switch (cue) {
    case 'bid':
      playTone(540, 0.08, 'triangle', 0.07);
      playTone(720, 0.08, 'triangle', 0.05, 0.04);
      break;
    case 'tick':
      playTone(880, 0.06, 'sine', 0.05);
      break;
    case 'sold':
      playTone(523.25, 0.14, 'triangle', 0.08);
      playTone(659.25, 0.14, 'triangle', 0.08, 0.08);
      playTone(783.99, 0.28, 'triangle', 0.09, 0.16);
      break;
    case 'unsold':
      playTone(280, 0.16, 'sawtooth', 0.04);
      playTone(220, 0.22, 'sawtooth', 0.035, 0.1);
      break;
    case 'bucket':
      playTone(440, 0.09, 'sine', 0.055);
      playTone(587, 0.13, 'sine', 0.055, 0.05);
      break;
    case 'three':
      playTone(523.25, 0.1, 'triangle', 0.07);
      playTone(659.25, 0.1, 'triangle', 0.07, 0.06);
      playTone(880, 0.24, 'triangle', 0.08, 0.12);
      break;
    case 'buzzer':
      playTone(135, 0.48, 'sawtooth', 0.06);
      playTone(139, 0.48, 'square', 0.03);
      break;
    case 'champion':
      playTone(523.25, 0.2, 'triangle', 0.08, 0);
      playTone(659.25, 0.2, 'triangle', 0.08, 0.12);
      playTone(783.99, 0.2, 'triangle', 0.09, 0.24);
      playTone(1046.5, 0.55, 'triangle', 0.1, 0.36);
      break;
  }
}
