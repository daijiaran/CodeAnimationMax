#!/usr/bin/env node
import { existsSync } from "node:fs";
import {
  check,
  evaluatorMain,
  loadTask,
  makeEvaluation,
  readText,
  resolveRepoPath,
  taskPaths,
} from "../lib/harness-lib.mjs";

await evaluatorMain({
  name: "script-outline-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const checks = [];
    const evidence = {};

    const scriptPath = resolveRepoPath(paths.script);
    const outlinePath = resolveRepoPath(paths.outline);
    const articlePath = resolveRepoPath(paths.article);

    const scriptExists = existsSync(scriptPath);
    const outlineExists = existsSync(outlinePath);
    const articleExists = existsSync(articlePath);
    checks.push(check("script.file_exists", scriptExists ? "pass" : "fail", scriptExists ? `Found ${paths.script}` : `Missing ${paths.script}`, "Write script.md."));
    checks.push(check("outline.file_exists", outlineExists ? "pass" : "fail", outlineExists ? `Found ${paths.outline}` : `Missing ${paths.outline}`, "Write outline.md."));
    checks.push(check("article.file_exists", articleExists ? "pass" : "fail", articleExists ? `Found ${paths.article}` : `Missing ${paths.article}`, "Provide source article."));

    if (scriptExists) {
      const script = await readText(scriptPath);
      evidence.scriptChars = script.length;
      checks.push(check(
        "script.non_empty",
        script.trim().length >= 200 ? "pass" : "fail",
        `script.md length: ${script.trim().length} chars.`,
        "Expand script into a real spoken draft.",
      ));
      checks.push(check(
        "script.has_beats",
        script.includes("---") ? "pass" : "warning",
        script.includes("---") ? "Script contains beat separators." : "No --- beat separators found.",
        "Use --- to separate narration beats when practical.",
        script.includes("---") ? "gate" : "warning",
      ));
    }

    if (outlineExists) {
      const outline = await readText(outlinePath);
      const chapterHeadings = (outline.match(/^##\s+/gmu) ?? []).length;
      evidence.outlineChars = outline.length;
      evidence.chapterHeadings = chapterHeadings;
      checks.push(check(
        "outline.non_empty",
        outline.trim().length >= 300 ? "pass" : "fail",
        `outline.md length: ${outline.trim().length} chars.`,
        "Expand outline with chapters, steps, and information pools.",
      ));
      checks.push(check(
        "outline.chapter_coverage",
        chapterHeadings >= 2 ? "pass" : "fail",
        `Detected ${chapterHeadings} markdown chapter headings.`,
        "Add chapter headings and step plans.",
      ));
      const implementationWords = ["keyframe", "duration:", "easing:", "@keyframes"];
      const found = implementationWords.filter((word) => outline.toLowerCase().includes(word));
      checks.push(check(
        "outline.implementation_detail",
        found.length === 0 ? "pass" : "warning",
        found.length === 0 ? "Outline avoids low-level animation implementation details." : `Potential implementation terms: ${found.join(", ")}`,
        "Keep outline focused on screen content; defer CSS/keyframe specifics.",
        found.length === 0 ? "gate" : "warning",
      ));
    }

    return makeEvaluation({
      name: "script-outline-evaluator",
      checks,
      inputFiles: [relPath, paths.article, paths.script, paths.outline],
      evidence,
    });
  },
});
