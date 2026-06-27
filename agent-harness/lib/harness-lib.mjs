import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const harnessRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const repoRoot = path.resolve(harnessRoot, "..");
export const evaluatorVersion = "0.1.0";

export function parseArgs(argv = process.argv.slice(2)) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (!raw.startsWith("--")) continue;
    const [key, inlineValue] = raw.slice(2).split("=", 2);
    const camelKey = key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (inlineValue !== undefined) {
      parsed[camelKey] = inlineValue;
    } else if (argv[index + 1] && !argv[index + 1].startsWith("--")) {
      parsed[camelKey] = argv[index + 1];
      index += 1;
    } else {
      parsed[camelKey] = true;
    }
  }
  return parsed;
}

export function toPosixPath(value) {
  return String(value ?? "").replace(/\\/g, "/");
}

export function repoRelative(filePath) {
  return toPosixPath(path.relative(repoRoot, filePath));
}

export function resolveRepoPath(relativePath) {
  if (!relativePath) return null;
  const normalized = path.normalize(String(relativePath));
  const resolved = path.resolve(repoRoot, normalized);
  if (!resolved.startsWith(repoRoot)) {
    throw new Error(`Path escapes repository root: ${relativePath}`);
  }
  return resolved;
}

export async function ensureDir(dirPath) {
  await mkdir(dirPath, { recursive: true });
}

export async function readText(filePath) {
  return (await readFile(filePath, "utf8")).replace(/^\uFEFF/, "");
}

export async function readJson(filePath) {
  return JSON.parse(await readText(filePath));
}

export async function writeJson(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function appendJsonl(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, `${JSON.stringify(value)}\n`, { encoding: "utf8", flag: "a" });
}

export function nowIso() {
  return new Date().toISOString();
}

export function visibleLength(value) {
  return [...String(value ?? "").replace(/\s+/g, "")].length;
}

export async function sha256File(filePath) {
  const buffer = await readFile(filePath);
  return createHash("sha256").update(buffer).digest("hex");
}

export async function artifactInfo(relativePath) {
  const filePath = resolveRepoPath(relativePath);
  if (!filePath || !existsSync(filePath)) {
    return {
      path: toPosixPath(relativePath),
      exists: false,
    };
  }
  const fileStat = await stat(filePath);
  return {
    path: repoRelative(filePath),
    exists: true,
    size: fileStat.size,
    mtime: fileStat.mtime.toISOString(),
    sha256: fileStat.isFile() ? await sha256File(filePath) : null,
  };
}

export async function listFilesRecursive(rootPath) {
  if (!existsSync(rootPath)) return [];
  const entries = await readdir(rootPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const childPath = path.join(rootPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listFilesRecursive(childPath));
    } else if (entry.isFile()) {
      files.push(childPath);
    }
  }
  return files;
}

export function check(id, status, evidence, suggestedFix = "", severity = "gate", extra = {}) {
  return {
    id,
    status,
    severity,
    evidence,
    suggestedFix,
    ...extra,
  };
}

export function resultStatus(checks) {
  if (checks.some((item) => item.status === "error")) return "error";
  if (checks.some((item) => item.status === "blocked")) return "blocked";
  if (checks.some((item) => item.status === "fail")) return "fail";
  if (checks.some((item) => item.status === "warning")) return "warning";
  return "pass";
}

export function scoreFromChecks(checks) {
  if (checks.length === 0) return 0;
  const passed = checks.filter((item) => item.status === "pass" || item.status === "warning").length;
  return Number((passed / checks.length).toFixed(4));
}

export function makeEvaluation({ name, checks, inputFiles = [], outputFile = null, evidence = {}, severity = "gate" }) {
  const status = resultStatus(checks);
  return {
    name,
    version: evaluatorVersion,
    status,
    score: scoreFromChecks(checks),
    severity,
    checks,
    evidence,
    inputFiles: inputFiles.map(toPosixPath),
    outputFile: outputFile ? toPosixPath(outputFile) : null,
    generatedAt: nowIso(),
  };
}

export function exitCodeForEvaluation(result) {
  if (result.status === "pass" || result.status === "warning") return 0;
  if (result.status === "fail" || result.status === "blocked") return 1;
  return 2;
}

export async function writeEvaluationAndExit(result, outPath) {
  if (!outPath) {
    console.error("Missing --out <path>");
    process.exit(2);
  }
  const resolvedOutPath = path.resolve(repoRoot, outPath);
  const resultWithOutput = {
    ...result,
    outputFile: repoRelative(resolvedOutPath),
  };
  await writeJson(resolvedOutPath, resultWithOutput);
  process.exit(exitCodeForEvaluation(resultWithOutput));
}

export async function evaluatorMain({ name, run }) {
  const args = parseArgs();
  const outPath = args.out;
  try {
    const result = await run(args);
    await writeEvaluationAndExit({ ...result, name: result.name ?? name }, outPath);
  } catch (error) {
    const result = makeEvaluation({
      name,
      checks: [
        check(`${name}.internal_error`, "error", error.message, "Fix evaluator inputs or implementation.", "gate"),
      ],
      inputFiles: args.task ? [String(args.task)] : [],
      outputFile: outPath ? repoRelative(path.resolve(repoRoot, outPath)) : null,
      evidence: { error: error.stack ?? error.message },
    });
    if (outPath) {
      await writeJson(path.resolve(repoRoot, outPath), result);
    } else {
      console.error(JSON.stringify(result, null, 2));
    }
    process.exit(2);
  }
}

export async function loadTask(taskPath) {
  if (!taskPath) throw new Error("Missing --task <task.json>");
  const resolved = path.resolve(repoRoot, String(taskPath));
  if (!existsSync(resolved)) throw new Error(`Task file not found: ${taskPath}`);
  return {
    path: resolved,
    relPath: repoRelative(resolved),
    task: await readJson(resolved),
  };
}

export async function loadPolicy(policyPath) {
  if (!policyPath) throw new Error("Missing policy path.");
  const resolved = resolveRepoPath(policyPath);
  if (!existsSync(resolved)) throw new Error(`Policy file not found: ${policyPath}`);
  return {
    path: resolved,
    relPath: repoRelative(resolved),
    policy: await readJson(resolved),
  };
}

export function taskPaths(task) {
  const content = task.paths?.contentDir ?? `content/${task.projectId}`;
  const hyperframes = task.paths?.hyperframesDir ?? `hyperframes/${task.projectId}`;
  const reviewerResults = task.paths?.reviewerResultsDir ?? null;
  return {
    article: task.source?.articleFile,
    script: task.source?.scriptFile ?? `${content}/script.md`,
    outline: task.source?.outlineFile ?? `${content}/outline.md`,
    cues: task.source?.cuesFile ?? `${content}/cues.json`,
    content,
    hyperframes,
    ttsTask: `${content}/tts-task.json`,
    timeline: `${content}/timeline.json`,
    timelineCsv: `${content}/timeline.csv`,
    storyboard: `${content}/storyboard.vtt`,
    narrationTitles: `${content}/narration.titles`,
    hyperframesIndex: `${hyperframes}/index.html`,
    hyperframesProject: `${hyperframes}/project.json`,
    hyperframesTimeline: `${hyperframes}/assets/timeline.json`,
    hyperframesStoryboard: `${hyperframes}/assets/storyboard.vtt`,
    hyperframesNarration: `${hyperframes}/assets/narration.mp3`,
    reviewerResults,
  };
}

export function validateTaskShape(task) {
  const errors = [];
  const warnings = [];
  const requiredStrings = ["schemaVersion", "taskId", "kind", "projectId", "themeId", "layoutProfile", "policy"];
  for (const key of requiredStrings) {
    if (typeof task[key] !== "string" || task[key].trim() === "") errors.push(`Missing or invalid string field '${key}'.`);
  }
  if (task.schemaVersion !== "1.0") errors.push("schemaVersion must be '1.0'.");
  if (task.kind !== "article_to_hyperframes_video") errors.push("kind must be 'article_to_hyperframes_video'.");
  if (typeof task.projectId === "string" && !/^[a-z0-9][a-z0-9-]{1,71}$/u.test(task.projectId)) {
    errors.push("projectId must be a lowercase slug up to 72 chars.");
  }
  if (!["desktop_video", "mobile_video", "web_only"].includes(task.layoutProfile)) {
    errors.push("layoutProfile must be desktop_video, mobile_video, or web_only.");
  }
  if (!task.source || typeof task.source !== "object") {
    errors.push("source object is required.");
  } else if (typeof task.source.articleFile !== "string" || task.source.articleFile.trim() === "") {
    errors.push("source.articleFile is required.");
  }
  if (!task.narration || typeof task.narration !== "object") {
    errors.push("narration object is required.");
  } else {
    if (String(task.narration.provider ?? "").toLowerCase() !== "minimax") errors.push("narration.provider must be minimax.");
    if (Number(task.narration.speed) <= 0) errors.push("narration.speed must be positive.");
    if (task.narration.allowRealMiniMax !== true && task.narration.allowRealMiniMax !== false) {
      errors.push("narration.allowRealMiniMax must be boolean.");
    }
  }
  if (!task.execution || typeof task.execution !== "object") {
    errors.push("execution object is required.");
  } else {
    if (!["manual", "external_agent", "fixture_only"].includes(task.execution.reviewMode)) {
      errors.push("execution.reviewMode must be manual, external_agent, or fixture_only.");
    }
    if (task.execution.offlineMode !== true && task.execution.offlineMode !== false) {
      errors.push("execution.offlineMode must be boolean.");
    }
    if (!["schema_only", "committed_offline", "workspace_fixture", "real_full_e2e"].includes(task.execution.fixtureMode)) {
      errors.push("execution.fixtureMode must be schema_only, committed_offline, workspace_fixture, or real_full_e2e.");
    }
  }
  if (!Array.isArray(task.gates) || task.gates.length === 0) warnings.push("gates should list required evaluators.");
  if (!task.successMetrics || typeof task.successMetrics !== "object") warnings.push("successMetrics should be present.");
  return { errors, warnings };
}

export function validatePolicyShape(policy) {
  const errors = [];
  for (const key of ["schemaVersion", "policyId", "mode"]) {
    if (typeof policy[key] !== "string" || policy[key].trim() === "") errors.push(`Missing or invalid '${key}'.`);
  }
  if (!Array.isArray(policy.allowedWritePaths)) errors.push("allowedWritePaths must be an array.");
  if (!Array.isArray(policy.allowedCommands)) errors.push("allowedCommands must be an array.");
  if (policy.allowNetwork !== true && policy.allowNetwork !== false) errors.push("allowNetwork must be boolean.");
  if (policy.allowRealMiniMax !== true && policy.allowRealMiniMax !== false) errors.push("allowRealMiniMax must be boolean.");
  return errors;
}

export function validateReviewerResultShape(result) {
  const errors = [];
  const requiredStrings = ["reviewerId", "stage", "mode", "status", "reviewMode", "summary", "generatedAt"];
  for (const key of requiredStrings) {
    if (typeof result[key] !== "string" || result[key].trim() === "") errors.push(`Missing or invalid '${key}'.`);
  }
  if (!["read_only"].includes(result.mode)) errors.push("mode must be read_only.");
  if (!["pass", "fail", "blocked"].includes(result.status)) errors.push("status must be pass, fail, or blocked.");
  if (!["manual", "external_agent", "fixture_only"].includes(result.reviewMode)) {
    errors.push("reviewMode must be manual, external_agent, or fixture_only.");
  }
  if (result.productionEligible !== true && result.productionEligible !== false) {
    errors.push("productionEligible must be boolean.");
  }
  if (!Array.isArray(result.evidence)) errors.push("evidence must be an array.");
  if (!Array.isArray(result.findings)) errors.push("findings must be an array.");
  if (!Array.isArray(result.requiredFixes)) errors.push("requiredFixes must be an array.");
  return errors;
}

export function commandAllowed(command, policy) {
  const allowed = policy.allowedCommands ?? [];
  return allowed.some((item) => command === item || command.startsWith(`${item} `));
}

export function pathAllowed(relativePath, allowlist) {
  const rel = toPosixPath(relativePath);
  return allowlist.some((pattern) => {
    const normalized = toPosixPath(pattern);
    if (normalized.endsWith("/**")) return rel.startsWith(normalized.slice(0, -3));
    if (normalized.endsWith("/")) return rel.startsWith(normalized);
    return rel === normalized || rel.startsWith(`${normalized}/`);
  });
}

export function spawnNode(script, args, options = {}) {
  const argv = [script, ...args].map(String);
  return spawnSync(process.execPath, argv, {
    cwd: options.cwd ?? repoRoot,
    encoding: "utf8",
    shell: false,
    maxBuffer: 1024 * 1024 * 20,
  });
}
