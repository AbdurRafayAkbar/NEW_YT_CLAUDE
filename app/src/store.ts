import { create } from "zustand";
import type { AnyProject } from "./schema/project";
import { sampleV1 } from "./io/sampleV1";

interface StudioState {
  project: AnyProject;
  playing: boolean;
  time: number;
  setProject: (p: AnyProject) => void;
  setPlaying: (v: boolean) => void;
  setTime: (t: number) => void;
}

export const useStudio = create<StudioState>((set) => ({
  project: sampleV1,
  playing: false,
  time: 0,
  setProject: (project) => set({ project, time: 0 }),
  setPlaying: (playing) => set({ playing }),
  setTime: (time) => set({ time }),
}));
