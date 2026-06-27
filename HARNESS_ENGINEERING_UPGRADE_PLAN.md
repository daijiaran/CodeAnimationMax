# AI Agent Harness Engineering Upgrade Plan

## 1. Scope And Baseline

This document plans an upgrade from the current "article -> MiniMax -> HyperFrames" workflow into a fuller AI Agent harness for repeatable, observable, reviewable video-production tasks.

The plan is intentionally implementation-oriented, but this document does not change any existing code. It treats the current scripts as stable adapters and adds a harness layer around them.

Key context read for this plan:

- `video-core/README.md`
- `video-core/AGENT_ENTRY.md`
- `tools/start-hyperframes-article-project.mjs`
- `tools/run-hyperframes-pipeline.mjs`
- `tools/validate-hyperframes-bridge.mjs`
- `WORKFLOW.md` Gate and Agent Handoff sections

Primary upgrade goal:

```text
User/article request
  -> structured task
  -> policy-gated agent runner
  -> existing project/pipeline tools
  -> trace and artifacts
  -> evaluators
  -> reviewer loop
  -> experiment report
  -> CI/regression checks
```

## 2. Current Capabilities

The repository already has a usable single-path HyperFrames video workflow.

Existing intake and project shell:

- `tools/start-hyperframes-article-project.mjs` creates `content/<project-id>/`.
- It archives raw article text under `Airtical/<n>.md`.
- It writes or preserves `article.md`, `script.md`, `outline.md`, `cues.example.json`, `PROJECT_BRIEF.md`, and `manifest.json`.
- It validates that `video-core/themes/<theme-id>/` exists.
- It avoids overwriting existing files unless `--force` is used.

Existing Agent handoff contract:

- `video-core/AGENT_ENTRY.md` defines the article-to-HyperFrames execution path.
- The Agent must produce `script.md`, `outline.md`, and `cues.json`.
- `cues.json` is the bridge contract to MiniMax and HyperFrames.
- Required cue fields are `chapter`, `step`, `title`, `text`; `animationTrigger` is optional but expected when a visual beat is clear.
- Each cue text must stay within 30 visible characters.

Existing pipeline orchestration:

- `tools/run-hyperframes-pipeline.mjs` validates cue shape and length.
- It syncs `content/<project-id>/cues.json` into the legacy MiniMax script path.
- It generates or reuses MiniMax narration/timeline assets.
- It runs `prepare-hyperframes-project.mjs`, `generate-hyperframes-index.mjs`, and `validate-hyperframes-bridge.mjs`.
- It updates `content/<project-id>/manifest.json` through statuses such as `cues_validated`, `legacy_inputs_synced`, `minimax_assets_ready`, and `hyperframes_ready`.

Existing bridge validation:

- `tools/validate-hyperframes-bridge.mjs` checks required content and HyperFrames files.
- It checks `data-composition-id`, start time, duration, narration audio reference, timeline registration, GSAP timeline usage, caption count parity, and presence of `content/<project-id>/tts-task.json`.
- It does not currently validate MiniMax provider, mode, or speed values. Those checks must be added as a separate harness MiniMax evidence evaluator.

Existing workflow governance:

- `WORKFLOW.md` requires multi-Agent collaboration for production work.
- It requires independent read-only reviewer validation for writing, outline, chapter implementation, subtitle/collision, dubbing, recording, and final handoff.
- If reviewer/subagent execution is unavailable, the relevant Gate does not pass.
- Gate 1 through Gate 6 already define Script, Outline, Theme, Chapter, Video, and Agent Handoff acceptance constraints.

## 3. Target Harness Architecture

The target architecture adds an explicit Agent harness layer without replacing the current video pipeline.

```text
Task Schema
  -> Agent Runner
  -> Tool Adapters
  -> Existing Scripts
  -> Trace Store
  -> Evaluator Suite
  -> Reviewer Loop
  -> Experiment Runner
  -> Report Generator
  -> CI Regression
```

Responsibilities:

- Task schema defines the requested work, source article, project identity, policy, allowed tools, acceptance Gates, and expected artifacts.
- Agent runner executes deterministic stages and records every decision, command, artifact, and reviewer result.
- Tool adapters wrap existing scripts instead of duplicating pipeline logic.
- Trace/logging provides replayable evidence for each run.
- Evaluators score structured artifacts and gate readiness.
- Reviewer loop formalizes independent read-only review prompts and pass/fail handling.
- Experiments compare prompts, themes, policy settings, and evaluator thresholds.
- Reports summarize execution, artifacts, failures, costs, and success metrics.
- Sandbox/policy prevents accidental overwrite, secret leakage, unexpected network use, and unsafe filesystem edits.
- CI/regression runs fast fixture checks and optional full pipeline checks.

## 4. Main Gaps

Task schema gaps:

- The current workflow is mostly implicit in Markdown and CLI flags.
- There is no canonical `task.json` describing task intent, inputs, allowed outputs, target Gates, reviewer requirements, or success metrics.
- Cue validation exists, but full task validation does not.

Agent runner gaps:

- The current Agent path depends on a human/Agent reading instructions and manually invoking scripts.
- There is no resumable state machine for `intake -> write -> validate -> dub -> prepare -> review -> report`.
- Failures are surfaced as command errors, but not classified as policy, schema, tool, evaluator, or reviewer failures.

Trace/logging gaps:

- `manifest.json` records useful status, but it is not a complete trace.
- There is no run id, event log, command log, artifact hash list, reviewer transcript, or evaluator evidence bundle.
- Reproducing why a run passed or failed requires manual inspection.

Evaluator gaps:

- Existing checks cover cue length and HyperFrames bridge structure.
- There is no unified evaluator API, score format, severity model, or evidence model.
- Missing checks include script information retention, outline-to-cue coverage, policy compliance, reviewer completion, artifact freshness, and regression drift.

Reviewer loop gaps:

- `WORKFLOW.md` requires independent reviewers, but the pipeline does not produce reviewer prompts, collect reviewer outputs, or block Gates based on reviewer status.
- There is no standard reviewer result schema.

Experiment/report gaps:

- There is no experiment matrix for prompts, themes, layouts, evaluator thresholds, MiniMax settings, or renderer settings.
- There is no per-run Markdown/JSON report suitable for comparing outputs over time.

Sandbox/policy gaps:

- Current scripts are careful about overwrites, but policy is not centralized.
- There is no declared allowlist for writable paths, network usage, MiniMax calls, secret handling, or expensive operations.

CI/regression gaps:

- There is no root-level CI harness.
- Existing checks require manual commands.
- No fixture verifies that harness contracts still work after changes.

## 5. Proposed Directories And Files

Add a focused harness area:

```text
agent-harness/
  README.md
  schemas/
    task.schema.json
    run.schema.json
    trace-event.schema.json
    evaluation.schema.json
    reviewer-result.schema.json
    policy.schema.json
  tasks/
    article-to-hyperframes.example.task.json
  policies/
    default.policy.json
    ci.policy.json
    full-pipeline.policy.json
  prompts/
    planner.prompt.md
    writer.prompt.md
    cue-author.prompt.md
    hyperframes-refiner.prompt.md
    reviewer.prompt.md
  runners/
    agent-runner.mjs
    resume-run.mjs
  adapters/
    start-project-adapter.mjs
    hyperframes-pipeline-adapter.mjs
    bridge-validator-adapter.mjs
  evaluators/
    task-schema-evaluator.mjs
    cue-evaluator.mjs
    script-outline-evaluator.mjs
    bridge-evaluator.mjs
    minimax-evidence-evaluator.mjs
    reviewer-evaluator.mjs
    policy-evaluator.mjs
    regression-evaluator.mjs
  reviewers/
    script-reviewer.md
    outline-reviewer.md
    cue-reviewer.md
    bridge-reviewer.md
    final-handoff-reviewer.md
  experiments/
    experiment.schema.json
    article-to-hyperframes.matrix.json
  reports/
    templates/
      run-report.md
      experiment-report.md
  fixtures/
    gold-slow-selloff/
      task.json
      content/
        article.md
        script.md
        outline.md
        cues.json
        tts-task.json
        timeline.json
        timeline.csv
        storyboard.vtt
        narration.titles
      hyperframes/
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
      expected-artifacts.json
  ci/
    harness-regression.mjs
```

Add generated runtime outputs outside source-like folders:

```text
runs/
  <run-id>/
    task.json
    run.json
    trace.jsonl
    commands.jsonl
    artifacts.json
    evaluations.json
    reviewer-results.json
    report.md
```

Recommended `.gitignore` follow-up:

- Keep committed examples and fixtures.
- Ignore `runs/**` by default, or commit only selected reports when they are intentionally used as regression baselines.

Fixture status:

- The existing `content/gold-slow-selloff/` and `hyperframes/gold-slow-selloff/` directories in this workspace are a current workspace fixture, not yet a hermetic committed fixture owned by the harness.
- The planned `agent-harness/fixtures/gold-slow-selloff/` fixture should be a committed offline fixture with copied minimal assets. It must not depend on generated files outside `agent-harness/fixtures/`.
- Until that committed fixture exists, CI can only run schema-only checks and optionally local workspace fixture checks marked as non-hermetic.

## 6. Task Schema Design

The task schema should be the harness entry point.

Minimum task fields:

```json
{
  "schemaVersion": "1.0",
  "taskId": "gold-slow-selloff-harness-smoke",
  "kind": "article_to_hyperframes_video",
  "projectId": "gold-slow-selloff",
  "themeId": "bold-signal",
  "layoutProfile": "mobile_video",
  "source": {
    "articleFile": "content/gold-slow-selloff/article.md"
  },
  "narration": {
    "provider": "minimax",
    "speed": 1.3,
    "allowSkipDubbing": true,
    "allowRealMiniMax": false
  },
  "execution": {
    "offlineMode": true,
    "fixtureMode": "committed_offline",
    "reviewMode": "fixture_only"
  },
  "artifacts": {
    "contentDir": "content/gold-slow-selloff",
    "hyperframesDir": "hyperframes/gold-slow-selloff",
    "legacyPresentationScripts": "presentation/scripts/gold-slow-selloff-cues.json",
    "legacyGeneratedDir": "presentation/public/generated/gold-slow-selloff",
    "legacyDataProjectDir": "presentation/data/projects/gold-slow-selloff"
  },
  "gates": [
    "script",
    "outline",
    "theme",
    "video",
    "agent_handoff"
  ],
  "policy": "agent-harness/policies/default.policy.json",
  "successMetrics": {
    "maxCueVisibleChars": 30,
    "requireMiniMaxEvidence": true,
    "requireReviewerPass": true,
    "requireBridgePass": true
  }
}
```

Schema requirements:

- All paths are repository-relative.
- `projectId` must match the existing slug constraints.
- `kind` controls which runner stages are available.
- `policy` controls write permissions, network permissions, and expensive operations.
- `gates` controls which evaluator and reviewer checks are mandatory.
- `successMetrics` gives machine-readable pass/fail thresholds.
- `execution.reviewMode` must be one of `manual`, `external_agent`, or `fixture_only`.
- `execution.offlineMode` prevents real MiniMax calls and long renders unless explicitly disabled.
- `execution.fixtureMode` must distinguish `schema_only`, `committed_offline`, and `workspace_fixture`.
- `narration.allowRealMiniMax` must default to `false`; real MiniMax E2E requires both this flag and a production/full-pipeline policy that permits network calls.

## 7. Agent Runner Design

The runner should behave as a resumable state machine.

Proposed stages:

1. `intake_validate`: validate task schema, policy, project id, paths, theme, and source article.
2. `project_start`: call the start-project adapter when the content project does not exist.
3. `writing_check`: verify or request/generate `script.md`, `outline.md`, and `cues.json`.
4. `cue_validate`: run cue evaluator before any MiniMax or HyperFrames work.
5. `pipeline_run`: call the existing HyperFrames pipeline adapter.
6. `bridge_evaluate`: run existing bridge validation plus harness evaluator normalization.
7. `minimax_evidence_evaluate`: inspect generated/reused MiniMax evidence files; do not generate audio independently.
8. `hyperframes_local_gate`: run HyperFrames `lint`, `validate`, and `inspect` in full local/production lanes.
9. `review_request`: generate reviewer prompts and collect read-only reviewer results according to `reviewMode`.
10. `repair_or_block`: classify failures as repairable, blocked, or policy-denied.
11. `report`: write a run report and machine-readable evaluation summary.

Runner principles:

- Do not rewrite existing scripts first; wrap them.
- Every stage appends events to `runs/<run-id>/trace.jsonl`.
- Every command is recorded with cwd, argv, start/end time, exit code, and log path.
- Every produced artifact is recorded with path, size, mtime, and hash.
- Reviewer absence is a Gate failure, matching `WORKFLOW.md`.
- In production lanes, missing reviewer evidence produces `BLOCKED`, not `PASS` and not a warning.
- In CI `fixture_only` lanes, synthetic reviewer results may test the reviewer-result evaluator but must not be reported as production reviewer approval.
- Resume should continue from the last completed stage if task, policy, and artifact hashes still match.

## 8. Trace And Logging

Trace events should be append-only JSONL.

Event types:

- `task.loaded`
- `policy.loaded`
- `stage.started`
- `stage.completed`
- `stage.failed`
- `command.started`
- `command.completed`
- `artifact.observed`
- `evaluation.completed`
- `review.requested`
- `review.completed`
- `gate.passed`
- `gate.failed`
- `run.completed`

Minimum event fields:

```json
{
  "runId": "2026-06-27T10-30-00Z_gold-slow-selloff",
  "timestamp": "2026-06-27T10:30:00.000Z",
  "type": "stage.completed",
  "stage": "cue_validate",
  "status": "pass",
  "evidence": ["content/gold-slow-selloff/cues.json"]
}
```

Logging requirements:

- No API keys or full secret values in logs.
- Command stdout/stderr can be saved separately, but reports should include summaries, not raw secret-bearing logs.
- Reports should link back to trace and evaluator evidence.

## 9. Evaluator Suite

Evaluators should return one normalized result shape:

```json
{
  "name": "cue-evaluator",
  "status": "pass",
  "score": 1,
  "severity": "gate",
  "checks": [
    {
      "id": "cue.visible_length",
      "status": "pass",
      "evidence": "All cue text <= 30 visible characters."
    }
  ]
}
```

Evaluator CLI contract:

- Each evaluator must accept `--task <task.json>` and `--out <path-to-result.json>`.
- Each evaluator must write exactly one JSON result file to the `--out` path.
- Exit code `0` means all gate-level checks passed.
- Exit code `1` means one or more gate-level checks failed.
- Exit code `2` means evaluator usage, schema, missing input, or internal error.
- Required JSON fields are `name`, `version`, `status`, `score`, `severity`, `checks`, `evidence`, `inputFiles`, `outputFile`, and `generatedAt`.
- `status` must be one of `pass`, `fail`, `warning`, `blocked`, or `error`.
- `checks[]` entries must include `id`, `status`, `severity`, `evidence`, and `suggestedFix`.

Required evaluators:

- Task schema evaluator: validates task file, paths, ids, and required policy references.
- Cue evaluator: validates non-empty array, required fields, visible length, chapter/step ordering, and duplicate cue text.
- Script/outline evaluator: checks presence, non-empty content, language consistency, chapter coverage, and whether outline avoids implementation-level animation details when required.
- Pipeline evaluator: normalizes `run-hyperframes-pipeline.mjs` command result and manifest status.
- Bridge evaluator: wraps `validate-hyperframes-bridge.mjs` and adds artifact freshness/hash evidence.
- MiniMax evidence evaluator: parses `content/<project-id>/tts-task.json`, `content/<project-id>/timeline.json`, `content/<project-id>/narration.titles`, and mirrored `hyperframes/<project-id>/assets/timeline.json` to verify provider/mode/speed evidence, cue counts, total duration, narration file presence, and `speed = 1.3` unless overridden.
- Reviewer evaluator: verifies reviewer result schema, PASS/FAIL, read-only statement, evidence, and unresolved failures.
- Policy evaluator: verifies writes stayed within allowed paths and no forbidden commands or network calls were used.
- Regression evaluator: compares current artifacts/evaluation scores against fixture baselines.

MiniMax evidence boundaries:

- The existing bridge validator remains a structural bridge check.
- Provider, mode, and speed assertions belong only to `minimax-evidence-evaluator.mjs`.
- If `tts-task.json`, `timeline.json`, or `narration.titles` do not contain enough provider/mode/speed data, the evaluator must return `fail` for production/full E2E and `warning` or `blocked` for offline lanes according to policy.
- The first harness milestone must not introduce an independent MiniMax generation adapter. Real audio generation continues to flow through `tools/run-hyperframes-pipeline.mjs` and its existing MiniMax integration.

## 10. Reviewer Loop

Reviewer automation should encode the existing `WORKFLOW.md` requirement rather than replacing it.

Task-level reviewer mode:

```json
{
  "execution": {
    "reviewMode": "manual"
  }
}
```

Allowed values:

- `manual`: runner writes reviewer prompt files and waits for a human-provided reviewer result JSON.
- `external_agent`: runner invokes an available external/subagent reviewer integration and validates its result JSON.
- `fixture_only`: runner uses committed reviewer-result fixtures only to test schemas/evaluators in CI. This mode cannot satisfy production Gate 6.

Reviewer result schema:

```json
{
  "reviewerId": "final-handoff-reviewer",
  "stage": "agent_handoff",
  "mode": "read_only",
  "status": "pass",
  "reviewMode": "manual",
  "productionEligible": true,
  "evidence": [
    "content/gold-slow-selloff/manifest.json",
    "hyperframes/gold-slow-selloff/index.html"
  ],
  "findings": [],
  "requiredFixes": []
}
```

Reviewer loop rules:

- Reviewer prompts must say "do not edit files".
- Reviewer outputs must be captured under `runs/<run-id>/reviewer-results.json`.
- In `manual` mode, the runner must stop with `BLOCKED` until a reviewer-result JSON is supplied.
- In `external_agent` mode, reviewer startup failure, timeout, or missing output is `BLOCKED`.
- In `fixture_only` mode, the runner may test reviewer-result parsing and evaluator logic, but report output must say `not_production_reviewer_approval`.
- A missing production-eligible reviewer result blocks the relevant Gate.
- A FAIL result blocks report success until the main runner records a repair attempt and a new reviewer pass.
- The final report must list reviewer responsibilities, inputs, outputs, and allowed path scope.

## 11. Sandbox And Policy

Policy should be machine-readable.

Default policy should allow:

- Read access to repository files.
- Write access to `content/<project-id>/`, `hyperframes/<project-id>/`, and `runs/<run-id>/`.
- Write access to current legacy pipeline paths used by `tools/run-hyperframes-pipeline.mjs`: `presentation/scripts/<project-id>-cues.json`, `presentation/public/generated/<project-id>/`, and `presentation/data/projects/<project-id>/`.
- Optional write access to `Airtical/` only during intake.
- Execution of Node scripts under `tools/` and HyperFrames commands under `hyperframes/<project-id>/`.

Default policy should deny:

- Editing unrelated project directories.
- Deleting existing files outside the active project.
- Writing secrets into source, reports, trace, or logs.
- Replacing MiniMax with non-approved final narration providers.
- Marking reviewer-required Gates as passed without reviewer evidence.
- Assuming an arbitrary output root for the existing pipeline. The current scripts write to fixed repository paths, so a future output-root option would require code changes outside this document.

CI policy should additionally deny:

- Real MiniMax network calls unless explicitly enabled.
- Long renders by default.
- Any writes outside a committed offline fixture, temp fixture, or dedicated smoke project.
- Direct execution of the existing full pipeline against normal workspace projects unless the CI task uses a dedicated project id and policy allowlist.

Legacy write-path policy note:

- Full local and production lanes must include the legacy `presentation/` write paths in the allowlist because the current pipeline syncs cues and generated assets there.
- Schema-only and committed offline fixture lanes should avoid calling the existing pipeline and should validate copied fixture assets instead.
- A future hardening task can add output-root support to the scripts; until then, policy must model the current fixed-path behavior.

## 12. Experiment And Report Layer

Experiments should make harness behavior measurable.

Experiment matrix dimensions:

- Prompt version for writer/cue author/reviewer.
- Theme id.
- Layout profile.
- MiniMax speed.
- Cue max visible length.
- Evaluator threshold.
- Skip dubbing vs full dubbing.

Report outputs:

- `runs/<run-id>/report.md`: human-readable run summary.
- `runs/<run-id>/evaluations.json`: machine-readable results.
- `runs/<run-id>/artifacts.json`: artifact list with hashes.
- `runs/<run-id>/trace.jsonl`: replay/debug timeline.
- `runs/<run-id>/reviewer-results.json`: reviewer evidence.

Report sections:

- Task summary.
- Policy summary.
- Stage timeline.
- Commands run.
- Artifacts produced or reused.
- Evaluator results.
- Reviewer results.
- Gate status.
- Failures and repair attempts.
- Final success/failure decision.
- Residual risks.

## 13. CI And Regression Strategy

The harness should expose three separate lanes. They must not be conflated.

### Lane A - Schema-Only

Purpose:

- Validate harness contracts without repository fixture assets, MiniMax, HyperFrames, or reviewer approval.

Tests:

- Validate JSON schemas.
- Validate example task files.
- Validate policy files.
- Validate evaluator output shape using tiny inline or synthetic inputs.
- Validate reviewer-result schema with fixture data only.

Command shape:

```powershell
node agent-harness/ci/harness-regression.mjs --lane schema-only
```

Missing asset behavior:

- Missing `content/`, `hyperframes/`, audio, timeline, or reviewer production evidence is not a failure in this lane.
- Any attempt to claim production Gate success from this lane is a failure.

### Lane B - Committed Offline Fixture Bridge

Purpose:

- Validate a hermetic committed fixture without real MiniMax calls.

Required committed fixture assets:

```text
agent-harness/fixtures/gold-slow-selloff/
  task.json
  expected-artifacts.json
  content/
    article.md
    script.md
    outline.md
    cues.json
    tts-task.json
    timeline.json
    timeline.csv
    storyboard.vtt
    narration.titles
  hyperframes/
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
```

Tests:

- Validate task schema with `offlineMode: true`, `fixtureMode: committed_offline`, and `allowRealMiniMax: false`.
- Run cue evaluator against fixture `content/cues.json`.
- Run bridge evaluator against fixture `hyperframes/index.html` and fixture assets.
- Run MiniMax evidence evaluator against fixture `tts-task.json`, `timeline.json`, and `narration.titles`.
- Run policy evaluator against a synthetic trace that includes only allowed fixture reads/writes.
- Run reviewer-result evaluator only with `reviewMode: fixture_only`; report must mark it as non-production approval.

Command shape:

```powershell
node agent-harness/ci/harness-regression.mjs --lane committed-offline --fixture gold-slow-selloff
```

Missing asset behavior:

- Missing required fixture files fail this lane with exit code `1`.
- Missing optional render output does not fail this lane.
- Missing provider/mode/speed evidence fails the MiniMax evidence evaluator unless the task marks the check as warning-only.

### Lane C - Real Full E2E

Purpose:

- Run the actual current pipeline, including real MiniMax when enabled, then validate HyperFrames locally.

Required explicit enablement:

- `execution.offlineMode: false`
- `execution.fixtureMode: workspace_fixture` or a dedicated smoke project
- `narration.allowRealMiniMax: true`
- full-pipeline policy permits network and legacy `presentation/` writes
- required MiniMax API configuration is present outside source control
- `reviewMode: manual` or `external_agent`

Command shape:

```powershell
node agent-harness/runners/agent-runner.mjs --task agent-harness/tasks/real-e2e.task.json --policy agent-harness/policies/full-pipeline.policy.json --allow-real-minimax
```

Full local HyperFrames Gate:

```powershell
cd hyperframes/<project-id>
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
```

Optional render:

```powershell
npx hyperframes render --output <project-id>.mp4 --quality high
```

Missing asset behavior:

- Missing article/script/outline/cues is a task or writing Gate failure.
- Missing MiniMax credentials when `allowRealMiniMax: true` is `BLOCKED`.
- Missing `tts-task.json`, `timeline.json`, `narration.titles`, or narration audio after pipeline execution is a Gate failure.
- Missing production reviewer evidence is `BLOCKED`, not a CI pass.

Regression baselines:

- `gold-slow-selloff` in the current workspace is the present known-good workspace fixture.
- `agent-harness/fixtures/gold-slow-selloff/` should become the committed hermetic fixture for Lane B.
- Baselines should include expected cue count, required artifacts, bridge checks, MiniMax evidence checks, and reviewer-result evaluator behavior.
- Visual/video checks can start as optional local checks and later become CI checks when runtime cost is acceptable.

## 14. Implementation Phases, Tests, And Success Criteria

### Phase 0 - Contract Freeze

Work:

- Add `agent-harness/README.md`.
- Add JSON schemas for task, run, trace event, evaluation, reviewer result, and policy.
- Add example tasks that demonstrate `reviewMode`, `offlineMode`, `fixtureMode`, and `allowRealMiniMax`.
- Identify `gold-slow-selloff` as either a current workspace fixture or copied committed offline fixture; do not treat the current workspace directories as hermetic CI assets.

Tests:

- Validate all schema files are valid JSON.
- Validate example task against `task.schema.json`.
- Validate `schema-only` lane semantics do not require media assets.
- Confirm no existing code path is changed.

Success criteria:

- Example task fully describes project id, source article, theme, layout, narration policy, required Gates, and success metrics.
- Task schema includes explicit `reviewMode`, `offlineMode`, `fixtureMode`, and `allowRealMiniMax` fields.
- Schema validation failure messages are actionable.

### Phase 1 - Traceable Runner Skeleton

Work:

- Add `agent-runner.mjs` with dry-run support.
- Add run directory creation under `runs/<run-id>/`.
- Add trace, command, artifact, and report writers.

Tests:

- Run dry-run task without MiniMax or HyperFrames rendering.
- Confirm `trace.jsonl`, `run.json`, `artifacts.json`, and `report.md` are created.
- Confirm rerun/resume does not duplicate completed stages.

Success criteria:

- Every stage has start/completion/failure events.
- A failed stage is classified and reported.
- No writes occur outside policy-allowed paths.

### Phase 2 - Existing Script Adapters

Work:

- Wrap `start-hyperframes-article-project.mjs`.
- Wrap `run-hyperframes-pipeline.mjs`.
- Wrap `validate-hyperframes-bridge.mjs`.
- Normalize command result into evaluator-compatible output.
- Do not add an independent MiniMax generation adapter in the first implementation. MiniMax remains accessible only through the existing pipeline command and evidence evaluator.

Tests:

- Run adapter dry-run mode.
- Run adapter with `--skip-dubbing` on fixture where timeline assets already exist.
- Run adapter policy simulation that includes `presentation/scripts/<project-id>-cues.json`, `presentation/public/generated/<project-id>/`, and `presentation/data/projects/<project-id>/` as allowed legacy writes.
- Verify manifest status progression is captured in trace.

Success criteria:

- Harness can execute the current pipeline without duplicating pipeline logic.
- Existing CLI behavior remains unchanged.
- Command logs and artifact hashes are captured.
- The harness does not claim arbitrary output-root support for current scripts.

### Phase 3 - Evaluator Suite

Work:

- Implement task, cue, script/outline, bridge, MiniMax evidence, reviewer, policy, and regression evaluators.
- Add normalized evaluation output.
- Define evaluator exit codes and JSON output paths consistently.

Tests:

- Feed known-good fixture and expect PASS.
- Feed malformed cues and expect FAIL with exact cue index.
- Feed missing reviewer result and expect Gate failure.
- Feed `tts-task.json`, `timeline.json`, and `narration.titles` with missing provider/mode/speed and expect MiniMax evidence evaluator failure in production mode.
- Feed secret-like values in logs and expect policy failure or redaction warning.

Success criteria:

- Evaluators can run independently from the runner.
- Gate failures include file path, check id, severity, and suggested fix.
- `validate-hyperframes-bridge.mjs` structural results are preserved and normalized.
- MiniMax provider/mode/speed checks are handled by `minimax-evidence-evaluator.mjs`, not by the bridge adapter.

### Phase 4 - Reviewer Loop

Work:

- Add reviewer prompt templates.
- Add reviewer result schema validation.
- Add runner stage for reviewer request/collection.
- Add Gate blocking when reviewer evidence is missing.
- Implement `reviewMode: manual | external_agent | fixture_only` semantics.

Tests:

- Validate fixture reviewer result in `fixture_only` mode and confirm it is not production approval.
- Simulate PASS reviewer result in `manual` or `external_agent` mode.
- Simulate FAIL reviewer result and verify runner blocks success.
- Simulate reviewer timeout/missing output and verify production Gate is `BLOCKED`.

Success criteria:

- Final Handoff Gate cannot pass without reviewer evidence.
- CI can test reviewer-result evaluator behavior without pretending a synthetic reviewer approved production output.
- Reviewer outputs are read-only and stored in run artifacts.
- Reports list reviewer scope, evidence, and unresolved findings.

### Phase 5 - Policy And Sandbox Enforcement

Work:

- Add default, CI, and full-pipeline policies.
- Add write allowlist checks.
- Add command allowlist checks.
- Add secret redaction rules.

Tests:

- Attempt a synthetic write outside active project and expect policy failure.
- Attempt a synthetic legacy write to the known `presentation/` paths and expect allow/deny according to selected lane policy.
- Attempt a non-allowed command in dry-run trace and expect policy failure.
- Ensure MiniMax API keys are not printed in generated reports.

Success criteria:

- Policy denial happens before risky command execution where possible.
- All denied operations are traceable.
- CI policy can run safely without real MiniMax calls.

### Phase 6 - Experiments And Reports

Work:

- Add experiment schema and matrix example.
- Add experiment runner or report aggregator.
- Add Markdown and JSON report templates.

Tests:

- Run two dry-run variants and generate an experiment report.
- Verify report compares evaluator scores, Gate status, runtime, and artifacts.

Success criteria:

- A reviewer or maintainer can compare task variants without opening every artifact manually.
- Experiment reports identify winning/failed variants and why.

### Phase 7 - CI/Regression Integration

Work:

- Add `agent-harness/ci/harness-regression.mjs`.
- Add three explicit lanes: `schema-only`, `committed-offline`, and `real-full-e2e`.
- Add committed offline fixture smoke checks.
- Optionally add GitHub Actions or local CI documentation if a CI provider is later adopted.

Tests:

- Run schema-only lane locally.
- Run committed offline fixture lane locally.
- Run real full E2E lane only with explicit `--allow-real-minimax` and full-pipeline policy.
- Break fixture cues intentionally and verify CI fails.
- Remove one required offline fixture asset and verify committed offline lane fails with a missing asset message.
- Restore fixture and verify CI passes.

Success criteria:

- A clean checkout can run schema-only regression without paid API calls.
- A clean checkout can run committed offline fixture regression once fixture assets are committed.
- Full pipeline checks remain available locally and include HyperFrames `lint`, `validate`, and `inspect`; render remains optional.
- Regression failures point to schema, policy, evaluator, bridge, or reviewer categories.

## 15. Final Completion Success Metrics

The upgrade is complete when all of the following are true:

- A task can be started from a structured `task.json`.
- The runner can execute or dry-run the article-to-HyperFrames workflow through existing scripts.
- Every run creates `trace.jsonl`, `commands.jsonl`, `artifacts.json`, `evaluations.json`, reviewer results, and a Markdown report.
- Evaluators cover task schema, cues, script/outline presence, MiniMax evidence, HyperFrames bridge, reviewer evidence, policy, and regression.
- Reviewer-required Gates fail closed when reviewer output is missing or FAIL.
- Policy prevents accidental writes outside the active project/run scope.
- Schema-only CI regression runs without real MiniMax calls or fixture media.
- At least one committed offline fixture, preferably copied from `gold-slow-selloff`, passes the committed offline lane.
- Real full E2E requires explicit MiniMax enablement and production-eligible reviewer mode.
- Full local pipeline can still run with existing commands:

```powershell
node tools/run-hyperframes-pipeline.mjs --project gold-slow-selloff --theme bold-signal --skip-dubbing
node tools/validate-hyperframes-bridge.mjs --project gold-slow-selloff
```

- Full local harness Gate includes:

```powershell
cd hyperframes/gold-slow-selloff
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
```

## 16. Risks And Rollback Strategy

Risk: Harness duplicates pipeline logic.

- Mitigation: keep existing scripts as adapters; do not reimplement MiniMax or HyperFrames generation in the harness.
- Rollback: disable harness runner and continue using existing `tools/*.mjs` commands.

Risk: Evaluators become too strict and block useful work.

- Mitigation: separate `warning`, `fail`, and `gate` severity.
- Rollback: lower non-Gate checks to warning while keeping `WORKFLOW.md` hard Gates intact.

Risk: Reviewer automation is unavailable in some environments.

- Mitigation: treat reviewer absence as an explicit blocked Gate, matching the current workflow.
- Rollback: allow dry-run reports to show `blocked_by_missing_reviewer`, but do not mark production success.

Risk: Real MiniMax calls make CI slow, expensive, or flaky.

- Mitigation: CI policy defaults to fixture/dry-run and existing asset validation.
- Rollback: disable full-pipeline CI lane and keep it as local/manual only.

Risk: Current pipeline writes fixed legacy paths under `presentation/`.

- Mitigation: model these paths explicitly in full-pipeline policy and keep schema/offline fixture lanes from executing the pipeline.
- Rollback: use dedicated smoke project ids or run existing scripts manually until output-root support is added.

Risk: Trace/logs leak secrets.

- Mitigation: redact environment values and known API-key patterns before writing command logs or reports.
- Rollback: stop persisting raw stdout/stderr and keep only summarized command status.

Risk: Runtime outputs pollute the repository.

- Mitigation: keep `runs/**` ignored by default and commit only selected fixtures/reports.
- Rollback: delete generated run folders without touching `content/`, `hyperframes/`, or source scripts.

Risk: Policy blocks legitimate existing workflow edits.

- Mitigation: support explicit policy profiles: `default`, `ci`, and `full-pipeline`.
- Rollback: run existing scripts directly until policy allowlists are adjusted.

## 17. Recommended First Milestone

The first practical milestone should be small and measurable:

1. Add schemas and example tasks that include `reviewMode`, `offlineMode`, `fixtureMode`, and `allowRealMiniMax`.
2. Add a dry-run runner that writes trace/report files.
3. Add only the first script adapters: start-project, pipeline, and bridge validator.
4. Add cue, bridge, MiniMax evidence, policy, and reviewer-result evaluators.
5. Add schema-only and committed offline fixture regression commands.

Explicitly out of scope for the first milestone:

- Independent MiniMax generation adapter.
- Arbitrary output-root support for current scripts.
- Automated production reviewer integration beyond `manual` result collection.
- Mandatory video render in CI.

This milestone proves the harness model without changing the production video pipeline or reimplementing MiniMax generation.
