# Architecture

## System overview
Single-page web app (React) + two 2D render engines (Pixi.js/WebGL) sharing one engine interface. Export runs the engine in a deterministic headless mode to produce a PNG frame sequence, muxed to MP4 by a local ffmpeg. Everything runs locally; no backend required for the MVP (a thin optional Node/Vite dev server handles ffmpeg invocation and file I/O during export).

```
+------------------- Browser (React) -------------------+
|  Editor UI (panels, timeline, transport)              |
|    |  reads/writes                                    |
|    v                                                  |
|  ProjectStore (JSON state, zustand) --- Schema (zod)  |
|    |                                                  |
|    v  renders                                         |
|  EngineHost  --- IEngine ----+---- QuizEngine (Pixi)  |
|                              +---- PhysicsEngine (ph3)|
+----------------|--------------------------------------+
                 | export: frame-by-frame bitmaps
                 v
        Exporter (WebCodecs OR PNG seq) --> ffmpeg --> MP4
```

## Technology choices
- **React + Vite** — editor shell, fast HMR.
- **Pixi.js v8 (WebGL)** — 2D scene rendering for both engines. One renderer, many display objects.
- **GSAP** — deterministic timeline for quiz reveals (seekable: `timeline.seek(t)` drives both preview and export).
- **Rapier2D (wasm)** — rigid-body physics for the phase-3 engine (deterministic fixed-step).
- **zustand** — project state store. **zod** — schema validation + versioning.
- **ffmpeg** (already installed on this machine) — PNG sequence → MP4.
- **Node export helper** (Vite dev middleware or a small `scripts/export.mjs`) — writes frames to disk and spawns ffmpeg.

Trade-offs: Pixi over raw Canvas2D for perf + WebGL filters (glow). GSAP over hand-rolled tweening for reliable `seek()`. Rapier over matter.js for determinism (physics export must equal preview).

## Module boundaries
- `schema/` — zod schemas + TypeScript types for `QuizProject`, `PhysicsProject`, `Theme`, `Entry`. Single source of truth.
- `engine/IEngine.ts` — interface: `mount(canvas, project)`, `seek(timeSec)`, `durationSec()`, `dispose()`, `renderFrame(timeSec): needs canvas pixels`.
- `engine/quiz/` — QuizEngine: scene builders (background, wheel, card, tiles, mascot, scoreboard) + GSAP timeline builder from project data.
- `engine/physics/` — PhysicsEngine (phase 3).
- `ui/` — panels, timeline, transport. Talks only to ProjectStore + EngineHost, never to Pixi internals.
- `export/` — Exporter: drives `seek` across frame times, grabs pixels, pipes to ffmpeg.
- `io/` — save/load JSON, sample projects.

UI never imports Pixi. Engines never import React. All coupling via the project JSON + IEngine.

## Data flow
Editor mutates ProjectStore → store change → EngineHost rebuilds/updates the active engine's scene + timeline → preview reflects it. Export reads the same project, same engine, deterministic `seek(t)` per frame → identical output.

## Scene representation (quiz)
`QuizProject` → `Timeline` of per-entry segments. Each segment has sub-tweens: letter highlight on wheel, card slide-in, tile reveals (staggered), mascot bubble, hold, exit. Global intro + outro (scoreboard) segments bracket the entry segments. Durations are data-driven (`timing` block). The whole thing is one seekable GSAP timeline; engine state at time `t` is a pure function of `t`.

## Rendering pipeline
- **Preview**: Pixi renders to an on-screen canvas at preview scale (e.g. 360×640); `requestAnimationFrame` drives `timeline.seek(elapsed)`.
- **Export**: fixed 30fps. For frame `i`: `seek(i/30)`, force a Pixi render at full 720×1280, read pixels (`renderer.extract` / canvas `toBlob`), write `frame_%05d.png`. After all frames: `ffmpeg -framerate 30 -i frame_%05d.png -c:v libx264 -pix_fmt yuv420p -s 720x1280 out.mp4` (+ `-i audio` when audio exists). Deterministic because state is a pure function of `t`.

## AI integration (future, optional)
LLM (via the user's own available tools) proposes a category's entry list (letter → answer → clue) as JSON conforming to `schema`. Output is inserted into the editor and fully editable before render. Never a black box; never auto-renders without review. No keys in the repo.

## Storage
Projects = JSON files on disk (`projects/*.json`), schema-versioned (`schemaVersion`). Assets (flags, mascots, sprites) in `assets/`. Exports in `out/`. No database for MVP.

## API contracts
- `IEngine` (above) — stable boundary between UI and rendering.
- `QuizProject` zod schema — stable boundary between editor, engine, exporter, and any AI assist.

## Technical trade-offs / decisions
- Local-only, no cloud render: keeps cost ~$0 and avoids key management; limit is the user's own CPU for export (acceptable for ≤3-min reels).
- PNG-sequence export over in-browser MP4 muxing: simplest reliable path with the installed ffmpeg; can add WebCodecs fast-path later.
- Determinism is a hard constraint: forbids wall-clock or `Math.random()` without a seeded RNG in engine logic.
