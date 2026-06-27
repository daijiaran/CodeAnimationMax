import { useEffect } from "react";

type CollisionPriority = "fixed" | "highest" | "high" | "medium" | "low";
type CollisionMode = "shift" | "scale" | "none";
type CollisionAnchor = "original" | "top" | "bottom" | "left" | "right";
type Direction = "up" | "down" | "left" | "right";
type ObstacleKind = "caption" | "item";

interface Options {
  active: boolean;
  triggerKey: string;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

interface TransformState {
  x: number;
  y: number;
  scale: number;
  state: string;
}

interface InlineCollisionSnapshot {
  transition: string;
  transitionPriority: string;
  collisionX: string;
  collisionY: string;
  collisionScale: string;
  avoidX: string;
  avoidY: string;
  avoidScale: string;
}

interface CollisionItem {
  el: HTMLElement;
  id: string;
  domIndex: number;
  priority: CollisionPriority;
  modes: Set<CollisionMode>;
  anchor: CollisionAnchor;
  directions: Set<Direction>;
  originalRect: Rect;
  currentRect: Rect;
  maxShift: number;
  minScale: number;
  gap: number;
  manual: TransformState | null;
}

interface Obstacle {
  kind: ObstacleKind;
  id: string;
  rect: Rect;
  priority: CollisionPriority;
  el?: HTMLElement;
}

interface CollisionIssue {
  type: "caption" | "item" | "bounds";
  a: string;
  b?: string;
  area: number;
}

interface CollisionDebugItem {
  id: string;
  priority: CollisionPriority;
  modes: string[];
  rect: Rect;
  originalRect: Rect;
  transform: {
    x: number;
    y: number;
    scale: number;
  };
  state: string;
  unresolved: boolean;
}

interface CollisionDebugState {
  active: boolean;
  triggerKey: string;
  captionRect: Rect | null;
  rounds: number;
  stats: {
    itemCount: number;
    movedCount: number;
    scaledCount: number;
  };
  items: CollisionDebugItem[];
  unresolved: CollisionIssue[];
}

interface CachedTransform {
  x: number;
  y: number;
  scale: number;
  state: string;
  unresolved: boolean;
}

interface CachedCollisionLayout {
  state: CollisionDebugState;
  transforms: Record<string, CachedTransform>;
}

const CAPTION_INSET = 16;
const DEFAULT_GAP = 18;
const FALLBACK_STAGE_WIDTH = 1920;
const MAX_ROUNDS = 6;
const EPSILON = 0.35;
const CACHE_LIMIT = 72;

const layoutCache = new Map<string, CachedCollisionLayout>();

const priorityRank: Record<CollisionPriority, number> = {
  fixed: 0,
  highest: 1,
  high: 2,
  medium: 3,
  low: 4,
};

const maxShiftByPriority: Record<CollisionPriority, number> = {
  fixed: 0,
  highest: 72,
  high: 120,
  medium: 170,
  low: 240,
};

const minScaleByPriority: Record<CollisionPriority, number> = {
  fixed: 1,
  highest: 0.96,
  high: 0.92,
  medium: 0.88,
  low: 0.84,
};

const movementWeightByPriority: Record<CollisionPriority, number> = {
  fixed: 500,
  highest: 34,
  high: 24,
  medium: 14,
  low: 8,
};

function toRect(rect: DOMRect): Rect {
  return {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  };
}

function inflate(rect: Rect, amount: number): Rect {
  return {
    left: rect.left - amount,
    top: rect.top - amount,
    right: rect.right + amount,
    bottom: rect.bottom + amount,
    width: rect.width + amount * 2,
    height: rect.height + amount * 2,
  };
}

function deflate(rect: Rect, amount: number): Rect {
  return {
    left: rect.left + amount,
    top: rect.top + amount,
    right: rect.right - amount,
    bottom: rect.bottom - amount,
    width: Math.max(0, rect.width - amount * 2),
    height: Math.max(0, rect.height - amount * 2),
  };
}

function overlapArea(a: Rect, b: Rect) {
  const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return width * height;
}

function outOfBoundsArea(rect: Rect, bounds: Rect | null) {
  if (!bounds) return 0;

  const left = Math.max(0, bounds.left - rect.left);
  const right = Math.max(0, rect.right - bounds.right);
  const top = Math.max(0, bounds.top - rect.top);
  const bottom = Math.max(0, rect.bottom - bounds.bottom);

  return (
    left * rect.height +
    right * rect.height +
    top * rect.width +
    bottom * rect.width
  );
}

function rectKey(rect: Rect) {
  return [
    Math.round(rect.left),
    Math.round(rect.top),
    Math.round(rect.right),
    Math.round(rect.bottom),
  ].join(":");
}

function rectCenter(rect: Rect): Point {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function anchorPoint(rect: Rect, anchor: CollisionAnchor): Point {
  if (anchor === "top") return { x: rect.left + rect.width / 2, y: rect.top };
  if (anchor === "bottom") return { x: rect.left + rect.width / 2, y: rect.bottom };
  if (anchor === "left") return { x: rect.left, y: rect.top + rect.height / 2 };
  if (anchor === "right") return { x: rect.right, y: rect.top + rect.height / 2 };
  return rectCenter(rect);
}

function transformRect(
  rect: Rect,
  x: number,
  y: number,
  scale: number,
  anchor: CollisionAnchor,
): Rect {
  return transformRectFromOrigin(rect, rect, x, y, scale, anchor);
}

function transformRectFromOrigin(
  rect: Rect,
  originRect: Rect,
  x: number,
  y: number,
  scale: number,
  anchor: CollisionAnchor,
): Rect {
  const origin = anchorPoint(originRect, anchor);
  const left = origin.x + (rect.left - origin.x) * scale + x;
  const top = origin.y + (rect.top - origin.y) * scale + y;
  const width = rect.width * scale;
  const height = rect.height * scale;

  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
  };
}

function nestedAncestors(item: CollisionItem, items: CollisionItem[]) {
  return items
    .filter((candidate) => candidate !== item && candidate.el.contains(item.el))
    .sort((a, b) => {
      if (a.el.contains(b.el)) return 1;
      if (b.el.contains(a.el)) return -1;
      return 0;
    });
}

function actualRectForItem(
  item: CollisionItem,
  transform: TransformState,
  items: CollisionItem[],
  transforms: Map<HTMLElement, TransformState>,
) {
  let rect = transformRect(
    item.originalRect,
    transform.x,
    transform.y,
    transform.scale,
    item.anchor,
  );

  for (const ancestor of nestedAncestors(item, items)) {
    const ancestorTransform =
      transforms.get(ancestor.el) ?? { x: 0, y: 0, scale: 1, state: "clear" };
    rect = transformRectFromOrigin(
      rect,
      ancestor.originalRect,
      ancestorTransform.x,
      ancestorTransform.y,
      ancestorTransform.scale,
      ancestor.anchor,
    );
  }

  return rect;
}

function visible(el: HTMLElement) {
  const style = getComputedStyle(el);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    Number(style.opacity || "1") < 0.05
  ) {
    return false;
  }

  const rect = el.getBoundingClientRect();
  return rect.width > 2 && rect.height > 2;
}

function stageScale() {
  const frame = document.querySelector<HTMLElement>(".stage-frame");
  if (!frame) return 1;
  const rawStageWidth = Number(frame.dataset.stageWidth);
  const stageWidth = Number.isFinite(rawStageWidth) && rawStageWidth > 0
    ? rawStageWidth
    : FALLBACK_STAGE_WIDTH;
  return frame.getBoundingClientRect().width / stageWidth || 1;
}

function stageBounds() {
  const frame = document.querySelector<HTMLElement>(".stage-frame");
  return frame ? toRect(frame.getBoundingClientRect()) : null;
}

function readCaptionRect() {
  const subtitle = document.querySelector<HTMLElement>(".subtitle-text");
  if (!subtitle) return null;

  const rect = toRect(subtitle.getBoundingClientRect());
  if (rect.width <= 2 || rect.height <= 2) return null;
  return inflate(rect, CAPTION_INSET);
}

function readNumber(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readPriority(el: HTMLElement): CollisionPriority {
  const raw = el.dataset.collisionPriority ?? el.dataset.avoidPriority;
  if (raw === "fixed" || raw === "highest" || raw === "high" || raw === "low") {
    return raw;
  }
  return "medium";
}

function readAnchor(el: HTMLElement): CollisionAnchor {
  const raw = el.dataset.collisionAnchor;
  if (
    raw === "top" ||
    raw === "bottom" ||
    raw === "left" ||
    raw === "right" ||
    raw === "original"
  ) {
    return raw;
  }
  return "original";
}

function readModes(el: HTMLElement): Set<CollisionMode> {
  const raw = el.dataset.collisionMode ?? el.dataset.avoidMode ?? "shift";
  const parts = raw.split(/\s+/).filter(Boolean);
  const modes = new Set<CollisionMode>();

  for (const part of parts) {
    if (part === "none") modes.add("none");
    if (part === "shift") modes.add("shift");
    if (part === "scale") modes.add("scale");
    if (part === "stack") {
      modes.add("shift");
      modes.add("scale");
    }
  }

  if (modes.size === 0) modes.add("shift");
  if (modes.has("none")) return new Set(["none"]);
  return modes;
}

function readDirections(el: HTMLElement): Set<Direction> {
  const raw = el.dataset.collisionDirections ?? "up down left right";
  const directions = new Set<Direction>();
  for (const part of raw.split(/\s+/)) {
    if (part === "up" || part === "down" || part === "left" || part === "right") {
      directions.add(part);
    }
  }
  if (directions.size === 0) {
    directions.add("up");
    directions.add("down");
    directions.add("left");
    directions.add("right");
  }
  return directions;
}

function readManual(el: HTMLElement, viewportScale: number): TransformState | null {
  const x = el.dataset.collisionOverrideX;
  const y = el.dataset.collisionOverrideY;
  const scale = el.dataset.collisionOverrideScale;

  if (x === undefined && y === undefined && scale === undefined) return null;

  return {
    x: readNumber(x, 0) * viewportScale,
    y: readNumber(y, 0) * viewportScale,
    scale: Math.min(1, Math.max(0.2, readNumber(scale, 1))),
    state: "manual",
  };
}

function itemId(el: HTMLElement, index: number) {
  if (el.dataset.collisionId) return el.dataset.collisionId;
  if (el.dataset.avoidId) return el.dataset.avoidId;

  const className = typeof el.className === "string"
    ? el.className.split(/\s+/).filter(Boolean)[0]
    : "";
  return className ? `${className}-${index + 1}` : `item-${index + 1}`;
}

function originValue(anchor: CollisionAnchor) {
  if (anchor === "top") return "center top";
  if (anchor === "bottom") return "center bottom";
  if (anchor === "left") return "left center";
  if (anchor === "right") return "right center";
  return "center center";
}

function sameTransform(a: TransformState, b: TransformState) {
  return (
    Math.abs(a.x - b.x) <= EPSILON &&
    Math.abs(a.y - b.y) <= EPSILON &&
    Math.abs(a.scale - b.scale) <= 0.001 &&
    a.state === b.state
  );
}

function readAppliedTransform(el: HTMLElement): TransformState {
  const style = getComputedStyle(el);
  return {
    x: Number.parseFloat(style.getPropertyValue("--collision-x")) || 0,
    y: Number.parseFloat(style.getPropertyValue("--collision-y")) || 0,
    scale: Number.parseFloat(style.getPropertyValue("--collision-scale")) || 1,
    state: el.dataset.collisionState ?? el.dataset.avoidState ?? "clear",
  };
}

function cacheKey(active: boolean, triggerKey: string) {
  return [
    active ? "active" : "inactive",
    triggerKey,
    Math.round(window.innerWidth),
    Math.round(window.innerHeight),
    stageScale().toFixed(4),
  ].join("|");
}

function rememberLayout(
  key: string,
  state: CollisionDebugState,
  items: CollisionItem[],
  transforms: Map<HTMLElement, TransformState>,
  unresolved: CollisionIssue[],
) {
  const unresolvedIds = new Set(
    unresolved.flatMap((issue) => [issue.a, issue.b].filter(Boolean) as string[]),
  );
  const cachedTransforms: Record<string, CachedTransform> = {};

  for (const item of items) {
    const transform = transforms.get(item.el) ?? { x: 0, y: 0, scale: 1, state: "clear" };
    cachedTransforms[item.id] = {
      x: Math.round(transform.x / stageScale()),
      y: Math.round(transform.y / stageScale()),
      scale: Number(transform.scale.toFixed(3)),
      state: transform.state,
      unresolved: unresolvedIds.has(item.id),
    };
  }

  layoutCache.set(key, { state, transforms: cachedTransforms });
  if (layoutCache.size <= CACHE_LIMIT) return;
  const oldest = layoutCache.keys().next().value as string | undefined;
  if (oldest) layoutCache.delete(oldest);
}

function clearLayoutCache() {
  layoutCache.clear();
}

function canUseLayoutCache(triggerKey: string) {
  return !triggerKey.startsWith("manual") && !triggerKey.startsWith("forced-probe");
}

function applyCachedLayout(cached: CachedCollisionLayout) {
  const visibleElements = collectVisibleCollisionElements();
  const transitionSnapshots = new Map<
    HTMLElement,
    Pick<InlineCollisionSnapshot, "transition" | "transitionPriority">
  >();

  for (const el of visibleElements) {
    transitionSnapshots.set(el, {
      transition: el.style.transition,
      transitionPriority: el.style.getPropertyPriority("transition"),
    });
    el.style.setProperty("transition", "none", "important");
  }

  visibleElements.forEach((el, index) => {
    const id = itemId(el, index);
    const transform = cached.transforms[id];
    if (!transform) return;

    el.style.setProperty("--collision-origin", originValue(readAnchor(el)));
    el.style.setProperty("--collision-x", `${transform.x}px`);
    el.style.setProperty("--collision-y", `${transform.y}px`);
    el.style.setProperty("--collision-scale", transform.scale.toFixed(3));
    el.style.setProperty("--avoid-x", `${transform.x}px`);
    el.style.setProperty("--avoid-y", `${transform.y}px`);
    el.style.setProperty("--avoid-scale", transform.scale.toFixed(3));
    el.dataset.collisionState = transform.state;
    el.dataset.avoidState = transform.state;

    if (transform.unresolved) {
      el.dataset.collisionUnresolved = "true";
      el.dataset.avoidCollision = "true";
    } else {
      delete el.dataset.collisionUnresolved;
      delete el.dataset.avoidCollision;
    }
  });

  document.body.getBoundingClientRect();

  for (const [el, snapshot] of transitionSnapshots) {
    if (snapshot.transition) {
      el.style.setProperty("transition", snapshot.transition, snapshot.transitionPriority);
    } else {
      el.style.removeProperty("transition");
    }
  }

  window.__collisionLayout = cached.state;
  return cached.state;
}

function freezeCollisionTransitions(elements: HTMLElement[]) {
  const snapshots = new Map<HTMLElement, InlineCollisionSnapshot>();

  for (const el of elements) {
    snapshots.set(el, {
      transition: el.style.transition,
      transitionPriority: el.style.getPropertyPriority("transition"),
      collisionX: el.style.getPropertyValue("--collision-x"),
      collisionY: el.style.getPropertyValue("--collision-y"),
      collisionScale: el.style.getPropertyValue("--collision-scale"),
      avoidX: el.style.getPropertyValue("--avoid-x"),
      avoidY: el.style.getPropertyValue("--avoid-y"),
      avoidScale: el.style.getPropertyValue("--avoid-scale"),
    });

    el.style.setProperty("transition", "none", "important");
    el.style.setProperty("--collision-x", "0px");
    el.style.setProperty("--collision-y", "0px");
    el.style.setProperty("--collision-scale", "1");
    el.style.setProperty("--avoid-x", "0px");
    el.style.setProperty("--avoid-y", "0px");
    el.style.setProperty("--avoid-scale", "1");
  }

  document.body.getBoundingClientRect();

  return (preserveCollisionVars = false) => {
    for (const [el, snapshot] of snapshots) {
      if (!preserveCollisionVars) {
        el.style.setProperty("--collision-x", snapshot.collisionX || "0px");
        el.style.setProperty("--collision-y", snapshot.collisionY || "0px");
        el.style.setProperty("--collision-scale", snapshot.collisionScale || "1");
        el.style.setProperty("--avoid-x", snapshot.avoidX || "0px");
        el.style.setProperty("--avoid-y", snapshot.avoidY || "0px");
        el.style.setProperty("--avoid-scale", snapshot.avoidScale || "1");
      }

      if (snapshot.transition) {
        el.style.setProperty("transition", snapshot.transition, snapshot.transitionPriority);
      } else {
        el.style.removeProperty("transition");
      }
    }
  };
}

function resetCollision(el: HTMLElement) {
  el.style.setProperty("--collision-x", "0px");
  el.style.setProperty("--collision-y", "0px");
  el.style.setProperty("--collision-scale", "1");
  el.style.setProperty("--avoid-x", "0px");
  el.style.setProperty("--avoid-y", "0px");
  el.style.setProperty("--avoid-scale", "1");
  el.dataset.collisionState = "clear";
  el.dataset.avoidState = "clear";
  delete el.dataset.collisionUnresolved;
  delete el.dataset.avoidCollision;
}

function resetAllCollisionItems() {
  document
    .querySelectorAll<HTMLElement>(
      '[data-collision-item="true"], [data-avoid-caption="true"]',
    )
    .forEach(resetCollision);
}

function collectVisibleCollisionElements() {
  const seen = new Set<HTMLElement>();
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-collision-item="true"], [data-avoid-caption="true"]',
    ),
  ).filter((el) => {
    if (seen.has(el)) return false;
    seen.add(el);
    return visible(el);
  });
}

function collectCollisionItems(viewportScale: number): CollisionItem[] {
  const elements = collectVisibleCollisionElements();
  return elements
    .map((el, index) => {
      const priority = readPriority(el);
      const anchor = readAnchor(el);
      const rect = toRect(el.getBoundingClientRect());
      const maxShiftStage = readNumber(
        el.dataset.collisionMaxShift ?? el.dataset.avoidMaxShift,
        maxShiftByPriority[priority],
      );
      const minScale = Math.min(
        1,
        Math.max(
          0.2,
          readNumber(
            el.dataset.collisionMinScale ?? el.dataset.avoidMinScale,
            minScaleByPriority[priority],
          ),
        ),
      );

      el.style.setProperty("--collision-origin", originValue(anchor));
      return {
        el,
        id: itemId(el, index),
        domIndex: index,
        priority,
        modes: readModes(el),
        anchor,
        directions: readDirections(el),
        originalRect: rect,
        currentRect: rect,
        maxShift: Math.max(0, maxShiftStage) * viewportScale,
        minScale,
        gap: Math.max(
          0,
          readNumber(el.dataset.collisionGap ?? el.dataset.avoidGap, DEFAULT_GAP),
        ) * viewportScale,
        manual: readManual(el, viewportScale),
      };
    })
    .sort((a, b) => {
      const priorityDelta = priorityRank[a.priority] - priorityRank[b.priority];
      return priorityDelta || a.domIndex - b.domIndex;
    });
}

function applyCollisionVars(item: CollisionItem, transform: TransformState) {
  const viewportScale = stageScale();
  const x = Math.round(transform.x / viewportScale);
  const y = Math.round(transform.y / viewportScale);
  const scale = transform.scale.toFixed(3);
  const current = readAppliedTransform(item.el);
  const next = {
    x,
    y,
    scale: Number(scale),
    state: transform.state,
  };

  if (sameTransform(current, next)) {
    return;
  }

  item.el.style.setProperty("--collision-x", `${x}px`);
  item.el.style.setProperty("--collision-y", `${y}px`);
  item.el.style.setProperty("--collision-scale", scale);
  item.el.style.setProperty("--avoid-x", `${x}px`);
  item.el.style.setProperty("--avoid-y", `${y}px`);
  item.el.style.setProperty("--avoid-scale", scale);
  item.el.style.setProperty("--collision-origin", originValue(item.anchor));
  item.el.dataset.collisionState = transform.state;
  item.el.dataset.avoidState = transform.state;
}

function canMove(item: CollisionItem, direction: Direction) {
  return item.modes.has("shift") && item.directions.has(direction);
}

function addCandidate(
  candidates: Map<string, TransformState>,
  item: CollisionItem,
  x: number,
  y: number,
  scale: number,
  state = "solved",
) {
  const clampedScale = Math.max(item.minScale, Math.min(1, scale));
  if (Math.hypot(x, y) > item.maxShift + EPSILON) return;
  const key = `${Math.round(x * 10) / 10}:${Math.round(y * 10) / 10}:${clampedScale.toFixed(3)}`;
  if (!candidates.has(key)) {
    candidates.set(key, { x, y, scale: clampedScale, state });
  }
}

function scaleSteps(item: CollisionItem, current: TransformState) {
  const values = new Set<number>([1, current.scale, item.minScale]);
  if (item.modes.has("scale")) {
    for (const value of [0.98, 0.96, 0.94, 0.92, 0.9, 0.88, 0.86]) {
      if (value >= item.minScale) values.add(value);
    }
  }
  return Array.from(values).sort((a, b) => b - a);
}

function baseShiftSteps(item: CollisionItem, current: TransformState) {
  const values = new Set<number>([0, Math.abs(current.x), Math.abs(current.y), item.maxShift]);
  const stageScaleValue = stageScale();
  for (const stageStep of [24, 42, 64, 88, 120, 160, 220]) {
    const value = stageStep * stageScaleValue;
    if (value <= item.maxShift + EPSILON) values.add(value);
  }
  return Array.from(values).filter((value) => value <= item.maxShift + EPSILON);
}

function addDirectionalCandidates(
  candidates: Map<string, TransformState>,
  item: CollisionItem,
  scale: number,
  steps: number[],
) {
  for (const amount of steps) {
    if (amount <= EPSILON) continue;
    if (canMove(item, "up")) addCandidate(candidates, item, 0, -amount, scale, "shifted");
    if (canMove(item, "down")) addCandidate(candidates, item, 0, amount, scale, "shifted");
    if (canMove(item, "left")) addCandidate(candidates, item, -amount, 0, scale, "shifted");
    if (canMove(item, "right")) addCandidate(candidates, item, amount, 0, scale, "shifted");
  }
}

function addObstacleEscapeCandidates(
  candidates: Map<string, TransformState>,
  item: CollisionItem,
  scale: number,
  obstacles: Obstacle[],
) {
  const rect = transformRect(item.originalRect, 0, 0, scale, item.anchor);
  for (const obstacle of obstacles) {
    const obstacleRect = inflate(obstacle.rect, item.gap);

    if (canMove(item, "up")) {
      addCandidate(
        candidates,
        item,
        0,
        obstacleRect.top - rect.bottom,
        scale,
        scale < 1 ? "scaled shifted" : "shifted",
      );
    }
    if (canMove(item, "down")) {
      addCandidate(
        candidates,
        item,
        0,
        obstacleRect.bottom - rect.top,
        scale,
        scale < 1 ? "scaled shifted" : "shifted",
      );
    }
    if (canMove(item, "left")) {
      addCandidate(
        candidates,
        item,
        obstacleRect.left - rect.right,
        0,
        scale,
        scale < 1 ? "scaled shifted" : "shifted",
      );
    }
    if (canMove(item, "right")) {
      addCandidate(
        candidates,
        item,
        obstacleRect.right - rect.left,
        0,
        scale,
        scale < 1 ? "scaled shifted" : "shifted",
      );
    }
  }
}

function addBoundsEscapeCandidates(
  candidates: Map<string, TransformState>,
  item: CollisionItem,
  scale: number,
  stage: Rect | null,
  safeGap: number,
) {
  if (!stage) return;

  const rect = transformRect(item.originalRect, 0, 0, scale, item.anchor);
  const bounds = deflate(stage, safeGap);

  if (canMove(item, "left") && rect.right > bounds.right) {
    addCandidate(
      candidates,
      item,
      bounds.right - rect.right,
      0,
      scale,
      scale < 1 ? "scaled shifted" : "shifted",
    );
  }

  if (canMove(item, "right") && rect.left < bounds.left) {
    addCandidate(
      candidates,
      item,
      bounds.left - rect.left,
      0,
      scale,
      scale < 1 ? "scaled shifted" : "shifted",
    );
  }

  if (canMove(item, "up") && rect.bottom > bounds.bottom) {
    addCandidate(
      candidates,
      item,
      0,
      bounds.bottom - rect.bottom,
      scale,
      scale < 1 ? "scaled shifted" : "shifted",
    );
  }

  if (canMove(item, "down") && rect.top < bounds.top) {
    addCandidate(
      candidates,
      item,
      0,
      bounds.top - rect.top,
      scale,
      scale < 1 ? "scaled shifted" : "shifted",
    );
  }
}

function exactEscapeOffsets(
  item: CollisionItem,
  scale: number,
  obstacles: Obstacle[],
  stage: Rect | null,
  safeGap: number,
) {
  const xOffsets = new Set<number>();
  const yOffsets = new Set<number>();
  const rect = transformRect(item.originalRect, 0, 0, scale, item.anchor);

  for (const obstacle of obstacles) {
    const obstacleRect = inflate(obstacle.rect, item.gap);

    if (canMove(item, "left")) xOffsets.add(obstacleRect.left - rect.right);
    if (canMove(item, "right")) xOffsets.add(obstacleRect.right - rect.left);
    if (canMove(item, "up")) yOffsets.add(obstacleRect.top - rect.bottom);
    if (canMove(item, "down")) yOffsets.add(obstacleRect.bottom - rect.top);
  }

  if (stage) {
    const bounds = deflate(stage, safeGap);

    if (canMove(item, "left") && rect.right > bounds.right) {
      xOffsets.add(bounds.right - rect.right);
    }
    if (canMove(item, "right") && rect.left < bounds.left) {
      xOffsets.add(bounds.left - rect.left);
    }
    if (canMove(item, "up") && rect.bottom > bounds.bottom) {
      yOffsets.add(bounds.bottom - rect.bottom);
    }
    if (canMove(item, "down") && rect.top < bounds.top) {
      yOffsets.add(bounds.top - rect.top);
    }
  }

  return {
    xOffsets: Array.from(xOffsets).filter((value) => Math.abs(value) > EPSILON),
    yOffsets: Array.from(yOffsets).filter((value) => Math.abs(value) > EPSILON),
  };
}

function generateCandidates(
  item: CollisionItem,
  current: TransformState,
  obstacles: Obstacle[],
  stage: Rect | null,
  safeGap: number,
) {
  const candidates = new Map<string, TransformState>();
  addCandidate(candidates, item, 0, 0, 1, "clear");
  addCandidate(candidates, item, current.x, current.y, current.scale, current.state);

  if (item.priority === "fixed" || item.modes.has("none")) {
    return Array.from(candidates.values());
  }

  for (const scale of scaleSteps(item, current)) {
    if (scale < 1) addCandidate(candidates, item, 0, 0, scale, "scaled");

    if (item.modes.has("shift")) {
      const steps = baseShiftSteps(item, current);
      addDirectionalCandidates(candidates, item, scale, steps);
      addObstacleEscapeCandidates(candidates, item, scale, obstacles);
      addBoundsEscapeCandidates(candidates, item, scale, stage, safeGap);

      const { xOffsets, yOffsets } = exactEscapeOffsets(
        item,
        scale,
        obstacles,
        stage,
        safeGap,
      );
      for (const x of xOffsets) {
        for (const y of yOffsets) {
          addCandidate(
            candidates,
            item,
            x,
            y,
            scale,
            scale < 1 ? "scaled shifted" : "shifted",
          );
        }
      }
    }
  }

  return Array.from(candidates.values());
}

function areNested(a?: HTMLElement, b?: HTMLElement) {
  if (!a || !b) return false;
  return a.contains(b) || b.contains(a);
}

function scoreCandidate(
  item: CollisionItem,
  candidate: TransformState,
  obstacles: Obstacle[],
  stage: Rect | null,
  safeGap: number,
  items: CollisionItem[],
  transforms: Map<HTMLElement, TransformState>,
) {
  const rect = actualRectForItem(item, candidate, items, transforms);
  const bounds = stage ? deflate(stage, safeGap) : null;
  let hardPenalty = outOfBoundsArea(rect, bounds) * 2400;
  let softPenalty = 0;

  for (const obstacle of obstacles) {
    if (areNested(item.el, obstacle.el)) continue;
    const area = overlapArea(rect, inflate(obstacle.rect, item.gap));
    if (obstacle.kind === "caption") {
      hardPenalty += area * 3400;
    } else {
      hardPenalty += area * 2600;
    }
  }

  const stageMove = Math.hypot(candidate.x, candidate.y) / stageScale();
  const scaleLoss = (1 - candidate.scale) * 100;
  const center = rectCenter(rect);
  const originalCenter = rectCenter(item.originalRect);
  const centerDrift = Math.hypot(center.x - originalCenter.x, center.y - originalCenter.y) / stageScale();

  softPenalty += stageMove * movementWeightByPriority[item.priority];
  softPenalty += centerDrift * 2;
  softPenalty += scaleLoss * 120 * movementWeightByPriority[item.priority];

  return {
    rect,
    score: hardPenalty + softPenalty,
    hardPenalty,
  };
}

function chooseBestCandidate(
  item: CollisionItem,
  current: TransformState,
  obstacles: Obstacle[],
  stage: Rect | null,
  safeGap: number,
  items: CollisionItem[],
  transforms: Map<HTMLElement, TransformState>,
) {
  if (item.manual) {
    const rect = actualRectForItem(item, item.manual, items, transforms);
    return { transform: item.manual, rect };
  }

  const candidates = generateCandidates(
    item,
    current,
    obstacles,
    stage,
    safeGap,
  );
  let best = candidates[0]!;
  let bestRect = item.currentRect;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestHardPenalty = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const scored = scoreCandidate(
      item,
      candidate,
      obstacles,
      stage,
      safeGap,
      items,
      transforms,
    );
    if (
      scored.score < bestScore ||
      (Math.abs(scored.score - bestScore) < EPSILON && scored.hardPenalty < bestHardPenalty)
    ) {
      best = candidate;
      bestRect = scored.rect;
      bestScore = scored.score;
      bestHardPenalty = scored.hardPenalty;
    }
  }

  return {
    transform: {
      ...best,
      state: best.scale < 0.999 && (Math.abs(best.x) > EPSILON || Math.abs(best.y) > EPSILON)
        ? "scaled shifted"
        : best.state,
    },
    rect: bestRect,
  };
}

function issueForCaption(item: CollisionItem, captionRect: Rect | null) {
  if (!captionRect) return null;
  const area = overlapArea(item.currentRect, captionRect);
  if (area <= 1) return null;
  return {
    type: "caption",
    a: item.id,
    b: "caption",
    area: Math.round(area),
  } satisfies CollisionIssue;
}

function issueForBounds(item: CollisionItem, stage: Rect | null) {
  const area = outOfBoundsArea(item.currentRect, stage);
  if (area <= 1) return null;
  return {
    type: "bounds",
    a: item.id,
    area: Math.round(area),
  } satisfies CollisionIssue;
}

function collectIssues(items: CollisionItem[], captionRect: Rect | null, stage: Rect | null) {
  const issues: CollisionIssue[] = [];

  for (const item of items) {
    const captionIssue = issueForCaption(item, captionRect);
    if (captionIssue) issues.push(captionIssue);

    const boundsIssue = issueForBounds(item, stage);
    if (boundsIssue) issues.push(boundsIssue);
  }

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i]!;
      const b = items[j]!;
      if (areNested(a.el, b.el)) continue;
      const area = overlapArea(a.currentRect, b.currentRect);
      if (area > 1) {
        issues.push({
          type: "item",
          a: a.id,
          b: b.id,
          area: Math.round(area),
        });
      }
    }
  }

  return issues;
}

function currentObstacles(
  captionRect: Rect | null,
  settled: CollisionItem[],
) {
  const obstacles: Obstacle[] = [];
  if (captionRect) {
    obstacles.push({
      kind: "caption",
      id: "caption",
      rect: captionRect,
      priority: "fixed",
    });
  }

  for (const item of settled) {
    obstacles.push({
      kind: "item",
      id: item.id,
      rect: item.currentRect,
      priority: item.priority,
      el: item.el,
    });
  }

  return obstacles;
}

function refreshActualRects(
  items: CollisionItem[],
  transforms: Map<HTMLElement, TransformState>,
) {
  for (const item of items) {
    item.currentRect = actualRectForItem(
      item,
      transforms.get(item.el) ?? { x: 0, y: 0, scale: 1, state: "clear" },
      items,
      transforms,
    );
  }
}

function debugState(
  active: boolean,
  triggerKey: string,
  captionRect: Rect | null,
  items: CollisionItem[],
  transforms: Map<HTMLElement, TransformState>,
  unresolved: CollisionIssue[],
  rounds: number,
) {
  const unresolvedIds = new Set(
    unresolved.flatMap((issue) => [issue.a, issue.b].filter(Boolean) as string[]),
  );
  const debugItems = items.map((item) => {
    const transform = transforms.get(item.el) ?? { x: 0, y: 0, scale: 1, state: "clear" };
    return {
      id: item.id,
      priority: item.priority,
      modes: Array.from(item.modes),
      originalRect: item.originalRect,
      rect: item.currentRect,
      transform: {
        x: Math.round(transform.x / stageScale()),
        y: Math.round(transform.y / stageScale()),
        scale: Number(transform.scale.toFixed(3)),
      },
      state: transform.state,
      unresolved: unresolvedIds.has(item.id),
    };
  });

  window.__collisionLayout = {
    active,
    triggerKey,
    captionRect,
    rounds,
    stats: {
      itemCount: debugItems.length,
      movedCount: debugItems.filter(
        (item) => Math.abs(item.transform.x) > 0 || Math.abs(item.transform.y) > 0,
      ).length,
      scaledCount: debugItems.filter((item) => item.transform.scale < 0.999).length,
    },
    unresolved,
    items: debugItems,
  } satisfies CollisionDebugState;

  return window.__collisionLayout;
}

function applyUnresolvedFlags(items: CollisionItem[], issues: CollisionIssue[]) {
  const unresolvedIds = new Set(
    issues.flatMap((issue) => [issue.a, issue.b].filter(Boolean) as string[]),
  );

  for (const item of items) {
    if (unresolvedIds.has(item.id)) {
      item.el.dataset.collisionUnresolved = "true";
      item.el.dataset.avoidCollision = "true";
    } else {
      delete item.el.dataset.collisionUnresolved;
      delete item.el.dataset.avoidCollision;
    }
  }
}

function debugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return (
    params.get("collisionDebug") === "1" ||
    window.localStorage.getItem("collisionDebug") === "true"
  );
}

function syncDebugMode() {
  if (debugEnabled()) {
    document.documentElement.dataset.collisionDebug = "true";
  } else {
    delete document.documentElement.dataset.collisionDebug;
  }
}

function runCollisionAvoidance(active: boolean, triggerKey: string) {
  syncDebugMode();

  if (!active) {
    resetAllCollisionItems();
    const state = {
      active,
      triggerKey,
      captionRect: null,
      rounds: 0,
      stats: {
        itemCount: 0,
        movedCount: 0,
        scaledCount: 0,
      },
      items: [],
      unresolved: [],
    } satisfies CollisionDebugState;
    window.__collisionLayout = state;
    return state;
  }

  const key = cacheKey(active, triggerKey);
  const cached = canUseLayoutCache(triggerKey) ? layoutCache.get(key) : undefined;
  if (cached) return applyCachedLayout(cached);

  const visibleElements = collectVisibleCollisionElements();
  const restoreTransitions = freezeCollisionTransitions(visibleElements);
  let keepSolvedVars = false;

  try {
    const captionRect = readCaptionRect();
    const viewportScale = stageScale();
    const stage = stageBounds();
    const safeGap = DEFAULT_GAP * viewportScale;
    const items = collectCollisionItems(viewportScale);
    const transforms = new Map<HTMLElement, TransformState>();

    for (const item of items) {
      transforms.set(item.el, item.manual ?? { x: 0, y: 0, scale: 1, state: "clear" });
    }
    refreshActualRects(items, transforms);

    if (!captionRect && items.length === 0) {
      const state = debugState(active, triggerKey, captionRect, items, transforms, [], 0);
      if (canUseLayoutCache(triggerKey)) {
        rememberLayout(key, state, items, transforms, []);
      }
      return state;
    }

    let previousSignature = "";
    let rounds = 0;

    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      rounds = round + 1;
      const settled: CollisionItem[] = [];

      for (const item of items) {
        const current = transforms.get(item.el) ?? { x: 0, y: 0, scale: 1, state: "clear" };
        const obstacles = currentObstacles(captionRect, settled);
        const next = chooseBestCandidate(
          item,
          current,
          obstacles,
          stage,
          safeGap,
          items,
          transforms,
        );
        transforms.set(item.el, next.transform);
        item.currentRect = next.rect;
        settled.push(item);
      }

      refreshActualRects(items, transforms);

      const signature = items
        .map((item) => {
          const transform = transforms.get(item.el)!;
          return `${item.id}:${rectKey(item.currentRect)}:${transform.scale.toFixed(3)}`;
        })
        .join("|");

      const issues = collectIssues(items, captionRect, stage);
      if (issues.length === 0 || signature === previousSignature) break;
      previousSignature = signature;
    }

    const unresolved = collectIssues(items, captionRect, stage);

    for (const item of items) {
      applyCollisionVars(
        item,
        transforms.get(item.el) ?? { x: 0, y: 0, scale: 1, state: "clear" },
      );
    }

    keepSolvedVars = true;
    applyUnresolvedFlags(items, unresolved);
    document.body.getBoundingClientRect();
    const state = debugState(active, triggerKey, captionRect, items, transforms, unresolved, rounds);
    if (canUseLayoutCache(triggerKey)) {
      rememberLayout(key, state, items, transforms, unresolved);
    }
    return state;
  } finally {
    restoreTransitions(keepSolvedVars);
  }
}

export function useCollisionAvoidance({ active, triggerKey }: Options) {
  useEffect(() => {
    let raf = 0;
    const timers: number[] = [];
    window.__runCollisionAvoidance = (nextActive = true, nextTriggerKey = "manual") =>
      runCollisionAvoidance(nextActive, nextTriggerKey);

    const schedule = (delay = 0) => {
      const run = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => runCollisionAvoidance(active, triggerKey));
      };

      if (delay > 0) {
        const timer = window.setTimeout(() => {
          const index = timers.indexOf(timer);
          if (index >= 0) timers.splice(index, 1);
          run();
        }, delay);
        timers.push(timer);
      } else {
        run();
      }
    };

    schedule(active ? 240 : 0);

    const onResize = () => {
      clearLayoutCache();
      schedule(160);
    };
    const scene = document.querySelector(".stage-frame .scene");
    const observer = scene
      ? new MutationObserver((records) => {
          if (
            records.some((record) =>
              Array.from(record.addedNodes).some(
                (node) => node instanceof HTMLElement && (
                  node.matches('[data-collision-item="true"], [data-avoid-caption="true"]') ||
                  Boolean(node.querySelector('[data-collision-item="true"], [data-avoid-caption="true"]'))
                ),
              ),
            )
          ) {
            schedule(120);
          }
        })
      : null;

    if (scene && observer) {
      observer.observe(scene, {
        subtree: true,
        childList: true,
      });
    }

    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((timer) => window.clearTimeout(timer));
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
      delete window.__runCollisionAvoidance;
    };
  }, [active, triggerKey]);
}

declare global {
  interface Window {
    __collisionLayout?: CollisionDebugState;
    __runCollisionAvoidance?: (
      active?: boolean,
      triggerKey?: string,
    ) => CollisionDebugState;
  }
}
