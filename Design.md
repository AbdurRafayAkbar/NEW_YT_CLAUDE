# Design

This document describes the visual and interaction design for the Vertical Reel Studio, derived directly from frame-by-frame analysis of the three reference videos. All findings here are evidence-based; nothing is invented.

## Reference evidence summary

### V1 — "26 English nationalities"
- Format: 720×1280, 9:16, 30fps, flat 2D vector art, static camera (no 3D, no camera moves).
- Background: warm orange radial gradient with soft bokeh circles.
- Top HUD bar: title "CAN YOU GET 26/26?"; two pills "A1 BEGINNER" and "COUNTRIES".
- Center stage: alphabet wheel — 26 letter circles arranged in a ring; the current letter sits highlighted at the active position; a flag image shows in the middle.
- Answer card: "SOMEONE FROM [COUNTRY]" with Wordle-style letter tiles that fill in one by one, turning green as each letter is revealed.
- Mascot: a 2D cartoon man at a podium labelled "NATIONALITIES"; speech bubbles cycle ("Close?", "Easy one!", "Yes!").
- Per-letter loop: ~4.9 seconds.
- End: scoreboard listing all 26 answers plus "How many did you get? ?/26".

### V2 — "26 everyday English words"
- Identical engine, reskinned. Proves the template is parametric.
- Background: blue spotlight instead of orange.
- Pills: "B1 INTERMEDIATE" and "EVERYDAY ENGLISH".
- Mascot: curly-hair woman.
- Wheel label: "STARTS WITH"; a clue text replaces the flag image.
- Everything else (wheel, tile reveal, bubbles, scoreboard) matches V1.

### V3 — "Will the Ball Merge Into Final Form?"
- 2D rigid-body physics simulation, not a quiz.
- Background: black.
- Arena: neon rainbow circular boundary with a funnel chute at the top.
- Actors: image-sprite balls (cat faces, pillow/sachet photos) drop under gravity, bounce with restitution, collide, and merge (suika-style) into a "final form" with a glow/flash on merge.
- Watermark: BALLSIMULATOR.COM.
- Caption: "Will the Ball Merge Into Final Form?"

## What the two genres have in common
Both are vertical 9:16, 30fps, flat 2D, static-camera, loop-structured, and fully reproducible with parametric data + a deterministic timeline. This is why one editor shell with a swappable engine fits both.

## Design tokens (quiz engine, theme-driven)
A Theme is data. The two references map to two theme presets.

| Token | V1 (preset "warm") | V2 (preset "spotlight") |
|---|---|---|
| bg.type | radial gradient + bokeh | spotlight + bokeh |
| bg.colorInner | warm orange | light blue |
| bg.colorOuter | deep orange | deep blue |
| accent | green (tile fill) | green (tile fill) |
| pill.level | "A1 BEGINNER" | "B1 INTERMEDIATE" |
| pill.category | "COUNTRIES" | "EVERYDAY ENGLISH" |
| wheel.label | (flag image slot) | "STARTS WITH" |
| mascot | man at podium | curly-hair woman |
| mascot.label | "NATIONALITIES" | — |

Themes control palette, background style, mascot sprite, pill text, and which center slot (image vs clue text) is used. Everything else is shared layout.

## Layout grid (720×1280)
- Top HUD band: y 0–180. Title centered; two pills below it.
- Center stage: y 180–760. Alphabet wheel ring centered on x=360; ring radius ~230px; center slot (flag/clue) at the middle.
- Answer card: y 760–980. Prompt line + tile row (tiles sized to the longest answer, centered).
- Mascot + bubble: y 980–1180, lower-left mascot, speech bubble upper-right of it.
- Safe margins: keep text ≥ 48px from edges for platform-safe cropping.

## Typography
- Heavy rounded sans for HUD title and pills (high contrast, bold).
- Monospace-ish uppercase for tiles (Wordle feel), one glyph per tile.
- Medium sans for prompt and clue text.
- All caps for HUD/prompt; title case acceptable for clue. Sizes scale from the 720px width.

## Motion (per entry, ~4.9s loop)
1. Wheel rotates/updates to the active letter; active circle highlights (≈0.4s).
2. Center slot swaps in (flag image or clue text) with a small pop (≈0.3s).
3. Answer prompt slides in (≈0.3s).
4. Tiles reveal left-to-right, staggered, each flipping to green (≈0.12s per tile).
5. Mascot speech bubble pops with a cycling phrase (≈0.3s, held).
6. Hold for reading (≈1.5–2s).
7. Exit/transition to next entry (≈0.3s).

Timing values live in the project's `timing` block so they are tunable per project.

## Scoreboard (outro)
Full-screen list of all entries (letter → answer), title "How many did you get?", score placeholder "?/26" (count derived from entry count). Same theme palette.

## Accessibility / platform fit
- High contrast text on gradient; tile green chosen for legibility.
- All essential text inside safe margins.
- 30fps, 720×1280 exactly matches the references and Reels/Shorts/TikTok specs.

## Physics engine design (phase 3, from V3)
- Black background, neon circular arena with top funnel chute.
- Balls are image sprites with a circular collider; gravity + restitution + friction tunable in data.
- Merge rule (suika-style): two equal-tier balls colliding combine into the next tier with a glow/flash; progression defined in data (tier list of sprites).
- Optional watermark text overlay.
- Caption bar at top for the hook question.
