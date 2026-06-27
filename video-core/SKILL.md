---
name: code-animation-hyperframes-video-core
description: Build CodeAnimationMax videos with HyperFrames while preserving the legacy theme library, article-to-script workflow, MiniMax dubbing contract, caption-safe layout profiles, and visual quality gates.
---

# CodeAnimationMax HyperFrames Video Core

This is the new video-first production core for this repository. HyperFrames owns final video rendering. The old React/Vite presentation remains a legacy preview and source-reference system until every project is migrated.

## Production Flow

```text
source article
  -> script.md
  -> outline.md
  -> content/<project-id>/cues.json
  -> MiniMax narration + timeline
  -> hyperframes/<project-id>/DESIGN.md
  -> hyperframes/<project-id>/index.html
  -> npx hyperframes lint / validate / inspect
  -> npx hyperframes render
```

## Hard Contracts

- Final narration remains MiniMax-generated. Do not use HyperFrames TTS, browser SpeechSynthesis, local voices, or OS voices as final narration.
- Default MiniMax speed is `1.3` unless explicitly overridden by the user.
- `desktop_video`, `mobile_video`, and `web_only` remain hard layout profiles.
- `mobile_video` is a 1080 x 1920 canvas. Core information must stay inside the centered 3:4 content window.
- Subtitle cues must be 30 visible characters or fewer.
- Every HyperFrames project must include a `DESIGN.md` before composition HTML is authored.
- Theme identity comes from `video-core/themes/<theme-id>/DESIGN.md`, not ad hoc colors.
- Every multi-scene composition needs scene transitions and entrance animations.
- Run HyperFrames checks before delivery: `lint`, `validate`, `inspect`; render only after layout issues are resolved or explicitly marked.

## Directory Contract

```text
content/<project-id>/
  article.md
  script.md
  outline.md
  cues.json
  timeline.json
  narration.mp3
  narration.wav
  tts-task.json
  manifest.json

hyperframes/<project-id>/
  DESIGN.md
  README.md
  project.json
  index.html
  assets/
    narration.mp3
    timeline.json
    storyboard.vtt
  theme/
    DESIGN.md
    hyperframes.css
    motion.json
  compositions/
```

## Theme Preservation

The old `web-presentation-core/themes/*` library is preserved through generated HyperFrames bridge packages:

```text
video-core/themes/<theme-id>/
  theme.json
  tokens.css
  DESIGN.md
  hyperframes.css
  motion.json
```

Use `DESIGN.md` for visual identity, `hyperframes.css` for CSS variables and primitive classes, and `motion.json` for pacing defaults. Do not flatten all projects into one HyperFrames visual style.

## HyperFrames Authoring Rules

1. Build the end-state layout first.
2. Use GSAP `from()` entrances into the CSS layout.
3. Use `data-start`, `data-duration`, and `data-track-index` for timed clips.
4. Register every timeline synchronously in `window.__timelines`.
5. Do not use `repeat: -1`; calculate finite repeats.
6. Do not call `play`, `pause`, or `seek` on media; HyperFrames owns playback.
7. Use separate `<audio>` for narration.
8. For captions, use timeline cue timings and keep subtitle layout in a safe band.

## Validation Gates

```powershell
cd hyperframes/<project-id>
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
npx hyperframes render --output <project-id>.mp4 --quality high
```

For first migrations, also compare several key frames against the old `presentation` preview so the HyperFrames version is at least as good as the legacy animation.

## Useful Tools

```powershell
node tools/migrate-themes-to-video-core.mjs
node tools/prepare-hyperframes-project.mjs --project gold-slow-selloff --theme bold-signal
node tools/generate-hyperframes-index.mjs --project gold-slow-selloff
```

These tools create the bridge. Human/agent art direction still matters: refine the generated `index.html` after the first pass.
