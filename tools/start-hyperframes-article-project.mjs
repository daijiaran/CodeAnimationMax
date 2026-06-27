import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const args = parseArgs(process.argv.slice(2));
const themeId = String(args.theme ?? "bold-signal");
const layoutProfile = String(args.layout ?? args.layoutProfile ?? "mobile_video");
const title = String(args.title ?? "").trim();
const projectId = sanitizeProjectId(args.project ?? args.projectId ?? title) ?? timestampProjectId();
const force = Boolean(args.force);

const contentDir = path.join(repoRoot, "content", projectId);
const themeDir = path.join(repoRoot, "video-core", "themes", themeId);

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

function sanitizeProjectId(value) {
  const source = String(value ?? "").trim();
  if (!source) return null;
  const slug = source
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 72);
  return slug || null;
}

function timestampProjectId() {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join("");
  return `article-video-${stamp}`;
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8").replace(/^\uFEFF/, "");
}

async function readArticle() {
  if (args.articleFile) {
    return readFile(path.resolve(repoRoot, String(args.articleFile)), "utf8");
  }
  if (args.stdin) {
    return readStdin();
  }
  const existingArticle = path.join(contentDir, "article.md");
  if (existsSync(existingArticle)) {
    return readFile(existingArticle, "utf8");
  }
  throw new Error(
    "Missing article. Use --article-file <path> or pipe text with --stdin.",
  );
}

async function writeIfAllowed(filePath, content) {
  if (existsSync(filePath) && !force) return false;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content, "utf8");
  return true;
}

async function archiveRawArticle(articleText) {
  const archiveDir = path.join(repoRoot, "Airtical");
  await mkdir(archiveDir, { recursive: true });
  const entries = await readdir(archiveDir, { withFileTypes: true }).catch(() => []);
  const maxIndex = entries
    .filter((entry) => entry.isFile() && /^\d+\.md$/u.test(entry.name))
    .map((entry) => Number(entry.name.replace(/\.md$/u, "")))
    .filter(Number.isFinite)
    .reduce((max, value) => Math.max(max, value), 0);
  const archivePath = path.join(archiveDir, `${maxIndex + 1}.md`);
  await writeFile(archivePath, articleText, "utf8");
  return archivePath;
}

function buildScriptTemplate(articleTitle) {
  return `# ${articleTitle || projectId} Script

> Agent TODO: Rewrite the source article into a 90-120 second spoken explainer.
> Keep the original facts, create strong scene beats, and write for MiniMax narration.

## Narration Draft

`;
}

function buildOutlineTemplate(articleTitle) {
  return `# ${articleTitle || projectId} Outline

## Video Profile

- Layout: ${layoutProfile}
- Theme: ${themeId}
- Target length: 90-120 seconds
- Narration: MiniMax, speed 1.3
- Subtitle max visible length: 30 characters per cue

## Chapters

1. Hook
2. Core fact board
3. Mechanism / why it matters
4. Consequence / risk
5. Closing line

`;
}

function buildCueExample() {
  return `[
  {
    "chapter": 0,
    "step": 0,
    "title": "Hook title",
    "text": "Cue text under 30 visible chars",
    "animationTrigger": {
      "kind": "reveal",
      "intensity": 0.7
    }
  }
]
`;
}

function buildProjectBrief(articleTitle) {
  return `# ${articleTitle || projectId} Agent Brief

This project is prepared for the CodeAnimationMax -> HyperFrames one-path workflow.

## Agent Contract

1. Read \`article.md\`.
2. Write \`script.md\` as concise spoken narration.
3. Write \`outline.md\` with chapters, visual beats, and key data.
4. Create \`cues.json\` as an array of MiniMax subtitle/narration cues:
   - required keys: \`chapter\`, \`step\`, \`title\`, \`text\`
   - \`text\` must be 30 visible characters or fewer
   - keep one idea per cue
   - add \`animationTrigger\` when the visual beat is obvious
5. Run:

\`\`\`powershell
node tools/run-hyperframes-pipeline.mjs --project ${projectId} --theme ${themeId}
\`\`\`

## Render Surface

Final composition lives in:

\`\`\`text
hyperframes/${projectId}/
\`\`\`

The user should only need to open HyperFrames preview/studio and render/export after the pipeline succeeds.
`;
}

function buildManifest(rawArchivePath) {
  return {
    projectId,
    themeId,
    layoutProfile,
    title: title || null,
    status: "article_ingested",
    source: {
      article: "article.md",
      rawArticleArchive: path.relative(repoRoot, rawArchivePath).replace(/\\/g, "/"),
    },
    requiredNextFiles: ["script.md", "outline.md", "cues.json"],
    pipelineCommand: `node tools/run-hyperframes-pipeline.mjs --project ${projectId} --theme ${themeId}`,
    hyperframesProjectDir: `hyperframes/${projectId}`,
  };
}

async function main() {
  if (!existsSync(themeDir)) {
    throw new Error(
      `Missing theme '${themeId}'. Run node tools/migrate-themes-to-video-core.mjs first.`,
    );
  }

  const articleText = (await readArticle()).trim();
  if (!articleText) throw new Error("Article is empty.");

  await mkdir(contentDir, { recursive: true });
  const rawArchivePath = await archiveRawArticle(`${articleText}\n`);

  const articleWritten = await writeIfAllowed(path.join(contentDir, "article.md"), `${articleText}\n`);
  await writeIfAllowed(path.join(contentDir, "script.md"), buildScriptTemplate(title));
  await writeIfAllowed(path.join(contentDir, "outline.md"), buildOutlineTemplate(title));
  await writeIfAllowed(path.join(contentDir, "cues.example.json"), buildCueExample());
  await writeIfAllowed(path.join(contentDir, "PROJECT_BRIEF.md"), buildProjectBrief(title));
  await writeIfAllowed(
    path.join(contentDir, "manifest.json"),
    `${JSON.stringify(buildManifest(rawArchivePath), null, 2)}\n`,
  );

  console.log(`Project: ${projectId}`);
  console.log(`Article: ${articleWritten ? "created" : "kept"} content/${projectId}/article.md`);
  console.log(`Raw article archive: ${path.relative(repoRoot, rawArchivePath)}`);
  console.log(`Next: write content/${projectId}/script.md, outline.md, and cues.json`);
  console.log(`Then: node tools/run-hyperframes-pipeline.mjs --project ${projectId} --theme ${themeId}`);
}

main().catch((error) => {
  console.error(`[start-hyperframes-article-project] ${error.message}`);
  process.exit(1);
});
