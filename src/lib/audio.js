/**
 * One shared AudioContext for every UI sound.
 * Creating a context per tick exhausts the browser limit (~6) and makes all
 * sounds silently stop working after a few seconds.
 */
let context = null;

function getContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!context || context.state === "closed") context = new AudioCtx();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

/** Call from the first user gesture so later timer sounds aren't blocked. */
export function unlockAudio() {
  getContext();
}

export function playTone(freqs, vol = 0.18, spacing = 0.18, type = "sine") {
  const ctx = getContext();
  if (!ctx || !freqs || freqs.length === 0) return;
  try {
    freqs.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = type;
      const start = ctx.currentTime + index * spacing;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  } catch {
    // Audio is a nice-to-have, never a reason to break the timer.
  }
}

export function playTick() {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 900;
    osc.type = "square";
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // ignore
  }
}

export function closeAudio() {
  if (context && context.state !== "closed") context.close().catch(() => {});
  context = null;
}

export const SOUND_PROFILES = [
  { id: "chime", name: "Chime (Harmonic)", focus: [528, 660, 784, 660], break: [392, 330], type: "sine" },
  { id: "bell", name: "Bright Bell", focus: [880, 1108.73, 1318.51], break: [659.25, 523.25], type: "sine" },
  { id: "marimba", name: "Marimba", focus: [440, 554.37, 659.25, 880], break: [554.37, 440], type: "triangle" },
  { id: "digital", name: "Digital Beep", focus: [880, 987.77, 1174.66], break: [880, 659.25], type: "square" },
  { id: "gong", name: "Zen Gong", focus: [220, 277.18, 329.63], break: [220, 164.81], type: "sine" },
  { id: "mute", name: "Mute", focus: [], break: [], type: "sine" },
];

export function getSoundProfile(id = "chime") {
  return SOUND_PROFILES.find((p) => p.id === id) || SOUND_PROFILES[0];
}

export function playAlertSound(soundId = "chime", isBreak = false) {
  const profile = getSoundProfile(soundId);
  if (!profile || profile.id === "mute") return;
  const freqs = isBreak ? profile.break : profile.focus;
  playTone(freqs, 0.18, 0.14, profile.type);
}

export function previewAlertSound(soundId = "chime") {
  unlockAudio();
  playAlertSound(soundId, false);
}

export const playFocusEnd = (soundId = "chime") => playAlertSound(soundId, false);
export const playBreakEnd = (soundId = "chime") => playAlertSound(soundId, true);
export const playStart = () => playTone([440, 550], 0.1, 0.1);
export const playPause = () => playTone([330, 260], 0.08, 0.1);
