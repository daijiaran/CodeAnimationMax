export interface TimelineEntry {
  globalIndex: number;
  chapter: number;
  step: number;
  title: string;
  text: string;
  animationTrigger?: {
    kind: string;
    delaySeconds: number;
    durationSeconds: number;
    matchKeywords: string[];
    intensity: number;
  };
  start: number;
  cueEnd: number;
  end: number;
  duration: number;
}

export interface TimelineData {
  projectId: string;
  generatedAt: string;
  mode: string;
  voice: string;
  audio: {
    src: string;
    wav: string;
    sampleRate: number;
    bitrate: string;
  };
  vtt: string;
  totalDuration: number;
  entries: TimelineEntry[];
}
