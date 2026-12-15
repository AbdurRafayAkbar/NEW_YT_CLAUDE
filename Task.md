# Task Plan

Build order for the Vertical Reel Studio. Quiz engine first (reproducing V1/V2), physics engine (V3) later. Each milestone is independently runnable.

## Milestone 0 — Scaffold (project setup)
- [ ] Vite + React + TypeScript app under `f:\New_YT_CLAUDE\app`.
- [ ] Add dependencies: pixi.js, gsap, zustand, zod.
- [ ] Folder layout: `schema/`, `engine/`, `ui/`, `export/`, `io/`, `assets/`, `projects/`.
- [ ] Define `IEngine` interface.
- [ ] Define zod `QuizProject`, `Theme`, `Entry`, `Timing` schemas + inferred types.
- [ ] One sample project JSON reproducing V1 (26 nationalities) in `projects/`.
- [ ] App boots, shows an empty preview canvas. **Runnable checkpoint.**

## Milestone 1 — Quiz render (static scene)
- [ ] Pixi renderer mounted to the preview canvas at preview scale.
- [ ] Background builder (radial gradient + bokeh, theme-driven).
- [ ] Top HUD builder (title + two pills).
- [ ] Alphabet wheel builder (26 ring circles, active highlight, center slot).
- [ ] Answer card builder (prompt + tile row).
- [ ] Mascot + speech bubble builder.
- [ ] Render the first entry statically from the sample project. **Runnable checkpoint.**

## Milestone 2 — Timeline (motion)
- [ ] GSAP timeline builder: per-entry segment (wheel update, center swap, prompt slide, staggered tile reveal, bubble pop, hold, exit).
- [ ] Intro + outro (scoreboard) segments.
- [ ] Transport UI: play/pause, scrubber, current time, total duration.
- [ ] `seek(t)` drives the whole scene deterministically. **Runnable checkpoint: full V1 plays in preview.**

## Milestone 3 — Editor UI
- [ ] Panels: theme picker, entries table (letter/answer/clue/image), timing sliders, audio picker.
- [ ] Two-way binding to ProjectStore; preview updates live.
- [ ] Save / load project JSON (`io/`).
- [ ] Load V2 preset (reskin) to prove parametric theming. **Runnable checkpoint.**

## Milestone 4 — Export to MP4
- [ ] Exporter: deterministic frame loop, full-res Pixi render, pixel capture to PNG sequence.
- [ ] Node export helper (Vite middleware or `scripts/export.mjs`) writes frames + spawns ffmpeg.
- [ ] ffmpeg mux: `-framerate 30 -s 720x1280 -c:v libx264 -pix_fmt yuv420p` (+ audio when present).
- [ ] Progress UI; cleanup of frames on success.
- [ ] **Runnable checkpoint: produce a real 720×1280 MP4 of V1.**

## Milestone 5 — Polish quiz
- [ ] Flag image asset handling; clue-text mode (V2).
- [ ] Multiple theme presets; mascot sprites.
- [ ] Validation + friendly errors on bad project data.

## Milestone 6 — Physics engine (V3)
- [ ] `PhysicsEngine` implementing `IEngine` with Rapier2D (fixed deterministic step).
- [ ] Circular neon arena + funnel chute; image-sprite balls; gravity/restitution/friction from data.
- [ ] Suika-style merge rule with tier progression + glow/flash.
- [ ] Caption bar + optional watermark.
- [ ] Reuse the same exporter. **Runnable checkpoint: produce a V3-style MP4.**

## Milestone 7 — Optional AI assist
- [ ] Generate entry lists (letter/answer/clue) as schema-valid JSON, inserted into the editor, fully editable.
- [ ] Never auto-renders; user reviews first.

## Current status
- Docs complete: PRD.md, Architecture.md, Design.md, Rules.md, Task.md, Memory.md.
- Next action: Milestone 0 scaffold.
