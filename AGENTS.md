# AGENTS.md

## Article To HyperFrames Workflow

When the user asks to turn an article into a HyperFrames demo animation video, use the current repository's `video-core + agent-harness` workflow by default.

Required behavior:

- Read `WORKFLOW.md`, `video-core/AGENT_ENTRY.md`, and `agent-harness/README.md` before implementation.
- Use an engineer Agent plus a read-only reviewer Agent for the workflow loop.
- Validate against the relevant Gates; fix failures, and report blockers instead of pretending completion.
- Final narration must use MiniMax unless the user explicitly changes the requirement.
- Default MiniMax narration speed is `1.3`.
- Each subtitle/cue `text` must be at most 30 visible characters.
- Final HyperFrames output belongs in `hyperframes/<projectId>/`.
- Final response must include the preview URL, render command, validation results, Agent/reviewer status, and remaining risks.

## Harness Boundaries

- `agent-harness` wraps and evaluates the existing workflow; it must not replace the production pipeline.
- Real MiniMax generation must flow through `tools/run-hyperframes-pipeline.mjs`.
- Do not add an independent MiniMax generation adapter unless the user explicitly asks for that follow-up project.
- `fixture_only` reviewer results are not production approval; reports must preserve `not_production_reviewer_approval` for fixture lanes.
- If MiniMax credentials, network access, reviewer availability, or Gate evidence is missing, mark the workflow blocked.
