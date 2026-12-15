import { useEffect, useRef } from "react";
import { Application } from "pixi.js";
import type { IEngine } from "../engine/IEngine";
import { createEngine } from "../engine/factory";
import { OUTPUT } from "../schema/quiz";
import type { AnyProject } from "../schema/project";
import { useStudio } from "../store";

/**
 * Mounts a Pixi Application at full 720x1280, displayed scaled down.
 * A requestAnimationFrame loop advances time while playing and drives
 * engine.seek(t) deterministically.
 */
export function Preview() {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const engineRef = useRef<IEngine<AnyProject> | null>(null);
  const project = useStudio((s) => s.project);

  // Build / rebuild the engine whenever the project changes.
  useEffect(() => {
    let disposed = false;
    const app = new Application();
    appRef.current = app;

    (async () => {
      await app.init({
        width: OUTPUT.width,
        height: OUTPUT.height,
        background: "#000000",
        antialias: true,
        autoStart: false,
      });
      if (disposed) {
        app.destroy();
        return;
      }
      const canvas = app.canvas as HTMLCanvasElement;
      canvas.style.width = "360px";
      canvas.style.height = "640px";
      canvas.style.borderRadius = "12px";
      hostRef.current?.appendChild(canvas);

      const engine = await createEngine(app, project);
      if (disposed) {
        engine.dispose();
        app.destroy();
        return;
      }
      engineRef.current = engine;
      engine.seek(useStudio.getState().time);
      app.renderer.render(app.stage);
    })();

    return () => {
      disposed = true;
      engineRef.current?.dispose();
      engineRef.current = null;
      appRef.current?.destroy(true);
      appRef.current = null;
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
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <div ref={hostRef} className="preview" />;
}
