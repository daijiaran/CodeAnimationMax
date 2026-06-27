import html2canvas from "html2canvas";

interface CanvasStageCaptureOptions {
  frameRate?: number;
}

export interface CanvasStageCapture {
  stream: MediaStream;
  stop(): void;
}

function readStageFrame() {
  const frame = document.querySelector<HTMLElement>(".stage-frame");
  if (!frame) throw new Error("没有找到可录制的舞台画布。");

  const width = Number(frame.dataset.stageWidth);
  const height = Number(frame.dataset.stageHeight);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("舞台尺寸缺失，无法进行 canvas-only 录制。");
  }

  return { frame, width, height };
}

function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

async function paintStageToCanvas(canvas: HTMLCanvasElement) {
  const { frame, width, height } = readStageFrame();
  const rect = frame.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    throw new Error("舞台当前不可见，无法录制。");
  }

  const scale = width / rect.width;
  const snapshot = await html2canvas(document.body, {
    backgroundColor: null,
    logging: false,
    useCORS: true,
    x: rect.left + window.scrollX,
    y: rect.top + window.scrollY,
    width: rect.width,
    height: rect.height,
    scale,
    windowWidth: window.innerWidth,
    windowHeight: window.innerHeight,
    ignoreElements: (element) =>
      element instanceof HTMLElement &&
      Boolean(element.closest(".player-bottom-bar, .player-error, .pb-hover")),
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("浏览器无法创建录制画布。");
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(snapshot, 0, 0, width, height);
}

export async function startCanvasStageCapture(
  options: CanvasStageCaptureOptions = {},
): Promise<CanvasStageCapture> {
  const { width, height } = readStageFrame();
  const frameRate = options.frameRate ?? 30;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.style.position = "fixed";
  canvas.style.left = "-10000px";
  canvas.style.top = "0";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  await nextFrame();
  await paintStageToCanvas(canvas);

  if (!canvas.captureStream) {
    canvas.remove();
    throw new Error("当前浏览器不支持 canvas.captureStream，无法只录画布。");
  }

  const stream = canvas.captureStream(frameRate);
  let active = true;
  let raf = 0;
  let rendering = false;
  let lastPaint = 0;
  const frameInterval = 1000 / Math.max(1, frameRate);

  const loop = (now: number) => {
    if (!active) return;
    if (!rendering && now - lastPaint >= frameInterval) {
      rendering = true;
      lastPaint = now;
      paintStageToCanvas(canvas)
        .catch(() => {
          active = false;
        })
        .finally(() => {
          rendering = false;
        });
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    stream,
    stop() {
      active = false;
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((track) => track.stop());
      canvas.remove();
    },
  };
}
