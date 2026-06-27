import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const args = parseArgs(process.argv.slice(2));
const projectId = String(args.project ?? args.projectId ?? "").trim();
const themeId = String(args.theme ?? "bold-signal").trim();
const layoutProfile = String(args.layout ?? args.layoutProfile ?? "mobile_video").trim();
const forceDubbing = Boolean(args.forceDubbing ?? args.force);
const skipDubbing = Boolean(args.skipDubbing);
const previewPort = String(args.port ?? "3017");

if (!projectId) {
  console.error("[run-hyperframes-pipeline] Missing --project <project-id>");
  process.exit(1);
}

const contentDir = path.join(repoRoot, "content", projectId);
const cuesPath = path.join(contentDir, "cues.json");
const presentationDir = path.join(repoRoot, "presentation");
const presentationCuesPath = path.join(presentationDir, "scripts", `${projectId}-cues.json`);
const generatedDir = path.join(presentationDir, "public", "generated", projectId);
const timelinePath = path.join(generatedDir, "timeline.json");
const hyperframesDir = path.join(repoRoot, "hyperframes", projectId);

function parseArgs(argv) {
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

async function readJson(filePath) {
  return JSON.parse((await readFile(filePath, "utf8")).replace(/^\uFEFF/, ""));
}

async function copyIfExists(from, to) {
  if (!existsSync(from)) return false;
  await mkdir(path.dirname(to), { recursive: true });
  await copyFile(from, to);
  return true;
}

function visibleLength(value) {
  return [...String(value ?? "").replace(/\s+/g, "")].length;
}

function validateCues(cues) {
  const errors = [];
  if (!Array.isArray(cues) || cues.length === 0) {
    errors.push("cues.json must be a non-empty array.");
    return errors;
  }

  cues.forEach((cue, index) => {
    for (const key of ["chapter", "step", "title", "text"]) {
      if (cue[key] === undefined || cue[key] === null || cue[key] === "") {
        errors.push(`Cue ${index + 1} is missing '${key}'.`);
      }
    }
    const length = visibleLength(cue.text);
    if (length > 30) {
      errors.push(`Cue ${index + 1} has ${length} visible characters; split it to <= 30.`);
    }
  });
  return errors;
}

function run(command, commandArgs, options = {}) {
  console.log(`> ${command} ${commandArgs.join(" ")}`);
  const result = spawnSync(command, commandArgs, {
    cwd: options.cwd ?? repoRoot,
    stdio: "inherit",
    shell: false,
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(" ")} failed with exit code ${result.status}`);
  }
}

function npmCommand() {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}

async function updateManifest(stage, extra = {}) {
  const manifestPath = path.join(contentDir, "manifest.json");
  const manifest = existsSync(manifestPath) ? await readJson(manifestPath) : { projectId };
  const nextManifest = {
    ...manifest,
    projectId,
    themeId,
    layoutProfile,
    status: stage,
    updatedAt: new Date().toISOString(),
    ...extra,
  };
  await mkdir(contentDir, { recursive: true });
  await writeFile(manifestPath, `${JSON.stringify(nextManifest, null, 2)}\n`, "utf8");
}

async function syncSourceFiles() {
  await mkdir(path.dirname(presentationCuesPath), { recursive: true });
  await copyFile(cuesPath, presentationCuesPath);
}

async function ensureDubbing() {
  if (skipDubbing) {
    if (!existsSync(timelinePath)) {
      throw new Error(`--skip-dubbing was used, but ${path.relative(repoRoot, timelinePath)} is missing.`);
    }
    console.log("Skipped MiniMax dubbing; existing timeline assets found.");
    return;
  }

  if (existsSync(timelinePath) && !forceDubbing) {
    console.log(`MiniMax assets already exist at ${path.relative(repoRoot, generatedDir)}.`);
    console.log("Use --force-dubbing to regenerate narration and timing.");
    return;
  }

  const npmArgs = [
    "run",
    "generate:dubbing:minimax",
    "--",
    "--project",
    projectId,
    "--speed",
    "1.3",
  ];
  if (forceDubbing) npmArgs.push("--force");
  run(npmCommand(), npmArgs, { cwd: presentationDir });
}

async function main() {
  if (!existsSync(contentDir)) {
    throw new Error(`Missing ${path.relative(repoRoot, contentDir)}. Run start-hyperframes-article-project first.`);
  }
  if (!existsSync(cuesPath)) {
    throw new Error(
      `Missing ${path.relative(repoRoot, cuesPath)}. Agent must write cues.json before dubbing.`,
    );
  }

  const cues = await readJson(cuesPath);
  const cueErrors = validateCues(cues);
  if (cueErrors.length > 0) {
    throw new Error(`Cue validation failed:\n${cueErrors.map((item) => `- ${item}`).join("\n")}`);
  }

  await updateManifest("cues_validated", {
    cueCount: cues.length,
    hyperframesProjectDir: `hyperframes/${projectId}`,
  });

  await syncSourceFiles();
  await updateManifest("legacy_inputs_synced");

  await ensureDubbing();
  await updateManifest("minimax_assets_ready");

  run("node", ["tools/prepare-hyperframes-project.mjs", "--project", projectId, "--theme", themeId, "--layout", layoutProfile]);
  run("node", ["tools/generate-hyperframes-index.mjs", "--project", projectId]);
  run("node", ["tools/validate-hyperframes-bridge.mjs", "--project", projectId]);

  await updateManifest("hyperframes_ready", {
    renderCommands: [
      `cd hyperframes/${projectId}`,
      "npx hyperframes lint",
      "npx hyperframes validate",
      "npx hyperframes inspect",
      `npx hyperframes preview --port ${previewPort}`,
      `npx hyperframes render --output ${projectId}.mp4 --quality high`,
    ],
  });

  console.log("");
  console.log(`HyperFrames project ready: ${path.relative(repoRoot, hyperframesDir)}`);
  console.log(`Preview command: cd hyperframes/${projectId}; npx hyperframes preview --port ${previewPort}`);
  console.log(`Studio URL: http://localhost:${previewPort}/#project/${projectId}`);
  console.log(`Render command: cd hyperframes/${projectId}; npx hyperframes render --output ${projectId}.mp4 --quality high`);
}

main().catch((error) => {
  console.error(`[run-hyperframes-pipeline] ${error.message}`);
  process.exit(1);
});
