import type { Application } from "pixi.js";
import type { IEngine } from "./IEngine";
import type { AnyProject } from "../schema/project";
import { QuizEngine } from "./quiz/QuizEngine";
import { PhysicsEngine } from "./sim/PhysicsEngine";

/**
 * Build and mount the engine matching a project's template.
 * Returns the mounted IEngine, ready to seek.
 */
export async function createEngine(
  app: Application,
  project: AnyProject,
): Promise<IEngine<AnyProject>> {
  if (project.template === "quiz") {
    const engine = new QuizEngine();
    await engine.mount(app, project);
    return engine as IEngine<AnyProject>;
  }
  const engine = new PhysicsEngine();
  await engine.mount(app, project);
  return engine as IEngine<AnyProject>;
}
