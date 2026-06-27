# Agent Harness

This harness adds structured, traceable checks around the existing CodeAnimationMax HyperFrames workflow.

It does not replace the production pipeline:

- project creation still goes through `tools/start-hyperframes-article-project.mjs`
- MiniMax generation still goes through `tools/run-hyperframes-pipeline.mjs`
- bridge validation still has a wrapper around `tools/validate-hyperframes-bridge.mjs`
- offline CI validates committed fixture evidence and never calls MiniMax

## Lanes

Run schema and contract checks only:

```powershell
node agent-harness/ci/harness-regression.mjs --lane schema-only
```

Run the committed offline fixture:

```powershell
node agent-harness/ci/harness-regression.mjs --lane committed-offline --fixture gold-slow-selloff
```

Run a dry-run skeleton directly:

```powershell
node agent-harness/runners/agent-runner.mjs --task agent-harness/tasks/article-to-hyperframes.example.task.json --policy agent-harness/policies/ci.policy.json --dry-run
```

Every runner execution writes:

```text
agent-harness/runs/<run-id>/
  task.json
  run.json
  trace.jsonl
  commands.jsonl
  commands/
  artifacts.json
  evaluations/
  evaluations.json
  reviewer-results.json
  reviewer-results/
  report.md
```

For `committed_offline` or `fixture_only` runs, both `run.json` and `report.md` include:

```text
not_production_reviewer_approval
```

This means fixture reviewer PASS results validate harness plumbing only; they do not approve production delivery.

## First Milestone Scope

Included:

- task, run, trace, evaluation, reviewer-result, and policy schemas
- example task/policies/prompts/reviewer templates
- dry-run runner with trace/report outputs
- start-project, pipeline, and bridge-validator adapters
- task, cue, script/outline, bridge, MiniMax evidence, reviewer, policy, and regression evaluators
- schema-only and committed-offline CI commands

The policy evaluator also fails offline policies when command traces, adapter result JSON, stdout/stderr/log files, URLs, MiniMax API endpoints, `fetch`/`curl`/HTTP(S) intent, or unredacted secret-like values are detected.

Out of scope:

- independent MiniMax generation adapters
- arbitrary output-root support for existing scripts
- automatic production reviewer integration
- mandatory CI video rendering
