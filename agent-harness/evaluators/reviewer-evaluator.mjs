#!/usr/bin/env node
import { existsSync } from "node:fs";
import path from "node:path";
import {
  check,
  evaluatorMain,
  listFilesRecursive,
  loadTask,
  makeEvaluation,
  readJson,
  repoRelative,
  resolveRepoPath,
  taskPaths,
  validateReviewerResultShape,
} from "../lib/harness-lib.mjs";

function looksLikePath(value) {
  return /^[A-Za-z0-9_.\-\/\\]+$/u.test(String(value ?? "")) && String(value).includes("/");
}

await evaluatorMain({
  name: "reviewer-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const checks = [];
    const evidence = { reviewMode: task.execution?.reviewMode };
    const reviewerDir = paths.reviewerResults;

    if (!reviewerDir) {
      checks.push(check("reviewer.results_dir", "blocked", "No reviewerResultsDir configured.", "Set paths.reviewerResultsDir in the task."));
      return makeEvaluation({ name: "reviewer-evaluator", checks, inputFiles: [relPath], evidence });
    }

    const dirPath = resolveRepoPath(reviewerDir);
    if (!existsSync(dirPath)) {
      checks.push(check("reviewer.results_dir", "blocked", `Missing reviewer result directory: ${reviewerDir}`, "Collect reviewer result JSON before production handoff."));
      return makeEvaluation({ name: "reviewer-evaluator", checks, inputFiles: [relPath], evidence });
    }

    const resultFiles = (await listFilesRecursive(dirPath)).filter((filePath) => filePath.endsWith(".json"));
    evidence.resultFiles = resultFiles.map(repoRelative);
    checks.push(check(
      "reviewer.result_files",
      resultFiles.length > 0 ? "pass" : "blocked",
      `Reviewer result JSON files: ${resultFiles.length}.`,
      "Add at least one reviewer result JSON.",
    ));

    let productionEligiblePasses = 0;
    let fixtureOnlyPasses = 0;
    let failCount = 0;
    let evidenceProblemCount = 0;
    let requiredFixProblemCount = 0;
    for (const filePath of resultFiles) {
      const result = await readJson(filePath);
      const errors = validateReviewerResultShape(result);
      checks.push(check(
        `reviewer.schema.${path.basename(filePath)}`,
        errors.length === 0 ? "pass" : "fail",
        errors.length === 0 ? `${repoRelative(filePath)} matches reviewer schema.` : errors.join(" "),
        "Fix reviewer result JSON shape.",
      ));
      if (errors.length > 0) continue;
      if (result.status === "fail" || result.status === "blocked") failCount += 1;
      if (result.status === "pass" && result.productionEligible) productionEligiblePasses += 1;
      if (result.status === "pass" && result.reviewMode === "fixture_only") fixtureOnlyPasses += 1;
      checks.push(check(
        `reviewer.read_only.${path.basename(filePath)}`,
        result.mode === "read_only" ? "pass" : "fail",
        `Reviewer mode: ${result.mode}.`,
        "Reviewer outputs must be read-only.",
      ));
      if (result.status === "pass" && result.evidence.length === 0) {
        evidenceProblemCount += 1;
        checks.push(check(
          `reviewer.evidence_non_empty.${path.basename(filePath)}`,
          "fail",
          "PASS reviewer result has empty evidence.",
          "Add file paths or scoped evidence strings to reviewer evidence.",
        ));
      } else {
        const missingPaths = [];
        const scopedEvidence = [];
        for (const item of result.evidence) {
          if (looksLikePath(item)) {
            if (!existsSync(resolveRepoPath(item))) missingPaths.push(item);
          } else if (String(item).trim().length >= 12) {
            scopedEvidence.push(item);
          } else {
            missingPaths.push(item);
          }
        }
        if (missingPaths.length > 0) evidenceProblemCount += 1;
        checks.push(check(
          `reviewer.evidence_scope.${path.basename(filePath)}`,
          missingPaths.length === 0 ? "pass" : "fail",
          missingPaths.length === 0
            ? `Reviewer evidence accepted. Scoped text entries: ${scopedEvidence.length}. Evidence: ${result.evidence.join("; ")}`
            : `Missing or too-vague reviewer evidence: ${missingPaths.join("; ")}`,
          "Use existing repo-relative paths or clear scoped evidence strings.",
        ));
      }
      if (!Array.isArray(result.requiredFixes)) {
        requiredFixProblemCount += 1;
        checks.push(check(
          `reviewer.required_fixes.${path.basename(filePath)}`,
          "fail",
          "Reviewer result is missing requiredFixes array.",
          "Add requiredFixes, using [] only when there are no required fixes.",
        ));
      } else if (result.status === "pass" && result.requiredFixes.length > 0) {
        requiredFixProblemCount += 1;
        checks.push(check(
          `reviewer.required_fixes_clear.${path.basename(filePath)}`,
          "fail",
          `PASS reviewer result still lists required fixes: ${result.requiredFixes.join("; ")}`,
          "Resolve required fixes before reporting PASS, or set status fail/blocked.",
        ));
      } else {
        checks.push(check(
          `reviewer.required_fixes.${path.basename(filePath)}`,
          "pass",
          `requiredFixes count: ${result.requiredFixes.length}.`,
          "",
        ));
      }
    }

    if (failCount > 0) {
      checks.push(check("reviewer.no_unresolved_failures", "fail", `${failCount} reviewer result(s) are fail/blocked.`, "Resolve reviewer findings and collect a new result."));
    } else if (evidenceProblemCount > 0 || requiredFixProblemCount > 0) {
      checks.push(check("reviewer.no_unresolved_failures", "fail", `${evidenceProblemCount} evidence issue(s), ${requiredFixProblemCount} requiredFixes issue(s).`, "Fix reviewer evidence and requiredFixes."));
    } else {
      checks.push(check("reviewer.no_unresolved_failures", "pass", "No reviewer result reported fail/blocked.", ""));
    }

    if (task.execution?.reviewMode === "fixture_only") {
      checks.push(check(
        "reviewer.fixture_only_non_production",
        productionEligiblePasses === 0 && fixtureOnlyPasses > 0 ? "pass" : "fail",
        `fixture_only passes: ${fixtureOnlyPasses}; production-eligible passes: ${productionEligiblePasses}.`,
        "Fixture-only reviewer results must set productionEligible false.",
      ));
    } else if (task.successMetrics?.requireReviewerPass) {
      checks.push(check(
        "reviewer.production_pass",
        productionEligiblePasses > 0 ? "pass" : "blocked",
        `Production-eligible PASS reviewer results: ${productionEligiblePasses}.`,
        "Collect a manual or external_agent read-only reviewer PASS.",
      ));
    }

    return makeEvaluation({
      name: "reviewer-evaluator",
      checks,
      inputFiles: [relPath, ...evidence.resultFiles ?? []],
      evidence,
    });
  },
});
