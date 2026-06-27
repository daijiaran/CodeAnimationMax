#!/usr/bin/env node
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  appendJsonl,
  artifactInfo,
  ensureDir,
  listFilesRecursive,
  loadPolicy,
  loadTask,
  nowIso,
  parseArgs,
  readJson,
  repoRelative,
  repoRoot,
  resolveRepoPath,
  spawnNode,
  taskPaths,
  toPosixPath,
  writeJson,
} from "../lib/harness-lib.mjs";

const args = parseArgs();

const evaluatorScripts = {
  task_schema: "task-schema-evaluator.mjs",
  cue: "cue-evaluator.mjs",
  script_outline: "script-outline-evaluator.mjs",
  bridge: "bridge-evaluator.mjs",
  minimax_evidence: "minimax-evidence-evaluator.mjs",
  reviewer: "reviewer-evaluator.mjs",
  policy: "policy-evaluator.mjs",
  regression: "regression-evaluator.mjs",
};

function runIdFor(taskId) {
  const stamp = new Date().toISOString().replace(/[-:]/gu, "").replace(/\..+$/u, "").replace("T", "-");
  return `${taskId}-${stamp}`;
}

function runPath(runDir, fileName) {
  return path.join(runDir, fileName);
}

async function copyReviewerResults(effectiveTask, runDir) {
  const sourceDir = effectiveTask.paths?.reviewerResultsDir;
  const outDir = path.join(runDir, "reviewer-results");
  await ensureDir(outDir);

  if (!sourceDir || !existsSync(resolveRepoPath(sourceDir))) {
    await writeFile(path.join(outDir, "README.md"), "Reviewer results were not available for this run.\n", "utf8");
    return repoRelative(outDir);
  }

  const entries = await readdir(resolveRepoPath(sourceDir), { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile()) {
      await copyFile(path.join(resolveRepoPath(sourceDir), entry.name), path.join(outDir, entry.name));
    }
  }
  return repoRelative(outDir);
}

async function aggregateReviewerResults(runDir, reviewerResultsDir) {
  const aggregatePath = path.join(runDir, "reviewer-results.json");
  const dirPath = resolveRepoPath(reviewerResultsDir);
  const resultFiles = existsSync(dirPath)
    ? (await listFilesRecursive(dirPath)).filter((filePath) => filePath.endsWith(".json"))
    : [];
  const results = [];
  const errors = [];
  for (const filePath of resultFiles) {
    try {
      results.push({
        source: repoRelative(filePath),
        result: await readJson(filePath),
      });
    } catch (error) {
      errors.push({ source: repoRelative(filePath), error: error.message });
    }
  }
  const aggregate = {
    status: resultFiles.length === 0 ? "empty" : errors.length > 0 ? "error" : "present",
    count: results.length,
    results,
    errors,
    generatedAt: nowIso(),
  };
  await writeJson(aggregatePath, aggregate);
  return {
    path: repoRelative(aggregatePath),
    aggregate,
  };
}

async function trace(runId, tracePath, type, details = {}, stage = null) {
  await appendJsonl(tracePath, {
    runId,
    type,
    stage,
    details,
    timestamp: nowIso(),
  });
}

async function recordCommand(runId, commandsPath, entry) {
  await appendJsonl(commandsPath, {
    runId,
    type: "command.completed",
    timestamp: nowIso(),
    ...entry,
  });
}

async function runNodeCommand({ runId, commandsPath, script, argv, outFile, expectedWrites = [] }) {
  const startedAt = nowIso();
  const child = spawnNode(script, argv);
  const completedAt = nowIso();
  const entry = {
    command: {
      command: "node",
      argv: [script, ...argv],
      cwd: ".",
      expectedWrites,
    },
    startedAt,
    completedAt,
    exitCode: child.status,
    stdoutPath: outFile ? repoRelative(outFile) : null,
    stderr: child.stderr,
  };
  await recordCommand(runId, commandsPath, entry);
  return child;
}

async function runAdapter({ runId, runDir, commandsPath, taskPath, adapterName, script }) {
  const outFile = path.join(runDir, "commands", `${adapterName}.json`);
  await ensureDir(path.dirname(outFile));
  const child = await runNodeCommand({
    runId,
    commandsPath,
    script: `agent-harness/adapters/${script}`,
    argv: ["--task", taskPath, "--dry-run", "--out", outFile],
    outFile,
    expectedWrites: [repoRelative(outFile)],
  });
  return { adapterName, outFile, exitCode: child.status };
}

async function runEvaluator({ runId, runDir, commandsPath, taskPath, gate, policyPath, fixture }) {
  const script = evaluatorScripts[gate];
  if (!script) return null;
  const outFile = path.join(runDir, "evaluations", `${gate}.json`);
  await ensureDir(path.dirname(outFile));
  const argv = ["--task", taskPath, "--out", outFile];
  if (gate === "policy") {
    argv.push("--policy", policyPath, "--commands", repoRelative(commandsPath));
  }
  if (gate === "regression" && fixture) {
    argv.push("--fixture", fixture);
  }
  const child = await runNodeCommand({
    runId,
    commandsPath,
    script: `agent-harness/evaluators/${script}`,
    argv,
    outFile,
    expectedWrites: [repoRelative(outFile)],
  });
  return { gate, outFile, exitCode: child.status };
}

async function readEvaluationFiles(runDir, gates) {
  const evaluations = [];
  for (const gate of gates) {
    const filePath = path.join(runDir, "evaluations", `${gate}.json`);
    if (!existsSync(filePath)) continue;
    const value = JSON.parse(await import("node:fs/promises").then((fs) => fs.readFile(filePath, "utf8")));
    evaluations.push(value);
  }
  return evaluations;
}

function summarizeStatus(evaluations) {
  if (evaluations.some((item) => item.status === "error")) return "error";
  if (evaluations.some((item) => item.status === "blocked")) return "blocked";
  if (evaluations.some((item) => item.status === "fail")) return "fail";
  return "pass";
}

async function writeReport(runDir, runRecord, evaluations, adapterResults) {
  const lines = [
    `# Harness Run ${runRecord.runId}`,
    "",
    `- Task: ${runRecord.taskId}`,
    `- Status: ${runRecord.status}`,
    `- Fixture mode: ${runRecord.execution.fixtureMode}`,
    `- Review mode: ${runRecord.execution.reviewMode}`,
    `- Offline mode: ${runRecord.execution.offlineMode}`,
    `- Reviewer approval: ${runRecord.reviewerApproval.notice}`,
    "",
    "## Adapters",
    "",
  ];
  if (adapterResults.length === 0) {
    lines.push("- No external project/pipeline adapters executed for this lane.");
  } else {
    for (const adapter of adapterResults) lines.push(`- ${adapter.adapterName}: exit ${adapter.exitCode}`);
  }
  lines.push("", "## Evaluations", "");
  for (const evaluation of evaluations) {
    lines.push(`- ${evaluation.name}: ${evaluation.status} (${evaluation.checks.length} checks)`);
  }
  lines.push("", "## Files", "");
  lines.push("- `trace.jsonl`");
  lines.push("- `commands.jsonl`");
  lines.push("- `artifacts.json`");
  lines.push("- `evaluations.json`");
  lines.push("- `reviewer-results.json`");
  lines.push("- `reviewer-results/`");
  await writeFile(path.join(runDir, "report.md"), `${lines.join("\n")}\n`, "utf8");
}

async function main() {
  if (!args.task) throw new Error("Missing --task <task.json>");
  const originalTaskPath = String(args.task);
  const loaded = await loadTask(originalTaskPath);
  const baseTask = loaded.task;
  const policyPath = String(args.policy ?? baseTask.policy);
  const { policy } = await loadPolicy(policyPath);

  if (args.allowRealMinimax && policy.allowRealMiniMax !== true) {
    throw new Error("--allow-real-minimax requires a policy with allowRealMiniMax: true");
  }
  if (baseTask.narration?.allowRealMiniMax && !args.allowRealMinimax && !baseTask.execution?.offlineMode) {
    throw new Error("Real MiniMax task requires explicit --allow-real-minimax.");
  }

  const runId = String(args.runId ?? runIdFor(baseTask.taskId));
  const runDir = path.join(repoRoot, "agent-harness", "runs", runId);
  const tracePath = runPath(runDir, "trace.jsonl");
  const commandsPath = runPath(runDir, "commands.jsonl");
  await mkdir(runDir, { recursive: true });
  await ensureDir(path.join(runDir, "commands"));
  await ensureDir(path.join(runDir, "evaluations"));

  const effectiveTask = {
    ...baseTask,
    policy: policyPath,
    execution: {
      ...baseTask.execution,
      dryRun: args.dryRun === true || baseTask.execution?.dryRun === true,
    },
    paths: {
      ...baseTask.paths,
    },
  };

  await trace(runId, tracePath, "task.loaded", { task: loaded.relPath });
  await trace(runId, tracePath, "policy.loaded", { policy: policyPath });

  const reviewerResultsDir = await copyReviewerResults(effectiveTask, runDir);
  effectiveTask.paths.reviewerResultsDir = reviewerResultsDir;
  const reviewerAggregate = await aggregateReviewerResults(runDir, reviewerResultsDir);
  const effectiveTaskPath = path.join(runDir, "task.json");
  await writeJson(effectiveTaskPath, effectiveTask);
  const reviewerApprovalNotice =
    effectiveTask.execution.fixtureMode === "committed_offline" || effectiveTask.execution.reviewMode === "fixture_only"
      ? "not_production_reviewer_approval"
      : "production_reviewer_approval_required";

  const runRecord = {
    schemaVersion: "1.0",
    runId,
    taskId: effectiveTask.taskId,
    status: "running",
    createdAt: nowIso(),
    execution: effectiveTask.execution,
    policy: policy.policyId,
    reviewerApproval: {
      notice: reviewerApprovalNotice,
      productionEligible: reviewerApprovalNotice !== "not_production_reviewer_approval",
      aggregateFile: reviewerAggregate.path,
      resultCount: reviewerAggregate.aggregate.count,
    },
    paths: {
      runDir: repoRelative(runDir),
      task: repoRelative(effectiveTaskPath),
      trace: repoRelative(tracePath),
      commands: repoRelative(commandsPath),
      reviewerResults: reviewerAggregate.path,
    },
  };
  await writeJson(runPath(runDir, "run.json"), runRecord);

  const adapterResults = [];
  const fixtureMode = effectiveTask.execution.fixtureMode;
  const shouldRunAdapters = args.includeAdapters === true || (!["schema_only", "committed_offline"].includes(fixtureMode) && effectiveTask.execution.dryRun);
  if (shouldRunAdapters) {
    await trace(runId, tracePath, "stage.started", { stage: "adapter_dry_run" }, "adapter_dry_run");
    adapterResults.push(await runAdapter({ runId, runDir, commandsPath, taskPath: repoRelative(effectiveTaskPath), adapterName: "start-project", script: "start-project-adapter.mjs" }));
    adapterResults.push(await runAdapter({ runId, runDir, commandsPath, taskPath: repoRelative(effectiveTaskPath), adapterName: "hyperframes-pipeline", script: "hyperframes-pipeline-adapter.mjs" }));
    adapterResults.push(await runAdapter({ runId, runDir, commandsPath, taskPath: repoRelative(effectiveTaskPath), adapterName: "bridge-validator", script: "bridge-validator-adapter.mjs" }));
    await trace(runId, tracePath, "stage.completed", { adapterResults }, "adapter_dry_run");
  } else {
    await trace(runId, tracePath, "stage.skipped", { reason: `${fixtureMode} lane does not execute project/pipeline adapters.` }, "adapter_dry_run");
  }

  const gates = effectiveTask.gates ?? Object.keys(evaluatorScripts);
  const evaluationResults = [];
  for (const gate of gates) {
    await trace(runId, tracePath, "stage.started", { gate }, gate);
    const result = await runEvaluator({
      runId,
      runDir,
      commandsPath,
      taskPath: repoRelative(effectiveTaskPath),
      gate,
      policyPath,
      fixture: args.fixture ?? effectiveTask.projectId,
    });
    if (result) evaluationResults.push(result);
    await trace(runId, tracePath, result?.exitCode === 0 ? "stage.completed" : "stage.failed", { gate, exitCode: result?.exitCode }, gate);
  }

  const pathsToRecord = [
    repoRelative(effectiveTaskPath),
    repoRelative(tracePath),
    repoRelative(commandsPath),
    reviewerAggregate.path,
    "agent-harness/fixtures/gold-slow-selloff/expected-artifacts.json",
    ...Object.values(taskPaths(effectiveTask)).filter(Boolean),
  ];
  const artifacts = [];
  for (const item of [...new Set(pathsToRecord)]) {
    try {
      artifacts.push(await artifactInfo(item));
    } catch {
      artifacts.push({ path: toPosixPath(item), exists: false });
    }
  }
  await writeJson(runPath(runDir, "artifacts.json"), artifacts);

  const evaluations = await readEvaluationFiles(runDir, gates);
  const status = summarizeStatus(evaluations);
  await writeJson(runPath(runDir, "evaluations.json"), evaluations);
  runRecord.status = status;
  runRecord.completedAt = nowIso();
  runRecord.adapterResults = adapterResults.map((item) => ({ ...item, outFile: repoRelative(item.outFile) }));
  runRecord.evaluationSummary = evaluations.map((item) => ({ name: item.name, status: item.status, score: item.score }));
  await writeJson(runPath(runDir, "run.json"), runRecord);
  await writeReport(runDir, runRecord, evaluations, adapterResults);
  await trace(runId, tracePath, "run.completed", { status }, "report");

  console.log(`Harness run: ${repoRelative(runDir)}`);
  console.log(`Status: ${status}`);
  process.exit(status === "pass" ? 0 : status === "fail" || status === "blocked" ? 1 : 2);
}

main().catch((error) => {
  console.error(`[agent-runner] ${error.message}`);
  process.exit(2);
});
