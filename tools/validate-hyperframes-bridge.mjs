import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const args = parseArgs(process.argv.slice(2));
const projectId = args.project ?? args.projectId ?? "gold-slow-selloff";
const projectDir = path.join(repoRoot, "hyperframes", projectId);
const contentDir = path.join(repoRoot, "content", projectId);
const indexPath = path.join(projectDir, "index.html");
const timelinePath = path.join(projectDir, "assets", "timeline.json");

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

function check(name, ok, details = "") {
  return { name, ok: Boolean(ok), details };
}

function countMatches(text, pattern) {
  return (text.match(pattern) ?? []).length;
}

async function main() {
  const failures = [];
  const checks = [];

  const requiredFiles = [
    path.join(projectDir, "DESIGN.md"),
    path.join(projectDir, "README.md"),
    path.join(projectDir, "project.json"),
    indexPath,
    path.join(projectDir, "assets", "narration.mp3"),
    timelinePath,
    path.join(projectDir, "assets", "storyboard.vtt"),
    path.join(projectDir, "theme", "DESIGN.md"),
    path.join(projectDir, "theme", "hyperframes.css"),
    path.join(projectDir, "theme", "motion.json"),
    path.join(contentDir, "cues.json"),
    path.join(contentDir, "tts-task.json"),
  ];

  for (const filePath of requiredFiles) {
    checks.push(check(`exists ${path.relative(repoRoot, filePath)}`, existsSync(filePath)));
  }

  if (!existsSync(indexPath) || !existsSync(timelinePath)) {
    printAndExit(checks);
  }

  const html = await readFile(indexPath, "utf8");
  const timeline = JSON.parse(await readFile(timelinePath, "utf8"));
  const cueCount = timeline.entries?.length ?? 0;
  const captionCount = countMatches(html, /class="caption hf-subtitle"/g);

  checks.push(check("composition id", html.includes(`data-composition-id="${projectId}"`)));
  checks.push(check("composition start", html.includes('data-start="0"')));
  checks.push(check("composition duration", html.includes(`data-duration="${timeline.totalDuration}"`)));
  checks.push(check("audio track", html.includes('src="assets/narration.mp3"')));
  checks.push(check("timeline registration", html.includes(`window.__timelines["${projectId}"]`)));
  checks.push(check("GSAP present", html.includes("gsap.timeline")));
  checks.push(check("no autoAlpha", !html.includes("autoAlpha")));
  checks.push(check("caption count matches timeline", captionCount === cueCount, `${captionCount}/${cueCount}`));
  checks.push(check("MiniMax tts metadata", html.includes("narration.mp3") && existsSync(path.join(contentDir, "tts-task.json"))));

  printAndExit(checks);
}

function printAndExit(checks) {
  for (const item of checks) {
    console.log(`${item.ok ? "PASS" : "FAIL"} ${item.name}${item.details ? ` (${item.details})` : ""}`);
    if (!item.ok) failures.push(item);
  }
  process.exit(failures.length === 0 ? 0 : 1);
}

const failures = [];

main().catch((error) => {
  console.error(`[validate-hyperframes-bridge] ${error.message}`);
  process.exit(1);
});
