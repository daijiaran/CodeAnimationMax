import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useStageScale } from "../hooks/useStageScale";

type StageFit = "cover" | "contain";
export type LayoutProfile = "desktop_video" | "mobile_video" | "web_only";

export interface StageContentWindow {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  aspectRatio?: "3:4";
}

export interface StageConfig {
  layoutProfile?: LayoutProfile;
  width?: number;
  height?: number;
  fit?: StageFit;
  captionReserve?: number;
  subtitleSafeBottom?: number;
  subtitleFontSize?: number;
  stagePadX?: number;
  stagePadY?: number;
  contentWindow?: StageContentWindow;
}

interface Props {
  onAdvance(): void;
  stage?: StageConfig;
  children: ReactNode;
}

/**
 * Fixed project stage. Click anywhere except interactive children = advance.
 *
 * Layout structure (3 nested elements):
 *   .app-shell    ← full viewport, flex-centers the fitter
 *   .stage-fitter ← sized to ACTUAL VISIBLE px
 *   .stage-frame  ← raw fixed stage, scaled from top-left into the fitter.
 *
 * Article-animation templates pass a desktop_video caption-safe stage by
 * default: `{ layoutProfile: "desktop_video", width: 2560, height: 1300,
 * fit: "contain", captionReserve: 140 }`.
 * For mobile_video, use a 1080x1920 stage plus a centered 3:4 content window.
 * The subtitle strip lives below `.stage-frame` inside the same scaled
 * virtual canvas.
 *
 * Surface colors come from the active theme's CSS custom properties
 * (var(--shell), var(--surface)) — see themes/<id>/tokens.css.
 */
export function Stage({ onAdvance, stage, children }: Props) {
  const layoutProfile = stage?.layoutProfile ?? "web_only";
  const stageWidth = stage?.width ?? 1920;
  const stageHeight = stage?.height ?? 1080;
  const fit = stage?.fit ?? "cover";
  const captionReserve = stage?.captionReserve ?? 0;
  const subtitleFontSize = stage?.subtitleFontSize ?? 34;
  const contentWindow = resolveContentWindow(
    stageWidth,
    stageHeight,
    layoutProfile,
    stage?.contentWindow,
  );
  const scale = useStageScale(stageWidth, stageHeight, {
    fit,
    captionReserve,
  });

  useEffect(() => {
    const root = document.documentElement;
    const captionSafe = fit === "contain" && captionReserve > 0;
    const frameWidth = stageWidth * scale;
    const frameHeight = stageHeight * scale;
    const reserveHeight = captionReserve * scale;
    const virtualHeight = frameHeight + reserveHeight;
    const stageLeft = Math.max(0, (window.innerWidth - frameWidth) / 2);
    const bottomGap = Math.max(0, window.innerHeight - virtualHeight);
    const captionLayerGap = captionSafe
      ? Math.min(reserveHeight, Math.max(1, scale))
      : 0;

    if (captionSafe) {
      root.dataset.captionSafeStage = "true";
      root.style.setProperty("--stage-scale", scale.toFixed(5));
      root.style.setProperty("--stage-left", `${stageLeft}px`);
      root.style.setProperty("--stage-center-x", `${stageLeft + frameWidth / 2}px`);
      root.style.setProperty("--stage-frame-width", `${frameWidth}px`);
      root.style.setProperty("--stage-frame-height", `${frameHeight}px`);
      root.style.setProperty(
        "--caption-reserve-height",
        `${Math.max(0, reserveHeight - captionLayerGap)}px`,
      );
      root.style.setProperty("--caption-layer-top", `${frameHeight + captionLayerGap}px`);
      root.style.setProperty("--caption-bar-bottom", `${bottomGap + 6 * scale}px`);
      root.style.setProperty("--caption-side-pad", `${42 * scale}px`);
      root.style.setProperty("--caption-subtitle-top-pad", `${18 * scale}px`);
      root.style.setProperty("--subtitle-max-width", `${Math.max(0, frameWidth - 160 * scale)}px`);
      root.style.setProperty("--subtitle-font-size", `${subtitleFontSize * scale}px`);
    } else {
      delete root.dataset.captionSafeStage;
      root.style.removeProperty("--stage-scale");
      root.style.removeProperty("--stage-left");
      root.style.removeProperty("--stage-center-x");
      root.style.removeProperty("--stage-frame-width");
      root.style.removeProperty("--stage-frame-height");
      root.style.removeProperty("--caption-reserve-height");
      root.style.removeProperty("--caption-layer-top");
      root.style.removeProperty("--caption-bar-bottom");
      root.style.removeProperty("--caption-side-pad");
      root.style.removeProperty("--caption-subtitle-top-pad");
      root.style.removeProperty("--subtitle-max-width");
      root.style.removeProperty("--subtitle-font-size");
    }

    return () => {
      delete root.dataset.captionSafeStage;
      root.style.removeProperty("--stage-scale");
      root.style.removeProperty("--stage-left");
      root.style.removeProperty("--stage-center-x");
      root.style.removeProperty("--stage-frame-width");
      root.style.removeProperty("--stage-frame-height");
      root.style.removeProperty("--caption-reserve-height");
      root.style.removeProperty("--caption-layer-top");
      root.style.removeProperty("--caption-bar-bottom");
      root.style.removeProperty("--caption-side-pad");
      root.style.removeProperty("--caption-subtitle-top-pad");
      root.style.removeProperty("--subtitle-max-width");
      root.style.removeProperty("--subtitle-font-size");
    };
  }, [captionReserve, fit, scale, stageHeight, stageWidth, subtitleFontSize]);

  const shellStyle: CSSProperties = {
    alignItems: fit === "contain" ? "flex-start" : "center",
  };
  const fitterStyle: CSSProperties = {
    width: stageWidth * scale,
    height: (stageHeight + (fit === "contain" ? captionReserve : 0)) * scale,
  };
  const frameStyle = {
    width: stageWidth,
    height: stageHeight,
    transform: `scale(${scale})`,
    boxShadow: fit === "contain" && captionReserve > 0 ? "none" : undefined,
    "--subtitle-safe-bottom": stage?.subtitleSafeBottom
      ? `${stage.subtitleSafeBottom}px`
      : undefined,
    "--stage-pad-x": stage?.stagePadX ? `${stage.stagePadX}px` : undefined,
    "--stage-pad-y": stage?.stagePadY ? `${stage.stagePadY}px` : undefined,
    "--content-window-x": contentWindow ? `${contentWindow.x}px` : undefined,
    "--content-window-y": contentWindow ? `${contentWindow.y}px` : undefined,
    "--content-window-width": contentWindow ? `${contentWindow.width}px` : undefined,
    "--content-window-height": contentWindow ? `${contentWindow.height}px` : undefined,
  } as CSSProperties;
  return (
    <div className="app-shell" style={shellStyle}>
      <div className="stage-fitter" style={fitterStyle}>
        <div
          className="stage-frame"
          style={frameStyle}
          data-layout-profile={layoutProfile}
          data-stage-width={stageWidth}
          data-stage-height={stageHeight}
          data-content-window={contentWindow ? "centered-3:4" : undefined}
          data-content-window-x={contentWindow?.x}
          data-content-window-y={contentWindow?.y}
          data-content-window-width={contentWindow?.width}
          data-content-window-height={contentWindow?.height}
          onClick={(e) => {
            const t = e.target as HTMLElement;
            if (t.closest("button, a, input, [data-no-advance]")) return;
            onAdvance();
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function resolveContentWindow(
  stageWidth: number,
  stageHeight: number,
  layoutProfile: LayoutProfile,
  configured?: StageContentWindow,
) {
  if (layoutProfile !== "mobile_video" && !configured) return null;

  const maxThreeByFourWidth = Math.min(stageWidth, stageHeight * 0.75);
  const defaultWidth = Math.floor(maxThreeByFourWidth);
  const defaultHeight = Math.floor(defaultWidth * 4 / 3);
  const configuredWidth =
    configured?.width ??
    (configured?.height && configured.aspectRatio === "3:4"
      ? configured.height * 0.75
      : defaultWidth);
  const configuredHeight =
    configured?.height ??
    (configured?.width && configured.aspectRatio === "3:4"
      ? configured.width * 4 / 3
      : defaultHeight);
  const width = Math.max(1, Math.min(stageWidth, Math.floor(configuredWidth)));
  const height = Math.max(
    1,
    Math.min(stageHeight, Math.floor(configuredHeight)),
  );
  const x = Math.floor(configured?.x ?? (stageWidth - width) / 2);
  const y = Math.floor(configured?.y ?? (stageHeight - height) / 2);

  return { x, y, width, height };
}
