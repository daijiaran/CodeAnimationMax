#!/usr/bin/env node
import { existsSync } from "node:fs";
import {
  artifactInfo,
  check,
  evaluatorMain,
  loadTask,
  makeEvaluation,
  readJson,
  resolveRepoPath,
  taskPaths,
} from "../lib/harness-lib.mjs";

function normalizeProvider(value) {
  return String(value ?? "").toLowerCase();
}

function normalizeMode(value) {
  return String(value ?? "").toLowerCase().replace(/^minimax-api-/, "");
}

await evaluatorMain({
  name: "minimax-evidence-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const paths = taskPaths(task);
    const checks = [];
    const evidence = {
      expectedSpeed: task.narration?.speed ?? 1.3,
      expectedProvider: "minimax",
      expectedMode: task.narration?.expectedMode ?? "per-cue",
    };
    const required = [paths.ttsTask, paths.timeline, paths.narrationTitles, paths.hyperframesTimeline];
    for (const relative of required) {
      const info = await artifactInfo(relative);
      checks.push(check(
        `minimax.required.${relative}`,
        info.exists ? "pass" : "fail",
        info.exists ? `Found ${relative}` : `Missing ${relative}`,
        `Restore ${relative}; do not generate MiniMax audio outside the existing pipeline.`,
      ));
    }

    const ttsPath = resolveRepoPath(paths.ttsTask);
    const timelinePath = resolveRepoPath(paths.timeline);
    const titlesPath = resolveRepoPath(paths.narrationTitles);
    const hfTimelinePath = resolveRepoPath(paths.hyperframesTimeline);
    if (![ttsPath, timelinePath, titlesPath, hfTimelinePath].every((item) => existsSync(item))) {
      return makeEvaluation({ name: "minimax-evidence-evaluator", checks, inputFiles: [relPath, ...required], evidence });
    }

    const tts = await readJson(ttsPath);
    const timeline = await readJson(timelinePath);
    const titles = await readJson(titlesPath);
    const hfTimeline = await readJson(hfTimelinePath);
    const expectedSpeed = Number(task.narration?.speed ?? 1.3);
    const expectedCueCount = Number(task.successMetrics?.expectedCueCount ?? 0);
    const expectedMode = normalizeMode(task.narration?.expectedMode ?? "per-cue");
    const provider = normalizeProvider(tts.provider ?? timeline.tts?.provider ?? titles.provider);
    const speedValues = [
      Number(tts.speed),
      Number(timeline.tts?.speed),
      Number(titles.speed),
    ].filter(Number.isFinite);
    const modeValues = [
      normalizeMode(tts.mode),
      normalizeMode(timeline.tts?.mode ?? timeline.mode),
      normalizeMode(titles.mode),
    ].filter(Boolean);
    const cueCounts = [
      Number(tts.cueCount),
      Number(timeline.entries?.length),
      Number(titles.cues?.length),
      Number(hfTimeline.entries?.length),
    ].filter(Number.isFinite);

    evidence.provider = provider;
    evidence.speedValues = speedValues;
    evidence.modeValues = modeValues;
    evidence.cueCounts = cueCounts;
    evidence.totalDuration = timeline.totalDuration;
    evidence.apiSecretsStored = Boolean(tts.apiKeyStored || tts.taskTokenStored);

    checks.push(check(
      "minimax.provider",
      provider === "minimax" ? "pass" : "fail",
      `Provider evidence: ${provider || "missing"}.`,
      "Ensure tts-task.json/timeline metadata records MiniMax provider.",
    ));
    checks.push(check(
      "minimax.speed",
      speedValues.length > 0 && speedValues.every((value) => Math.abs(value - expectedSpeed) < 0.0001) ? "pass" : "fail",
      `Speed evidence: ${speedValues.join(", ") || "missing"}; expected ${expectedSpeed}.`,
      "Regenerate through existing pipeline with MiniMax speed 1.3 or update task override.",
    ));
    checks.push(check(
      "minimax.mode",
      modeValues.some((value) => value === expectedMode) ? "pass" : "fail",
      `Mode evidence: ${modeValues.join(", ") || "missing"}; expected ${expectedMode}.`,
      "Ensure MiniMax metadata records per-cue mode.",
    ));
    checks.push(check(
      "minimax.cue_count",
      expectedCueCount === 0 || cueCounts.every((count) => count === expectedCueCount) ? "pass" : "fail",
      `Cue count evidence: ${cueCounts.join(", ")}; expected ${expectedCueCount || "not specified"}.`,
      "Sync cues, timeline, titles, and fixture baseline.",
    ));
    checks.push(check(
      "minimax.duration",
      Number(timeline.totalDuration) > 0 && Number(hfTimeline.totalDuration) === Number(timeline.totalDuration) ? "pass" : "fail",
      `Content duration ${timeline.totalDuration}, HyperFrames duration ${hfTimeline.totalDuration}.`,
      "Sync mirrored timeline assets.",
    ));
    checks.push(check(
      "minimax.no_secret_storage",
      !tts.apiKeyStored && !tts.taskTokenStored ? "pass" : "fail",
      "tts-task.json should not store API keys or task tokens.",
      "Remove secret-bearing fields from committed evidence.",
    ));

    return makeEvaluation({ name: "minimax-evidence-evaluator", checks, inputFiles: [relPath, ...required], evidence });
  },
});
