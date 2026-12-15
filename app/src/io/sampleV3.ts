import type { SimProject } from "../schema/sim";

/** V3 — neon merge-sim arena (suika-style). */
export const sampleV3: SimProject = {
  schemaVersion: 1,
  template: "sim",
  title: "V3 — neon merge arena",
  seed: 7,
  theme: {
    id: "neon-arena",
    bgInner: "#7c3aed",
    bgOuter: "#0b0718",
    wall: "#a855f7",
    text: "#f5f3ff",
    title: "BALL MERGE",
  },
  duration: 14,
  gravity: 1600,
  spawnInterval: 0.45,
  maxBalls: 60,
  tiers: [
    { radius: 26, color: "#f87171", label: "1" },
    { radius: 34, color: "#fb923c", label: "2" },
    { radius: 44, color: "#fbbf24", label: "3" },
    { radius: 56, color: "#4ade80", label: "4" },
    { radius: 70, color: "#38bdf8", label: "5" },
    { radius: 88, color: "#c084fc", label: "6" },
  ],
};
