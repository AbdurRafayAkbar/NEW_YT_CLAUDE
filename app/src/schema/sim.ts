import { z } from "zod";
import { OUTPUT } from "./quiz";

export { OUTPUT };

/** One merge tier: a ball size + color. Merging two of tier N makes one tier N+1. */
export const TierSchema = z.object({
  radius: z.number().positive(),
  color: z.string(),
  label: z.string().optional(),
});
export type Tier = z.infer<typeof TierSchema>;

/** Theme for the neon physics arena (V3). */
export const SimThemeSchema = z.object({
  id: z.string(),
  bgInner: z.string(),
  bgOuter: z.string(),
  wall: z.string(),
  text: z.string(),
  title: z.string().optional(), // e.g. "BALLSIMULATOR.COM"
});
export type SimTheme = z.infer<typeof SimThemeSchema>;

export const SimProjectSchema = z.object({
  schemaVersion: z.literal(1),
  template: z.literal("sim"),
  title: z.string(),
  seed: z.number().int().default(1),
  theme: SimThemeSchema,
  /** Seconds of simulation to render. */
  duration: z.number().positive().default(14),
  /** Gravity in px/s^2 (screen-space, +y down). */
  gravity: z.number().default(1600),
  /** Seconds between ball drops. */
  spawnInterval: z.number().positive().default(0.45),
  /** Max balls alive before dropping pauses (safety cap). */
  maxBalls: z.number().int().positive().default(60),
  tiers: z.array(TierSchema).min(2),
});
export type SimProject = z.infer<typeof SimProjectSchema>;

export function simDuration(p: SimProject): number {
  return p.duration;
}
