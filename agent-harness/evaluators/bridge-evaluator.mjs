#!/usr/bin/env node
import { existsSync } from "node:fs";
import {
  artifactInfo,
  check,
  evaluatorMain,
  loadTask,
  makeEvaluation,
  readJson,
  readText,
  resolveRepoPath,
  taskPaths,
} from "../lib/harness-lib.mjs";

function countMatches(text, pattern) {
  return (text.match(pattern) ?? []).length;
}

await evaluatorMain({
  name: "bridge-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const checks = [];
    const evidence = {};

    const required = [
      `${paths.hyperframes}/DESIGN.md`,
      `${paths.hyperframes}/README.md`,
      paths.hyperframesProject,
      paths.hyperframesIndex,
      paths.hyperframesNarration,
      paths.hyperframesTimeline,
      paths.hyperframesStoryboard,
      `${paths.hyperframes}/theme/DESIGN.md`,
      `${paths.hyperframes}/theme/hyperframes.css`,
      `${paths.hyperframes}/theme/motion.json`,
      paths.cues,
      paths.ttsTask,
    ];

    const artifacts = [];
    for (const relative of required) {
      const info = await artifactInfo(relative);
      artifacts.push(info);
      checks.push(check(
        `bridge.required.${relative}`,
        info.exists ? "pass" : "fail",
        info.exists ? `Found ${relative}` : `Missing ${relative}`,
        `Restore ${relative} in the fixture or workspace project.`,
      ));
    }
    evidence.artifacts = artifacts;

    const indexPath = resolveRepoPath(paths.hyperframesIndex);
    const timelinePath = resolveRepoPath(paths.hyperframesTimeline);
    const projectPath = resolveRepoPath(paths.hyperframesProject);
    if (!existsSync(indexPath) || !existsSync(timelinePath) || !existsSync(projectPath)) {
      return makeEvaluation({ name: "bridge-evaluator", checks, inputFiles: [relPath, ...required], evidence });
    }

    const html = await readText(indexPath);
    const timeline = await readJson(timelinePath);
    const project = await readJson(projectPath);
    const cueCount = timeline.entries?.length ?? 0;
    const captionCount = countMatches(html, /class="caption hf-subtitle"/g);
    evidence.cueCount = cueCount;
    evidence.captionCount = captionCount;
    evidence.totalDuration = timeline.totalDuration;

    checks.push(check(
      "bridge.project_id",
      html.includes(`data-composition-id="${task.projectId}"`) && project.projectId === task.projectId
        ? "pass"
        : "fail",
      `HTML/project id should be ${task.projectId}.`,
      "Regenerate or fix HyperFrames project metadata.",
    ));
    checks.push(check(
      "bridge.duration",
      html.includes(`data-duration="${timeline.totalDuration}"`) && Number(project.totalDuration) === Number(timeline.totalDuration)
        ? "pass"
        : "fail",
      `Timeline duration ${timeline.totalDuration}, project duration ${project.totalDuration}.`,
      "Sync project.json and index.html with timeline.json.",
    ));
    checks.push(check(
      "bridge.audio_reference",
      html.includes('src="assets/narration.mp3"') && project.sourceNarration === "assets/narration.mp3"
        ? "pass"
        : "fail",
      "Expected HyperFrames audio reference assets/narration.mp3.",
      "Ensure index.html and project.json reference assets/narration.mp3.",
    ));
    checks.push(check(
      "bridge.timeline_registration",
      html.includes(`window.__timelines["${task.projectId}"]`) ? "pass" : "fail",
      "Timeline should be registered on window.__timelines.",
      "Regenerate HyperFrames index.",
    ));
    checks.push(check(
      "bridge.gsap_present",
      html.includes("gsap.timeline") ? "pass" : "fail",
      "GSAP timeline usage should be present.",
      "Regenerate or refine HyperFrames index with GSAP timeline.",
    ));
    checks.push(check(
      "bridge.no_auto_alpha",
      !html.includes("autoAlpha") ? "pass" : "fail",
      "autoAlpha should not be used in generated HyperFrames output.",
      "Replace autoAlpha usage with supported opacity/visibility logic.",
    ));
    checks.push(check(
      "bridge.caption_count",
      captionCount === cueCount ? "pass" : "fail",
      `Caption count ${captionCount}, timeline entries ${cueCount}.`,
      "Sync captions with timeline entries.",
    ));

    if (task.successMetrics?.expectedCueCount) {
      checks.push(check(
        "bridge.expected_cue_count",
        cueCount === Number(task.successMetrics.expectedCueCount) ? "pass" : "fail",
        `Expected ${task.successMetrics.expectedCueCount}, found ${cueCount}.`,
        "Update fixture baseline or regenerate timeline.",
      ));
    }

    return makeEvaluation({ name: "bridge-evaluator", checks, inputFiles: [relPath, ...required], evidence });
  },
});
