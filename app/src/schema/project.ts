import { z } from "zod";
import { QuizProjectSchema, quizDuration, type QuizProject } from "./quiz";
import { SimProjectSchema, simDuration, type SimProject } from "./sim";

/** Any project the studio can open, discriminated by `template`. */
export const ProjectSchema = z.discriminatedUnion("template", [
  QuizProjectSchema,
  SimProjectSchema,
]);
export type AnyProject = QuizProject | SimProject;

export function projectDuration(p: AnyProject): number {
  return p.template === "quiz" ? quizDuration(p) : simDuration(p);
}
