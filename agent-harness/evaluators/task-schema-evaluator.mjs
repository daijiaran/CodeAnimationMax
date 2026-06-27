#!/usr/bin/env node
import { existsSync } from "node:fs";
import {
  artifactInfo,
  check,
  evaluatorMain,
  loadTask,
  makeEvaluation,
  resolveRepoPath,
  taskPaths,
  validatePolicyShape,
  validateTaskShape,
  readJson,
} from "../lib/harness-lib.mjs";

await evaluatorMain({
  name: "task-schema-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const shape = validateTaskShape(task);
    const checks = [];

    checks.push(check(
      "task.schema_shape",
      shape.errors.length === 0 ? "pass" : "fail",
      shape.errors.length === 0 ? "Task contains required harness fields." : shape.errors.join(" "),
      "Fix task fields to match agent-harness/schemas/task.schema.json.",
    ));

    if (shape.warnings.length > 0) {
      checks.push(check(
        "task.schema_warnings",
        "warning",
        shape.warnings.join(" "),
        "Add optional contract fields for better reports.",
        "warning",
      ));
    }

    const policyPath = task.policy;
    let policyErrors = [];
    if (!policyPath || !existsSync(resolveRepoPath(policyPath))) {
      checks.push(check("task.policy_exists", "fail", `Policy not found: ${policyPath}`, "Point task.policy at an existing policy JSON."));
    } else {
      const policy = await readJson(resolveRepoPath(policyPath));
      policyErrors = validatePolicyShape(policy);
      checks.push(check(
        "task.policy_shape",
        policyErrors.length === 0 ? "pass" : "fail",
        policyErrors.length === 0 ? `Policy exists: ${policyPath}` : policyErrors.join(" "),
        "Fix policy shape.",
      ));
      if (task.narration?.allowRealMiniMax && !policy.allowRealMiniMax) {
        checks.push(check(
          "task.minimax_policy_alignment",
          "fail",
          "Task allows real MiniMax but selected policy denies it.",
          "Use full-pipeline policy or set narration.allowRealMiniMax false.",
        ));
      } else {
        checks.push(check(
          "task.minimax_policy_alignment",
          "pass",
          "MiniMax permission is aligned with policy.",
          "",
        ));
      }
    }

    const sourceFiles = [paths.article, paths.script, paths.outline, paths.cues].filter(Boolean);
    for (const sourceFile of sourceFiles) {
      const exists = existsSync(resolveRepoPath(sourceFile));
      const optionalInSchemaOnly = task.execution?.fixtureMode === "schema_only" && sourceFile !== paths.article;
      checks.push(check(
        `task.path_exists.${sourceFile}`,
        exists ? "pass" : optionalInSchemaOnly ? "warning" : "fail",
        exists ? `Found ${sourceFile}` : `Missing ${sourceFile}`,
        optionalInSchemaOnly ? "No action required for schema-only lane." : `Create or point task at ${sourceFile}.`,
        optionalInSchemaOnly ? "warning" : "gate",
      ));
    }

    const artifacts = [];
    for (const sourceFile of sourceFiles) artifacts.push(await artifactInfo(sourceFile));

    return makeEvaluation({
      name: "task-schema-evaluator",
      checks,
      inputFiles: [relPath, task.policy].filter(Boolean),
      evidence: { artifacts },
    });
  },
});
