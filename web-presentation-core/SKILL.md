---
name: web-presentation-core
description: Build click-driven web presentations from articles, scripts, lessons, product demos, or talks, including when a user directly pastes a full article and wants the repository workflow to start. Use when Codex needs to save incoming article content, create a reusable Vite + React + TypeScript presentation with a fixed project stage, choose desktop_video / mobile_video / web_only layout profiles, adapt mobile/TikTok/9:16 playback with a centered 3:4 core content window, use video-ready caption-safe canvas by default for article animations, manage global chapter/step cursor, theme-token architecture, article-to-script workflow, outline planning, and chapter-by-chapter visual implementation.
---

# Web Presentation Core

Create a click-driven web presentation: a Vite + React + TypeScript app where each click advances one focused visual step on a fixed project stage. For article-animation work in this repository, the default layout is video-ready `desktop_video`: `2560x1300` stage plus a scaled `140` bottom subtitle reserve inside a `2560x1440` virtual canvas. `mobile_video` is a separate hard layout: `1080x1920` canvas with the core content confined to a centered `3:4` content window. The historical `1920x1080` full-stage layout is only for explicitly pure web demos or internal examples.

This package is the reusable presentation core: content planning, theme selection, scaffolding, and chapter implementation.

## Workflow

```text
Phase 0   Output-mode alignment
  0.1 Read repository WORKFLOW.md and root VIDEO_PROFILE_SPEC.md when they exist;
      if WORKFLOW.md is missing, report that the repository workflow could not be found
  0.2 If the user directly pasted a full article, save the article body first:
      - preserve the repository folder name `Airtical/`
      - choose `Airtical/<next-number>.md` from the largest numeric .md stem + 1
      - write UTF-8 article text only; do not rewrite before saving
      - treat the saved file as the source article for Phase 1
  0.3 Read current repository context before writing or editing:
      - article.md / script.md / outline.md when present
      - Airtical/<n>.md when it is the source article for this run
      - existing presentation/ chapters, registry, steps.ts, theme tokens
      - available validation scripts and dubbing / recording assets
  0.4 Confirm output mode:
      - click-driven web presentation
      - optional dubbed / recorded video extension
      - layout profile must be chosen explicitly: `desktop_video` / `mobile_video` / `web_only`
      - this selection is mandatory before script, outline, scaffolding, chapter work, recording, or validation
      - `mobile_video` means 9:16 canvas, centered 3:4 core content window, and canvas-only recording
  ▼
Phase 1   Content planning
  1.1 Identify input: article / script / lesson / talk
  1.2 Produce script.md + outline.md in one pass
      - script.md sets the speaking / explanation rhythm
      - outline.md plans chapters, steps, screen content, information pools
  ▼
Checkpoint Plan
  Align 5 things: script / outline / theme / assets / development mode
  ▼
Phase 2   Web presentation development
  2.1 Scaffold Vite + React + TS with the chosen theme
  2.2 Build chapter 1 on the main thread as the style anchor
  2.3 Build chapters 2..N with subagents on disjoint chapter folders.
      If the task is too small to split into workers, still use an
      isolated reviewer agent before completion.
  2.4 Validate with an isolated read-only reviewer, then the main agent
      fixes failed items before reporting completion.
      If subagents/reviewers cannot be started, stop and report blocked.
```

## Directory Contract

```text
project/
├── Airtical/<n>.md     # canonical saved source when the user directly pasted an article
├── article.md          # optional but preferred: source detail pool
├── script.md           # explanation script, rhythm source
├── outline.md          # development plan: chapters + steps + info pools
└── presentation/       # generated Vite + React + TS app
    ├── src/chapters/<NN>-<id>/
    │   ├── <Chapter>.tsx
    │   ├── <Chapter>.css
    │   └── steps.ts    # step count source; one note per rendered step
    ├── src/registry/chapters.ts
    └── src/styles/tokens.css
```

`steps.ts` is the runtime step-count source. Its length must equal the number of `step === N` screens rendered by the chapter component.
`mobile_video` chapters must not assume desktop horizontal composition; center the core content window and keep the outer area as background-only space.

## Scaffolding

```bash
bash <path-to-web-presentation-core>/scripts/scaffold.sh ./presentation --theme=paper-press
bash <path-to-web-presentation-core>/scripts/scaffold.sh --list-themes
```

On Windows PowerShell:

```powershell
.\web-presentation-core\scripts\scaffold.ps1 -Target .\presentation -Theme paper-press
.\web-presentation-core\scripts\scaffold.ps1 -ListThemes
```

The generated app supports:

- click / `ArrowRight` / `Space` to advance
- `ArrowLeft` / `Backspace` to go back
- `Home` / `End` for first / last step
- number keys for chapter jumps
- hover-only bottom progress bar

## Required Reads By Phase

| Phase | Read |
|---|---|
| Project workflow | Root `WORKFLOW.md` when working inside this repository |
| User entry wrapper | Root `WorkReadme.md` when the user uses `@WorkReadme + 原文`, `[WorkReadme.md](...)`, or another wrapped direct-article prompt |
| Direct pasted article intake | Root `WORKFLOW.md` Phase 0 direct-article rules, then save to `Airtical/<next-number>.md` before rewriting |
| Content writing | `references/SCRIPT-STYLE.md`, `references/OUTLINE-FORMAT.md`, source `article.md` or `Airtical/<n>.md` if present |
| Theme selection | `themes/*/theme.json`; use `references/THEMES.md` only for deeper theme work |
| Chapter implementation | `references/CHAPTER-CRAFT.md`, current theme `theme.json`, current outline section, current article section |
| Theme creation / switching | `references/THEMES.md` |
| Dubbing / recording extension | Root `ANIMATION_DUBBING_SPEC.md` before changing narration, TTS, subtitles, timeline, audio processing, or recording |
| Subtitle / floating UI layout optimization | Root `WORKFLOW.md` section 5.3 and `ANIMATION_DUBBING_SPEC.md` sections 6.5 / 12.5 when present |
| Caption-safe stage / viewport fitting | Root `WORKFLOW.md` section 5.4 before changing stage dimensions, scaling hooks, caption reserve, recording viewport, or collision-boundary checks |

## Stage And Caption-Safe Canvas

Keep each presentation on one configured fixed stage. For new article-animation projects, use the video-ready caption-safe `desktop_video` stage even before dubbing exists: `stageWidth = 2560`, `stageHeight = 1300`, and `captionReserve = 140` for a `2560x1440` viewport. `mobile_video` must explicitly switch to `stageWidth = 1080`, `stageHeight = 1920`, with the core content in a centered `3:4` content window. The historical `1920x1080` layout is an explicit exception for pure web-only demos, not the default for article work.

When a project has `captionReserve`, scale the stage and subtitle reserve as one virtual canvas:

```ts
const scale = Math.min(
  viewportWidth / stageWidth,
  viewportHeight / (stageHeight + captionReserve),
);
```

Do not subtract a fixed CSS value such as `viewportHeight - 140` before scaling. That over-shrinks the stage in 100% browser/device previews and can create side gutters or unused bottom space.

Implementation contract:

1. `.stage-fitter` height is `(stageHeight + captionReserve) * scale`.
2. `.stage-frame` height is `stageHeight * scale`.
3. The subtitle strip lives below `.stage-frame` and its visible height is `captionReserve * scale`.
4. In-stage bottom summaries or warning bars remain inside `.stage-frame` and use variables such as `--subtitle-safe-bottom` for spacing.
5. Collision and out-of-bounds scripts read `.stage-frame[data-stage-width][data-stage-height]` instead of assuming `1920x1080`.
6. The scaffold must expose a project-level `StageConfig` with `layoutProfile`, `width`, `height`, `fit`, `captionReserve`, `subtitleSafeBottom`, `subtitleFontSize`, `stagePadX`, `stagePadY`, and `contentWindow`. New article-animation projects must use the `desktop_video` preset by default; `mobile_video` must explicitly switch to `layoutProfile: "mobile_video"`, `1080x1920`, and a centered `3:4` core content window.
7. Subtitle font size is configured through `StageConfig.subtitleFontSize` and emitted as `--subtitle-font-size`; do not hard-code video subtitle size inside chapters. Caption-safe videos use 2/3 of the previous high-readability subtitle spec; for the historical `68` setting, use `45`.
8. Player controls, recording buttons, subtitle toggles, and chapter progress are page-shell UI. Keep them outside `.stage-frame`, reveal controls only on hover/focus, and hide controls while recording while preserving subtitles in the reserved caption strip. `mobile_video` must keep page shell out of the capture area.
9. Verification covers the target recording viewport and a 100% browser/device preview: no side gutters, no page scroll, no subtitle/content overlap, no marked component overlap, and no out-of-bounds items. `mobile_video` additionally requires canvas-only recording and a centered `3:4` content window inside `9:16`.

## Agent Collaboration Protocol

Use this protocol for every writing, outline, implementation, subtitle, dubbing, recording, repair, or validation task covered by this workflow.

Multi-agent collaboration is mandatory for this repository workflow, not an optional optimization. A user request to use this workflow, build a presentation, repair chapters, generate dubbing, or validate delivery counts as a request for subagents/reviewers even when the user does not repeat the words "multi-agent". If the host environment or higher-priority tool policy prevents spawning subagents/reviewers, stop before implementation or delivery and report the blocker; do not silently replace it with single-agent self-checks.

When the user invokes `WorkReadme` in `full_pipeline` mode, treat `multi_agent: required`, `dubbing: required`, and `recording: required` as hard requirements, not preferences.

1. **Read context first**: before writing or editing, inspect the root workflow, this Skill, the relevant reference files, current `article.md` / `script.md` / `outline.md`, current `Airtical/<n>.md` source when applicable, current theme, affected chapter code, registry, step definitions, and available validation scripts.
2. **Main agent owns integration**: the main agent chooses the plan, splits work, assigns file ownership, integrates results, runs validation, fixes failed checks, and reports the final state.
3. **Use subagents on clear boundaries**: after chapter 1 is built as the main-thread style anchor, chapters 2..N must be delegated by chapter folder whenever more than one chapter remains. Writing checks, outline checks, subtitle/collision checks, and dubbing checks must be delegated as separate read-only or bounded-write tasks. For single-artifact or single-chapter work, start an isolated reviewer agent at minimum.
4. **Every subagent prompt must include**: project path, task objective, allowed edit paths or read-only status, required reference files, current outline section or script section, theme information, expected output, checklist, and a warning not to revert or overwrite other agents' work.
5. **Reviewer agents are read-only**: validation agents must not edit files. They report PASS / FAIL, evidence, affected files, and concrete fix suggestions.
6. **Fix before reporting**: if any reviewer fails, the main agent fixes the failed items and re-runs the relevant validation before saying the work is done. If no reviewer can run, the workflow is blocked.

## Hard Rules

- Layout profile: choose `desktop_video`, `mobile_video`, or `web_only` before planning or scaffolding. This is a hard requirement. Default to `desktop_video` unless the user explicitly asks for mobile playback, TikTok, vertical, 9:16, short video, or mobile playback; only use `web_only` when the user explicitly asks for a pure web demo.
- Fixed stage: author all content in the current project's configured stage coordinates. New article-animation projects default to `desktop_video`, a caption-safe `2560x1300 + 140` virtual canvas, even when narration is not requested yet. `mobile_video` must use a `9:16` canvas, normally `1080x1920`, with all core content inside a centered `3:4` content window and only background outside it. `1920x1080` is an explicit pure web-only exception. Do not make individual chapters responsive.
- Global step cursor: chapters are pure functions of `step`.
- One step, one idea: a step owns the full screen.
- Progressive reveal: lists are one item per step, not staggered into one step.
- Visual demonstration required: every chapter needs CSS / SVG / Canvas / JS movement or transformation, not only text.
- Theme tokens: colors and font families must come from semantic tokens; chapters must not hard-code hex colors or font names.
- Chapter isolation: each chapter owns its folder and CSS prefix.
- `steps.ts` length must match rendered steps.
- After chapter structure changes, bump `src/hooks/useStepper.ts` `STORAGE_KEY`.
- If the requested deliverable includes narration, subtitles, timelines, or recorded video, treat those as an extension layer and follow the repository-level workflow plus the dedicated dubbing / recording spec when present; do not assume those scripts exist in this core package.
- Formal narration audio in this repository must be generated with the MiniMax TTS API. Do not use Windows System.Speech, browser SpeechSynthesis, OS voices, local/offline TTS engines, or any non-MiniMax provider as the final dubbing source.
- If a MiniMax API key, quota, network access, or MiniMax service availability is missing, report the dubbing task as blocked. Do not silently fall back to a local voice engine.
- WorkReadme/full-pipeline narration uses MiniMax `speed = 1.3` by default, matching 1.3x normal AI narration speed. Pass `--speed 1.3` unless the user explicitly overrides it.
- Dubbed videos must run 120-180 seconds total. If the script cannot fit, split the story or rewrite the scope before generating final assets.
- Each subtitle cue must contain no more than 30 visible characters. Split or rewrite long cues before TTS; do not hide the problem by changing opacity, masks, width, or per-cue font size.
- Caption-safe subtitle font size follows the 2/3 rule in the repository workflow. For the previous `subtitleFontSize = 68` high-readability spec, set `StageConfig.subtitleFontSize` to `45`.
- For dubbing fixes, diagnose before regenerating: compare source narration, original TTS cue audio, normalized audio, VTT, and timeline before deciding where the fault lives.
- Do not re-submit TTS tasks for audio post-processing, concat, subtitle, or timeline-only fixes. Use the project's local rebuild path, such as `npm run generate:dubbing -- --rebuild-local`, only when existing MiniMax/API cue audio is available.
- Local rebuild may only rebuild WAV/MP3/VTT/timeline from existing MiniMax source cue audio. It must not synthesize missing narration with local TTS.
- Audio trimming must be conservative. Do not use aggressive tail `silenceremove` settings that can cut sentence-internal pauses; add duration-loss guards for any trimming step.
- After rebuilding dubbing assets, verify cue count, UTF-8 subtitle text, final audio duration vs timeline duration, and per-cue source-vs-normalized duration loss.
- Treat subtitle, bottom-player, chapter-jump, floating-panel, and card-position changes as collision-layout work. Measure the overlap first, then change layout, then verify with a repeatable script.
- Do not treat "move the subtitle up" or "move the card up" as a complete fix. Any movement must also prove that the moved element does not collide with other content, the bottom UI, or the stage bounds.
- Dynamic collision avoidance is opt-in only. Move only explicit participants such as `data-collision-item="true"` / `data-avoid-caption="true"`, with stable ids, priority, mode, directions, max shift, and min scale.
- Collision solvers should write deterministic transform variables such as `--collision-x`, `--collision-y`, and `--collision-scale`; expose unresolved collisions through data/debug state instead of hiding or clipping content.
- Do not let collision layout fight CSS animation. Avoid reset-measure-apply-reset loops, do not measure animated intermediate transform states as the next baseline, and do not animate collision transform variables with `transition: transform`.
- Keep collision participation at one logical level per visual group unless there is a proven reason otherwise. Avoid marking a parent container, list container, and list item children all as independent collision items.
- Prefer a stable design rect / cue-level cached result for each `chapter:step:caption:viewport` over repeated solving inside the same cue. Recompute on cue/step/caption/viewport changes, not on every incidental class mutation.
- Do not skip context gathering when resuming an existing project. Determine whether the task is new build, continuation, repair, or rollback before editing.
- For overflow or collision issues, directly adjust layout, card arrangement, scale, or staged visibility so visible content stays inside the configured stage; do not rely on clipping as the fix.
- For caption-safe stages, never fix subtitle space by subtracting fixed pixels from the viewport before scaling. Scale `stageHeight + captionReserve` as one virtual canvas, then give `.stage-frame` only the scaled stage height.
- For required implementation subagents, keep write sets disjoint. A chapter worker should normally touch only its chapter folder, its `steps.ts`, and explicitly authorized registry wiring.
- Do not omit subagents/reviewers because the user did not explicitly mention them in the prompt. This Skill treats the repository workflow itself as the standing instruction to use them.

## Self-Check Protocol

For `script.md`, `outline.md`, and every chapter:

1. Run the matching checklist in the relevant reference file.
2. Fix failed items before reporting completion.
3. Run `npx tsc --noEmit` after code changes.
4. Hand the finished artifact to an isolated read-only reviewer with the relevant checklist and expected evidence.
5. If the reviewer cannot be started, fails to return, or times out repeatedly, stop and report the workflow as blocked. Do not perform a single-agent fallback and call it equivalent.

For subtitle / floating UI / collision-layout work:

1. If the project has `scripts/selfcheck-subtitle-overlap.mjs`, run it after the change and report subtitle collisions, component collisions, out-of-bounds items, and unresolved collisions.
2. If the project has `scripts/selfcheck-playback-jitter.mjs`, run it whenever dynamic transforms, subtitles, cue timing, or bottom UI interactions were introduced or changed. The script must perform real playback or time-advanced browser playback and sample transforms/rects across the full timeline.
3. Always run and visually inspect the actual webpage. Build, start the dev server, open the page, play through the affected chapters or the full audio, and check subtitles, collision items, bottom controls, and debug outlines. A static script pass is not sufficient evidence.
4. If no overlap or jitter script exists and the layout change is non-trivial, create a small browser/DOMRect self-check before claiming the visual collision is fixed.
5. Passing criteria: no subtitle/content overlap, no marked component overlap, no marked component out of bounds, no unresolved solver state, no reset/shift/reset loop, and no obvious hover/seek/playback jitter.
6. If stage dimensions, caption reserve, or viewport fitting changed, also verify the target recording viewport and a 100% browser/device preview. Confirm `.stage-frame[data-stage-width][data-stage-height]` matches the project config and that the scaled caption reserve remains below the stage.

Use an isolated reviewer for checklist validation. The main agent still owns all fixes after review. If no isolated reviewer can run, the validation gate is blocked.

For dubbing / recording work:

1. Run the Video Gate in root `WORKFLOW.md` and the acceptance checklist in `ANIMATION_DUBBING_SPEC.md`.
2. Verify that new narration was submitted to and downloaded from MiniMax TTS API, with no non-MiniMax local TTS fallback in the final assets.
3. Verify `timeline.json`, `narration.titles`, and `tts-task.json` record MiniMax `speed = 1.3`, unless the user explicitly requested another speed.
4. Check that local rebuild logs skip API submission only when rebuilding from existing MiniMax cue audio after post-processing changes.
5. Use `ffprobe` or an equivalent tool to compare final audio duration with `timeline.json`, and compare each original cue audio file with its normalized output.
6. Verify the final timeline/narration duration is 120-180 seconds, every subtitle cue is 30 visible characters or fewer, and caption-safe projects use the 2/3 subtitle font-size spec.
7. Give an isolated reviewer a read-only validation prompt that includes the commands, expected evidence, and "do not edit files" constraint. Report PASS/FAIL and any remaining risk.

## References

- `references/SCRIPT-STYLE.md`: article/script rewrite style.
- `references/OUTLINE-FORMAT.md`: outline structure and self-check.
- `references/CHAPTER-CRAFT.md`: chapter implementation rules.
- `references/THEMES.md`: theme token contract and theme creation.
- `references/EXAMPLES/`: optional structure anchors, not templates to copy.
