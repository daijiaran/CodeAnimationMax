#!/usr/bin/env node
import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import {
  check,
  ensureDir,
  makeEvaluation,
  nowIso,
  parseArgs,
  readJson,
  repoRelative,
  repoRoot,
  resolveRepoPath,
  spawnNode,
  validatePolicyShape,
  validateReviewerResultShape,
  validateTaskShape,
  writeJson,
} from "../lib/harness-lib.mjs";

const args = parseArgs();

async function listJsonFiles(dir) {
  const root = resolveRepoPath(dir);
  const entries = await readdir(root, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json")).map((entry) => path.join(root, entry.name));
}

async function runSchemaOnly() {
  const runId = `schema-only-${nowIso().replace(/[-:]/gu, "").replace(/\..+$/u, "").replace("T", "-")}`;
  const runDir = path.join(repoRoot, "agent-harness", "runs", runId);
  await mkdir(path.join(runDir, "evaluations"), { recursive: true });
  const checks = [];

  for (const filePath of await listJsonFiles("agent-harness/schemas")) {
    try {
      const value = await readJson(filePath);
      checks.push(check(`schema.valid_json.${path.basename(filePath)}`, value.$schema ? "pass" : "fail", value.$schema ? `${repoRelative(filePath)} is valid JSON schema-like data.` : "Missing $schema.", "Fix JSON syntax/schema metadata."));
    } catch (error) {
      checks.push(check(`schema.valid_json.${path.basename(filePath)}`, "error", error.message, "Fix JSON syntax."));
    }
  }

  for (const filePath of await listJsonFiles("agent-harness/policies")) {
    const policy = await readJson(filePath);
    const errors = validatePolicyShape(policy);
    checks.push(check(
      `policy.shape.${path.basename(filePath)}`,
      errors.length === 0 ? "pass" : "fail",
      errors.length === 0 ? `${repoRelative(filePath)} is valid.` : errors.join(" "),
      "Fix policy fields.",
    ));
  }

  const taskFiles = [
    ...await listJsonFiles("agent-harness/tasks"),
    resolveRepoPath("agent-harness/fixtures/gold-slow-selloff/task.json"),
  ];
  for (const filePath of taskFiles) {
    const task = await readJson(filePath);
    const errors = validateTaskShape(task).errors;
    checks.push(check(
      `task.shape.${path.basename(filePath)}`,
      errors.length === 0 ? "pass" : "fail",
      errors.length === 0 ? `${repoRelative(filePath)} is valid.` : errors.join(" "),
      "Fix task fields.",
    ));
    if (task.execution?.fixtureMode === "schema_only") {
      checks.push(check(
        `task.schema_only_non_production.${path.basename(filePath)}`,
        task.narration?.allowRealMiniMax === false ? "pass" : "fail",
        "schema_only tasks must not allow real MiniMax.",
        "Set narration.allowRealMiniMax false.",
      ));
    }
  }

  const reviewer = await readJson(resolveRepoPath("agent-harness/fixtures/gold-slow-selloff/reviewer-results/final-handoff-reviewer.json"));
  const reviewerErrors = validateReviewerResultShape(reviewer);
  checks.push(check(
    "reviewer.fixture_schema",
    reviewerErrors.length === 0 ? "pass" : "fail",
    reviewerErrors.length === 0 ? "Fixture reviewer result is schema-valid." : reviewerErrors.join(" "),
    "Fix fixture reviewer result.",
  ));
  checks.push(check(
    "reviewer.fixture_not_production",
    reviewer.productionEligible === false ? "pass" : "fail",
    "Fixture-only reviewer result must not claim production approval.",
    "Set productionEligible false.",
  ));

  const result = makeEvaluation({
    name: "harness-regression-schema-only",
    checks,
    inputFiles: [
      "agent-harness/schemas",
      "agent-harness/tasks",
      "agent-harness/policies",
      "agent-harness/fixtures/gold-slow-selloff/reviewer-results/final-handoff-reviewer.json",
    ],
    evidence: { lane: "schema-only" },
  });
  await writeJson(path.join(runDir, "evaluations", "schema-only.json"), result);
  await writeJson(path.join(runDir, "evaluations.json"), [result]);
  await writeJson(path.join(runDir, "run.json"), {
    schemaVersion: "1.0",
    runId,
    taskId: "schema-only",
    status: result.status === "pass" || result.status === "warning" ? "pass" : result.status,
    createdAt: nowIso(),
    completedAt: nowIso(),
    paths: { runDir: repoRelative(runDir) },
  });
  console.log(`Schema-only regression: ${result.status}`);
  console.log(`Run dir: ${repoRelative(runDir)}`);
  return result.status === "pass" || result.status === "warning" ? 0 : result.status === "fail" || result.status === "blocked" ? 1 : 2;
}

async function runCommittedOffline() {
  const fixture = String(args.fixture ?? "gold-slow-selloff");
  const fixtureRoot = `agent-harness/fixtures/${fixture}`;
  const expectedPath = `${fixtureRoot}/expected-artifacts.json`;
  if (!existsSync(resolveRepoPath(expectedPath))) {
    console.error(`Missing committed fixture baseline: ${expectedPath}`);
    return 1;
  }

  const expected = await readJson(resolveRepoPath(expectedPath));
  const missing = [];
  for (const relative of expected.requiredFiles ?? []) {
    const filePath = `${fixtureRoot}/${relative}`;
    if (!existsSync(resolveRepoPath(filePath))) missing.push(filePath);
  }
  if (missing.length > 0) {
    console.error(`Committed offline fixture is missing required files:\n${missing.map((item) => `- ${item}`).join("\n")}`);
    return 1;
  }

  const runId = `committed-offline-${fixture}-${nowIso().replace(/[-:]/gu, "").replace(/\..+$/u, "").replace("T", "-")}`;
  const child = spawnNode("agent-harness/runners/agent-runner.mjs", [
    "--task",
    `${fixtureRoot}/task.json`,
    "--policy",
    "agent-harness/policies/ci.policy.json",
    "--fixture",
    fixture,
    "--run-id",
    runId,
    "--dry-run",
  ]);
  process.stdout.write(child.stdout);
  process.stderr.write(child.stderr);
  return child.status;
}

async function main() {
  const lane = String(args.lane ?? "schema-only");
  await ensureDir(path.join(repoRoot, "agent-harness", "runs"));
  if (lane === "schema-only") process.exit(await runSchemaOnly());
  if (lane === "committed-offline") process.exit(await runCommittedOffline());
  if (lane === "real-full-e2e") {
    console.error("real-full-e2e is intentionally not enabled in the first milestone CI. Use agent-runner with --allow-real-minimax locally.");
    process.exit(2);
  }
  console.error(`Unknown --lane ${lane}`);
  process.exit(2);
}

main().catch((error) => {
  console.error(`[harness-regression] ${error.message}`);
  process.exit(2);
});
