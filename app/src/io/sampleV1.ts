import type { QuizProject } from "../schema/quiz";

/** Sample reproducing V1: "26 English nationalities". Short list for the MVP demo. */
export const sampleV1: QuizProject = {
  schemaVersion: 1,
  template: "quiz",
  title: "CAN YOU GET 26/26?",
  seed: 7,
  audio: { enabled: true, sfxGain: 0.8, musicGain: 0.25, music: "ambient" },
  theme: {
    id: "warm",
    background: { type: "radial", colorInner: "#ff9d2f", colorOuter: "#c2410c", bokeh: true },
    accent: "#16a34a",
    text: "#ffffff",
    pills: { level: "A1 BEGINNER", category: "COUNTRIES" },
    centerMode: "clue",
    mascot: { label: "NATIONALITIES" },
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
    { letter: "A", answer: "AMERICAN", clue: "Someone from the USA", bubble: "Easy one!" },
    { letter: "B", answer: "BRAZILIAN", clue: "Someone from Brazil", bubble: "Close?" },
    { letter: "C", answer: "CANADIAN", clue: "Someone from Canada", bubble: "Yes!" },
    { letter: "D", answer: "DANISH", clue: "Someone from Denmark", bubble: "Nice!" },
    { letter: "E", answer: "EGYPTIAN", clue: "Someone from Egypt", bubble: "Got it?" },
    { letter: "F", answer: "FRENCH", clue: "Someone from France", bubble: "Oui!" },
  ],
};
