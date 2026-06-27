# Cue Author Prompt

Create or refine `cues.json` for the active task.

Each cue must include `chapter`, `step`, `title`, and `text`. Keep visible cue text at or below the task's `successMetrics.maxCueVisibleChars`, normally 30.

Do not call MiniMax directly. Real narration is generated only through `tools/run-hyperframes-pipeline.mjs`.
