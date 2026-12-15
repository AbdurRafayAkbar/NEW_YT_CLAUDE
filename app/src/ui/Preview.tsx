import { useEffect, useRef, useState } from "react";
import { Application } from "pixi.js";
import type { IEngine } from "../engine/IEngine";
import { createEngine } from "../engine/factory";
import { OUTPUT } from "../schema/quiz";
import type { AnyProject } from "../schema/project";
import { createPreviewAudio, type PreviewAudio } from "../engine/audio/PreviewAudio";
import { useStudio } from "../store";

/**
 * Mounts a Pixi Application at full 720x1280, displayed scaled down.
 * A requestAnimationFrame loop advances time while playing and drives
 * engine.seek(t) deterministically.
 *
 * The Pixi Application is created once for the component's lifetime. Only the
 * engine is rebuilt when the project changes, so editing a field does not
 * destroy and recreate the WebGL context (which previously caused a permanent
 * black screen after a few edits).
 */
export function Preview() {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const engineRef = useRef<IEngine<AnyProject> | null>(null);
  const appReady = useRef<Promise<Application> | null>(null);
  const audioRef = useRef<PreviewAudio | null>(null);
  const project = useStudio((s) => s.project);
  const [error, setError] = useState<string | null>(null);

  // Create the Pixi Application exactly once.
  useEffect(() => {
    let disposed = false;
    const app = new Application();
    appRef.current = app;
    appReady.current = (async () => {
      await app.init({
        width: OUTPUT.width,
        height: OUTPUT.height,
        background: "#000000",
        antialias: true,
        autoStart: false,
      });
      if (!disposed) {
        const canvas = app.canvas as HTMLCanvasElement;
        canvas.style.width = "360px";
        canvas.style.height = "640px";
        canvas.style.borderRadius = "12px";
        hostRef.current?.appendChild(canvas);
      }
      return app;
    })();

    return () => {
      disposed = true;
      engineRef.current?.dispose();
      engineRef.current = null;
      appRef.current?.destroy(true);
      appRef.current = null;
      appReady.current = null;
    };
  }, []);

  // Create the realtime audio controller exactly once.
  useEffect(() => {
    audioRef.current = createPreviewAudio();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  // Build / rebuild the engine whenever the project changes.
  useEffect(() => {
    let disposed = false;
    const ready = appReady.current;
    if (!ready) return;

    (async () => {
      try {
        const app = await ready;
        if (disposed) return;
        // Replace any previous engine.
        engineRef.current?.dispose();
        engineRef.current = null;
        const engine = await createEngine(app, project);
        if (disposed) {
          engine.dispose();
          return;
        }
        engineRef.current = engine;
        engine.seek(useStudio.getState().time);
        app.renderer.render(app.stage);

        // Install audio cues for the new project.
        const cues = engine.audioCues?.() ?? [];
        if (project.template === "quiz") {
          const a = project.audio;
          audioRef.current?.setCues(cues, a.music, a.musicGain);
        } else {
          audioRef.current?.setCues([], "none", 0);
        }

        setError(null);
      } catch (err) {
        if (!disposed) {
          console.error("Preview engine build failed:", err);
          setError((err as Error)?.message ?? String(err));
        }
      }
    })();

    return () => {
      disposed = true;
    };
  }, [project]);

  // Playback loop.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const st = useStudio.getState();
      const engine = engineRef.current;
      const app = appRef.current;
      if (engine && app) {
        let t = st.time;
        if (st.playing) {
          t += dt;
          if (t >= engine.durationSec()) {
            t = engine.durationSec();
            st.setPlaying(false);
          }
          st.setTime(t);
        }
        engine.seek(t);
        app.renderer.render(app.stage);
        audioRef.current?.frame(t, st.playing);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={hostRef} className="preview">
      {error && <div className="preview-error">Build error: {error}</div>}
    </div>
  );
}
