import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const sourceThemesDir = path.join(repoRoot, "web-presentation-core", "themes");
const targetThemesDir = path.join(repoRoot, "video-core", "themes");

const styleMapping = [
  { match: ["swiss", "blueprint", "electric", "indigo"], style: "Swiss Pulse" },
  { match: ["midnight", "dark", "dune", "monochrome"], style: "Velvet Standard" },
  { match: ["terminal", "creative", "bold"], style: "Deconstructed" },
  { match: ["bauhaus", "sunset"], style: "Maximalist Type" },
  { match: ["neon"], style: "Data Drift" },
  { match: ["warm", "pastel", "forest", "kraft"], style: "Soft Signal" },
  { match: ["chalk", "vintage", "split"], style: "Folk Frequency" },
  { match: ["newsroom", "paper"], style: "Velvet Standard" },
];

function findTokenValue(css, tokenName) {
  const escaped = tokenName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*:\\s*([^;]+);`));
  return match ? match[1].trim() : "";
}

function pickStyle(id, mood = []) {
  const haystack = [id, ...mood].join(" ").toLowerCase();
  return (
    styleMapping.find((candidate) =>
      candidate.match.some((needle) => haystack.includes(needle)),
    )?.style ?? "Swiss Pulse"
  );
}

function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function buildDesignMarkdown(meta, tokensCss) {
  const colors = {
    shell: findTokenValue(tokensCss, "--shell"),
    surface: findTokenValue(tokensCss, "--surface"),
    surface2: findTokenValue(tokensCss, "--surface-2"),
    text: findTokenValue(tokensCss, "--text"),
    text2: findTokenValue(tokensCss, "--text-2"),
    accent: findTokenValue(tokensCss, "--accent"),
    rule: findTokenValue(tokensCss, "--rule"),
  };
  const fonts = {
    displayCn: findTokenValue(tokensCss, "--font-display-cn"),
    displayEn: findTokenValue(tokensCss, "--font-display-en"),
    body: findTokenValue(tokensCss, "--font-body"),
    mono: findTokenValue(tokensCss, "--font-mono"),
  };
  const motionStyle = pickStyle(meta.id, meta.mood);

  return `# ${meta.name ?? meta.id} HyperFrames Design

## Source Theme

- Source id: \`${meta.id}\`
- Chinese name: ${meta.nameZh ?? meta.name ?? meta.id}
- Description: ${meta.description ?? ""}
- Description zh: ${meta.descriptionZh ?? ""}
- HyperFrames style family: ${motionStyle}

## Style Prompt

Use the original CodeAnimationMax theme \`${meta.id}\` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: \`${colors.shell}\`
- Surface: \`${colors.surface}\`
- Raised surface: \`${colors.surface2}\`
- Primary text: \`${colors.text}\`
- Secondary text: \`${colors.text2}\`
- Accent: \`${colors.accent}\`
- Rule: \`${colors.rule}\`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: \`${fonts.displayCn}\`
- Latin display: \`${fonts.displayEn}\`
- Body: \`${fonts.body}\`
- Mono / labels: \`${fonts.mono}\`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For \`desktop_video\`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For \`mobile_video\`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: ${(meta.mood ?? []).join(", ") || "unspecified"}.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
`;
}

function buildHyperframesCss(tokensCss) {
  return `${tokensCss}

/* HyperFrames bridge primitives generated from the legacy theme token contract. */
.hf-stage {
  background: var(--surface);
  color: var(--text);
  font-family: var(--font-body);
  overflow: hidden;
}

.hf-scene-content {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  position: relative;
}

.hf-kicker,
.hf-label {
  font-family: var(--font-mono);
  color: var(--text-mute);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.hf-title {
  color: var(--text);
  font-family: var(--font-display-cn);
  font-weight: 800;
  letter-spacing: 0;
}

.hf-hero-number {
  color: var(--accent);
  font-family: var(--hero-num-font, var(--font-display-en));
  font-style: var(--hero-num-style, normal);
  font-weight: var(--hero-num-weight, 800);
  font-variant-numeric: tabular-nums;
}

.hf-card {
  background: var(--surface-2);
  border: var(--rule-w, 1px) var(--rule-style, solid) var(--rule);
  border-radius: var(--r-card, 8px);
  box-shadow: var(--card-shadow, none);
}

.hf-rule {
  height: var(--rule-w, 1px);
  background: var(--rule);
}

.hf-subtitle {
  color: var(--text);
  background: color-mix(in srgb, var(--surface) 82%, transparent);
  border-top: var(--rule-w, 1px) var(--rule-style, solid) var(--accent);
  font-family: var(--font-body);
}
`;
}

function buildMotionJson(meta) {
  const style = pickStyle(meta.id, meta.mood);
  const dark = (meta.mood ?? []).includes("dark");
  const slow = (meta.mood ?? []).some((item) =>
    /cinematic|premium|editorial|dune|gallery|sophisticated/.test(item),
  );
  const punchy = (meta.mood ?? []).some((item) =>
    /bold|punk|cyber|electric|bauhaus|signal/.test(item),
  );

  return {
    themeId: meta.id,
    hyperframesStyleFamily: style,
    canvasPreference: {
      defaultLayoutProfile: "desktop_video",
      desktopVideo: { width: 2560, height: 1440, stageHeight: 1300, captionReserve: 140 },
      mobileVideo: {
        width: 1080,
        height: 1920,
        contentWindow: { x: 60, y: 272, width: 960, height: 1280, aspectRatio: "3:4" },
      },
    },
    motionMood: {
      sceneEntranceOffsetSeconds: slow ? 0.24 : 0.16,
      entranceDurationSeconds: slow ? [0.72, 1.1] : punchy ? [0.36, 0.7] : [0.46, 0.82],
      transitionDurationSeconds: slow ? [0.65, 0.95] : [0.42, 0.68],
      preferredEases: slow
        ? ["sine.inOut", "power2.out", "power3.out"]
        : punchy
          ? ["expo.out", "back.out(1.7)", "power4.out"]
          : ["power3.out", "power2.out", "expo.out"],
      backgroundDepth: dark ? "vignette-or-grid" : "paper-or-rule",
    },
    primitives: ["hf-stage", "hf-scene-content", "hf-title", "hf-hero-number", "hf-card", "hf-subtitle"],
  };
}

async function main() {
  if (!existsSync(sourceThemesDir)) {
    throw new Error(`Missing source themes directory: ${sourceThemesDir}`);
  }

  await mkdir(targetThemesDir, { recursive: true });
  const entries = await readdir(sourceThemesDir, { withFileTypes: true });
  const themes = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

  for (const themeId of themes) {
    const sourceDir = path.join(sourceThemesDir, themeId);
    const targetDir = path.join(targetThemesDir, themeId);
    const meta = JSON.parse(await readFile(path.join(sourceDir, "theme.json"), "utf8"));
    const tokensCss = await readFile(path.join(sourceDir, "tokens.css"), "utf8");

    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(targetDir, "theme.json"), serializeJson(meta), "utf8");
    await writeFile(path.join(targetDir, "tokens.css"), tokensCss, "utf8");
    await writeFile(path.join(targetDir, "DESIGN.md"), buildDesignMarkdown(meta, tokensCss), "utf8");
    await writeFile(path.join(targetDir, "hyperframes.css"), buildHyperframesCss(tokensCss), "utf8");
    await writeFile(path.join(targetDir, "motion.json"), serializeJson(buildMotionJson(meta)), "utf8");
  }

  console.log(`Migrated ${themes.length} theme(s) to ${path.relative(repoRoot, targetThemesDir)}`);
}

main().catch((error) => {
  console.error(`[migrate-themes] ${error.message}`);
  process.exit(1);
});
