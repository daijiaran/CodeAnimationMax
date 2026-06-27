# Video Core

`video-core` is the HyperFrames-first production layer for CodeAnimationMax.

It preserves the useful parts of the old workflow:

- the 23-theme visual identity library
- article -> script -> outline planning
- MiniMax dubbing requirements
- desktop/mobile video layout profiles
- caption safety and final video acceptance gates

It replaces the old final-video path:

- no browser screen recording as the main output path
- no Vite player as the final renderer
- no crop-after-recording step for finished videos

Final video output is rendered by HyperFrames.

## One Instruction + Article Workflow

The project now supports a single clear Agent path:

1. The user gives one instruction and an article.
2. Agent starts a project under `content/<project-id>/`.
3. Agent writes `script.md`, `outline.md`, and `cues.json`.
4. The pipeline generates MiniMax narration, subtitle timing, and the HyperFrames project.
5. The user opens HyperFrames preview/studio and renders the final video.

Use this command to create the article project shell:

```powershell
node tools/start-hyperframes-article-project.mjs --project <project-id> --theme bold-signal --layout mobile_video --article-file <path-to-article.md>
```

After Agent has authored `content/<project-id>/cues.json`, run:

```powershell
node tools/run-hyperframes-pipeline.mjs --project <project-id> --theme bold-signal
```

See `video-core/AGENT_ENTRY.md` for the exact instruction template and completion criteria.

## Current Migration Status

The first migration target is:

```text
gold-slow-selloff
```

Generated workspaces:

```text
content/gold-slow-selloff/
hyperframes/gold-slow-selloff/
```

## Commands

Prepare the theme library:

```powershell
node tools/migrate-themes-to-video-core.mjs
```

Prepare a project:

```powershell
node tools/start-hyperframes-article-project.mjs --project gold-slow-selloff --theme bold-signal --layout mobile_video --article-file content/gold-slow-selloff/article.md
node tools/run-hyperframes-pipeline.mjs --project gold-slow-selloff --theme bold-signal --skip-dubbing
node tools/prepare-hyperframes-project.mjs --project gold-slow-selloff --theme bold-signal
node tools/generate-hyperframes-index.mjs --project gold-slow-selloff
```

Run HyperFrames:

```powershell
cd hyperframes/gold-slow-selloff
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
npx hyperframes preview --port 3017
npx hyperframes render --output gold-slow-selloff.mp4 --quality high
```

## How The Old Workflow Cooperates

Use `presentation/` and `article-animations/` as reference material while migrating visuals. Use `content/` for canonical text, cues, and MiniMax outputs. Use `hyperframes/` for the actual video composition and rendering.

Once all projects have HyperFrames equivalents, the old Vite player can be archived or removed.
