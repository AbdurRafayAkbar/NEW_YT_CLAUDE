import type { Application } from "pixi.js";

/**
 * Stable boundary between the UI and any render engine.
 * State at time t must be a pure function of t and the project data.
 */
export interface IEngine<P = unknown> {
  /** Attach to a Pixi Application and build the scene from the project. */
  mount(app: Application, project: P): Promise<void> | void;
  /** Move to absolute time t (seconds). Deterministic. */
  seek(timeSec: number): void;
  /** Total duration in seconds. */
  durationSec(): number;
  /** Tear down scene + listeners. */
  dispose(): void;
}
