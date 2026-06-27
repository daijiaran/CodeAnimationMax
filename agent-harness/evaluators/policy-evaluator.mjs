#!/usr/bin/env node
import { existsSync } from "node:fs";
import {
  check,
  commandAllowed,
  evaluatorMain,
  loadPolicy,
  loadTask,
  makeEvaluation,
  pathAllowed,
  readText,
  resolveRepoPath,
  validatePolicyShape,
} from "../lib/harness-lib.mjs";

const commonNetworkPatterns = [
  /\bnetworkCalls\b/iu,
  /\bfetch\s*\(/iu,
  /\bcurl(?:\.exe)?\b/iu,
  /\bhttps?:\/\//iu,
  /\bapi\.minimaxi\.com\b/iu,
  /\bt2a_async_v2\b/iu,
  /\bt2a_async_query_v2\b/iu,
  /\bfiles\/retrieve\b/iu,
  /\bMiniMax API\b/iu,
];

const commonSecretPatterns = [
  /\bMINIMAX_API_KEY\b\s*[:=]\s*["']?([A-Za-z0-9_\-]{8,})/iu,
  /\b(?:API_KEY|TOKEN|SECRET)\b\s*[:=]\s*["']?([A-Za-z0-9_\-]{12,})/iu,
  /\bBearer\s+[A-Za-z0-9._\-+/=]{12,}/iu,
  /\bsk-[A-Za-z0-9_-]{12,}/u,
  /\b(?:api[_-]?key|token|secret)["']?\s*[:=]\s*["'][^"']{12,}["']/iu,
];

async function readJsonLines(relativePath) {
  if (!relativePath || !existsSync(resolveRepoPath(relativePath))) return [];
  const text = await readText(resolveRepoPath(relativePath));
  return text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function readCommandResult(relativePath) {
  if (!relativePath || !existsSync(resolveRepoPath(relativePath))) return null;
  try {
    return JSON.parse(await readText(resolveRepoPath(relativePath)));
  } catch {
    return null;
  }
}

async function readTextIfExists(relativePath) {
  if (!relativePath || !existsSync(resolveRepoPath(relativePath))) return "";
  try {
    return await readText(resolveRepoPath(relativePath));
  } catch {
    return "";
  }
}

function flattenForScan(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

function compilePolicyPatterns(patterns = []) {
  return patterns
    .map((pattern) => {
      try {
        return new RegExp(pattern, "iu");
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function collectPatternHits(label, value, patterns) {
  const text = flattenForScan(value);
  if (!text) return [];
  return patterns
    .filter((pattern) => pattern.test(text))
    .map((pattern) => `${label}: ${pattern.source}`);
}

await evaluatorMain({
  name: "policy-evaluator",
  run: async (args) => {
    const { task, relPath } = await loadTask(args.task);
    const { policy, relPath: policyRelPath } = await loadPolicy(args.policy ?? task.policy);
    const checks = [];
    const errors = validatePolicyShape(policy);
    checks.push(check(
      "policy.shape",
      errors.length === 0 ? "pass" : "fail",
      errors.length === 0 ? `Policy loaded: ${policy.policyId}.` : errors.join(" "),
      "Fix policy JSON.",
    ));

    if (task.execution?.offlineMode && policy.allowNetwork) {
      checks.push(check("policy.offline_network", "fail", "Offline task selected a policy that permits network.", "Use ci/default policy for offline lanes."));
    } else {
      checks.push(check("policy.offline_network", "pass", "Offline/network policy alignment is acceptable.", ""));
    }

    if (!task.narration?.allowRealMiniMax && policy.allowRealMiniMax) {
      checks.push(check(
        "policy.minimax_over_permission",
        "warning",
        "Policy allows real MiniMax while task does not request it.",
        "Prefer a stricter policy for dry-run/offline lanes.",
        "warning",
      ));
    } else if (task.narration?.allowRealMiniMax && !policy.allowRealMiniMax) {
      checks.push(check("policy.minimax_permission", "fail", "Task requests real MiniMax but policy denies it.", "Use full-pipeline policy explicitly."));
    } else {
      checks.push(check("policy.minimax_permission", "pass", "MiniMax permission is aligned.", ""));
    }

    const syntheticWrites = [
      "agent-harness/runs/policy-synthetic/trace.jsonl",
    ];
    if (task.execution?.fixtureMode === "committed_offline") {
      syntheticWrites.push("agent-harness/runs/policy-synthetic/evaluations.json");
    }
    const deniedSyntheticWrites = syntheticWrites.filter((item) => !pathAllowed(item, policy.allowedWritePaths ?? []));
    checks.push(check(
      "policy.synthetic_writes",
      deniedSyntheticWrites.length === 0 ? "pass" : "fail",
      deniedSyntheticWrites.length === 0 ? "Synthetic run writes are allowed." : `Denied synthetic writes: ${deniedSyntheticWrites.join(", ")}`,
      "Add agent-harness/runs/** to allowedWritePaths.",
    ));

    const commandEvents = await readJsonLines(args.commands);
    const deniedCommands = [];
    const deniedWrites = [];
    const adapterIntentFiles = [];
    const networkHits = [];
    const secretHits = [];
    const policySecretPatterns = compilePolicyPatterns([
      ...(policy.redactEnvPatterns ?? []).map((item) => `\\b${String(item).replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}\\b\\s*[:=]`),
      ...(policy.redactionPatterns ?? []),
    ]);
    const secretPatterns = [...commonSecretPatterns, ...policySecretPatterns];

    for (const event of commandEvents) {
      const commandString = [event.command?.command, ...(event.command?.argv ?? [])].filter(Boolean).join(" ");
      if (event.command?.command && !commandAllowed(event.command.command, policy)) deniedCommands.push(commandString);
      for (const writePath of event.command?.expectedWrites ?? []) {
        if (!pathAllowed(writePath, policy.allowedWritePaths ?? [])) deniedWrites.push(writePath);
      }
      networkHits.push(...collectPatternHits("command event", event, commonNetworkPatterns));
      secretHits.push(...collectPatternHits("command event", event, secretPatterns));
      for (const logPath of [event.stdoutPath, event.stderrPath, event.logPath].filter(Boolean)) {
        const logText = await readTextIfExists(logPath);
        networkHits.push(...collectPatternHits(logPath, logText, commonNetworkPatterns));
        secretHits.push(...collectPatternHits(logPath, logText, secretPatterns));
      }
      const adapterResult = await readCommandResult(event.stdoutPath);
      if (adapterResult) {
        networkHits.push(...collectPatternHits(event.stdoutPath, adapterResult, commonNetworkPatterns));
        secretHits.push(...collectPatternHits(event.stdoutPath, adapterResult, secretPatterns));
      }
      if (adapterResult?.command) {
        adapterIntentFiles.push(event.stdoutPath);
        if (adapterResult.command.command && !commandAllowed(adapterResult.command.command, policy)) {
          deniedCommands.push([adapterResult.command.command, ...(adapterResult.command.argv ?? [])].join(" "));
        }
        for (const writePath of adapterResult.command.expectedWrites ?? []) {
          if (!pathAllowed(writePath, policy.allowedWritePaths ?? [])) deniedWrites.push(writePath);
        }
      }
    }

    checks.push(check(
      "policy.commands",
      deniedCommands.length === 0 ? "pass" : "fail",
      deniedCommands.length === 0 ? "No denied command events." : `Denied commands: ${deniedCommands.join("; ")}`,
      "Use an allowed command or update policy intentionally.",
    ));
    checks.push(check(
      "policy.command_writes",
      deniedWrites.length === 0 ? "pass" : "fail",
      deniedWrites.length === 0 ? "No denied command write intents." : `Denied write intents: ${deniedWrites.join(", ")}`,
      "Align adapter expectedWrites with policy allowlist.",
    ));
    checks.push(check(
      "policy.network_intent",
      policy.allowNetwork || networkHits.length === 0 ? "pass" : "fail",
      policy.allowNetwork
        ? "Policy allows network; network intent scan is informational."
        : networkHits.length === 0
          ? "No network intent found in command events, adapter results, or logs."
          : `Network intent found: ${[...new Set(networkHits)].join("; ")}`,
      "Remove network intent from offline lane or use a policy that explicitly allows network.",
    ));
    checks.push(check(
      "policy.secret_redaction",
      secretHits.length === 0 ? "pass" : "fail",
      secretHits.length === 0
        ? "No unredacted secret-like values found in command events, adapter results, or logs."
        : `Secret-like value found: ${[...new Set(secretHits)].join("; ")}`,
      "Redact secret-like values before writing trace, command logs, or result JSON.",
    ));

    return makeEvaluation({
      name: "policy-evaluator",
      checks,
      inputFiles: [relPath, policyRelPath, args.commands].filter(Boolean),
      evidence: {
        policyId: policy.policyId,
        mode: policy.mode,
        commandEvents: commandEvents.length,
        adapterIntentFiles,
        networkHits: [...new Set(networkHits)],
        secretHits: [...new Set(secretHits)],
      },
    });
  },
});
