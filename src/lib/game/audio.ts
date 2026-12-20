let ctx: AudioContext | null = null;
let muted = false;
let lastTick = -1;
const listeners = new Set<() => void>();

function readStoredMute(): boolean {
  try {
    return localStorage.getItem("chanton-sound") === "off";
  } catch {
    return false;
  }
}

muted = readStoredMute();

export function isMuted(): boolean {
  return muted;
}

export function subscribeMute(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem("chanton-sound", next ? "off" : "on");
  } catch {
    // Ignore blocked storage.
  }
  for (const fn of listeners) fn();
}

export function toggleMuted(): void {
  setMuted(!muted);
}

/** Call inside the first pointer/key gesture so iOS actually makes sound. */
export function unlockAudio(): void {
  const AudioCtx = window.AudioContext;
  if (!AudioCtx) return;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === "suspended") void ctx.resume();
}

export function resetTicks(): void {
  lastTick = -1;
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0): void {
  if (!ctx || muted || ctx.state !== "running") return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export function sfxGo(): void {
  tone(392, 0.08, "square", 0.04, 0);
  tone(523, 0.1, "square", 0.04, 0.09);
}

export function sfxStop(): void {
  tone(196, 0.12, "sawtooth", 0.05, 0);
  tone(110, 0.22, "square", 0.05, 0.1);
}

export function sfxWin(): void {
  tone(523, 0.1, "triangle", 0.05, 0);
  tone(659, 0.1, "triangle", 0.05, 0.1);
  tone(784, 0.18, "triangle", 0.05, 0.2);
}

export function maybeTick(remainingMs: number): void {
  const sec = Math.ceil(remainingMs / 1000);
  if (sec === lastTick) return;
  lastTick = sec;
  if (sec > 0 && sec <= 5) tone(720, 0.06, "square", 0.04);
}
