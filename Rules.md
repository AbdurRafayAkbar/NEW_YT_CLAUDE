# Rules

Engineering constraints and conventions for the Vertical Reel Studio. These are binding for all code in this project.

## Hard constraints
1. **Local-first, ~$0 cost.** No external paid API, no API keys committed, no cloud render, no GPU required. Export runs on the user's own CPU via the installed ffmpeg.
2. **Determinism.** Engine state at time `t` must be a pure function of `t` and the project data. No wall-clock time, no `Date.now()`, no unseeded `Math.random()` in engine logic. If randomness is needed (e.g. bokeh placement, physics), use a seeded RNG with the seed stored in the project. This guarantees preview and export produce identical frames.
3. **Exact output spec.** Exports are 720×1280, 9:16, 30fps, H.264 (`yuv420p`), AAC audio when present — matching the references and Reels/Shorts/TikTok.
4. **Data-driven.** Everything a user can change lives in the versioned JSON project (`template`, `theme`, `data[]`, `timing`, `audio`). Engines read this; they do not hardcode content.
5. **No invented reference detail.** Visual reproduction must trace to evidence in `Design.md`. If something was not observed, it is marked as a design choice, not claimed as reference-accurate.

## Architecture rules
- UI never imports Pixi.js or GSAP directly; it talks to the ProjectStore and the EngineHost.
- Engines never import React.
- The only contracts across the UI/engine boundary are the `IEngine` interface and the zod project schema.
- A new genre = a new engine implementing `IEngine`; it must not require UI changes beyond registering it.

## Schema & versioning
- Every project JSON carries `schemaVersion`.
- Schema changes are additive where possible; when breaking, provide a migration from the previous version.
- zod is the single source of truth for types; TypeScript types are inferred from zod, not duplicated by hand.

## Export rules
- Frame loop: for frame `i`, `seek(i/30)`, render at full 720×1280, capture pixels, write `frame_%05d.png`.
- ffmpeg call must set `-pix_fmt yuv420p` (broad player compatibility) and the exact `-s 720x1280 -framerate 30`.
- Export must never screen-record or depend on real-time playback speed.
- Clean up the PNG sequence after a successful mux unless the user asked to keep frames.

## Code conventions
- TypeScript, strict mode on.
- Prettier + ESLint; no warnings in committed code.
- Pure functions for scene/timeline building; side effects isolated to mount/dispose.
- Assets referenced by path from the project; no base64 blobs embedded in project JSON for large images.

## AI assist rules (future, optional)
- AI may only propose editable JSON that conforms to the schema; it never renders directly.
- The user reviews and edits AI output before any export.
- No keys in the repo; any AI call uses tooling the user already has.

## Safety / privacy
- The user's personal data (name, email, etc.) is never sent to any external service or embedded in exports or project files without explicit request.
- No telemetry.

## Documentation register
- Chat replies in this session follow the active caveman style.
- All files written for humans — docs (`.md`), code comments, commit messages, README — are normal, clear English.
