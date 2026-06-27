import { useCallback, useEffect, useRef, useState } from "react";
import type { LayoutProfile } from "./Stage";
import {
  buildRecordingCropMetadata,
  getRecordingCaptureSettings,
  measureRecordingCrop,
  type RecordingCropMetadata,
} from "../lib/recordingCrop";
import "./PlayerShell.css";

interface Props {
  projectId: string;
  currentGlobalIndex: number;
  totalGlobal: number;
  onJumpGlobal(globalIndex: number): void;
  secondsPerStep?: number;
  layoutProfile?: LayoutProfile;
}

type RecorderState = "idle" | "recording" | "saving";

const MIME_TYPES = [
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
];

const RECORDING_VIDEO_WIDTH = 2560;
const RECORDING_VIDEO_HEIGHT = 1440;
const RECORDING_FRAME_RATE = 30;
const RECORDING_VIDEO_BITS_PER_SECOND = 24_000_000;

function formatStep(currentGlobalIndex: number, totalGlobal: number) {
  const total = Math.max(1, totalGlobal);
  return `${String(currentGlobalIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
}

export function StepPlaybackShell({
  projectId,
  currentGlobalIndex,
  totalGlobal,
  onJumpGlobal,
  secondsPerStep = 3.8,
  layoutProfile = "web_only",
}: Props) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const recordingCropRef = useRef<RecordingCropMetadata | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [playing, setPlaying] = useState(false);
  const [recordingState, setRecordingState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);

  const stopDisplayStream = useCallback(() => {
    displayStreamRef.current?.getTracks().forEach((track) => track.stop());
    displayStreamRef.current = null;
    delete document.documentElement.dataset.canvasRecording;
  }, []);

  const downloadBlob = useCallback(
    (blob: Blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${projectId}-preview.webm`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    [projectId],
  );

  const downloadRecordingCropMetadata = useCallback((metadata: RecordingCropMetadata) => {
    const blob = new Blob([`${JSON.stringify(metadata, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${projectId}-preview.recording-crop.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [projectId]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }, []);

  const pause = useCallback(() => {
    setPlaying(false);
  }, []);

  const play = useCallback(() => {
    setError(null);
    if (currentGlobalIndex >= Math.max(0, totalGlobal - 1)) {
      onJumpGlobal(0);
    }
    setPlaying(true);
  }, [currentGlobalIndex, onJumpGlobal, totalGlobal]);

  const restart = useCallback(() => {
    setError(null);
    onJumpGlobal(0);
    setPlaying(true);
  }, [onJumpGlobal]);

  const startRecording = useCallback(async () => {
    if (recordingState !== "idle") return;
    try {
      setError(null);
      document.documentElement.dataset.canvasRecording = "false";
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: {
            ideal: RECORDING_FRAME_RATE,
            max: RECORDING_FRAME_RATE,
          },
          width: { ideal: RECORDING_VIDEO_WIDTH },
          height: { ideal: RECORDING_VIDEO_HEIGHT },
        },
        audio: false,
      });
      displayStreamRef.current = displayStream;
      chunksRef.current = [];

      const [videoTrack] = displayStream.getVideoTracks();
      if (!videoTrack) {
        throw new Error("录制流没有拿到视频轨。");
      }
      videoTrack.contentHint = "detail";
      recordingCropRef.current = buildRecordingCropMetadata(
        measureRecordingCrop(projectId, layoutProfile),
        getRecordingCaptureSettings(videoTrack),
      );

      const mediaStream = new MediaStream([videoTrack]);
      const mimeType =
        MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
      const recorder = new MediaRecorder(mediaStream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: RECORDING_VIDEO_BITS_PER_SECOND,
      });
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        setRecordingState("saving");
        stopDisplayStream();
        mediaStream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });
        downloadBlob(blob);
        if (recordingCropRef.current) {
          downloadRecordingCropMetadata(recordingCropRef.current);
        }
        recordingCropRef.current = null;
        setRecordingState("idle");
      };
      videoTrack.onended = () => stopRecording();

      onJumpGlobal(0);
      recorder.start(1000);
      setRecordingState("recording");
      setPlaying(true);
    } catch (err) {
      recordingCropRef.current = null;
      stopDisplayStream();
      setRecordingState("idle");
      setError(err instanceof Error ? err.message : "录制启动失败。");
    }
  }, [
    downloadBlob,
    downloadRecordingCropMetadata,
    layoutProfile,
    onJumpGlobal,
    projectId,
    recordingState,
    stopDisplayStream,
    stopRecording,
  ]);

  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let lastAdvanceAt = performance.now();
    const stepMs = Math.max(800, secondsPerStep * 1000);

    const tick = (now: number) => {
      if (now - lastAdvanceAt >= stepMs) {
        lastAdvanceAt = now;
        if (currentGlobalIndex < totalGlobal - 1) {
          onJumpGlobal(currentGlobalIndex + 1);
        } else {
          setPlaying(false);
          if (recordingState === "recording") stopRecording();
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [
    currentGlobalIndex,
    onJumpGlobal,
    playing,
    recordingState,
    secondsPerStep,
    stopRecording,
    totalGlobal,
  ]);

  useEffect(() => () => stopDisplayStream(), [stopDisplayStream]);

  const maxIndex = Math.max(0, totalGlobal - 1);

  return (
    <div
      className={[
        "player-shell",
        "is-step-mode",
        recordingState === "recording" ? "is-recording" : "",
      ].join(" ")}
      data-no-advance
    >
      <div className="player-bottom-bar">
        <button type="button" onClick={playing ? pause : play}>
          {playing ? "暂停" : "播放"}
        </button>
        <button type="button" onClick={restart}>
          重播
        </button>
        <button
          type="button"
          className="player-record"
          onClick={recordingState === "recording" ? stopRecording : startRecording}
          disabled={recordingState === "saving"}
        >
          {recordingState === "recording"
            ? "停止录制"
            : recordingState === "saving"
              ? "保存中"
              : "录制"}
        </button>
        <input
          className="player-seek"
          type="range"
          min={0}
          max={maxIndex}
          step={1}
          value={Math.min(currentGlobalIndex, maxIndex)}
          onChange={(event) => {
            setPlaying(false);
            onJumpGlobal(Number(event.target.value));
          }}
          aria-label="播放进度"
        />
        <span className="player-time">
          {formatStep(currentGlobalIndex, totalGlobal)}
        </span>
        <span className="player-status">点击演示模式</span>
      </div>
      {error && <div className="player-error">{error}</div>}
    </div>
  );
}
