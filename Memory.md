# Memory

Durable context for this project, so any future session can resume without re-deriving decisions.

## What this project is
Vertical Reel Studio — a local-first web app that generates vertical 9:16 reels, reproducing the style of three reference videos. Two genres:
1. **Quiz-template engine** (reproduces V1 "26 nationalities" and V2 "26 everyday words"). Built first.
2. **2D physics merge-sim engine** (reproduces V3 "Will the Ball Merge Into Final Form?"). Built later.

## Key decisions (settled)
- Reference videos are **2D**, not 3D. The original "3D cinematic studio" framing was dropped after frame-by-frame analysis. User chose to build **both 2D engines, quiz first**.
- Stack: **Vite + React + TypeScript** shell, **Pixi.js v8** (WebGL 2D render), **GSAP** (seekable timeline), **zustand** (state), **zod** (schema). Physics phase: **Rapier2D** (wasm).
- Export is **deterministic frame loop → PNG sequence → ffmpeg → MP4** (720×1280, 30fps, H.264 yuv420p, AAC). Not screen-record.
- Everything is **data-driven** via a versioned JSON project: `{ schemaVersion, template, theme, data[], timing, audio }`.
- **Local-first, ~$0, no API keys, no cloud, no GPU.** No telemetry. User personal data never leaves the machine.
- Determinism is a hard rule: engine state is a pure function of time `t`; seeded RNG only.

## Reference videos (evidence)
Located at `f:\New_YT_CLAUDE\refrence_videos\` (note spelling: "refrence_videos").
- All three are 720×1280, 30fps, h264/aac.
- Full frame-by-frame findings are in `Design.md`. Analysis was done by extracting sampled frames with ffmpeg and building contact sheets in the scratchpad.
- V1: warm orange gradient, alphabet wheel, flag center, Wordle-style tile reveal, man mascot, scoreboard. ~4.9s per letter.
- V2: same engine reskinned — blue spotlight, "STARTS WITH" clue text instead of flag, woman mascot. Proves the template is parametric.
- V3: black bg, neon circular arena + funnel, image-sprite balls drop/bounce/merge suika-style with glow, BALLSIMULATOR.COM watermark.

## Environment
- Windows 10, working dir `f:\New_YT_CLAUDE` (not a git repo).
- Node v24.20.0, npm 11.19.0.
- ffmpeg + ffprobe installed at `C:\Users\Abdur Rafay\AppData\Local\Microsoft\WinGet\Links\`.
- Scratchpad (temp, may be cleared): `C:\Users\Abdur Rafay\AppData\Local\Temp\claude\s\627408909056\scratchpad`.

## Documents
`PRD.md`, `Architecture.md`, `Design.md`, `Rules.md`, `Task.md`, `Memory.md` — all in normal English (they are for humans). Chat replies in this session use caveman style.

## Build status
Docs done. Next: Milestone 0 scaffold (see `Task.md`).
