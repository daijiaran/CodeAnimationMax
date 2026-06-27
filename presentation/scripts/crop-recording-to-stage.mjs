import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

function fail(message) {
  console.error(`[crop-recording] ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

function resolvePath(value) {
  return value ? path.resolve(value) : null;
}

function findNewestMatchingFile(directory, filename) {
  if (!directory || !existsSync(directory)) return null;
  const fullPath = path.join(directory, filename);
  return existsSync(fullPath) ? fullPath : null;
}

function run(command, args, label) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) {
    fail(`${label} failed.\n${result.stderr || result.stdout || "(no output)"}`);
  }
  return result.stdout;
}

function ffprobeVideo(inputPath) {
  const stdout = run(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,avg_frame_rate,r_frame_rate,codec_name",
      "-show_entries",
      "format=duration",
      "-of",
      "json",
      inputPath,
    ],
    "ffprobe",
  );
  const parsed = JSON.parse(stdout);
  const stream = parsed.streams?.[0];
  if (!stream?.width || !stream?.height) {
    fail("Could not read input video dimensions from ffprobe.");
  }
  return {
    width: Number(stream.width),
    height: Number(stream.height),
    codec: stream.codec_name ?? null,
    duration: parsed.format?.duration ? Number(parsed.format.duration) : null,
    avgFrameRate: stream.avg_frame_rate ?? null,
    rawFrameRate: stream.r_frame_rate ?? null,
  };
}

function evenFloor(value) {
  return Math.max(0, Math.floor(value / 2) * 2);
}

function evenRound(value) {
  return Math.max(2, Math.round(value / 2) * 2);
}

function clampCrop({ x, y, width, height }, videoWidth, videoHeight) {
  let safeX = evenFloor(x);
  let safeY = evenFloor(y);
  let safeWidth = evenRound(width);
  let safeHeight = evenRound(height);

  if (safeX + safeWidth > videoWidth) {
    safeWidth = evenFloor(videoWidth - safeX);
  }
  if (safeY + safeHeight > videoHeight) {
    safeHeight = evenFloor(videoHeight - safeY);
  }
  if (safeWidth < 2 || safeHeight < 2) {
    fail("Computed crop rectangle is invalid after clamping.");
  }
  return {
    x: safeX,
    y: safeY,
    width: safeWidth,
    height: safeHeight,
  };
}

function computeCrop(metadata, video) {
  const outputRect = metadata?.rects?.output ?? metadata?.rects?.stageFrame;
  if (!outputRect) {
    fail("Crop metadata does not contain an output rectangle.");
  }
  const viewportWidth = Number(metadata?.viewport?.width);
  const viewportHeight = Number(metadata?.viewport?.height);
  if (!Number.isFinite(viewportWidth) || !Number.isFinite(viewportHeight)) {
    fail("Crop metadata does not contain a valid viewport size.");
  }
  const scaleX = video.width / viewportWidth;
  const scaleY = video.height / viewportHeight;
  return clampCrop(
    {
      x: outputRect.x * scaleX,
      y: outputRect.y * scaleY,
      width: outputRect.width * scaleX,
      height: outputRect.height * scaleY,
    },
    video.width,
    video.height,
  );
}

function defaultOutputPath(projectId, inputPath, outputArg) {
  if (outputArg) return path.resolve(outputArg);
  if (projectId) {
    return path.resolve("output", `${projectId}.cropped.mp4`);
  }
  const ext = path.extname(inputPath);
  const base = inputPath.slice(0, inputPath.length - ext.length);
  return `${base}.cropped.mp4`;
}

function normalizeTargetSize(metadata, crop) {
  const target = metadata?.outputSize;
  if (!target?.width || !target?.height) {
    return { width: crop.width, height: crop.height };
  }
  return {
    width: evenRound(target.width),
    height: evenRound(target.height),
  };
}

function buildFfmpegArgs({ inputPath, outputPath, crop, targetSize }) {
  const ext = path.extname(outputPath).toLowerCase();
  const filter = [
    `crop=${crop.width}:${crop.height}:${crop.x}:${crop.y}`,
    `scale=${targetSize.width}:${targetSize.height}:flags=lanczos`,
    "setsar=1",
  ].join(",");

  if (ext === ".webm") {
    return [
      "-y",
      "-i",
      inputPath,
      "-vf",
      filter,
      "-c:v",
      "libvpx-vp9",
      "-crf",
      "18",
      "-b:v",
      "0",
      "-c:a",
      "libopus",
      outputPath,
    ];
  }

  return [
    "-y",
    "-i",
    inputPath,
    "-vf",
    filter,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    outputPath,
  ];
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const projectId = typeof args.project === "string" ? args.project : null;
  const downloadsDir = resolvePath(
    typeof args["downloads-dir"] === "string"
      ? args["downloads-dir"]
      : path.join(os.homedir(), "Downloads"),
  );

  const inputPath =
    resolvePath(typeof args.input === "string" ? args.input : null) ??
    (projectId ? findNewestMatchingFile(downloadsDir, `${projectId}.webm`) : null);
  const metadataPath =
    resolvePath(typeof args.meta === "string" ? args.meta : null) ??
    (projectId
      ? findNewestMatchingFile(downloadsDir, `${projectId}.recording-crop.json`)
      : null);

  if (!inputPath || !existsSync(inputPath)) {
    fail("Input recording was not found. Pass --input or use --project.");
  }
  if (!metadataPath || !existsSync(metadataPath)) {
    fail("Recording crop metadata was not found. Pass --meta or use --project.");
  }

  const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
  if (
    metadata?.capture?.displaySurface &&
    metadata.capture.displaySurface !== "browser" &&
    args["allow-nonbrowser"] !== true
  ) {
    fail(
      `Capture source is "${metadata.capture.displaySurface}", not browser/tab. ` +
        `Crop coordinates only line up reliably with tab capture. ` +
        `Re-record by choosing the current browser tab, or rerun with --allow-nonbrowser.`,
    );
  }

  const outputPath = defaultOutputPath(projectId, inputPath, args.output);
  mkdirSync(path.dirname(outputPath), { recursive: true });

  const video = ffprobeVideo(inputPath);
  const crop = computeCrop(metadata, video);
  const targetSize = normalizeTargetSize(metadata, crop);
  const ffmpegArgs = buildFfmpegArgs({ inputPath, outputPath, crop, targetSize });
  run("ffmpeg", ffmpegArgs, "ffmpeg crop");

  const resolved = {
    inputPath,
    metadataPath,
    outputPath,
    inputVideo: video,
    crop,
    targetSize,
    metadataSummary: {
      projectId: metadata?.projectId ?? null,
      layoutProfile: metadata?.layoutProfile ?? null,
      outputTarget: metadata?.outputTarget ?? null,
      captureDisplaySurface: metadata?.capture?.displaySurface ?? null,
      viewport: metadata?.viewport ?? null,
    },
  };
  const reportPath = `${outputPath}.crop.json`;
  writeFileSync(reportPath, `${JSON.stringify(resolved, null, 2)}\n`, "utf8");

  console.log(`[crop-recording] Wrote ${outputPath}`);
  console.log(`[crop-recording] Report ${reportPath}`);
}

main();
