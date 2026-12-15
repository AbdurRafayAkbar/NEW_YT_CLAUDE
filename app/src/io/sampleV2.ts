import type { QuizProject } from "../schema/quiz";

/**
 * Sample reproducing V2: the blue "STARTS WITH" reskin of the same engine.
 * Same structure as V1, different theme + clue framing — proves the quiz
 * engine is a data-driven reskin, not a one-off.
 */
export const sampleV2: QuizProject = {
  schemaVersion: 1,
  template: "quiz",
  title: "GUESS THE WORD",
  seed: 12,
  audio: { enabled: true, sfxGain: 0.8, musicGain: 0.25, music: "ambient" },
  theme: {
    id: "spotlight-blue",
    background: { type: "spotlight", colorInner: "#38bdf8", colorOuter: "#0f172a", bokeh: true },
    accent: "#2563eb",
    text: "#ffffff",
    pills: { level: "A2 EASY", category: "ANIMALS" },
    centerMode: "clue",
    wheelLabel: "STARTS WITH",
    mascot: { label: "GUESS!" },
  },
  timing: {
    intro: 1.0,
    wheelUpdate: 0.4,
    centerSwap: 0.3,
    promptIn: 0.3,
    tilePerLetter: 0.12,
    bubblePop: 0.3,
    hold: 1.8,
    exit: 0.3,
    outro: 3.0,
  },
  data: [
    { letter: "C", answer: "CHEETAH", clue: "Fastest land animal", bubble: "Fast!" },
    { letter: "D", answer: "DOLPHIN", clue: "Smart sea mammal", bubble: "Smart!" },
    { letter: "E", answer: "ELEPHANT", clue: "Biggest land animal", bubble: "Huge!" },
    { letter: "F", answer: "FALCON", clue: "Fast diving bird", bubble: "Dive!" },
    { letter: "G", answer: "GIRAFFE", clue: "Tallest animal", bubble: "Tall!" },
  ],
};
