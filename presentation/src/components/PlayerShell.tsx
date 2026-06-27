import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Cursor } from "../hooks/useStepper";
import type { LayoutProfile } from "./Stage";
import { useCollisionAvoidance } from "../hooks/useCollisionAvoidance";
import {
  buildRecordingCropMetadata,
  getRecordingCaptureSettings,
  measureRecordingCrop,
  type RecordingCropMetadata,
} from "../lib/recordingCrop";
import type { TimelineData, TimelineEntry } from "../types/timeline";
import { SubtitleLayer } from "./SubtitleLayer";
import "./PlayerShell.css";

interface Props {
  timeline: TimelineData;
  currentCursor: Cursor;
  currentGlobalIndex: number;
  onCueChange(cursor: Cursor): void;
  layoutProfile?: LayoutProfile;
}

type RecorderState = "idle" | "recording" | "saving";

const MIME_TYPES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

const RECORDING_VIDEO_WIDTH = 2560;
const RECORDING_VIDEO_HEIGHT = 1440;
const RECORDING_FRAME_RATE = 30;
const RECORDING_VIDEO_BITS_PER_SECOND = 24_000_000;
const RECORDING_AUDIO_BITS_PER_SECOND = 192_000;

function formatTime(value: number) {
  if (!Number.isFinite(value)) return "00:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function findEntryAt(entries: TimelineEntry[], time: number) {
  return (
    entries.find((entry) => time >= entry.start && time < entry.end) ??
    entries[entries.length - 1] ??
    null
  );
}

export function PlayerShell({
  timeline,
  currentCursor,
  currentGlobalIndex,
  onCueChange,
  layoutProfile = "web_only",
}: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const recordingCropRef = useRef<RecordingCropMetadata | null>(null);
  const sourceCreatedRef = useRef(false);
  const chunksRef = useRef<Blob[]>([]);
  const lastCueRef = useRef<number>(-1);
  const lastVisualCursorKeyRef = useRef("");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(timeline.totalDuration);
  const [playing, setPlaying] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [recordingState, setRecordingState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);

  const activeCue = useMemo(
    () => findEntryAt(timeline.entries, time),
    [timeline.entries, time],
  );

  const activeCaption = activeCue && time <= activeCue.cueEnd ? activeCue : null;
  useCollisionAvoidance({
    active: Boolean(activeCaption && captions),
    triggerKey: activeCaption
      ? `${activeCaption.globalIndex}:${activeCaption.cueEnd}:${captions}`
      : `none:${captions}`,
  });

  useEffect(() => {
    if (!activeCue || activeCue.globalIndex === lastCueRef.current) return;
    lastCueRef.current = activeCue.globalIndex;
    lastVisualCursorKeyRef.current = `${activeCue.chapter}:${activeCue.step}`;
    onCueChange({ chapter: activeCue.chapter, step: activeCue.step });
  }, [activeCue, onCueChange]);

  useEffect(() => {
    const cursorKey = `${currentCursor.chapter}:${currentCursor.step}`;
    if (cursorKey === lastVisualCursorKeyRef.current) return;
    const entry = timeline.entries.find(
      (candidate) =>
        candidate.chapter === currentCursor.chapter &&
        candidate.step === currentCursor.step,
    );
    if (!entry) return;
    const audio = audioRef.current;
    if (!audio) return;
    lastCueRef.current = entry.globalIndex;
    lastVisualCursorKeyRef.current = cursorKey;
    audio.currentTime = entry.start;
    setTime(entry.start);
  }, [currentCursor.chapter, currentCursor.step, currentGlobalIndex, timeline.entries]);

  useEffect(() => {
    if (!playing) return undefined;

    let raf = 0;
    const tick = () => {
      const audio = audioRef.current;
      if (audio) setTime(audio.currentTime);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const seekTo = useCallback((nextTime: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(nextTime, duration || timeline.totalDuration));
    audio.currentTime = clamped;
    setTime(clamped);
  }, [duration, timeline.totalDuration]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      setError(null);
      await audio.play();
      setPlaying(true);
    } catch {
      setError("浏览器拦截了自动播放，请再点一次播放。");
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setPlaying(false);
  }, []);

  const restart = useCallback(async () => {
    seekTo(0);
    onCueChange({ chapter: 0, step: 0 });
    lastCueRef.current = 0;
    await play();
  }, [onCueChange, play, seekTo]);

  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) throw new Error("Audio element is not ready.");
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) throw new Error("当前浏览器不支持 AudioContext。");
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioCtor();
    }
    if (!audioDestinationRef.current) {
      audioDestinationRef.current = audioContextRef.current.createMediaStreamDestination();
    }
    if (!sourceCreatedRef.current) {
      const source = audioContextRef.current.createMediaElementSource(audio);
      source.connect(audioContextRef.current.destination);
      source.connect(audioDestinationRef.current);
      sourceCreatedRef.current = true;
    }
    return {
      audioContext: audioContextRef.current,
      destination: audioDestinationRef.current,
    };
  }, []);

  const stopDisplayStream = useCallback(() => {
    displayStreamRef.current?.getTracks().forEach((track) => track.stop());
    displayStreamRef.current = null;
    delete document.documentElement.dataset.canvasRecording;
  }, []);

  const downloadBlob = useCallback((blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${timeline.projectId}.webm`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [timeline.projectId]);

  const downloadRecordingCropMetadata = useCallback((metadata: RecordingCropMetadata) => {
    const blob = new Blob([`${JSON.stringify(metadata, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${timeline.projectId}.recording-crop.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [timeline.projectId]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (recordingState !== "idle") return;
    try {
      setError(null);
      const { audioContext, destination } = ensureAudioGraph();
      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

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
      const [audioTrack] = destination.stream.getAudioTracks();
      if (!videoTrack || !audioTrack) {
        throw new Error("录制流没有拿到视频或音频轨。");
      }
      videoTrack.contentHint = "detail";
      audioTrack.contentHint = "speech";
      recordingCropRef.current = buildRecordingCropMetadata(
        measureRecordingCrop(timeline.projectId, layoutProfile),
        getRecordingCaptureSettings(videoTrack),
      );

      const mediaStream = new MediaStream([videoTrack, audioTrack]);
      const mimeType =
        MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
      const recorder = new MediaRecorder(mediaStream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: RECORDING_VIDEO_BITS_PER_SECOND,
        audioBitsPerSecond: RECORDING_AUDIO_BITS_PER_SECOND,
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

      seekTo(0);
      onCueChange({ chapter: 0, step: 0 });
      recorder.start(1000);
      setRecordingState("recording");
      await play();
    } catch (err) {
      recordingCropRef.current = null;
      stopDisplayStream();
      setRecordingState("idle");
      setError(err instanceof Error ? err.message : "录制启动失败。");
    }
  }, [
    downloadBlob,
    downloadRecordingCropMetadata,
    ensureAudioGraph,
    layoutProfile,
    onCueChange,
    play,
    recordingState,
    seekTo,
    stopDisplayStream,
    stopRecording,
    timeline.projectId,
  ]);

  useEffect(() => {
    const stopAt = duration || timeline.totalDuration;
    if (recordingState === "recording" && time >= stopAt - 0.03) {
      audioRef.current?.pause();
      stopRecording();
    }
  }, [duration, recordingState, stopRecording, time, timeline.totalDuration]);

  useEffect(() => () => stopDisplayStream(), [stopDisplayStream]);

  return (
    <div
      className={[
        "player-shell",
        recordingState === "recording" ? "is-recording" : "",
      ].join(" ")}
      data-no-advance
    >
      <audio
        ref={audioRef}
        preload="auto"
        src={timeline.audio.src}
        onCanPlayThrough={() => setAudioReady(true)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          if (recordingState === "recording") stopRecording();
        }}
      />

      <SubtitleLayer cue={activeCaption} visible={captions} />

      <div className="player-bottom-bar">
        <button type="button" onClick={playing ? pause : play} disabled={!audioReady}>
          {playing ? "暂停" : "播放"}
        </button>
        <button type="button" onClick={restart} disabled={!audioReady}>
          重播
        </button>
        <button
          type="button"
          className="player-record"
          onClick={recordingState === "recording" ? stopRecording : startRecording}
          disabled={!audioReady || recordingState === "saving"}
        >
          {recordingState === "recording"
            ? "停止录制"
            : recordingState === "saving"
              ? "保存中"
              : "录制"}
        </button>
        <label className="player-caption-toggle">
          <input
            type="checkbox"
            checked={captions}
            onChange={(event) => setCaptions(event.target.checked)}
          />
          字幕
        </label>
        <input
          className="player-seek"
          type="range"
          min={0}
          max={duration || timeline.totalDuration}
          step={0.01}
          value={Math.min(time, duration || timeline.totalDuration)}
          onChange={(event) => seekTo(Number(event.target.value))}
          aria-label="播放进度"
        />
        <span className="player-time">
          {formatTime(time)} / {formatTime(duration || timeline.totalDuration)}
        </span>
        <span className="player-status">
          {audioReady ? timeline.voice : "加载配音中"}
        </span>
      </div>
      {error && <div className="player-error">{error}</div>}
    </div>
  );
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
