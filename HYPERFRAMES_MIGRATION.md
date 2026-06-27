# HyperFrames Migration

This repository now has a HyperFrames-first video path.

The old `presentation/` project is still available as a reference and preview surface, but final video rendering should move to `hyperframes/<project-id>/`.

## What Was Added

```text
video-core/
  SKILL.md
  README.md
  themes/<theme-id>/
    DESIGN.md
    hyperframes.css
    motion.json
    theme.json
    tokens.css

content/gold-slow-selloff/
  article.md
  script.md
  outline.md
  cues.json
  narration.mp3
  narration.wav
  timeline.json
  tts-task.json

hyperframes/gold-slow-selloff/
  DESIGN.md
  README.md
  index.html
  project.json
  assets/
  theme/

tools/
  start-hyperframes-article-project.mjs
  run-hyperframes-pipeline.mjs
  migrate-themes-to-video-core.mjs
  prepare-hyperframes-project.mjs
  generate-hyperframes-index.mjs
  validate-hyperframes-bridge.mjs
```

## How The Current Project Works With HyperFrames

1. Keep using the current content workflow for article, script, outline, and MiniMax cue generation.
2. Copy canonical assets into `content/<project-id>/`.
3. Build the final video in `hyperframes/<project-id>/`.
4. Use `video-core/themes/<theme-id>/DESIGN.md` to preserve the old visual identity.
5. Use HyperFrames CLI for linting, inspection, preview, and rendering.

For new articles, the preferred path is now:

```text
one user instruction + article
  -> tools/start-hyperframes-article-project.mjs
  -> Agent writes script.md / outline.md / cues.json
  -> tools/run-hyperframes-pipeline.mjs
  -> HyperFrames preview/studio
  -> render/export
```

## Commands

Prepare all theme bridges:

```powershell
node tools/migrate-themes-to-video-core.mjs
```

Prepare the default migrated project:

```powershell
node tools/start-hyperframes-article-project.mjs --project gold-slow-selloff --theme bold-signal --layout mobile_video --article-file content/gold-slow-selloff/article.md
node tools/run-hyperframes-pipeline.mjs --project gold-slow-selloff --theme bold-signal --skip-dubbing
node tools/prepare-hyperframes-project.mjs --project gold-slow-selloff --theme bold-signal
node tools/generate-hyperframes-index.mjs --project gold-slow-selloff
node tools/validate-hyperframes-bridge.mjs --project gold-slow-selloff
```

For a new pasted article, ask Agent to create `content/<project-id>/article.md`, then use the same project id through the pipeline.

Run HyperFrames:

```powershell
cd hyperframes/gold-slow-selloff
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
npx hyperframes preview --port 3017
npx hyperframes render --output gold-slow-selloff.mp4 --quality high
```

Use this preview URL:

```text
http://localhost:3017/#project/gold-slow-selloff
```

## Quality Contract

- Final narration must remain MiniMax-generated.
- HyperFrames TTS is not used for formal deliverables.
- `mobile_video` remains 1080 x 1920 with a centered 3:4 content window.
- Captions must stay under 30 visible characters.
- Old themes must be preserved through `video-core/themes`, not replaced with generic presets.
- The generated `index.html` is only a starting point. For final quality, refine scene-specific visuals and compare key frames against the old `presentation` implementation.

## What Can Be Removed Later

Only after every project has a HyperFrames equivalent:

```text
presentation/src/components/PlayerShell.tsx
presentation/src/components/StepPlaybackShell.tsx
presentation/src/components/SubtitleLayer.tsx
presentation/src/lib/recordingCrop.ts
presentation/src/lib/canvasStageCapture.ts
presentation/scripts/crop-recording-to-stage.mjs
presentation/scripts/selfcheck-subtitle-overlap.mjs
presentation/scripts/selfcheck-playback-jitter.mjs
presentation/dist/
presentation/.tmp/
presentation/output/
presentation/vite*.log
```

Do not remove `presentation/scripts/generate-minimax-dubbing.mjs` yet; the new pipeline still reuses it to preserve the original MiniMax voice, timing, and subtitle asset contract.

Do not remove `web-presentation-core/themes` until `video-core/themes` is accepted as the canonical theme source.
