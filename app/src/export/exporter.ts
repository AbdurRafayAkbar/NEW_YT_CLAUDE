import { Application } from "pixi.js";
import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import type { IEngine } from "../engine/IEngine";
import { OUTPUT } from "../schema/quiz";

export interface ExportProgress {
  frame: number;
  total: number;
}

export type MakeEngine<P> = (
  app: Application,
  project: P,
) => Promise<IEngine<P>> | IEngine<P>;

/** WebCodecs feature check — export needs VideoEncoder + VideoFrame. */
export function exportSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "VideoEncoder" in window &&
    "VideoFrame" in window
  );
}

/**
 * Deterministic export: build a fresh offscreen engine, step the timeline at a
 * fixed 30 fps, grab each rendered frame, and H.264-encode straight into an MP4.
 *
 * Determinism holds because the engine's state at time t is a pure function of t
 * (see IEngine). The same seek(t) that drives the preview drives the export, so
 * preview == export frame-for-frame.
 *
 * Returns the finished MP4 as a Blob. No frames touch disk; no external service.
 */
export async function exportMp4<P>(
  project: P,
  makeEngine: MakeEngine<P>,
  onProgress?: (p: ExportProgress) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  if (!exportSupported()) {
    throw new Error("WebCodecs VideoEncoder is unavailable in this browser.");
  }

  const { width, height, fps } = OUTPUT;

  const app = new Application();
  await app.init({
    width,
    height,
    background: "#000000",
    antialias: true,
    autoStart: false,
    preference: "webgl",
  });

  const engine = await makeEngine(app, project);
  const duration = engine.durationSec();
  const total = Math.max(1, Math.round(duration * fps));

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: "avc",
      width,
      height,
      frameRate: fps,
    },
    fastStart: "in-memory",
  });

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      throw e;
    },
  });

  encoder.configure({
    codec: "avc1.640028", // H.264 High @ L4.0
    width,
    height,
    bitrate: 6_000_000,
    framerate: fps,
    // yuv420p output; most desktop encoders default to this for avc1.
  });

  const canvas = app.canvas as HTMLCanvasElement;
  const frameDurUs = 1_000_000 / fps;

  try {
    for (let i = 0; i < total; i++) {
      if (signal?.aborted) throw new DOMException("Export aborted", "AbortError");

      const t = i / fps;
      engine.seek(t);
      app.renderer.render(app.stage);

      const frame = new VideoFrame(canvas, {
        timestamp: Math.round(i * frameDurUs),
        duration: Math.round(frameDurUs),
      });
      // Keyframe every second keeps the file seekable and small enough.
      encoder.encode(frame, { keyFrame: i % fps === 0 });
      frame.close();

      onProgress?.({ frame: i + 1, total });

      // Backpressure: never let the encode queue run away.
      if (encoder.encodeQueueSize > fps * 2) {
        await new Promise<void>((res) => {
          const check = () => {
            if (encoder.encodeQueueSize <= fps) res();
            else setTimeout(check, 4);
          };
          check();
        });
      }
    }

    await encoder.flush();
    muxer.finalize();

    const { buffer } = muxer.target as ArrayBufferTarget;
    return new Blob([buffer], { type: "video/mp4" });
  } finally {
    encoder.close();
    engine.dispose();
    app.destroy(true);
  }
}
