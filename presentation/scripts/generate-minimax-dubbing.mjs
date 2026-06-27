import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(projectRoot, "..");

const defaults = {
  projectId: "martingale",
  cuesPath: path.join(__dirname, "martingale-cues.json"),
  apiDir: path.join(repoRoot, "API"),
  model: "speech-2.8-hd",
  voiceId: "audiobook_male_1",
  speed: 1.3,
  volume: 1,
  pitch: 1,
  pauseMs: 260,
  finalHoldMs: 800,
  concurrency: 5,
  maxPolls: 180,
  pollIntervalMs: 2500,
  queryDelayMs: 150,
  requestTimeoutMs: 60000,
  outputSampleRate: 32000,
  outputBitrate: "128k",
  retryStuckMinutes: 0,
};

const args = parseArgs(process.argv.slice(2));
const selectedProjectId = args.project ?? args.projectId ?? defaults.projectId;
const projectSpecificCuesPath = path.join(__dirname, `${selectedProjectId}-cues.json`);
const config = {
  ...defaults,
  projectId: selectedProjectId,
  cuesPath: args.cues
    ? path.resolve(projectRoot, args.cues)
    : existsSync(projectSpecificCuesPath)
      ? projectSpecificCuesPath
      : defaults.cuesPath,
  apiDir: args.apiDir ? path.resolve(projectRoot, args.apiDir) : defaults.apiDir,
  model: args.model ?? defaults.model,
  voiceId: args.voiceId ?? args.voice ?? defaults.voiceId,
  speed: numberArg(args.speed, defaults.speed),
  volume: numberArg(args.vol ?? args.volume, defaults.volume),
  pitch: numberArg(args.pitch, defaults.pitch),
  pauseMs: intArg(args.pauseMs, defaults.pauseMs),
  finalHoldMs: intArg(args.finalHoldMs, defaults.finalHoldMs),
  concurrency: intArg(args.concurrency, defaults.concurrency),
  maxPolls: intArg(args.maxPolls, defaults.maxPolls),
  pollIntervalMs: intArg(args.pollIntervalMs, defaults.pollIntervalMs),
  queryDelayMs: intArg(args.queryDelayMs, defaults.queryDelayMs),
  requestTimeoutMs: intArg(args.requestTimeoutMs, defaults.requestTimeoutMs),
  retryStuckMinutes: numberArg(args.retryStuckMinutes, defaults.retryStuckMinutes),
  force: Boolean(args.force),
  rebuildLocal: Boolean(args.rebuildLocal),
};

const endpoints = {
  create: "https://api.minimaxi.com/v1/t2a_async_v2",
  query: "https://api.minimaxi.com/v1/query/t2a_async_query_v2",
  retrieve: "https://api.minimaxi.com/v1/files/retrieve",
  retrieveContent: "https://api.minimaxi.com/v1/files/retrieve_content",
};

const publicDir = path.join(projectRoot, "public", "generated", config.projectId);
const dataDir = path.join(projectRoot, "data", "projects", config.projectId);
const workDir = path.join(projectRoot, ".tmp", `minimax-${config.projectId}`);
const taskCachePath = path.join(workDir, "tasks.json");

const ffmpeg = getCommand("ffmpeg");
const ffprobe = getCommand("ffprobe");

async function main() {
  if (config.force && config.rebuildLocal) {
    throw new Error(`Use either --force or --rebuild-local, not both.`);
  }

  await mkdir(publicDir, { recursive: true });
  await mkdir(dataDir, { recursive: true });
  if (config.force && existsSync(workDir)) {
    await rm(workDir, { recursive: true, force: true });
  }
  await mkdir(workDir, { recursive: true });

  const cues = await readJson(config.cuesPath);
  validateCues(cues);
  const runHash = hashJson({
    cues: cues.map((cue) => ({
      chapter: Number(cue.chapter),
      step: Number(cue.step),
      title: String(cue.title),
      text: String(cue.text),
    })),
    model: config.model,
    voiceId: config.voiceId,
    speed: config.speed,
    volume: config.volume,
    pitch: config.pitch,
  });

  const cache = await readTaskCache(runHash);
  const tasks = cues.map((cue, index) => buildTask(cue, index, cache.tasks[index]));

  log(`MiniMax dubbing generation started`);
  log(`Project: ${config.projectId}`);
  log(`Cues: ${tasks.length}, model: ${config.model}, voice: ${config.voiceId}, speed: ${config.speed}`);

  if (config.rebuildLocal) {
    log(`Rebuilding local outputs from existing cue audio files`);
    await ensureExistingAudio(tasks);
  } else {
    const apiKey = await readApiKey(config.apiDir);
    await submitMissingTasks(tasks, apiKey);
    await waitForCompletion(tasks, apiKey);
    await downloadMissingAudio(tasks, apiKey);
  }

  const entries = await normalizeAndBuildTimeline(tasks, cues);
  const totalDuration = await concatenateNarration(entries);
  await writeOutputs(cues, entries, tasks, totalDuration, runHash);

  log(`Generated dubbing assets for '${config.projectId}'`);
  log(`Duration: ${totalDuration.toFixed(3)} seconds`);
  log(`Output: ${publicDir}`);
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (!raw.startsWith("--")) continue;
    const withoutPrefix = raw.slice(2);
    const [key, inlineValue] = withoutPrefix.split("=", 2);
    const camelKey = key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (inlineValue !== undefined) {
      parsed[camelKey] = inlineValue;
    } else if (argv[index + 1] && !argv[index + 1].startsWith("--")) {
      parsed[camelKey] = argv[index + 1];
      index += 1;
    } else {
      parsed[camelKey] = true;
    }
  }
  return parsed;
}

function numberArg(value, fallback) {
  if (value === undefined || value === true) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Invalid number: ${value}`);
  return parsed;
}

function intArg(value, fallback) {
  return Math.trunc(numberArg(value, fallback));
}

async function readJson(filePath) {
  const text = await readText(filePath);
  return JSON.parse(text);
}

async function readText(filePath) {
  const raw = await readFile(filePath, "utf8");
  return raw.replace(/^\uFEFF/, "");
}

function validateCues(cues) {
  if (!Array.isArray(cues) || cues.length === 0) {
    throw new Error(`Cue file must contain a non-empty array`);
  }
  cues.forEach((cue, index) => {
    for (const key of ["chapter", "step", "title", "text"]) {
      if (cue[key] === undefined || cue[key] === null || cue[key] === "") {
        throw new Error(`Cue ${index} is missing '${key}'`);
      }
    }
  });
}

async function readApiKey(apiDir) {
  if (process.env.MINIMAX_API_KEY?.trim()) {
    return process.env.MINIMAX_API_KEY.trim();
  }

  const candidates = [
    path.join(projectRoot, ".minimax-key"),
    path.join(repoRoot, ".minimax-key"),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      const value = (await readFile(candidate, "utf8")).trim();
      if (value) return value;
    }
  }

  if (existsSync(apiDir)) {
    const entries = await readdir(apiDir, { withFileTypes: true });
    const keyFile = entries.find(
      (entry) => entry.isFile() && !entry.name.toLowerCase().endsWith(".md"),
    );
    if (keyFile) {
      const value = (await readFile(path.join(apiDir, keyFile.name), "utf8")).trim();
      if (value) return value;
    }
  }

  throw new Error(`MiniMax API key not found. Set MINIMAX_API_KEY or add .minimax-key.`);
}

async function readTaskCache(runHash) {
  if (!existsSync(taskCachePath) || config.force) {
    return { runHash, tasks: [] };
  }
  try {
    const cache = await readJson(taskCachePath);
    if (cache.runHash !== runHash) {
      log(`Reusing matching per-cue cache entries after narration text or voice settings changed`);
      return { runHash, tasks: Array.isArray(cache.tasks) ? cache.tasks : [] };
    }
    return cache;
  } catch {
    return { runHash, tasks: [] };
  }
}

function buildTask(cue, index, cached) {
  const text = String(cue.text);
  const textHash = hashText(text);
  const cachedTask = cached?.textHash === textHash ? cached : undefined;
  const task = {
    index,
    chapter: Number(cue.chapter),
    step: Number(cue.step),
    title: String(cue.title),
    text,
    textHash,
    cacheMatched: Boolean(cachedTask),
    taskId: cachedTask?.taskId,
    fileId: cachedTask?.fileId,
    status: cachedTask?.status,
    usageCharacters: cachedTask?.usageCharacters,
    createdAt: cachedTask?.createdAt,
    completedAt: cachedTask?.completedAt,
    retrievedAt: cachedTask?.retrievedAt,
    downloadUrlSeen: cachedTask?.downloadUrlSeen ?? false,
    sourcePath: path.join(workDir, `cue-${String(index).padStart(3, "0")}.minimax.mp3`),
    wavPath: path.join(workDir, `cue-${String(index).padStart(3, "0")}.wav`),
  };
  return task;
}

async function submitMissingTasks(tasks, apiKey) {
  const missing = [];
  for (const task of tasks) {
    if (task.cacheMatched && (await fileExistsWithSize(task.sourcePath, 512))) {
      task.status = "Success";
      task.retrievedAt = task.retrievedAt ?? new Date().toISOString();
      continue;
    }
    if (shouldResubmitStuckTask(task)) {
      log(`Resubmitting stuck cue ${task.index + 1}/${tasks.length} after ${config.retryStuckMinutes} minute(s)`);
      task.taskId = undefined;
      task.fileId = undefined;
      task.status = undefined;
      task.completedAt = undefined;
      task.retrievedAt = undefined;
      task.downloadUrlSeen = false;
    }
    if (!task.taskId || !task.fileId) {
      missing.push(task);
    }
  }

  if (missing.length === 0) {
    log(`All TTS tasks already exist in cache`);
    await saveTaskCache(tasks);
    return;
  }

  log(`Submitting ${missing.length} MiniMax task(s)`);
  await runPool(missing, config.concurrency, async (task) => {
    const response = await createTask(task.text, apiKey);
    task.taskId = String(response.task_id);
    task.fileId = String(response.file_id);
    task.usageCharacters = response.usage_characters ?? task.text.length;
    task.status = "Processing";
    task.createdAt = new Date().toISOString();
    log(`Submitted cue ${task.index + 1}/${tasks.length}`);
    await saveTaskCache(tasks);
    await sleep(200);
  });
}

function shouldResubmitStuckTask(task) {
  if (!config.retryStuckMinutes || config.retryStuckMinutes <= 0) return false;
  if (!task.taskId || !task.createdAt) return false;
  if (normalizeStatus(task.status) !== "processing") return false;
  const createdAtMs = Date.parse(task.createdAt);
  if (!Number.isFinite(createdAtMs)) return false;
  return Date.now() - createdAtMs >= config.retryStuckMinutes * 60 * 1000;
}

async function ensureExistingAudio(tasks) {
  const missing = [];
  for (const task of tasks) {
    if (task.cacheMatched && (await fileExistsWithSize(task.sourcePath, 512))) {
      task.status = "Success";
      task.retrievedAt = task.retrievedAt ?? new Date().toISOString();
    } else {
      missing.push(path.basename(task.sourcePath));
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Cannot rebuild locally because ${missing.length} cue audio file(s) are missing: ${missing.join(", ")}`,
    );
  }

  await saveTaskCache(tasks);
}

async function createTask(text, apiKey) {
  const payload = {
    model: config.model,
    text,
    voice_setting: {
      voice_id: config.voiceId,
      speed: config.speed,
      vol: config.volume,
      pitch: config.pitch,
    },
    audio_setting: {
      audio_sample_rate: 32000,
      bitrate: 128000,
      format: "mp3",
      channel: 2,
    },
    language_boost: "auto",
  };

  const json = await requestJson(
    endpoints.create,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
    "create task",
  );
  assertBaseRespOk(json, "create task");
  if (!json.task_id || !json.file_id) {
    throw new Error(`MiniMax create response missed task_id/file_id: ${safeStringify(json)}`);
  }
  return json;
}

async function waitForCompletion(tasks, apiKey) {
  let pending = tasks.filter(
    (task) => !(task.status && normalizeStatus(task.status) === "success") || !task.fileId,
  );
  pending = pending.filter((task) => !(task.cacheMatched && existsSync(task.sourcePath)));
  if (pending.length === 0) {
    return;
  }

  log(`Polling ${pending.length} task(s) until MiniMax returns Success`);
  for (let round = 1; round <= config.maxPolls; round += 1) {
    let successThisRound = 0;
    for (const task of pending) {
      const query = await queryTask(task.taskId, apiKey);
      const status = normalizeStatus(query.status ?? query.task_status ?? query.state);
      task.status = query.status ?? query.task_status ?? query.state ?? task.status;
      if (query.file_id) task.fileId = String(query.file_id);

      if (status === "success") {
        task.status = "Success";
        task.completedAt = task.completedAt ?? new Date().toISOString();
        successThisRound += 1;
      } else if (["failed", "fail", "expired", "error"].includes(status)) {
        throw new Error(`MiniMax task ${task.taskId} failed: ${safeStringify(query)}`);
      }

      await sleep(config.queryDelayMs);
    }

    await saveTaskCache(tasks);
    pending = tasks.filter((task) => normalizeStatus(task.status) !== "success");
    const done = tasks.length - pending.length;
    log(`Poll ${round}/${config.maxPolls}: ${done}/${tasks.length} complete`);
    if (pending.length === 0) return;
    if (successThisRound > 0) {
      await downloadMissingAudio(tasks, apiKey, { quiet: true });
    }
    await sleep(config.pollIntervalMs);
  }

  const pendingIds = pending.map((task) => task.taskId).join(", ");
  throw new Error(`Timed out waiting for MiniMax task(s): ${pendingIds}`);
}

async function queryTask(taskId, apiKey) {
  const url = `${endpoints.query}?task_id=${encodeURIComponent(taskId)}`;
  const json = await requestJson(
    url,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    },
    "query task",
  );
  assertBaseRespOk(json, "query task");
  return json;
}

async function downloadMissingAudio(tasks, apiKey, options = {}) {
  const missing = [];
  for (const task of tasks) {
    if (normalizeStatus(task.status) !== "success") continue;
    if (task.cacheMatched && (await fileExistsWithSize(task.sourcePath, 512))) continue;
    missing.push(task);
  }

  if (missing.length === 0) return;
  if (!options.quiet) log(`Downloading ${missing.length} completed audio file(s)`);

  await runPool(missing, Math.min(config.concurrency, 5), async (task) => {
    await retrieveAndDownload(task, apiKey);
    task.retrievedAt = new Date().toISOString();
    await saveTaskCache(tasks);
    if (!options.quiet) log(`Downloaded cue ${task.index + 1}/${tasks.length}`);
  });
}

async function retrieveAndDownload(task, apiKey) {
  const descriptor = await retrieveFileDescriptor(task.fileId, apiKey);
  const url = findDownloadUrl(descriptor);
  if (url) {
    task.downloadUrlSeen = true;
    const normalizedUrl = normalizeUrl(url);
    const buffer = await requestBuffer(normalizedUrl, {}, `download file ${task.fileId}`);
    await writeFile(task.sourcePath, buffer);
  } else {
    const contentBuffer = await retrieveFileContent(task.fileId, apiKey);
    await writeFile(task.sourcePath, contentBuffer);
  }

  const probe = spawnSync(ffprobe, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    task.sourcePath,
  ]);
  if (probe.status !== 0) {
    throw new Error(`Downloaded file for cue ${task.index + 1} is not readable audio`);
  }
}

async function retrieveFileDescriptor(fileId, apiKey) {
  const url = `${endpoints.retrieve}?file_id=${encodeURIComponent(fileId)}`;
  const json = await requestJson(
    url,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    },
    "retrieve file",
  );
  assertBaseRespOk(json, "retrieve file");
  return json;
}

async function retrieveFileContent(fileId, apiKey) {
  const url = `${endpoints.retrieveContent}?file_id=${encodeURIComponent(fileId)}`;
  const response = await requestRaw(
    url,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    },
    "retrieve file content",
  );
  return Buffer.from(await response.arrayBuffer());
}

async function normalizeAndBuildTimeline(tasks, cues) {
  const pauseSeconds = config.pauseMs / 1000;
  const entries = [];
  let cursor = 0;

  for (const task of tasks) {
    await normalizeCueAudio(task);
    const duration = await audioDuration(task.wavPath);
    const start = cursor;
    const cueEnd = start + duration;
    const visualEnd = cueEnd + (task.index === tasks.length - 1 ? config.finalHoldMs / 1000 : pauseSeconds);

    entries.push({
      globalIndex: task.index,
      chapter: Number(cues[task.index].chapter),
      step: Number(cues[task.index].step),
      title: String(cues[task.index].title),
      text: String(cues[task.index].text),
      animationTrigger:
        cues[task.index].animationTrigger ??
        deriveAnimationTrigger(String(cues[task.index].text), task.index, tasks.length),
      start: round3(start),
      cueEnd: round3(cueEnd),
      end: round3(visualEnd),
      duration: round3(duration),
    });
    cursor = visualEnd;
  }

  return entries;
}

function deriveAnimationTrigger(text, index, total) {
  const triggerRules = [
    {
      kind: "number-roll",
      keywords: [...text.matchAll(/[0-9]+(?:\.[0-9]+)?\s*(?:%|点|手|美元|次|层)?|百分之[一二三四五六七八九十零点]+/g)].map(
        ([value]) => value,
      ),
      intensity: 0.82,
    },
    {
      kind: "shake",
      keywords: ["风险", "亏损", "浮亏", "单边", "打穿", "爆仓", "压力"].filter((word) =>
        text.includes(word),
      ),
      intensity: 0.78,
    },
    {
      kind: "split",
      keywords: ["但", "不是", "而是", "可", "一旦"].filter((word) => text.includes(word)),
      intensity: 0.68,
    },
    {
      kind: "glow",
      keywords: ["所以", "最后", "真正", "这就是", "重要"].filter((word) => text.includes(word)),
      intensity: 0.72,
    },
    {
      kind: "reveal",
      keywords: ["第一", "第二", "第三", "第四", "第五", "第六", "第七", "第八"].filter((word) =>
        text.includes(word),
      ),
      intensity: 0.66,
    },
  ];

  const matched = triggerRules.find((rule) => rule.keywords.length > 0);
  const fallbackKind = index === 0 ? "reveal" : index === total - 1 ? "glow" : index % 2 === 0 ? "slide-in" : "pulse";
  return {
    kind: matched?.kind ?? fallbackKind,
    delaySeconds: 0,
    durationSeconds: 0,
    matchKeywords: matched?.keywords.slice(0, 4) ?? [],
    intensity: matched?.intensity ?? 0.58,
  };
}

async function normalizeCueAudio(task) {
  const sourceDuration = await audioDuration(task.sourcePath);
  const args = [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    task.sourcePath,
    "-af",
    "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB",
    "-ar",
    "44100",
    "-ac",
    "2",
    "-acodec",
    "pcm_s16le",
    task.wavPath,
  ];
  runCommand(ffmpeg, args, `normalizing cue ${task.index + 1}`);
  const normalizedDuration = await audioDuration(task.wavPath);
  assertNormalizedDuration(task, sourceDuration, normalizedDuration);
}

function assertNormalizedDuration(task, sourceDuration, normalizedDuration) {
  const lostSeconds = sourceDuration - normalizedDuration;
  const lostRatio = lostSeconds / sourceDuration;
  if (sourceDuration > 1 && lostSeconds > 1 && lostRatio > 0.25) {
    throw new Error(
      `normalized cue ${task.index + 1} lost ${lostSeconds.toFixed(3)}s ` +
        `(${sourceDuration.toFixed(3)}s -> ${normalizedDuration.toFixed(3)}s). ` +
        `Check silence trimming settings before publishing.`,
    );
  }
}

async function concatenateNarration(entries) {
  const pauseSeconds = config.pauseMs / 1000;
  const silencePath = path.join(workDir, "silence.wav");
  const finalHoldPath = path.join(workDir, "final-hold.wav");
  runCommand(
    ffmpeg,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=44100:cl=stereo",
      "-t",
      String(pauseSeconds),
      "-acodec",
      "pcm_s16le",
      silencePath,
    ],
    "creating silence track",
  );
  runCommand(
    ffmpeg,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=44100:cl=stereo",
      "-t",
      String(config.finalHoldMs / 1000),
      "-acodec",
      "pcm_s16le",
      finalHoldPath,
    ],
    "creating final hold track",
  );

  const concatPath = path.join(workDir, "concat.txt");
  const concatLines = [];
  for (const entry of entries) {
    const task = { wavPath: path.join(workDir, `cue-${String(entry.globalIndex).padStart(3, "0")}.wav`) };
    concatLines.push(`file '${toFfmpegPath(task.wavPath)}'`);
    if (entry.globalIndex < entries.length - 1) {
      concatLines.push(`file '${toFfmpegPath(silencePath)}'`);
    }
  }
  concatLines.push(`file '${toFfmpegPath(finalHoldPath)}'`);
  await writeFile(concatPath, concatLines.join("\n"), "ascii");

  const narrationWav = path.join(publicDir, "narration.wav");
  const narrationMp3 = path.join(publicDir, "narration.mp3");
  runCommand(
    ffmpeg,
    ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", concatPath, "-c", "copy", narrationWav],
    "concatenating narration wav",
  );
  runCommand(
    ffmpeg,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      narrationWav,
      "-ar",
      String(config.outputSampleRate),
      "-ac",
      "2",
      "-b:a",
      config.outputBitrate,
      narrationMp3,
    ],
    "encoding narration mp3",
  );

  return round3(await audioDuration(narrationWav));
}

async function writeOutputs(cues, entries, tasks, totalDuration, runHash) {
  const generatedAt = new Date().toISOString();
  const timeline = {
    projectId: config.projectId,
    generatedAt,
    mode: "minimax-api-per-cue",
    voice: config.voiceId,
    tts: {
      provider: "MiniMax",
      model: config.model,
      voiceId: config.voiceId,
      speed: config.speed,
      mode: "per-cue",
      endpoints: {
        create: endpoints.create,
        query: endpoints.query,
        retrieve: endpoints.retrieve,
      },
    },
    audio: {
      src: `/generated/${config.projectId}/narration.mp3`,
      wav: `/generated/${config.projectId}/narration.wav`,
      sampleRate: config.outputSampleRate,
      bitrate: config.outputBitrate,
    },
    vtt: `/generated/${config.projectId}/storyboard.vtt`,
    totalDuration,
    entries,
  };

  const timelineJson = stableJson(timeline);
  await writeFile(path.join(publicDir, "timeline.json"), timelineJson, "utf8");
  await writeFile(path.join(publicDir, "storyboard.json"), timelineJson, "utf8");
  await writeFile(path.join(dataDir, "storyboard.json"), timelineJson, "utf8");
  await writeFile(path.join(publicDir, "storyboard.vtt"), buildVtt(entries), "utf8");
  await writeFile(path.join(publicDir, "timeline.csv"), buildCsv(entries), "utf8");
  await writeFile(path.join(publicDir, "narration.txt"), cues.map((cue) => cue.text).join("\n"), "utf8");

  const titles = {
    projectId: config.projectId,
    provider: "MiniMax",
    model: config.model,
    voiceId: config.voiceId,
    speed: config.speed,
    mode: "per-cue",
    cues: entries,
  };
  await writeFile(path.join(publicDir, "narration.titles"), stableJson(titles), "utf8");

  const taskLog = {
    projectId: config.projectId,
    provider: "MiniMax",
    model: config.model,
    voiceId: config.voiceId,
    speed: config.speed,
    mode: "per-cue",
    pauseMs: config.pauseMs,
    cueCount: cues.length,
    totalDuration,
    createdAt: generatedAt,
    runHash,
    apiKeyStored: false,
    taskTokenStored: false,
    tasks: tasks.map((task) => ({
      index: task.index,
      chapter: task.chapter,
      step: task.step,
      taskId: task.taskId,
      fileId: task.fileId,
      status: task.status,
      usageCharacters: task.usageCharacters,
      createdAt: task.createdAt,
      completedAt: task.completedAt,
      retrievedAt: task.retrievedAt,
    })),
    outputs: [
      `public/generated/${config.projectId}/narration.mp3`,
      `public/generated/${config.projectId}/storyboard.vtt`,
      `public/generated/${config.projectId}/timeline.json`,
      `public/generated/${config.projectId}/timeline.csv`,
    ],
  };
  await writeFile(path.join(dataDir, "tts-task.json"), stableJson(taskLog), "utf8");
}

function buildVtt(entries) {
  const lines = ["WEBVTT", ""];
  for (const entry of entries) {
    lines.push(String(entry.globalIndex + 1));
    lines.push(`${formatVttTime(entry.start)} --> ${formatVttTime(entry.cueEnd)}`);
    lines.push(entry.text);
    lines.push("");
  }
  return lines.join("\n");
}

function buildCsv(entries) {
  const headers = ["globalIndex", "chapter", "step", "title", "start", "cueEnd", "end", "duration", "text"];
  const rows = entries.map((entry) => headers.map((key) => csvCell(entry[key])).join(","));
  return `${headers.join(",")}\n${rows.join("\n")}\n`;
}

function csvCell(value) {
  const text = String(value ?? "");
  if (!/[",\r\n]/.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

async function saveTaskCache(tasks) {
  const cache = {
    runHash: hashJson({
      cues: tasks.map((task) => ({ chapter: task.chapter, step: task.step, title: task.title, text: task.text })),
      model: config.model,
      voiceId: config.voiceId,
      speed: config.speed,
      volume: config.volume,
      pitch: config.pitch,
    }),
    tasks: tasks.map((task) => ({
      index: task.index,
      chapter: task.chapter,
      step: task.step,
      title: task.title,
      textHash: task.textHash,
      taskId: task.taskId,
      fileId: task.fileId,
      status: task.status,
      usageCharacters: task.usageCharacters,
      createdAt: task.createdAt,
      completedAt: task.completedAt,
      retrievedAt: task.retrievedAt,
      downloadUrlSeen: task.downloadUrlSeen,
    })),
  };
  await writeFile(taskCachePath, stableJson(cache), "utf8");
}

async function requestJson(url, init, label) {
  const response = await requestRaw(url, init, label);
  const text = await response.text();
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new Error(`${label} did not return JSON: ${truncate(text)}`);
  }
}

async function requestBuffer(url, init, label) {
  const response = await requestRaw(url, init, label);
  return Buffer.from(await response.arrayBuffer());
}

async function requestRaw(url, init, label) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(config.requestTimeoutMs),
      });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`${label} failed with HTTP ${response.status}: ${truncate(text)}`);
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === 3) break;
      await sleep(800 * attempt);
    }
  }
  throw lastError;
}

function assertBaseRespOk(json, label) {
  const statusCode = json?.base_resp?.status_code;
  if (statusCode !== undefined && statusCode !== 0) {
    throw new Error(`${label} failed: ${safeStringify(json)}`);
  }
}

function findDownloadUrl(value) {
  const candidates = [];
  collectUrls(value, [], candidates);
  const preferred = candidates.find((item) => /download/i.test(item.keyPath) || /\.(mp3|wav|m4a)(\?|$)/i.test(item.url));
  return preferred?.url ?? candidates[0]?.url;
}

function collectUrls(value, pathParts, out) {
  if (typeof value === "string") {
    if (/^(https?:)?\/\//i.test(value) || /^www\./i.test(value)) {
      out.push({ url: value, keyPath: pathParts.join(".") });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectUrls(item, [...pathParts, String(index)], out));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      collectUrls(child, [...pathParts, key], out);
    }
  }
}

function normalizeUrl(url) {
  if (url.startsWith("//")) return `https:${url}`;
  if (/^www\./i.test(url)) return `https://${url}`;
  if (!/^https?:\/\//i.test(url)) return `https://${url}`;
  return url;
}

function normalizeStatus(status) {
  return String(status ?? "").trim().toLowerCase();
}

async function runPool(items, concurrency, worker) {
  let nextIndex = 0;
  const workers = Array.from({ length: Math.max(1, concurrency) }, async () => {
    while (nextIndex < items.length) {
      const current = items[nextIndex];
      nextIndex += 1;
      await worker(current);
    }
  });
  await Promise.all(workers);
}

function runCommand(command, args, label) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${label} failed: ${result.stderr || result.stdout}`);
  }
}

function getCommand(name) {
  const result = spawnSync("where.exe", [name], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${name} was not found on PATH`);
  }
  return result.stdout.split(/\r?\n/).find(Boolean);
}

async function audioDuration(filePath) {
  const result = spawnSync(
    ffprobe,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`ffprobe failed for ${filePath}: ${result.stderr}`);
  }
  const duration = Number.parseFloat(result.stdout.trim());
  if (!Number.isFinite(duration)) {
    throw new Error(`Could not parse duration for ${filePath}`);
  }
  return duration;
}

async function fileExistsWithSize(filePath, minBytes) {
  try {
    const info = await stat(filePath);
    return info.size >= minBytes;
  } catch {
    return false;
  }
}

function formatVttTime(seconds) {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const ms = totalMs % 1000;
  const totalSeconds = Math.floor(totalMs / 1000);
  const s = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${String(ms).padStart(3, "0")}`;
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function toFfmpegPath(filePath) {
  return filePath.replace(/\\/g, "/").replace(/'/g, "'\\''");
}

function hashJson(value) {
  return hashText(JSON.stringify(value));
}

function hashText(value) {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function safeStringify(value) {
  return JSON.stringify(redact(value));
}

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        /token|key|authorization|secret/i.test(key) ? "<redacted>" : redact(child),
      ]),
    );
  }
  if (typeof value === "string" && value.length > 240) {
    return `${value.slice(0, 120)}...<${value.length} chars>`;
  }
  return value;
}

function truncate(value) {
  return String(value).slice(0, 500);
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function log(message) {
  console.log(`[minimax-dubbing] ${message}`);
}

main().catch((error) => {
  console.error(`[minimax-dubbing] ${error?.message ?? error}`);
  process.exit(1);
});
