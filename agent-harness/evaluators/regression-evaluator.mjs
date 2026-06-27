#!/usr/bin/env node
import { existsSync } from "node:fs";
import path from "node:path";
import {
  check,
  evaluatorMain,
  loadTask,
  makeEvaluation,
  readJson,
  resolveRepoPath,
  taskPaths,
} from "../lib/harness-lib.mjs";

await evaluatorMain({
  name: "regression-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const fixture = args.fixture ?? task.projectId;
    const expectedPath = `agent-harness/fixtures/${fixture}/expected-artifacts.json`;
    const checks = [];
    const evidence = { fixture, expectedPath };

    if (!existsSync(resolveRepoPath(expectedPath))) {
      checks.push(check("regression.baseline_exists", "fail", `Missing ${expectedPath}`, "Create expected-artifacts.json for the fixture."));
      return makeEvaluation({ name: "regression-evaluator", checks, inputFiles: [relPath, expectedPath], evidence });
    }

    const expected = await readJson(resolveRepoPath(expectedPath));
    const fixtureRoot = `agent-harness/fixtures/${fixture}`;
    const missing = [];
    for (const relative of expected.requiredFiles ?? []) {
      const filePath = path.posix.join(fixtureRoot, relative);
      if (!existsSync(resolveRepoPath(filePath))) missing.push(filePath);
    }
    checks.push(check(
      "regression.required_files",
      missing.length === 0 ? "pass" : "fail",
      missing.length === 0 ? "All required fixture files are present." : `Missing: ${missing.join(", ")}`,
      "Restore committed offline fixture files.",
    ));

    const cuesPath = resolveRepoPath(paths.cues);
    const timelinePath = resolveRepoPath(paths.timeline);
    const projectPath = resolveRepoPath(paths.hyperframesProject);
    if (existsSync(cuesPath)) {
      const cues = await readJson(cuesPath);
      checks.push(check(
        "regression.cue_count",
        cues.length === expected.expected?.cueCount ? "pass" : "fail",
        `Cue count ${cues.length}, expected ${expected.expected?.cueCount}.`,
        "Update cue file or expected baseline.",
      ));
      evidence.cueCount = cues.length;
    }
    if (existsSync(timelinePath)) {
      const timeline = await readJson(timelinePath);
      checks.push(check(
        "regression.total_duration",
        Math.abs(Number(timeline.totalDuration) - Number(expected.expected?.totalDuration)) < 0.001 ? "pass" : "fail",
        `Duration ${timeline.totalDuration}, expected ${expected.expected?.totalDuration}.`,
        "Update timeline or expected baseline.",
      ));
      evidence.totalDuration = timeline.totalDuration;
    }
    if (existsSync(projectPath)) {
      const project = await readJson(projectPath);
      checks.push(check(
        "regression.layout",
        project.layoutProfile === expected.expected?.layoutProfile ? "pass" : "fail",
        `Layout ${project.layoutProfile}, expected ${expected.expected?.layoutProfile}.`,
        "Update project.json or expected baseline.",
      ));
      evidence.layoutProfile = project.layoutProfile;
    }

    return makeEvaluation({
      name: "regression-evaluator",
      checks,
      inputFiles: [relPath, expectedPath],
      evidence,
    });
  },
});
