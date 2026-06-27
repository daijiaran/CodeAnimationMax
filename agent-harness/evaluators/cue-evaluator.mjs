#!/usr/bin/env node
import { existsSync } from "node:fs";
import {
  check,
  evaluatorMain,
  loadTask,
  makeEvaluation,
  readJson,
  resolveRepoPath,
  taskPaths,
  visibleLength,
} from "../lib/harness-lib.mjs";

await evaluatorMain({
  name: "cue-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const cuesPath = resolveRepoPath(paths.cues);
    const checks = [];
    const evidence = { cueFile: paths.cues };

    if (!existsSync(cuesPath)) {
      checks.push(check("cue.file_exists", "fail", `Missing ${paths.cues}`, "Create cues.json before running this gate."));
      return makeEvaluation({ name: "cue-evaluator", checks, inputFiles: [relPath, paths.cues], evidence });
    }

    const cues = await readJson(cuesPath);
    const maxVisible = Number(task.successMetrics?.maxCueVisibleChars ?? 30);
    checks.push(check(
      "cue.array",
      Array.isArray(cues) && cues.length > 0 ? "pass" : "fail",
      Array.isArray(cues) ? `Cue count: ${cues.length}` : "cues.json is not an array.",
      "Write cues.json as a non-empty array.",
    ));

    if (!Array.isArray(cues)) {
      return makeEvaluation({ name: "cue-evaluator", checks, inputFiles: [relPath, paths.cues], evidence });
    }

    const missing = [];
    const tooLong = [];
    const ordering = [];
    const duplicates = [];
    const seenTexts = new Map();
    let previous = null;

    cues.forEach((cue, index) => {
      for (const key of ["chapter", "step", "title", "text"]) {
        if (cue[key] === undefined || cue[key] === null || cue[key] === "") missing.push(`${index + 1}.${key}`);
      }
      const length = visibleLength(cue.text);
      if (length > maxVisible) tooLong.push(`${index + 1}:${length}`);
      const current = [Number(cue.chapter), Number(cue.step)];
      if (previous && (current[0] < previous[0] || (current[0] === previous[0] && current[1] < previous[1]))) {
        ordering.push(`${index + 1}`);
      }
      previous = current;
      const textKey = String(cue.text ?? "").trim();
      if (textKey) {
        if (seenTexts.has(textKey)) duplicates.push(`${seenTexts.get(textKey) + 1}/${index + 1}`);
        else seenTexts.set(textKey, index);
      }
    });

    checks.push(check(
      "cue.required_fields",
      missing.length === 0 ? "pass" : "fail",
      missing.length === 0 ? "All cues include chapter, step, title, and text." : `Missing fields: ${missing.join(", ")}`,
      "Fill missing cue fields.",
    ));
    checks.push(check(
      "cue.visible_length",
      tooLong.length === 0 ? "pass" : "fail",
      tooLong.length === 0 ? `All cue text <= ${maxVisible} visible characters.` : `Too long cues: ${tooLong.join(", ")}`,
      `Split or shorten cue text to <= ${maxVisible} visible characters.`,
    ));
    checks.push(check(
      "cue.ordering",
      ordering.length === 0 ? "pass" : "fail",
      ordering.length === 0 ? "Cue chapter/step order is non-decreasing." : `Out-of-order cue indices: ${ordering.join(", ")}`,
      "Sort cues by chapter then step.",
    ));
    checks.push(check(
      "cue.duplicate_text",
      duplicates.length === 0 ? "pass" : "warning",
      duplicates.length === 0 ? "No duplicate cue text found." : `Duplicate cue pairs: ${duplicates.join(", ")}`,
      "Confirm duplicates are intentional or rewrite repeated cue text.",
      duplicates.length === 0 ? "gate" : "warning",
    ));

    if (task.successMetrics?.expectedCueCount) {
      checks.push(check(
        "cue.expected_count",
        cues.length === Number(task.successMetrics.expectedCueCount) ? "pass" : "fail",
        `Expected ${task.successMetrics.expectedCueCount}, found ${cues.length}.`,
        "Update fixture baseline or cue file.",
      ));
    }

    evidence.cueCount = cues.length;
    evidence.maxVisibleChars = maxVisible;
    return makeEvaluation({ name: "cue-evaluator", checks, inputFiles: [relPath, paths.cues], evidence });
  },
});
