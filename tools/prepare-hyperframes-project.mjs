import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const args = parseArgs(process.argv.slice(2));
const projectId = args.project ?? args.projectId ?? "gold-slow-selloff";
const themeId = args.theme ?? "bold-signal";
const layoutProfile = args.layout ?? args.layoutProfile ?? "mobile_video";

const presentationDir = path.join(repoRoot, "presentation");
const sourceGeneratedDir = path.join(presentationDir, "public", "generated", projectId);
const sourceDataDir = path.join(presentationDir, "data", "projects", projectId);
const sourceCuesPath = path.join(presentationDir, "scripts", `${projectId}-cues.json`);
const sourceArticlePath = findSourceArticlePath(projectId);

const contentDir = path.join(repoRoot, "content", projectId);
const hyperframesDir = path.join(repoRoot, "hyperframes", projectId);
const hyperframesAssetsDir = path.join(hyperframesDir, "assets");
const themeDir = path.join(repoRoot, "video-core", "themes", themeId);
const contentArticlePath = path.join(contentDir, "article.md");
const contentScriptPath = path.join(contentDir, "script.md");
const contentOutlinePath = path.join(contentDir, "outline.md");
const contentCuesPath = path.join(contentDir, "cues.json");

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

function findSourceArticlePath(id) {
  const contentArticle = path.join(repoRoot, "content", id, "article.md");
  if (existsSync(contentArticle)) return contentArticle;
  const projectArticle = path.join(repoRoot, "article-animations", id, "article.md");
  if (existsSync(projectArticle)) return projectArticle;
  const rootArticle = path.join(repoRoot, "article.md");
  if (existsSync(rootArticle)) return rootArticle;
  return null;
}

async function copyIfExists(from, to) {
  if (!from || !existsSync(from)) return false;
  await mkdir(path.dirname(to), { recursive: true });
  await copyFile(from, to);
  return true;
}

async function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  return JSON.parse(await readFile(filePath, "utf8"));
}

function buildProjectDesign(projectIdValue, themeIdValue, timeline) {
  const duration = timeline?.totalDuration ? `${timeline.totalDuration}s` : "unknown";
  return `# ${projectIdValue} Design

## Source

- Project id: \`${projectIdValue}\`
- Theme bridge: \`video-core/themes/${themeIdValue}\`
- Layout profile: \`${layoutProfile}\`
- Canvas: \`1080 x 1920\`
- Core content window: \`x=60 y=272 width=960 height=1280\`
- Narration duration: ${duration}

## Style Prompt

Create a vertical finance explainer that preserves the original CodeAnimationMax presentation language: bold editorial type, high-contrast risk signaling, data boards, margin-pressure visuals, and staged reveals. The HyperFrames version should feel more intentional than the browser-recorded version: cleaner transitions, better subtitle safety, and stronger motion choreography while keeping the same narrative beats.

## Colors And Typography

Use the imported theme bridge from \`video-core/themes/${themeIdValue}/DESIGN.md\`. Do not invent a second accent hue. Use large, readable Chinese display type, tabular figures for prices and contract numbers, and mono labels for market-board details.

## Motion

- Build each scene's hero frame first, then animate elements in with GSAP.
- Use entrance animation on every scene.
- Use transitions between scenes; no jump cuts.
- Use counters, falling price lines, margin buffer depletion, and pressure-board reveals as visual explanations.
- Keep all timelines deterministic and synchronously registered.

## Captions

Use the MiniMax timeline text as the subtitle source. Keep subtitles under 30 visible characters per cue. Subtitles sit below the 3:4 content window and must never cover the active visual explanation.

## What NOT To Do

- Do not use HyperFrames TTS for final narration.
- Do not use a generic stock-market template.
- Do not turn the video into static slides.
- Do not place core content outside the centered 3:4 window.
- Do not let captions overlap risk cards, price boards, or closing warnings.
`;
}

function buildReadme(projectIdValue, themeIdValue) {
  return `# ${projectIdValue} HyperFrames Project

This is the HyperFrames video-rendering workspace for \`${projectIdValue}\`.

## Source Assets

- \`assets/timeline.json\`: copied from the MiniMax dubbing timeline.
- \`assets/narration.mp3\`: MiniMax narration audio.
- \`assets/storyboard.vtt\`: subtitle cues.
- \`DESIGN.md\`: project-specific visual identity.
- \`theme/\`: generated bridge from \`video-core/themes/${themeIdValue}\`.

## Commands

\`\`\`powershell
cd hyperframes/${projectIdValue}
npx hyperframes lint
npx hyperframes inspect
npx hyperframes preview --port 3017
npx hyperframes render --output ${projectIdValue}.mp4 --quality high
\`\`\`

Use the Studio URL reported by \`preview\`, usually:

\`\`\`text
http://localhost:3017/#project/${projectIdValue}
\`\`\`

## Contract

Final narration remains MiniMax-generated. HyperFrames is responsible for HTML composition, GSAP motion, caption layout, inspection, and MP4 rendering.
`;
}

function buildTimelineManifest(projectIdValue, timeline, cues) {
  return {
    projectId: projectIdValue,
    layoutProfile,
    sourceTimeline: "assets/timeline.json",
    sourceNarration: "assets/narration.mp3",
    totalDuration: timeline?.totalDuration ?? null,
    cueCount: timeline?.entries?.length ?? cues?.length ?? null,
    chapterCount: timeline?.entries
      ? new Set(timeline.entries.map((entry) => entry.chapter)).size
      : null,
    hyperframes: {
      width: 1080,
      height: 1920,
      contentWindow: { x: 60, y: 272, width: 960, height: 1280, aspectRatio: "3:4" },
      audioTrackIndex: 10,
      sceneTrackIndex: 1,
      captionTrackIndex: 20,
    },
  };
}

async function main() {
  if (!existsSync(sourceGeneratedDir)) {
    throw new Error(`Missing generated assets: ${sourceGeneratedDir}`);
  }
  if (!existsSync(themeDir)) {
    throw new Error(`Missing migrated theme '${themeId}'. Run tools/migrate-themes-to-video-core.mjs first.`);
  }

  await mkdir(contentDir, { recursive: true });
  await mkdir(hyperframesAssetsDir, { recursive: true });
  await mkdir(path.join(hyperframesDir, "theme"), { recursive: true });
  await mkdir(path.join(hyperframesDir, "compositions"), { recursive: true });

  await copyIfExists(sourceArticlePath, contentArticlePath);
  if (!existsSync(contentScriptPath)) {
    await copyIfExists(path.join(repoRoot, "script.md"), contentScriptPath);
  }
  if (!existsSync(contentOutlinePath)) {
    await copyIfExists(path.join(repoRoot, "outline.md"), contentOutlinePath);
  }
  if (!existsSync(contentCuesPath)) {
    await copyIfExists(sourceCuesPath, contentCuesPath);
  }
  await copyIfExists(path.join(sourceGeneratedDir, "timeline.json"), path.join(contentDir, "timeline.json"));
  await copyIfExists(path.join(sourceGeneratedDir, "timeline.csv"), path.join(contentDir, "timeline.csv"));
  await copyIfExists(path.join(sourceGeneratedDir, "storyboard.vtt"), path.join(contentDir, "storyboard.vtt"));
  await copyIfExists(path.join(sourceGeneratedDir, "narration.txt"), path.join(contentDir, "narration.txt"));
  await copyIfExists(path.join(sourceGeneratedDir, "narration.titles"), path.join(contentDir, "narration.titles"));
  await copyIfExists(path.join(sourceGeneratedDir, "narration.mp3"), path.join(contentDir, "narration.mp3"));
  await copyIfExists(path.join(sourceGeneratedDir, "narration.wav"), path.join(contentDir, "narration.wav"));
  await copyIfExists(path.join(sourceDataDir, "tts-task.json"), path.join(contentDir, "tts-task.json"));

  await copyIfExists(path.join(sourceGeneratedDir, "timeline.json"), path.join(hyperframesAssetsDir, "timeline.json"));
  await copyIfExists(path.join(sourceGeneratedDir, "timeline.csv"), path.join(hyperframesAssetsDir, "timeline.csv"));
  await copyIfExists(path.join(sourceGeneratedDir, "storyboard.vtt"), path.join(hyperframesAssetsDir, "storyboard.vtt"));
  await copyIfExists(path.join(sourceGeneratedDir, "narration.mp3"), path.join(hyperframesAssetsDir, "narration.mp3"));
  await copyIfExists(path.join(sourceGeneratedDir, "narration.wav"), path.join(hyperframesAssetsDir, "narration.wav"));
  await copyIfExists(path.join(themeDir, "DESIGN.md"), path.join(hyperframesDir, "theme", "DESIGN.md"));
  await copyIfExists(path.join(themeDir, "hyperframes.css"), path.join(hyperframesDir, "theme", "hyperframes.css"));
  await copyIfExists(path.join(themeDir, "motion.json"), path.join(hyperframesDir, "theme", "motion.json"));

  const timeline = await readJsonIfExists(path.join(sourceGeneratedDir, "timeline.json"));
  const cues = await readJsonIfExists(sourceCuesPath);
  const manifest = buildTimelineManifest(projectId, timeline, cues);

  await writeFile(path.join(contentDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  await writeFile(path.join(hyperframesDir, "project.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  await writeFile(path.join(hyperframesDir, "DESIGN.md"), buildProjectDesign(projectId, themeId, timeline), "utf8");
  await writeFile(path.join(hyperframesDir, "README.md"), buildReadme(projectId, themeId), "utf8");

  console.log(`Prepared content/${projectId}`);
  console.log(`Prepared hyperframes/${projectId}`);
}

main().catch((error) => {
  console.error(`[prepare-hyperframes] ${error.message}`);
  process.exit(1);
});
