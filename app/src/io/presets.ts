import type { Theme } from "../schema/quiz";
import type { AnyProject } from "../schema/project";
import { sampleV1 } from "./sampleV1";
import { sampleV2 } from "./sampleV2";
import { sampleV3 } from "./sampleV3";

/** Named starting projects the editor can load. */
export const PROJECT_PRESETS: Record<string, AnyProject> = {
  "V1 — warm nationalities": sampleV1,
  "V2 — blue animals": sampleV2,
  "V3 — neon merge arena": sampleV3,
};

/** Named theme palettes the editor can apply to the current project. */
export const THEME_PRESETS: Record<string, Theme> = {
  warm: sampleV1.theme,
  "spotlight-blue": sampleV2.theme,
  "neon-purple": {
    id: "neon-purple",
    background: { type: "spotlight", colorInner: "#a855f7", colorOuter: "#120024", bokeh: true },
    accent: "#e11d48",
    text: "#ffffff",
    pills: { level: "B1 MEDIUM", category: "WORDS" },
    centerMode: "clue",
    wheelLabel: "STARTS WITH",
    mascot: { label: "GO!" },
  },
  "mint-dark": {
    id: "mint-dark",
    background: { type: "radial", colorInner: "#34d399", colorOuter: "#042f2e", bokeh: true },
    accent: "#f59e0b",
    text: "#ffffff",
    pills: { level: "A1 BEGINNER", category: "FOOD" },
    centerMode: "clue",
    mascot: { label: "YUM!" },
  },
};
