import type { LayoutProfile } from "../components/Stage";

export interface CaptureRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RecordingCaptureSettings {
  width: number | null;
  height: number | null;
  frameRate: number | null;
  displaySurface: string | null;
}

export interface RecordingCropMetadata {
  version: 1;
  projectId: string;
  layoutProfile: LayoutProfile;
  page: {
    title: string;
    url: string;
  };
  viewport: {
    width: number;
    height: number;
    devicePixelRatio: number;
  };
  outputTarget: "stage-frame" | "stage-fitter";
  outputSize: {
    width: number;
    height: number;
  } | null;
  rects: {
    stageFrame: CaptureRect | null;
    stageFitter: CaptureRect | null;
    output: CaptureRect | null;
  };
  capture: RecordingCaptureSettings;
  recordedAt: string;
}

export type RecordingCropMeasurement = Omit<
  RecordingCropMetadata,
  "capture" | "recordedAt"
>;

type TrackSettingsWithDisplaySurface = MediaTrackSettings & {
  displaySurface?: string;
};

function toFiniteNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toRoundedRect(rect: DOMRect): CaptureRect {
  return {
    x: Number(rect.x.toFixed(4)),
    y: Number(rect.y.toFixed(4)),
    width: Number(rect.width.toFixed(4)),
    height: Number(rect.height.toFixed(4)),
  };
}

function toInteger(value: string | undefined) {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function measureRecordingCrop(
  projectId: string,
  layoutProfile: LayoutProfile,
): RecordingCropMeasurement {
  const stageFrame = document.querySelector<HTMLElement>(".stage-frame");
  if (!stageFrame) {
    throw new Error("Could not find .stage-frame for recording crop measurement.");
  }
  const stageFitter = document.querySelector<HTMLElement>(".stage-fitter");
  const stageFrameRect = toRoundedRect(stageFrame.getBoundingClientRect());
  const stageFitterRect = stageFitter
    ? toRoundedRect(stageFitter.getBoundingClientRect())
    : null;
  const stageWidth = toInteger(stageFrame.dataset.stageWidth);
  const stageHeight = toInteger(stageFrame.dataset.stageHeight);
  const captionReserve = toInteger(stageFrame.dataset.captionReserve) ?? 0;
  const useStageFitter =
    layoutProfile !== "mobile_video" &&
    document.documentElement.dataset.captionSafeStage === "true" &&
    Boolean(stageFitterRect);
  const outputTarget = useStageFitter ? "stage-fitter" : "stage-frame";

  return {
    version: 1,
    projectId,
    layoutProfile,
    page: {
      title: document.title,
      url: window.location.href,
    },
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio,
    },
    outputTarget,
    outputSize:
      stageWidth && stageHeight
        ? {
            width: stageWidth,
            height: outputTarget === "stage-fitter" ? stageHeight + captionReserve : stageHeight,
          }
        : null,
    rects: {
      stageFrame: stageFrameRect,
      stageFitter: stageFitterRect,
      output: outputTarget === "stage-fitter" ? stageFitterRect : stageFrameRect,
    },
  };
}

export function getRecordingCaptureSettings(track: MediaStreamTrack): RecordingCaptureSettings {
  const settings = track.getSettings() as TrackSettingsWithDisplaySurface;
  return {
    width: toFiniteNumber(settings.width),
    height: toFiniteNumber(settings.height),
    frameRate: toFiniteNumber(settings.frameRate),
    displaySurface:
      typeof settings.displaySurface === "string" ? settings.displaySurface : null,
  };
}

export function buildRecordingCropMetadata(
  measurement: RecordingCropMeasurement,
  capture: RecordingCaptureSettings,
): RecordingCropMetadata {
  return {
    ...measurement,
    capture,
    recordedAt: new Date().toISOString(),
  };
}
