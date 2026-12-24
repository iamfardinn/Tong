// Soft notification sounds, made with the Web Audio API (no sound files to download).
// Designed to be calm enough that nobody wants to mute them: low volume, soft attack,
// gentle decay, notes from a pentatonic scale and a faint echo for warmth.

export type Tone = "cup" | "rain" | "flute";
export const TONES: { id: Tone; bn: string; en: string; icon: string }[] = [
  { id: "cup", bn: "চায়ের কাপ", en: "Tea cup", icon: "☕" },
  { id: "rain", bn: "বৃষ্টির ফোঁটা", en: "Raindrop", icon: "🌧️" },
  { id: "flute", bn: "বাঁশি", en: "Flute", icon: "🎶" },
];

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
/** Browsers only allow sound after the person has touched the page once. */
export function unlockAudio() {
  const go = () => { audio(); window.removeEventListener("pointerdown", go); window.removeEventListener("keydown", go); };
  window.addEventListener("pointerdown", go);
  window.addEventListener("keydown", go);
}

/** One soft note: a sine (plus a quiet overtone) that swells in and fades out. */
function note(c: AudioContext, out: AudioNode, at: number, freq: number, len: number, gain: number, opts: { type?: OscillatorType; drop?: number; overtone?: number } = {}) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  g.connect(out);
  const o = c.createOscillator();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, at);
  if (opts.drop) o.frequency.exponentialRampToValueAtTime(freq * opts.drop, at + Math.min(len, 0.12));
  o.connect(g);
  o.start(at);
  o.stop(at + len + 0.05);
  if (opts.overtone) {
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0, at);
    g2.gain.linearRampToValueAtTime(gain * opts.overtone, at + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, at + len * 0.45);
    g2.connect(out);
    const o2 = c.createOscillator();
    o2.frequency.setValueAtTime(freq * 2.76, at); // a glassy, bell-like partial
    o2.connect(g2);
    o2.start(at);
    o2.stop(at + len);
  }
}

/** Play a tone. volume 0–1 (the app's own scale; kept gentle on purpose). */
export function play(tone: Tone, volume = 0.6) {
  const c = audio();
  if (!c || volume <= 0) return;
  const now = c.currentTime + 0.02;
  // master volume, then a faint echo for warmth
  const master = c.createGain();
  master.gain.value = 0.45 * Math.min(1, volume);
  const delay = c.createDelay();
  delay.delayTime.value = 0.17;
  const fb = c.createGain();
  fb.gain.value = 0.22;
  const wet = c.createGain();
  wet.gain.value = 0.18;
  master.connect(c.destination);
  master.connect(delay);
  delay.connect(fb);
  fb.connect(delay);
  delay.connect(wet);
  wet.connect(c.destination);
  if (tone === "cup") {
    // a spoon touching a glass of cha, twice
    note(c, master, now, 1318.5, 0.9, 0.5, { overtone: 0.18 });       // E6
    note(c, master, now + 0.13, 1760, 1.1, 0.35, { overtone: 0.12 });  // A6
  } else if (tone === "rain") {
    // two soft drops on a tin roof
    note(c, master, now, 1046.5, 0.32, 0.55, { drop: 0.6 });
    note(c, master, now + 0.16, 784, 0.38, 0.42, { drop: 0.6 });
  } else {
    // two breathy flute notes, rising (G5 → C6)
    note(c, master, now, 784, 0.45, 0.4, { type: "triangle" });
    note(c, master, now + 0.18, 1046.5, 0.7, 0.38, { type: "triangle" });
  }
  setTimeout(() => { master.disconnect(); delay.disconnect(); fb.disconnect(); wet.disconnect(); }, 2500);
  // for automated tests only: counts sounds played
  (window as unknown as { __tongSounds?: number }).__tongSounds = ((window as unknown as { __tongSounds?: number }).__tongSounds ?? 0) + 1;
}

export interface SoundPrefs { on: boolean; tone: Tone; volume: number; quiet: boolean }
export const DEFAULT_SOUND: SoundPrefs = { on: true, tone: "cup", volume: 0.6, quiet: true };
/** Quiet hours: 12 am – 7 am, no sounds. */
export const isQuietHour = (d = new Date()) => d.getHours() < 7;
