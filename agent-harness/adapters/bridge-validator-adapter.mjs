#!/usr/bin/env node
import path from "node:path";
import {
  evaluatorVersion,
  parseArgs,
  repoRoot,
  spawnNode,
  loadTask,
  writeJson,
  nowIso,
} from "../lib/harness-lib.mjs";

const args = parseArgs();

function buildCommand(task) {
  return {
    cwd: ".",
    command: "node",
    argv: [
      "tools/validate-hyperframes-bridge.mjs",
      "--project",
      task.projectId,
    ],
    expectedReads: [
      `content/${task.projectId}`,
      `hyperframes/${task.projectId}`,
    ],
  };
}

async function main() {
  const { task } = await loadTask(args.task);
  const command = buildCommand(task);
  const startedAt = nowIso();
  let result;

  if (args.dryRun || task.execution?.dryRun || task.execution?.fixtureMode === "committed_offline") {
    result = {
      adapter: "bridge-validator-adapter",
      version: evaluatorVersion,
      dryRun: true,
      status: "skipped",
      startedAt,
      completedAt: nowIso(),
      command,
      exitCode: 0,
      stdout: "dry-run or committed-offline: existing bridge validator was not executed against workspace paths",
      stderr: "",
    };
  } else {
    const child = spawnNode(command.argv[0], command.argv.slice(1));
    result = {
      adapter: "bridge-validator-adapter",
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
  console.error(`[bridge-validator-adapter] ${error.message}`);
  process.exit(2);
});
