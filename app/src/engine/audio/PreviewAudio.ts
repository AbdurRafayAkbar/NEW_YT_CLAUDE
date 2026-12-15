/**
 * Realtime audio playback for the preview. Drives the same procedural sounds
 * that the exporter renders offline, so what you hear while scrubbing matches
 * the exported MP4.
 *
 * The controller is pull-based: the preview's rAF loop calls `frame(t, playing)`
 * every tick. Cues whose time falls in the interval since the last frame are
 * triggered. Seeking backward resets the cursor so replays fire again, and the
 * looping ambient bed starts/stops with the play state.
 */

import { renderSound, renderAmbientBed, type AudioCue } from "./sounds";

export type AmbientMusic = "none" | "ambient";

export interface PreviewAudio {
  /** Install the cue list + music settings for the current project. */
  setCues(cues: AudioCue[], music: AmbientMusic, musicGain: number): void;
  /** Called once per rAF frame with the current time and play state. */
  frame(timeSec: number, playing: boolean): void;
  /** Resume the underlying AudioContext (call from a user gesture). */
  resume(): void;
  dispose(): void;
}

export function createPreviewAudio(): PreviewAudio {
  // Lazily created so no AudioContext exists until the user plays.
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let cues: AudioCue[] = [];
  let music: AmbientMusic = "none";
  let musicGain = 0.25;

  let lastTime = 0;
  let wasPlaying = false;
  let ambientSource: AudioBufferSourceNode | null = null;
  let ambientGainNode: GainNode | null = null;

  function ensureCtx(): AudioContext | null {
    if (ctx) return ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    return ctx;
  }

  function playCue(cue: AudioCue): void {
    if (!ctx || !master) return;
    const buf = renderSound(ctx, cue.sound);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = cue.gain;
    src.connect(g).connect(master);
    src.start();
  }

  function startAmbient(): void {
    if (!ctx || !master || music === "none" || ambientSource) return;
    const buf = renderAmbientBed(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = musicGain;
    src.connect(g).connect(master);
    src.start();
    ambientSource = src;
    ambientGainNode = g;
  }

  function stopAmbient(): void {
    if (ambientSource) {
      try {
        ambientSource.stop();
      } catch {
        // already stopped
      }
      ambientSource.disconnect();
      ambientSource = null;
    }
    if (ambientGainNode) {
      ambientGainNode.disconnect();
      ambientGainNode = null;
    }
  }

  return {
    setCues(nextCues, nextMusic, nextMusicGain) {
      cues = nextCues;
      music = nextMusic;
      musicGain = nextMusicGain;
      if (ambientGainNode) ambientGainNode.gain.value = musicGain;
    },

    resume() {
      const c = ensureCtx();
      if (c && c.state === "suspended") void c.resume();
    },

    frame(timeSec, playing) {
      // Play edge: ensure context, (re)start ambient, reset the cue cursor so
      // nothing from before the current position fires retroactively.
      if (playing && !wasPlaying) {
        this.resume();
        lastTime = timeSec;
        startAmbient();
      }
      // Pause edge: silence the music bed.
      if (!playing && wasPlaying) {
        stopAmbient();
      }
      wasPlaying = playing;

      if (!playing) {
        lastTime = timeSec;
        return;
      }

      // Backward seek while playing: reset cursor, don't replay the gap.
      if (timeSec < lastTime) {
        lastTime = timeSec;
        return;
      }

      if (ctx) {
        for (const cue of cues) {
          if (cue.t > lastTime && cue.t <= timeSec) playCue(cue);
        }
      }
      lastTime = timeSec;
    },

    dispose() {
      stopAmbient();
      if (ctx) {
        void ctx.close();
        ctx = null;
        master = null;
      }
    },
  };
}
