import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const chromeCandidates = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
];

const chromePath = chromeCandidates[0];
const userDataDir = fileURLToPath(new URL("../.tmp/chrome-playback-jitter", import.meta.url));
const port = 9342;
const args = parseArgs(process.argv.slice(2));
const width = intArg(args.width, 1369);
const height = intArg(args.height, 853);
const projectId = args.project ?? args.projectId ?? "martingale";
const appUrl = normalizeUrl(args.url ?? args.appUrl ?? "http://127.0.0.1:5176/");
const timelineUrl = new URL(`generated/${projectId}/timeline.json`, appUrl).href;
const storageKey =
  args.storageKey ?? `presentation-cursor-${projectId}-v2`;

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

function intArg(value, fallback) {
  if (value === undefined || value === true) return fallback;
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeUrl(value) {
  return String(value).endsWith("/") || String(value).includes("?")
    ? String(value)
    : `${value}/`;
}

mkdirSync(userDataDir, { recursive: true });

let ws;
const pending = new Map();
let nextId = 1;

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function waitForPageTarget() {
  const deadline = Date.now() + 12000;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`);
      const page = targets.find((target) => target.type === "page" && target.webSocketDebuggerUrl);
      if (page) return page;
    } catch (err) {
      lastErr = err;
    }
    await delay(120);
  }
  throw lastErr ?? new Error("No page target found");
}

function send(method, params = {}, timeoutMs = 10000) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
  });
}

function onceEvent(method) {
  return new Promise((resolve) => {
    const id = Symbol(method);
    pending.set(id, { event: method, resolve });
  });
}

function waitLoad() {
  return onceEvent("Page.loadEventFired");
}

async function evalExpr(expression, timeout = 10000) {
  const res = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
    timeout,
  }, timeout + 5000);
  if (res.exceptionDetails) {
    const detail =
      res.exceptionDetails.exception?.description ??
      res.exceptionDetails.text ??
      "Runtime.evaluate failed";
    throw new Error(detail);
  }
  return res.result.value;
}

function transformKey(item) {
  return `${item.x},${item.y},${item.scale}`;
}

function countDistinctTransforms(samples) {
  const keys = [];
  for (const sample of samples) {
    const key = transformKey(sample);
    if (keys[keys.length - 1] !== key) keys.push(key);
  }
  return keys.length;
}

function hasResetLoop(samples) {
  const keys = samples.map(transformKey);
  for (let i = 2; i < keys.length; i += 1) {
    if (keys[i] === keys[i - 2] && keys[i] !== keys[i - 1]) return true;
  }
  return false;
}

function maxRectDelta(samples) {
  if (samples.length < 2) return 0;
  let max = 0;
  for (let i = 1; i < samples.length; i += 1) {
    const prev = samples[i - 1];
    const next = samples[i];
    max = Math.max(
      max,
      Math.abs(next.left - prev.left),
      Math.abs(next.top - prev.top),
      Math.abs(next.right - prev.right),
      Math.abs(next.bottom - prev.bottom),
    );
  }
  return Math.round(max * 10) / 10;
}

function summarizeCue(samples) {
  const byItem = new Map();
  for (const sample of samples) {
    for (const item of sample.items) {
      if (!byItem.has(item.id)) byItem.set(item.id, []);
      byItem.get(item.id).push({ ...item, time: sample.audioTime });
    }
  }

  const items = [];
  for (const [id, itemSamples] of byItem) {
    const activeSamples = itemSamples.filter(
      (item) => item.state !== "clear" || item.x !== 0 || item.y !== 0 || Math.abs(item.scale - 1) > 0.001,
    );
    items.push({
      id,
      samples: itemSamples.length,
      activeSamples: activeSamples.length,
      transformChanges: Math.max(0, countDistinctTransforms(itemSamples) - 1),
      distinctTransforms: countDistinctTransforms(itemSamples),
      resetLoop: hasResetLoop(itemSamples),
      maxRectDelta: maxRectDelta(itemSamples),
      first: itemSamples[0] ? transformKey(itemSamples[0]) : null,
      last: itemSamples[itemSamples.length - 1] ? transformKey(itemSamples[itemSamples.length - 1]) : null,
    });
  }

  return items.sort((a, b) => b.transformChanges - a.transformChanges || b.maxRectDelta - a.maxRectDelta);
}

const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--no-first-run",
  "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required",
  "--remote-allow-origins=*",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  `--window-size=${width},${height}`,
  "about:blank",
], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });

try {
  const target = await waitForPageTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.addEventListener("message", async (event) => {
    const raw = event.data;
    const text =
      typeof raw === "string"
        ? raw
        : raw instanceof Blob
          ? await raw.text()
          : Buffer.from(raw).toString("utf8");
    const msg = JSON.parse(text);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject, timer } = pending.get(msg.id);
      pending.delete(msg.id);
      clearTimeout(timer);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result ?? {});
      return;
    }
    if (msg.method) {
      for (const [key, waiter] of pending) {
        if (waiter.event === msg.method) {
          pending.delete(key);
          waiter.resolve(msg.params ?? {});
          break;
        }
      }
    }
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  ws.addEventListener("close", () => {
    for (const [key, waiter] of pending) {
      pending.delete(key);
      clearTimeout(waiter.timer);
      waiter.reject?.(new Error("CDP WebSocket closed"));
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const load0 = waitLoad();
  await send("Page.navigate", { url: appUrl });
  await load0;
  await delay(700);

  await evalExpr(
    `localStorage.setItem(${JSON.stringify(storageKey)}, JSON.stringify({ chapter: 0, step: 0 })); location.reload(); undefined;`,
    2000,
  ).catch(() => undefined);
  await waitLoad().catch(() => undefined);
  await delay(700);

  const timeline = await fetchJson(timelineUrl);
  const sampleSource = `(async () => {
    const audio = document.querySelector('audio');
    if (!audio) throw new Error('audio missing');

    function rectObj(rect) {
      return {
        left: Math.round(rect.left * 10) / 10,
        top: Math.round(rect.top * 10) / 10,
        right: Math.round(rect.right * 10) / 10,
        bottom: Math.round(rect.bottom * 10) / 10,
      };
    }
    function visible(el) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity || '1') < 0.05) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2;
    }
    function itemId(el, index) {
      return el.dataset.collisionId || el.dataset.avoidId || (
        typeof el.className === 'string' && el.className.split(/\\s+/).filter(Boolean)[0]
      ) || 'item-' + (index + 1);
    }
    function readItems() {
      return Array.from(document.querySelectorAll('[data-collision-item="true"], [data-avoid-caption="true"]'))
        .filter((el, index, all) => all.indexOf(el) === index && el instanceof HTMLElement && visible(el))
        .map((el, index) => {
          const cs = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return {
            id: itemId(el, index),
            state: el.dataset.collisionState || el.dataset.avoidState || 'clear',
            x: Math.round((Number.parseFloat(cs.getPropertyValue('--collision-x')) || 0) * 10) / 10,
            y: Math.round((Number.parseFloat(cs.getPropertyValue('--collision-y')) || 0) * 10) / 10,
            scale: Math.round((Number.parseFloat(cs.getPropertyValue('--collision-scale')) || 1) * 1000) / 1000,
            ...rectObj(rect),
          };
        });
    }

    audio.currentTime = 0;
    audio.playbackRate = 4;
    audio.dispatchEvent(new Event('timeupdate', { bubbles: true }));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await audio.play();

    const start = performance.now();
    const samples = [];
    const intervalMs = 120;
    const maxDuration = ${Math.ceil(timeline.totalDuration / 4 + 4)} * 1000;
    let lastSampleAt = -intervalMs;

    while (!audio.ended && performance.now() - start < maxDuration) {
      if (performance.now() - lastSampleAt >= intervalMs) {
        lastSampleAt = performance.now();
        const layout = window.__collisionLayout || null;
        samples.push({
          wallTime: Math.round(performance.now() - start),
          audioTime: Math.round(audio.currentTime * 1000) / 1000,
          cue: layout ? layout.triggerKey : null,
          items: readItems(),
        });
      }
      await new Promise((resolve) => setTimeout(resolve, 40));
    }

    audio.pause();
    return {
      ended: audio.ended,
      currentTime: audio.currentTime,
      duration: audio.duration,
      samples,
    };
  })();`;

  const playback = await evalExpr(sampleSource, Math.ceil(timeline.totalDuration + 8) * 1000);
  const samplesByCue = new Map();
  for (const sample of playback.samples) {
    const cue = sample.cue ?? "none";
    if (!samplesByCue.has(cue)) samplesByCue.set(cue, []);
    samplesByCue.get(cue).push(sample);
  }

  const cueReports = [];
  const failures = [];
  for (const [cue, samples] of samplesByCue) {
    if (cue === "none") continue;
    const items = summarizeCue(samples);
    const unstable = items.filter(
      (item) =>
        item.resetLoop ||
        item.transformChanges > 1 ||
        (item.activeSamples > 2 && item.maxRectDelta > 4 && item.transformChanges > 0),
    );
    const cueReport = {
      cue,
      sampleCount: samples.length,
      audioStart: samples[0]?.audioTime ?? null,
      audioEnd: samples[samples.length - 1]?.audioTime ?? null,
      unstable,
      items: items.slice(0, 8),
    };
    cueReports.push(cueReport);
    if (unstable.length > 0) failures.push(cueReport);
  }

  const report = {
    projectId,
    appUrl,
    timelineUrl,
    viewport: { width, height },
    playback: {
      ended: playback.ended,
      currentTime: Math.round(playback.currentTime * 1000) / 1000,
      duration: Math.round(playback.duration * 1000) / 1000,
      samples: playback.samples.length,
    },
    passed: playback.ended && failures.length === 0,
    failureReasons: [
      ...(!playback.ended ? ["audio did not play to the end"] : []),
      ...(failures.length > 0 ? ["collision transform jitter detected during playback"] : []),
    ],
    failures,
    cues: cueReports,
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) {
    process.exitCode = 1;
  }
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
}
