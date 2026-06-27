import { useEffect, useState } from "react";

type StageFit = "cover" | "contain";

interface StageScaleOptions {
  fit?: StageFit;
  captionReserve?: number;
}

/**
 * Compute the scale needed for a fixed stage.
 * Cover keeps legacy projects full-bleed. Contain treats the stage plus its
 * reserved caption strip as one virtual canvas, so the caption area scales
 * with the stage instead of forcing fixed CSS-pixel margins in smaller views.
 */
export function useStageScale(
  baseW = 1920,
  baseH = 1080,
  { fit = "cover", captionReserve = 0 }: StageScaleOptions = {},
) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    function update() {
      const viewportW = Math.max(320, window.innerWidth);
      const reserve = fit === "contain" ? Math.max(0, captionReserve) : 0;
      const viewportH = Math.max(180, window.innerHeight);
      const virtualH = baseH + reserve;
      const next =
        fit === "contain"
          ? Math.min(viewportW / baseW, viewportH / virtualH)
          : Math.max(viewportW / baseW, viewportH / baseH);
      setScale(Math.max(0.1, next));
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [baseW, baseH, captionReserve, fit]);

  return scale;
}
