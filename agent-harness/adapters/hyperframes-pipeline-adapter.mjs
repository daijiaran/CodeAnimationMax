#!/usr/bin/env node
import path from "node:path";
import {
  evaluatorVersion,
  parseArgs,
  repoRoot,
  spawnNode,
  taskPaths,
  loadTask,
  writeJson,
  nowIso,
} from "../lib/harness-lib.mjs";

const args = parseArgs();

function buildCommand(task) {
  const paths = taskPaths(task);
  const argv = [
    "tools/run-hyperframes-pipeline.mjs",
    "--project",
    task.projectId,
    "--theme",
    task.themeId,
    "--layout",
    task.layoutProfile,
  ];
  if (task.narration?.allowSkipDubbing || task.execution?.offlineMode) argv.push("--skip-dubbing");
  return {
    cwd: ".",
    command: "node",
    argv,
    expectedWrites: [
      paths.content,
      paths.hyperframes,
      `presentation/scripts/${task.projectId}-cues.json`,
      `presentation/public/generated/${task.projectId}`,
      `presentation/data/projects/${task.projectId}`,
    ],
  };
}

async function main() {
  const { task } = await loadTask(args.task);
  const command = buildCommand(task);
  const startedAt = nowIso();
  let result;

  if (args.dryRun || task.execution?.dryRun) {
    result = {
      adapter: "hyperframes-pipeline-adapter",
      version: evaluatorVersion,
      dryRun: true,
      status: "skipped",
      startedAt,
      completedAt: nowIso(),
      command,
      exitCode: 0,
      stdout: "dry-run: pipeline command was not executed",
      stderr: "",
    };
  } else {
    const child = spawnNode(command.argv[0], command.argv.slice(1));
    result = {
      adapter: "hyperframes-pipeline-adapter",
      version: evaluatorVersion,
      dryRun: false,
      status: child.status === 0 ? "pass" : "fail",
      startedAt,
      completedAt: nowIso(),
      command,
      exitCode: child.status,
      stdout: child.stdout,
      stderr: child.stderr,
    };
  }

  if (args.out) await writeJson(path.resolve(repoRoot, String(args.out)), result);
  else console.log(JSON.stringify(result, null, 2));
  process.exit(result.exitCode === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(`[hyperframes-pipeline-adapter] ${error.message}`);
  process.exit(2);
});
