import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const args = parseArgs(process.argv.slice(2));
const projectId = args.project ?? args.projectId ?? "gold-slow-selloff";
const projectDir = path.join(repoRoot, "hyperframes", projectId);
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

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sceneKind(index) {
  const kinds = ["coldopen", "board", "leverage", "macro", "warning", "closing"];
  return kinds[index % kinds.length];
}

function groupChapters(entries) {
  const chapters = new Map();
  for (const entry of entries) {
    if (!chapters.has(entry.chapter)) chapters.set(entry.chapter, []);
    chapters.get(entry.chapter).push(entry);
  }
  return Array.from(chapters.entries()).map(([chapter, chapterEntries], index) => ({
    chapter,
    index,
    id: `scene-${String(index + 1).padStart(2, "0")}`,
    start: chapterEntries[0].start,
    end: chapterEntries[chapterEntries.length - 1].end,
    entries: chapterEntries,
    kind: sceneKind(index),
    title: chapterEntries[0].title,
  }));
}

function sceneMarkup(scene) {
  const highlights = scene.entries
    .slice(0, 4)
    .map((entry) => `<li>${escapeHtml(entry.text)}</li>`)
    .join("\n              ");
  const heroNumber = scene.entries.map((entry) => entry.text).join(" ").match(/[0-9]+(?:\.[0-9]+)?/u)?.[0] ?? String(scene.index + 1).padStart(2, "0");

  return `        <section class="scene scene-${scene.kind}" data-scene="${scene.id}">
          <div class="scene-content">
            <div class="scene-meta hf-label">CHAPTER ${scene.index + 1}</div>
            <h1 class="scene-title hf-title">${escapeHtml(scene.title)}</h1>
            <div class="scene-visual" aria-hidden="true">
              <span class="hero-number hf-hero-number">${escapeHtml(heroNumber)}</span>
              <span class="market-line"></span>
              <span class="pressure pressure-a"></span>
              <span class="pressure pressure-b"></span>
              <span class="pressure pressure-c"></span>
            </div>
            <ul class="scene-points">
              ${highlights}
            </ul>
          </div>
        </section>`;
}

function captionsMarkup(entries) {
  return entries
    .map((entry) => {
      const duration = Math.max(0.1, entry.cueEnd - entry.start);
      return `      <div id="caption-${entry.globalIndex}" class="caption hf-subtitle" data-start="${entry.start}" data-duration="${duration.toFixed(3)}" data-track-index="20">${escapeHtml(entry.text)}</div>`;
    })
    .join("\n");
}

function buildHtml(timeline) {
  const scenes = groupChapters(timeline.entries);
  const sceneHtml = scenes.map(sceneMarkup).join("\n");
  const captionHtml = captionsMarkup(timeline.entries);
  const chapterData = JSON.stringify(scenes.map((scene) => ({
    id: scene.id,
    start: scene.start,
    end: scene.end,
    selector: `[data-scene="${scene.id}"]`,
  })));

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(timeline.projectId)} HyperFrames</title>
    <link rel="stylesheet" href="theme/hyperframes.css" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      [data-composition-id="${timeline.projectId}"] {
        width: 1080px;
        height: 1920px;
        position: relative;
        overflow: hidden;
        background: var(--surface);
        color: var(--text);
        font-family: var(--font-body);
      }

      .video-root {
        position: absolute;
        inset: 0;
        overflow: hidden;
      }

      .background-grid {
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, color-mix(in srgb, var(--accent) 12%, transparent), transparent 42%),
          var(--surface-pattern, none);
        background-size: auto, var(--surface-pattern-size, auto);
        opacity: 0.5;
      }

      .content-window {
        position: absolute;
        left: 60px;
        top: 272px;
        width: 960px;
        height: 1280px;
        overflow: hidden;
      }

      .scene {
        position: absolute;
        inset: 0;
        display: grid;
      }

      .scene-content {
        width: 100%;
        height: 100%;
        padding: 54px 54px 130px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 30px;
      }

      .scene-meta {
        font-size: 20px;
      }

      .scene-title {
        margin: 0;
        max-width: 820px;
        font-size: 74px;
        line-height: 1.04;
      }

      .scene-visual {
        position: relative;
        min-height: 430px;
        margin-top: 8px;
        border-top: var(--rule-w, 1px) var(--rule-style, solid) var(--rule);
        border-bottom: var(--rule-w, 1px) var(--rule-style, solid) var(--rule);
      }

      .hero-number {
        position: absolute;
        left: 24px;
        top: 32px;
        font-size: 180px;
        line-height: 0.9;
      }

      .market-line {
        position: absolute;
        left: 34px;
        right: 34px;
        bottom: 76px;
        height: 8px;
        background: var(--accent);
        transform-origin: left center;
      }

      .pressure {
        position: absolute;
        width: 172px;
        height: 172px;
        border: var(--rule-w, 1px) var(--rule-style, solid) var(--rule);
        background: var(--surface-2);
      }

      .pressure-a { right: 72px; top: 64px; }
      .pressure-b { right: 172px; top: 164px; background: var(--accent-soft); }
      .pressure-c { right: 272px; top: 264px; }

      .scene-points {
        display: grid;
        gap: 16px;
        margin: auto 0 0;
        padding: 0;
        list-style: none;
      }

      .scene-points li {
        padding: 20px 22px;
        background: var(--surface-2);
        border-top: var(--rule-w, 1px) var(--rule-style, solid) var(--rule);
        color: var(--text-2);
        font-size: 28px;
        line-height: 1.28;
      }

      .caption {
        position: absolute;
        left: 80px;
        bottom: 138px;
        width: 920px;
        min-height: 96px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        padding: 16px 28px;
        font-size: 44px;
        font-weight: 800;
        line-height: 1.18;
        text-align: center;
        z-index: 20;
      }

      .scene-transition {
        position: absolute;
        inset: 0;
        z-index: 12;
        pointer-events: none;
        background: var(--accent);
        transform: translateX(-105%);
      }
    </style>
  </head>
  <body>
    <div data-composition-id="${timeline.projectId}" data-start="0" data-duration="${timeline.totalDuration}" data-width="1080" data-height="1920">
      <audio id="narration" data-start="0" data-duration="${timeline.totalDuration}" data-track-index="10" src="assets/narration.mp3" data-volume="1"></audio>
      <div class="video-root hf-stage">
        <div class="background-grid" data-layout-ignore></div>
        <div class="content-window">
${sceneHtml}
        </div>
        <div class="scene-transition" data-layout-ignore></div>
${captionHtml}
      </div>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const scenes = ${chapterData};
      const tl = gsap.timeline({ paused: true });

      scenes.forEach((scene, index) => {
        const selector = scene.selector;
        const duration = scene.end - scene.start;
        const transitionAt = Math.max(scene.start + duration - 0.64, scene.start + 0.3);

        tl.set(selector, { opacity: 0 }, 0);
        tl.set(selector, { opacity: 1 }, scene.start);
        tl.from(selector + " .scene-meta", { y: 28, opacity: 0, duration: 0.46, ease: "power3.out" }, scene.start + 0.16);
        tl.from(selector + " .scene-title", { y: 46, opacity: 0, duration: 0.68, ease: "expo.out" }, scene.start + 0.24);
        tl.from(selector + " .hero-number", { scale: 0.76, opacity: 0, duration: 0.7, ease: "back.out(1.6)" }, scene.start + 0.38);
        tl.from(selector + " .market-line", { scaleX: 0, duration: 0.86, ease: "power4.out" }, scene.start + 0.48);
        tl.from(selector + " .pressure", { y: 42, opacity: 0, stagger: 0.12, duration: 0.56, ease: "power2.out" }, scene.start + 0.62);
        tl.from(selector + " .scene-points li", { x: 34, opacity: 0, stagger: 0.11, duration: 0.46, ease: "power3.out" }, scene.start + 0.92);

        if (index < scenes.length - 1) {
          tl.fromTo(".scene-transition", { xPercent: -105 }, { xPercent: 0, duration: 0.32, ease: "power3.in" }, transitionAt);
          tl.set(selector, { opacity: 0 }, transitionAt + 0.33);
          tl.to(".scene-transition", { xPercent: 105, duration: 0.34, ease: "power3.out" }, transitionAt + 0.34);
        }
      });

      tl.to(".video-root", { opacity: 0, duration: 0.5, ease: "power2.in" }, ${Math.max(0, timeline.totalDuration - 0.55)});
      window.__timelines["${timeline.projectId}"] = tl;
    </script>
  </body>
</html>
`;
}

async function main() {
  if (!existsSync(timelinePath)) {
    throw new Error(`Missing timeline: ${timelinePath}. Run prepare-hyperframes-project first.`);
  }
  await mkdir(projectDir, { recursive: true });
  const timeline = JSON.parse(await readFile(timelinePath, "utf8"));
  await writeFile(path.join(projectDir, "index.html"), buildHtml(timeline), "utf8");
  console.log(`Wrote ${path.relative(repoRoot, path.join(projectDir, "index.html"))}`);
}

main().catch((error) => {
  console.error(`[generate-hyperframes-index] ${error.message}`);
  process.exit(1);
});
