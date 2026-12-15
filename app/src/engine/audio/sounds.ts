/**
 * Procedural sound effects + an ambient music bed, synthesized from pure math.
 *
 * No asset files are loaded, so audio costs ~$0 and is fully deterministic: the
 * same sample values are produced every run, in the browser (realtime
 * AudioContext for preview) and offline (OfflineAudioContext for export). That
 * keeps preview and export audibly identical, matching the determinism rule that
 * already governs the visual engines.
 */

/** One-shot effect names, plus the looping ambient bed. */
export type SoundName = "tick" | "pop" | "swoosh" | "ding" | "fanfare";

/** Which looping music bed plays under the timeline. */
export type AmbientMusic = "none" | "ambient";

/** A scheduled sound: play `sound` at absolute time `t` (seconds), scaled by `gain`. */
export interface AudioCue {
  t: number;
  sound: SoundName;
  gain: number;
}

const TAU = Math.PI * 2;

/** Deterministic value-noise in [-1, 1] from an integer sample index. */
function noise(i: number): number {
  // Integer hash (xorshift-ish); no Math.random, so identical every run.
  let x = (i * 374761393 + 668265263) | 0;
  x = (x ^ (x >>> 13)) | 0;
  x = (x * 1274126177) | 0;
  x = (x ^ (x >>> 16)) | 0;
  return (x / 0x7fffffff);
}

/** Smooth exponential decay envelope. */
function expEnv(tt: number, dur: number, k = 6): number {
  if (tt < 0 || tt > dur) return 0;
  return Math.exp((-k * tt) / dur);
}

/** Short attack + exponential decay. */
function pluck(tt: number, dur: number, attack = 0.004): number {
  if (tt < 0 || tt > dur) return 0;
  const a = tt < attack ? tt / attack : 1;
  return a * expEnv(tt - attack, dur - attack, 7);
}

function renderTick(data: Float32Array, sr: number): void {
  // Soft high click: 1200 Hz sine, very fast decay.
  for (let i = 0; i < data.length; i++) {
    const t = i / sr;
    data[i] = Math.sin(TAU * 1200 * t) * expEnv(t, data.length / sr, 24) * 0.6;
  }
}

function renderPop(data: Float32Array, sr: number): void {
  // Rising sine sweep 420 -> 900 Hz, bubble-like.
  const dur = data.length / sr;
  for (let i = 0; i < data.length; i++) {
    const t = i / sr;
    const freq = 420 + 480 * (t / dur);
    data[i] = Math.sin(TAU * freq * t) * pluck(t, dur) * 0.7;
  }
}

function renderSwoosh(data: Float32Array, sr: number): void {
  // Filtered-ish noise with a triangular envelope (whoosh).
  const dur = data.length / sr;
  let lp = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sr;
    const env = Math.sin(Math.PI * (t / dur)); // 0 -> 1 -> 0
    lp += (noise(i) - lp) * 0.08; // crude low-pass on the noise
    data[i] = lp * env * 0.5;
  }
}

function renderDing(data: Float32Array, sr: number): void {
  // Two partials (880 + 1320 Hz) ring out — "answer complete".
  const dur = data.length / sr;
  for (let i = 0; i < data.length; i++) {
    const t = i / sr;
    const s =
      Math.sin(TAU * 880 * t) * 0.6 + Math.sin(TAU * 1320 * t) * 0.3;
    data[i] = s * pluck(t, dur, 0.002) * 0.6;
  }
}

function renderFanfare(data: Float32Array, sr: number): void {
  // Three-note arpeggio C5-E5-G5, each plucked — outro sting.
  const notes = [523.25, 659.25, 783.99];
  const step = data.length / sr / notes.length;
  for (let i = 0; i < data.length; i++) {
    const t = i / sr;
    const n = Math.min(notes.length - 1, Math.floor(t / step));
    const local = t - n * step;
    const f = notes[n];
    const s = Math.sin(TAU * f * local) + Math.sin(TAU * f * 2 * local) * 0.3;
    data[i] = s * pluck(local, step * 1.6) * 0.5;
  }
}

const DURATIONS: Record<SoundName, number> = {
  tick: 0.05,
  pop: 0.14,
  swoosh: 0.26,
  ding: 0.45,
  fanfare: 0.9,
};

const RENDERERS: Record<SoundName, (d: Float32Array, sr: number) => void> = {
  tick: renderTick,
  pop: renderPop,
  swoosh: renderSwoosh,
  ding: renderDing,
  fanfare: renderFanfare,
};

/**
 * Build (and cache) a mono AudioBuffer for one effect on the given context.
 * Works with any BaseAudioContext, so the same code renders realtime and offline.
 */
export function renderSound(ctx: BaseAudioContext, name: SoundName): AudioBuffer {
  const cache = cacheFor(ctx);
  const hit = cache.get(name);
  if (hit) return hit;

  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.round(DURATIONS[name] * sr));
  const buf = ctx.createBuffer(1, len, sr);
  RENDERERS[name](buf.getChannelData(0), sr);
  cache.set(name, buf);
  return buf;
}

/**
 * Render a seamless, loopable ambient pad. A low drone (two detuned sines) with
 * a slow amplitude LFO and a soft fifth above it. Length is chosen so the LFO
 * completes whole cycles, so `source.loop` has no click.
 */
export function renderAmbientBed(ctx: BaseAudioContext): AudioBuffer {
  const cache = cacheFor(ctx);
  const hit = cache.get("__ambient" as SoundName);
  if (hit) return hit;

  const sr = ctx.sampleRate;
  const loopSec = 8; // 2 full LFO cycles at 0.25 Hz
  const len = Math.round(loopSec * sr);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const base = 110; // A2 drone
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const lfo = 0.5 + 0.5 * Math.sin(TAU * 0.25 * t); // 0.25 Hz swell
    const drone =
      Math.sin(TAU * base * t) * 0.5 +
      Math.sin(TAU * (base * 1.003) * t) * 0.5 + // slight detune, chorus
      Math.sin(TAU * base * 1.5 * t) * 0.25; // fifth above
    d[i] = drone * lfo * 0.5;
  }
  cache.set("__ambient" as SoundName, buf);
  return buf;
}

export interface MixOptions {
  cues: AudioCue[];
  music: AmbientMusic;
  musicGain: number;
  durationSec: number;
  sampleRate?: number;
}

/**
 * Render the full audio mix (all cues + optional ambient bed) to a single mono
 * AudioBuffer via an OfflineAudioContext. The cue buffers and ambient bed are
 * the same ones the preview plays, positioned at the same times, so the
 * exported audio matches what was heard while scrubbing.
 */
export async function renderOfflineMix(opts: MixOptions): Promise<AudioBuffer> {
  const sr = opts.sampleRate ?? 48000;
  const len = Math.max(1, Math.ceil(opts.durationSec * sr));
  const ctx = new OfflineAudioContext(1, len, sr);
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);

  for (const cue of opts.cues) {
    if (cue.t >= opts.durationSec) continue;
    const src = ctx.createBufferSource();
    src.buffer = renderSound(ctx, cue.sound);
    const g = ctx.createGain();
    g.gain.value = cue.gain;
    src.connect(g).connect(master);
    src.start(cue.t);
  }

  if (opts.music !== "none") {
    const src = ctx.createBufferSource();
    src.buffer = renderAmbientBed(ctx);
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = opts.musicGain;
    src.connect(g).connect(master);
    src.start(0);
    src.stop(opts.durationSec);
  }

  return ctx.startRendering();
}

// Per-context buffer cache (contexts differ in sample rate).
const CACHES = new WeakMap<BaseAudioContext, Map<SoundName, AudioBuffer>>();
function cacheFor(ctx: BaseAudioContext): Map<SoundName, AudioBuffer> {
  let m = CACHES.get(ctx);
  if (!m) {
    m = new Map();
    CACHES.set(ctx, m);
  }
  return m;
}
