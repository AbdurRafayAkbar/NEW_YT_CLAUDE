import { z } from "zod";

/** Canonical output + timing constants. */
export const OUTPUT = { width: 720, height: 1280, fps: 30 } as const;

/** A single quiz entry: one letter of the wheel and its answer. */
export const EntrySchema = z.object({
  /** Wheel letter, e.g. "A". */
  letter: z.string().min(1).max(2),
  /** The answer that fills the tiles, e.g. "AMERICAN". */
  answer: z.string().min(1),
  /** Clue text (V2 mode) shown in the center slot. */
  clue: z.string().optional(),
  /** Image asset path (V1 mode, e.g. a flag) shown in the center slot. */
  image: z.string().optional(),
  /** Optional mascot speech-bubble phrase for this entry. */
  bubble: z.string().optional(),
});
export type Entry = z.infer<typeof EntrySchema>;

/** Theme = palette + background style + mascot + labels. Data-driven reskin. */
export const ThemeSchema = z.object({
  id: z.string(),
  background: z.object({
    type: z.enum(["radial", "spotlight"]),
    colorInner: z.string(),
    colorOuter: z.string(),
    bokeh: z.boolean().default(true),
  }),
  accent: z.string(), // tile fill color
  text: z.string(),
  pills: z.object({
    level: z.string(), // "A1 BEGINNER"
    category: z.string(), // "COUNTRIES"
  }),
  /** Center slot mode: show the entry image (flag) or the clue text. */
  centerMode: z.enum(["image", "clue"]),
  wheelLabel: z.string().optional(), // "STARTS WITH"
  mascot: z.object({
    sprite: z.string().optional(),
    label: z.string().optional(), // "NATIONALITIES"
  }),
});
export type Theme = z.infer<typeof ThemeSchema>;

/** Per-project timing, in seconds. Tunable; drives the GSAP timeline. */
export const TimingSchema = z.object({
  intro: z.number().default(1.0),
  wheelUpdate: z.number().default(0.4),
  centerSwap: z.number().default(0.3),
  promptIn: z.number().default(0.3),
  tilePerLetter: z.number().default(0.12),
  bubblePop: z.number().default(0.3),
  hold: z.number().default(1.8),
  exit: z.number().default(0.3),
  outro: z.number().default(3.0),
});
export type Timing = z.infer<typeof TimingSchema>;

export const AudioSchema = z
  .object({
    path: z.string(),
    gain: z.number().default(1),
  })
  .optional();

export const QuizProjectSchema = z.object({
  schemaVersion: z.literal(1),
  template: z.literal("quiz"),
  title: z.string(), // HUD title, e.g. "CAN YOU GET 26/26?"
  seed: z.number().int().default(1), // seeded RNG (bokeh etc.) for determinism
  theme: ThemeSchema,
  data: z.array(EntrySchema).min(1),
  timing: TimingSchema,
  audio: AudioSchema,
});
export type QuizProject = z.infer<typeof QuizProjectSchema>;

/** Total duration in seconds for a quiz project. */
export function quizDuration(p: QuizProject): number {
  const t = p.timing;
  const perEntry = (e: Entry) =>
    t.wheelUpdate +
    t.centerSwap +
    t.promptIn +
    e.answer.length * t.tilePerLetter +
    t.bubblePop +
    t.hold +
    t.exit;
  return t.intro + p.data.reduce((s, e) => s + perEntry(e), 0) + t.outro;
}
