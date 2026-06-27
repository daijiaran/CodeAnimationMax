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
const userDataDir = fileURLToPath(new URL("../.tmp/chrome-selfcheck", import.meta.url));
const port = 9341;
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

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 10000);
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
  });
  if (res.exceptionDetails) {
    const detail =
      res.exceptionDetails.exception?.description ??
      res.exceptionDetails.text ??
      "Runtime.evaluate failed";
    throw new Error(detail);
  }
  return res.result.value;
}

const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--no-first-run",
  "--no-default-browser-check",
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

  const timeline = await fetchJson(timelineUrl);
  const results = [];

  const measurementSource = `(async () => {
    const entry = window.__selfCheckEntry;
    const audio = document.querySelector('audio');
    if (audio) {
      try { audio.currentTime = entry.start + 0.08; } catch (err) {}
      audio.dispatchEvent(new Event('timeupdate', { bubbles: true }));
    }
    await new Promise((resolve) => setTimeout(resolve, 520));

    const rootScene = document.querySelector('.stage-frame .scene');
    const stage = document.querySelector('.stage-frame');
    const subtitle = document.querySelector('.subtitle-text');
    const subtitleLayer = document.querySelector('.subtitle-layer');
    const stageRect = stage ? stage.getBoundingClientRect() : null;
    const subRect = subtitle ? subtitle.getBoundingClientRect() : null;
    const subLayerRect = subtitleLayer ? subtitleLayer.getBoundingClientRect() : null;
    const view = { width: window.innerWidth, height: window.innerHeight };
    const inflate = 2;
    const inflated = subRect ? {
      left: subRect.left - inflate,
      right: subRect.right + inflate,
      top: subRect.top - inflate,
      bottom: subRect.bottom + inflate,
    } : null;

    function rectObj(rect) {
      return {
        x: Math.round(rect.x), y: Math.round(rect.y),
        left: Math.round(rect.left), top: Math.round(rect.top),
        right: Math.round(rect.right), bottom: Math.round(rect.bottom),
        width: Math.round(rect.width), height: Math.round(rect.height),
      };
    }
    function directText(el) {
      let out = '';
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) out += node.textContent || '';
      }
      return out.replace(/\\s+/g, ' ').trim();
    }
    function visible(el) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity || '1') < 0.05) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2 && rect.bottom > 0 && rect.top < view.height && rect.right > 0 && rect.left < view.width;
    }
    function intersect(a, b) {
      if (!a || !b) return null;
      const left = Math.max(a.left, b.left);
      const top = Math.max(a.top, b.top);
      const right = Math.min(a.right, b.right);
      const bottom = Math.min(a.bottom, b.bottom);
      const w = right - left;
      const h = bottom - top;
      if (w <= 0 || h <= 0) return null;
      return { left, top, right, bottom, width: w, height: h, area: w * h };
    }
    function inflatedRect(rect, amount) {
      if (!rect) return null;
      return {
        left: rect.left - amount,
        right: rect.right + amount,
        top: rect.top - amount,
        bottom: rect.bottom + amount,
        width: rect.width + amount * 2,
        height: rect.height + amount * 2,
      };
    }
    function nested(a, b) {
      return a && b && (a.contains(b) || b.contains(a));
    }
    function outOfBounds(rect, bounds, pad = 2) {
      if (!rect || !bounds) return null;
      const left = Math.max(0, bounds.left + pad - rect.left);
      const right = Math.max(0, rect.right - (bounds.right - pad));
      const top = Math.max(0, bounds.top + pad - rect.top);
      const bottom = Math.max(0, rect.bottom - (bounds.bottom - pad));
      const area = Math.round(
        left * rect.height +
        right * rect.height +
        top * rect.width +
        bottom * rect.width,
      );
      if (area <= 0) return null;
      return { left: Math.round(left), right: Math.round(right), top: Math.round(top), bottom: Math.round(bottom), area };
    }

    const candidates = [];
    if (rootScene && subRect) {
      const els = Array.from(rootScene.querySelectorAll('*'));
      for (const el of els) {
        if (!(el instanceof Element) || !visible(el)) continue;
        const tag = el.tagName.toLowerCase();
        const own = directText(el);
        const text = (own || (tag === 'text' ? el.textContent || '' : '')).replace(/\\s+/g, ' ').trim();
        const roleClass = el.className && typeof el.className === 'string' ? el.className : '';
        const semantic = ['h1','h2','h3','h4','p','span','small','strong','text','li','td','th'].includes(tag);
        const contentLike = semantic || text.length > 0 || /close|question|checklist|note|card|panel|item|row|route|column|outcomes/.test(roleClass);
        if (!contentLike) continue;
        const rect = el.getBoundingClientRect();
        const hit = intersect(inflated, rect);
        if (!hit) continue;
        const viewportAreaRatio = (rect.width * rect.height) / (view.width * view.height);
        if (!text && viewportAreaRatio > 0.28) continue;
        candidates.push({
          tag,
          className: roleClass,
          text: (text || el.getAttribute('aria-label') || '').slice(0, 90),
          rect: rectObj(rect),
          intersection: {
            left: Math.round(hit.left), top: Math.round(hit.top),
            right: Math.round(hit.right), bottom: Math.round(hit.bottom),
            width: Math.round(hit.width), height: Math.round(hit.height),
            area: Math.round(hit.area),
          },
          score: Math.round(hit.area),
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    const deduped = [];
    const seen = new Set();
    for (const item of candidates) {
      const key = [item.tag, item.className, item.text, item.rect.top, item.rect.bottom].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
    }

    const collisionEls = Array.from(document.querySelectorAll('[data-collision-item="true"], [data-avoid-caption="true"]'))
      .filter((el, index, all) => all.indexOf(el) === index)
      .filter((el) => el instanceof HTMLElement && visible(el));
    const collisionItems = collisionEls.map((el, index) => {
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const id =
        el.dataset.collisionId ||
        el.dataset.avoidId ||
        (typeof el.className === 'string' && el.className.split(/\\s+/).filter(Boolean)[0]) ||
        'item-' + (index + 1);
      return {
        el,
        id,
        className: typeof el.className === 'string' ? el.className : '',
        priority: el.dataset.collisionPriority || el.dataset.avoidPriority || 'medium',
        mode: el.dataset.collisionMode || el.dataset.avoidMode || 'shift',
        state: el.dataset.collisionState || el.dataset.avoidState || 'clear',
        unresolved: el.dataset.collisionUnresolved === 'true' || el.dataset.avoidCollision === 'true',
        transform: {
          x: cs.getPropertyValue('--collision-x').trim() || '0px',
          y: cs.getPropertyValue('--collision-y').trim() || '0px',
          scale: cs.getPropertyValue('--collision-scale').trim() || '1',
        },
        rect: rectObj(rect),
      };
    });

    const collisionSubtitleOverlaps = [];
    const collisionItemOverlaps = [];
    const collisionOutOfBounds = [];
    const collisionSubtitleRect = subRect ? inflatedRect(subRect, 2) : null;
    for (let i = 0; i < collisionItems.length; i += 1) {
      const item = collisionItems[i];
      const itemRect = collisionEls[i].getBoundingClientRect();
      const subHit = intersect(collisionSubtitleRect, itemRect);
      if (subHit) {
        collisionSubtitleOverlaps.push({
          id: item.id,
          className: item.className,
          priority: item.priority,
          state: item.state,
          rect: item.rect,
          intersection: {
            left: Math.round(subHit.left), top: Math.round(subHit.top),
            right: Math.round(subHit.right), bottom: Math.round(subHit.bottom),
            width: Math.round(subHit.width), height: Math.round(subHit.height),
            area: Math.round(subHit.area),
          },
        });
      }

      const boundsHit = outOfBounds(itemRect, stageRect);
      if (boundsHit) {
        collisionOutOfBounds.push({
          id: item.id,
          className: item.className,
          priority: item.priority,
          state: item.state,
          rect: item.rect,
          outOfBounds: boundsHit,
        });
      }

      for (let j = i + 1; j < collisionItems.length; j += 1) {
        if (nested(collisionEls[i], collisionEls[j])) continue;
        const other = collisionItems[j];
        const otherRect = collisionEls[j].getBoundingClientRect();
        const hit = intersect(inflatedRect(itemRect, 2), otherRect);
        if (!hit) continue;
        collisionItemOverlaps.push({
          a: item.id,
          b: other.id,
          aClassName: item.className,
          bClassName: other.className,
          intersection: {
            left: Math.round(hit.left), top: Math.round(hit.top),
            right: Math.round(hit.right), bottom: Math.round(hit.bottom),
            width: Math.round(hit.width), height: Math.round(hit.height),
            area: Math.round(hit.area),
          },
        });
      }
    }

    collisionSubtitleOverlaps.sort((a, b) => b.intersection.area - a.intersection.area);
    collisionItemOverlaps.sort((a, b) => b.intersection.area - a.intersection.area);
    collisionOutOfBounds.sort((a, b) => b.outOfBounds.area - a.outOfBounds.area);

    const collisionDebug = window.__collisionLayout || null;

    return {
      globalIndex: entry.globalIndex,
      chapter: entry.chapter,
      step: entry.step,
      title: entry.title,
      subtitle: subtitle ? subtitle.textContent.trim() : null,
      subtitleRect: subRect ? rectObj(subRect) : null,
      subtitleLayerRect: subLayerRect ? rectObj(subLayerRect) : null,
      stageRect: stageRect ? rectObj(stageRect) : null,
      overlaps: deduped.slice(0, 12),
      collisionItems: collisionItems.map(({ el, ...item }) => item),
      collisionSubtitleOverlaps,
      collisionItemOverlaps,
      collisionOutOfBounds,
      unresolvedCollisions: collisionDebug?.unresolved || [],
      collisionDebugItems: collisionDebug?.items || [],
    };
  })();`;

  for (const entry of timeline.entries) {
    const cursor = { chapter: entry.chapter, step: entry.step };
    const load = waitLoad();
    await evalExpr(
      `localStorage.setItem(${JSON.stringify(storageKey)}, ${JSON.stringify(JSON.stringify(cursor))}); location.reload(); undefined;`,
      2000,
    ).catch(() => undefined);
    await load.catch(() => undefined);
    await delay(360);
    await evalExpr(`window.__selfCheckEntry = ${JSON.stringify(entry)}; undefined;`, 2000);
    results.push(await evalExpr(measurementSource, 10000));
  }

  const forcedProbeSource = `(async () => {
    const stage = document.querySelector('.stage-frame');
    const scene = document.querySelector('.stage-frame .scene') || stage;
    const previous = document.querySelector('.collision-selfcheck-probe-root');
    previous?.remove();

    function rectObj(rect) {
      return {
        x: Math.round(rect.x), y: Math.round(rect.y),
        left: Math.round(rect.left), top: Math.round(rect.top),
        right: Math.round(rect.right), bottom: Math.round(rect.bottom),
        width: Math.round(rect.width), height: Math.round(rect.height),
      };
    }
    function overlap(a, b) {
      if (!a || !b) return 0;
      const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return Math.round(w * h);
    }
    function vars(el) {
      const cs = getComputedStyle(el);
      const x = cs.getPropertyValue('--collision-x').trim() || '0px';
      const y = cs.getPropertyValue('--collision-y').trim() || '0px';
      const scale = cs.getPropertyValue('--collision-scale').trim() || '1';
      return { x, y, scale };
    }
    function moved(transform) {
      const x = Number.parseFloat(transform.x) || 0;
      const y = Number.parseFloat(transform.y) || 0;
      const scale = Number.parseFloat(transform.scale) || 1;
      return Math.abs(x) > 0.1 || Math.abs(y) > 0.1 || scale < 0.999;
    }
    function outOfBounds(rect, bounds) {
      if (!rect || !bounds) return 0;
      const left = Math.max(0, bounds.left - rect.left);
      const right = Math.max(0, rect.right - bounds.right);
      const top = Math.max(0, bounds.top - rect.top);
      const bottom = Math.max(0, rect.bottom - bounds.bottom);
      return Math.round(left * rect.height + right * rect.height + top * rect.width + bottom * rect.width);
    }
    function issueFor(debug, prefix) {
      return debug?.unresolved?.filter((issue) =>
        issue.a?.startsWith(prefix) || issue.b?.startsWith(prefix)
      ) || [];
    }
    function stageCssRectFromViewport(rect) {
      const stageRect = stage.getBoundingClientRect();
      const rawStageWidth = Number(stage.dataset.stageWidth) || 1920;
      const scale = stageRect.width / rawStageWidth || 1;
      return {
        left: (rect.left - stageRect.left) / scale,
        top: (rect.top - stageRect.top) / scale,
        width: rect.width / scale,
        height: rect.height / scale,
      };
    }

    if (!stage || !scene) {
      return { passed: false, reason: 'stage missing' };
    }

    const rawStageWidth = Number(stage.dataset.stageWidth) || 1920;
    const rawStageHeight = Number(stage.dataset.stageHeight) || 1080;

    const root = document.createElement('div');
    root.className = 'collision-selfcheck-probe-root';
    root.style.cssText = 'position:absolute;inset:0;z-index:9999;pointer-events:none;';

    const baseLeft = Math.max(40, Math.min(rawStageWidth - 400, Math.round(rawStageWidth * 0.46)));
    const baseTop = Math.max(40, Math.min(rawStageHeight - 260, Math.round(rawStageHeight * 0.36)));
    const baseStyle = [
      'position:absolute',
      'left:' + baseLeft + 'px',
      'top:' + baseTop + 'px',
      'width:360px',
      'height:120px',
      'display:grid',
      'place-items:center',
      'font:700 28px sans-serif',
      'background:rgba(255,47,95,0.18)',
      'border:4px solid #ff2f5f',
      'color:#ff2f5f',
      'visibility:visible',
      'opacity:1',
      'transition:none',
      'transform:translate(var(--collision-x), var(--collision-y)) scale(var(--collision-scale))',
      'transform-origin:var(--collision-origin, center center)',
    ].join(';');

    function makeProbe({ id, text, style = '', priority = 'low', mode = 'shift scale', directions = 'up down left right', maxShift = '520', minScale = '0.82' }) {
      const el = document.createElement('div');
      el.textContent = text || id;
      el.style.cssText = baseStyle + ';' + style;
      el.dataset.collisionItem = 'true';
      el.dataset.collisionId = id;
      el.dataset.collisionPriority = priority;
      el.dataset.collisionMode = mode;
      el.dataset.collisionAnchor = 'original';
      el.dataset.collisionDirections = directions;
      el.dataset.collisionMaxShift = maxShift;
      el.dataset.collisionMinScale = minScale;
      return el;
    }

    async function withCleanProbe(name, make, measure) {
      root.replaceChildren();
      const created = make();
      root.append(...created);
      scene.append(root);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const before = measure(created);
      const debug = typeof window.__runCollisionAvoidance === 'function'
        ? window.__runCollisionAvoidance(true, 'forced-probe-' + name)
        : null;
      await new Promise((resolve) => setTimeout(resolve, 120));
      const after = measure(created);
      after.debug = debug;
      root.remove();
      if (typeof window.__runCollisionAvoidance === 'function') {
        window.__runCollisionAvoidance(true, 'forced-probe-cleanup-' + name);
      }
      return { name, before, after };
    }

    const itemItem = await withCleanProbe(
      'item-item',
      () => {
        const a = makeProbe({ id: 'probe-item-a', text: 'probe A', priority: 'fixed', mode: 'none' });
        const b = makeProbe({ id: 'probe-item-b', text: 'probe B', style: 'background:rgba(0,128,255,0.16);border-color:#0080ff;color:#0080ff;' });
        return [a, b];
      },
      ([a, b]) => {
        const rectA = a.getBoundingClientRect();
        const rectB = b.getBoundingClientRect();
        return {
          a: rectObj(rectA),
          b: rectObj(rectB),
          overlapArea: overlap(rectA, rectB),
          transformA: vars(a),
          transformB: vars(b),
        };
      },
    );

    itemItem.passed =
      Boolean(itemItem.after.debug) &&
      itemItem.before.overlapArea > 0 &&
      itemItem.after.overlapArea === 0 &&
      (moved(itemItem.after.transformA) || moved(itemItem.after.transformB)) &&
      issueFor(itemItem.after.debug, 'probe-item-').length === 0;

    const subtitle = document.querySelector('.subtitle-text');
    const subtitleRect = subtitle?.getBoundingClientRect();
    const subtitleItem = await withCleanProbe(
      'subtitle-item',
      () => {
        const projected = subtitleRect
          ? stageCssRectFromViewport(subtitleRect)
          : { left: 640, top: 700, width: 640, height: 80 };
        const left = Math.max(40, projected.left - 40);
        const top = Math.max(40, projected.top - 16);
        const width = Math.max(420, projected.width + 80);
        const item = makeProbe({
          id: 'probe-subtitle-item',
          text: 'subtitle probe',
          style: 'left:' + Math.round(left) + 'px;top:' + Math.round(top) + 'px;width:' + Math.round(width) + 'px;height:110px;background:rgba(255,180,0,0.18);border-color:#ffb400;color:#a06400;',
          directions: 'up left right',
          maxShift: '620',
        });
        return [item];
      },
      ([item]) => {
        const rect = item.getBoundingClientRect();
        const sub = subtitle?.getBoundingClientRect();
        return {
          item: rectObj(rect),
          subtitle: sub ? rectObj(sub) : null,
          overlapArea: overlap(rect, sub),
          outOfBoundsArea: outOfBounds(rect, stage.getBoundingClientRect()),
          transform: vars(item),
        };
      },
    );

    subtitleItem.passed =
      Boolean(subtitleItem.after.debug) &&
      subtitleItem.before.overlapArea > 0 &&
      subtitleItem.after.overlapArea === 0 &&
      subtitleItem.after.outOfBoundsArea === 0 &&
      moved(subtitleItem.after.transform) &&
      issueFor(subtitleItem.after.debug, 'probe-subtitle-').length === 0;

    const boundsProbe = await withCleanProbe(
      'bounds',
      () => {
        const item = makeProbe({
          id: 'probe-bounds-item',
          text: 'bounds probe',
          style: 'left:' + Math.round(rawStageWidth - 160) + 'px;top:' + Math.max(40, Math.round(rawStageHeight - 420)) + 'px;width:260px;height:170px;background:rgba(80,220,120,0.16);border-color:#31a856;color:#11652d;',
          directions: 'up left',
          maxShift: '420',
        });
        return [item];
      },
      ([item]) => {
        const rect = item.getBoundingClientRect();
        return {
          item: rectObj(rect),
          outOfBoundsArea: outOfBounds(rect, stage.getBoundingClientRect()),
          transform: vars(item),
        };
      },
    );

    boundsProbe.passed =
      Boolean(boundsProbe.after.debug) &&
      boundsProbe.before.outOfBoundsArea > 0 &&
      boundsProbe.after.outOfBoundsArea === 0 &&
      moved(boundsProbe.after.transform) &&
      issueFor(boundsProbe.after.debug, 'probe-bounds-').length === 0;

    return {
      passed: itemItem.passed && subtitleItem.passed && boundsProbe.passed,
      cases: {
        itemItem,
        subtitleItem,
        boundsProbe,
      },
      legacySummary: {
        before: itemItem.before,
        after: itemItem.after,
      },
    };
  })();`;

  const forcedProbe = await evalExpr(forcedProbeSource, 10000);

  const collisions = results.filter((result) => result.subtitleRect && result.overlaps.length > 0);
  const subtitleCollisionFrames = results.filter(
    (result) => result.collisionSubtitleOverlaps.length > 0,
  );
  const componentCollisionFrames = results.filter(
    (result) => result.collisionItemOverlaps.length > 0,
  );
  const outOfBoundsFrames = results.filter(
    (result) => result.collisionOutOfBounds.length > 0,
  );
  const unresolvedFrames = results.filter(
    (result) => result.unresolvedCollisions.length > 0,
  );

  const summary = collisions.map((result) => ({
    globalIndex: result.globalIndex,
    chapter: result.chapter + 1,
    step: result.step + 1,
    subtitle: result.subtitle,
    subtitleRect: result.subtitleRect,
    overlaps: result.overlaps.slice(0, 5).map((overlap) => ({
      tag: overlap.tag,
      className: overlap.className,
      text: overlap.text,
      rect: overlap.rect,
      intersection: overlap.intersection,
    })),
  }));
  const collisionSummary = subtitleCollisionFrames.map((result) => ({
    globalIndex: result.globalIndex,
    chapter: result.chapter + 1,
    step: result.step + 1,
    subtitle: result.subtitle,
    overlaps: result.collisionSubtitleOverlaps.slice(0, 6),
  }));
  const componentSummary = componentCollisionFrames.map((result) => ({
    globalIndex: result.globalIndex,
    chapter: result.chapter + 1,
    step: result.step + 1,
    overlaps: result.collisionItemOverlaps.slice(0, 8),
  }));
  const boundsSummary = outOfBoundsFrames.map((result) => ({
    globalIndex: result.globalIndex,
    chapter: result.chapter + 1,
    step: result.step + 1,
    outOfBounds: result.collisionOutOfBounds.slice(0, 8),
  }));
  const unresolvedSummary = unresolvedFrames.map((result) => ({
    globalIndex: result.globalIndex,
    chapter: result.chapter + 1,
    step: result.step + 1,
    unresolved: result.unresolvedCollisions,
  }));
  const transformSummary = results
    .filter((result) => result.collisionItems.length > 0)
    .map((result) => ({
      globalIndex: result.globalIndex,
      chapter: result.chapter + 1,
      step: result.step + 1,
      items: result.collisionItems.map((item) => ({
        id: item.id,
        priority: item.priority,
        mode: item.mode,
        state: item.state,
        unresolved: item.unresolved,
        transform: item.transform,
        rect: item.rect,
      })),
    }));

  const collisionLayout = {
    subtitleCollisionFrames: subtitleCollisionFrames.length,
    subtitleCollisionCount: subtitleCollisionFrames.reduce(
      (sum, result) => sum + result.collisionSubtitleOverlaps.length,
      0,
    ),
    componentCollisionFrames: componentCollisionFrames.length,
    componentCollisionCount: componentCollisionFrames.reduce(
      (sum, result) => sum + result.collisionItemOverlaps.length,
      0,
    ),
    outOfBoundsFrames: outOfBoundsFrames.length,
    outOfBoundsCount: outOfBoundsFrames.reduce(
      (sum, result) => sum + result.collisionOutOfBounds.length,
      0,
    ),
    unresolvedFrames: unresolvedFrames.length,
    unresolvedCount: unresolvedFrames.reduce(
      (sum, result) => sum + result.unresolvedCollisions.length,
      0,
    ),
    forcedProbe,
    subtitleCollisions: collisionSummary,
    componentCollisions: componentSummary,
    outOfBounds: boundsSummary,
    unresolved: unresolvedSummary,
    transforms: transformSummary,
  };

  const failureReasons = [];
  if (collisions.length > 0) failureReasons.push("semantic subtitle overlap detected");
  if (collisionLayout.subtitleCollisionCount > 0) failureReasons.push("collision item overlaps subtitle");
  if (collisionLayout.componentCollisionCount > 0) failureReasons.push("collision items overlap each other");
  if (collisionLayout.outOfBoundsCount > 0) failureReasons.push("collision item out of stage bounds");
  if (collisionLayout.unresolvedCount > 0) failureReasons.push("unresolved collision reported by solver");
  if (!forcedProbe?.passed) failureReasons.push("forced collision probe did not resolve");

  const report = {
    projectId,
    appUrl,
    timelineUrl,
    viewport: { width, height },
    checked: results.length,
    passed: failureReasons.length === 0,
    failureReasons,
    semanticSubtitleCollisionFrames: collisions.length,
    semanticSubtitleCollisions: summary,
    collisionLayout,
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) {
    process.exitCode = 1;
  }
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
}
