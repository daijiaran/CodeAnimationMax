import type { TimelineEntry } from "../types/timeline";
import "./SubtitleLayer.css";

interface Props {
  cue: TimelineEntry | null;
  visible: boolean;
}

export function SubtitleLayer({ cue, visible }: Props) {
  if (!cue || !visible) return null;

  return (
    <div className="subtitle-layer" aria-live="polite">
      <div className="subtitle-box">
        <span className="subtitle-text">{cue.text}</span>
      </div>
    </div>
  );
}
