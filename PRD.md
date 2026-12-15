# PRD — Vertical Reel Studio

## Product vision
A local-first web studio that generates vertical (9:16) short-form video reels from editable, data-driven templates. It does **not** attempt cinematic 3D. It reproduces the two 2D genres found in the reference videos and makes every parameter editable through a UI, then renders frame-accurate MP4 via ffmpeg.

## Target users
Short-form content creators (educational quiz reels, satisfying/ASMR physics reels) who want to produce many on-brand variants quickly without hand-animating each one.

## Reference-video findings (evidence)
Three supplied MP4s, all 720×1280, 9:16, 30fps, H.264/AAC:

1. **passolearn "26 nationalities"** (128s) — flat 2D vector quiz. Static frame, radial-gradient background, alphabet "wheel", flag in center, "SOMEONE FROM X" answer card with wordle-style letter tiles revealing one by one, a simple 2D mascot at a podium with speech bubbles, end scoreboard.
2. **passolearn "26 everyday words"** (143s) — the *same* engine, reskinned (blue theme, different mascot, "STARTS WITH" + clue text instead of a flag). Proves a parametric template: theme = palette + mascot + category + clue/answer data.
3. **music.bouncingball** (57s) — 2D rigid-body physics sim. Neon circular arena with a funnel chute, image-sprite balls dropping under gravity, bouncing, colliding, and merging (suika-style) into a "final form". Watermark BALLSIMULATOR.COM. ASMR/satisfying genre.

Conclusion: two 2D engines, no 3D. See `Architecture.md`.

## Core use cases
- Create a quiz reel from a category + a list of entries (letter → answer → clue/flag), pick a theme + mascot, preview, export MP4.
- Create a physics "merge" reel from an arena config + a sprite set + physics params, preview, export MP4.
- Save/reopen/edit a project as versioned JSON.

## Functional requirements
- **FR1** Quiz engine renders a V1/V2-faithful reel from a JSON `QuizProject`.
- **FR2** Editor panels for theme, category/level pills, mascot, entry list, per-letter timing.
- **FR3** Live WebGL preview with transport (play/pause/scrub).
- **FR4** Deterministic frame renderer → PNG sequence → ffmpeg → MP4 (720×1280, 30fps).
- **FR5** Project save/load (JSON on disk) + schema versioning.
- **FR6** Physics engine (phase 3) renders a V3-faithful merge reel from a `PhysicsProject`.
- **FR7** End scoreboard card auto-built from the entry list.

## Non-functional requirements
- Deterministic render (same JSON → identical frames) so export matches preview.
- No required external API, no API keys, no GPU dependency, ~$0 to run.
- Preview ≥ 30fps on a mid laptop at 360×640 preview scale.
- Modular: UI decoupled from render engine; engines swappable behind one interface.

## MVP (scope now)
Quiz engine only, reproducing V1 closely: background, alphabet wheel, flag/clue card, tile-reveal, mascot with bubble, scoreboard; JSON editor; live preview; ffmpeg MP4 export; save/load.

## Future capabilities
V2 theme variants → physics engine (V3) → optional AI assist (LLM auto-fills a clue list for a category, fully editable) → optional TTS/music via external tools → shared asset library.

## Acceptance criteria
- Load the bundled `nationalities-a1.json` sample → preview visually matches V1 layout (wheel, card, tiles, mascot, scoreboard).
- Export produces a playable 720×1280 30fps MP4 whose frames equal the preview.
- Edit a theme color + one entry → change shows in preview and in the next export.
- A feature is "done" only when its output is verified on screen / in the exported file, not when a control merely exists.
