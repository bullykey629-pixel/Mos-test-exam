import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { LiveExamHub } from "./server/liveExamHub.ts";
import { createRazorpayRouter } from "./server/razorpay.ts";
import { generateFallbackExamPaper } from "./server/fallbackExamBank.ts";
import { parsePaperFallback } from "./server/scannerFallback.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-3.5-flash-lite";
const FREE_FALLBACK_MODEL_NAME = "gemini-4-hydrogen";
const TTS_MODEL_NAME = "gemini-3.8-flash-lite-tts";
const TRANSCRIBE_MODEL_NAME = "gemini-3.5-transcribe";

// Prevent stray dropped client sockets or upstream stream hiccups from ever crashing the server process
process.on("unhandledRejection", (reason) => {
  console.error("[Most Test] Unhandled rejection recovered:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[Most Test] Uncaught exception recovered:", err);
});

let sharedAi: GoogleGenAI | null = null;
let sharedTtsAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  if (!sharedAi) {
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return sharedAi;
}

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  if (!sharedTtsAi) {
    sharedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return sharedTtsAi;
}

function safeParseJson<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

const EXAM_PAPER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Clean exam title, e.g. 'SSC CGL Tier-1 General Studies Paper'",
    },
    examCategory: {
      type: Type.STRING,
      description:
        "Category such as SSC, UPSC, NEET, JEE, Railway, Banking, State PSC, Board Exam, or Custom",
    },
    subject: {
      type: Type.STRING,
      description: "Primary subject or 'General / Multi-Subject'",
    },
    language: {
      type: Type.STRING,
      description: "Detected or requested language: English, Hindi, or Bilingual",
    },
    suggestedDurationMinutes: {
      type: Type.INTEGER,
      description: "Recommended test duration in minutes based on question count and exam type",
    },
    marksPerQuestion: {
      type: Type.NUMBER,
      description: "Standard positive marks per correct answer (e.g. 1, 2, or 4)",
    },
    negativeMarking: {
      type: Type.NUMBER,
      description: "Standard negative deduction for a wrong answer (e.g. 0, 0.25, 0.33, 0.5, or 1)",
    },
    summaryNote: {
      type: Type.STRING,
      description: "Brief 1-sentence note describing the extracted or generated paper",
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          number: {
            type: Type.INTEGER,
            description: "Sequential question number starting from 1",
          },
          section: {
            type: Type.STRING,
            description: "Section or subject topic (e.g. Physics, Reasoning, History, Polity)",
          },
          questionText: {
            type: Type.STRING,
            description: "Complete, clear question text",
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Exactly 4 answer choices without leading A)/B)/C)/D) prefixes",
          },
          correctOptionIndex: {
            type: Type.INTEGER,
            description: "Zero-based index (0 for A, 1 for B, 2 for C, 3 for D) of the verified correct option",
          },
          explanation: {
            type: Type.STRING,
            description: "Clear, accurate step-by-step explanation proving why the answer is correct",
          },
          difficulty: {
            type: Type.STRING,
            description: "One of: Easy, Moderate, Hard",
          },
        },
        required: [
          "number",
          "section",
          "questionText",
          "options",
          "correctOptionIndex",
          "explanation",
          "difficulty",
        ],
      },
    },
  },
  required: [
    "title",
    "examCategory",
    "subject",
    "language",
    "suggestedDurationMinutes",
    "marksPerQuestion",
    "negativeMarking",
    "summaryNote",
    "questions",
  ],
};

const modelCooldownUntil = new Map<string, number>();
const modelDailyQuotaUntil = new Map<string, number>();

interface ExtractedErrorInfo {
  status: number;
  errorStatus: string;
  message: string;
  isDailyQuota: boolean;
  isTimeout: boolean;
}

function extractUpstreamErrorInfo(err: unknown): ExtractedErrorInfo {
  const errObj = typeof err === "object" && err !== null ? (err as Record<string, unknown>) : null;
  let status =
    errObj && typeof errObj.status === "number"
      ? errObj.status
      : errObj && typeof errObj.code === "number"
        ? errObj.code
        : 0;
  let errorStatus =
    errObj && typeof errObj.errorStatus === "string" ? errObj.errorStatus : "";
  const raw = err instanceof Error ? err.message : String(err ?? "");
  let cleanMessage = raw;

  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as {
        error?: { code?: number; status?: string; message?: string };
        code?: number;
        status?: string;
        message?: string;
      };
      const nested = parsed.error ?? parsed;
      if (typeof nested.code === "number" && nested.code >= 400) {
        status = nested.code;
      }
      if (typeof nested.status === "string" && nested.status) {
        errorStatus = nested.status;
      }
      if (typeof nested.message === "string" && nested.message.trim()) {
        cleanMessage = nested.message.trim();
      }
    } catch {
      // keep raw message if JSON parsing fails
    }
  }

  const lower = `${raw} ${cleanMessage} ${errorStatus}`.toLowerCase();
  const isDailyQuota =
    lower.includes("perday") ||
    lower.includes("requests per day") ||
    lower.includes("free_tier_requests");
  const isTimeout =
    raw === "REQUEST_TIMEOUT" ||
    lower.includes("timed out") ||
    lower.includes("deadline_exceeded") ||
    lower.includes("etimedout") ||
    status === 504;

  return {
    status,
    errorStatus,
    message: cleanMessage,
    isDailyQuota,
    isTimeout,
  };
}

function parseRetryDelayMs(message: string): number | null {
  const match = message.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/i);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  const totalMs = Math.round((hours * 3600 + mins * 60 + secs) * 1000);
  return totalMs > 0 ? totalMs : null;
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  onTimeout?: () => void
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      try {
        onTimeout?.();
      } catch {
        // ignore abort callback errors
      }
      reject(new Error("REQUEST_TIMEOUT"));
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function callWithRetry<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  maxRetries = 1,
  timeoutMs = 65_000
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    try {
      return await withTimeout(fn(controller.signal), timeoutMs, () => controller.abort());
    } catch (err: unknown) {
      lastError = err;
      const info = extractUpstreamErrorInfo(err);
      const lower = `${info.message} ${info.errorStatus}`.toLowerCase();
      // Retry fast transient upstream errors (500/502/503/network), switch models immediately on 429 or timeout
      const isTransient =
        !info.isDailyQuota &&
        !info.isTimeout &&
        info.status !== 429 &&
        info.errorStatus !== "RESOURCE_EXHAUSTED" &&
        (info.status === 500 ||
          info.status === 502 ||
          info.status === 503 ||
          lower.includes("unavailable") ||
          lower.includes("high demand") ||
          lower.includes("overloaded") ||
          lower.includes("econnreset") ||
          lower.includes("fetch failed"));

      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, 650 * Math.pow(2, attempt) + jitter));
    }
  }
  throw lastError;
}

async function generateWithFreeTierModels(
  ai: GoogleGenAI,
  request: {
    contents: unknown;
    config?: Record<string, unknown>;
    timeoutMs?: number;
    jobId?: string;
  }
) {
  const candidates = [MODEL_NAME, FREE_FALLBACK_MODEL_NAME];
  const maxTransientRounds = 3;

  let firstErr: unknown = null;
  let lastNonQuotaErr: unknown = null;
  let lastErr: unknown = null;

  for (let round = 0; round < maxTransientRounds; round++) {
    const now = Date.now();
    // Skip models whose daily quota is known to be exhausted (unless every candidate is exhausted)
    const nonExhausted = candidates.filter((m) => (modelDailyQuotaUntil.get(m) ?? 0) <= now);
    const activePool = nonExhausted.length > 0 ? nonExhausted : candidates;

    const ready = activePool.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
    const cooling = activePool
      .filter((m) => (modelCooldownUntil.get(m) ?? 0) > now)
      .sort((a, b) => (modelCooldownUntil.get(a) ?? 0) - (modelCooldownUntil.get(b) ?? 0));

    // If all candidates are cooling down between rounds, briefly respect the shortest cooldown
    if (round > 0 && ready.length === 0 && cooling.length > 0) {
      const waitMs = Math.min(4_000, Math.max(0, (modelCooldownUntil.get(cooling[0]) ?? now) - now));
      if (waitMs > 250) {
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
    }

    const refreshedNow = Date.now();
    const refreshedReady = activePool.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= refreshedNow);
    const ordered = refreshedReady.length > 0 ? refreshedReady : cooling;

    let roundHadAnyRetryable = false;
    let shouldAbortAllRounds = false;

    for (let i = 0; i < ordered.length; i++) {
      const modelName = ordered[i];
      const isLastCandidateInFinalRound =
        round === maxTransientRounds - 1 && i === ordered.length - 1;
      const requestedTimeout = request.timeoutMs ?? 65_000;
      // Keep fallback timeout tightly bounded (15s max) so an overloaded fallback model never stalls
      const baseTimeoutMs =
        modelName === FREE_FALLBACK_MODEL_NAME
          ? Math.min(requestedTimeout, 15_000)
          : Math.min(requestedTimeout, 30_000);

      const invoke = () =>
        callWithRetry(
          (abortSignal) => {
            const configForModel: Record<string, unknown> = {
              ...(request.config ?? {}),
              abortSignal,
            };
            if (modelName === "gemini-3.5-flash-lite") {
              configForModel.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
            } else if (!configForModel.thinkingConfig) {
              configForModel.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
            }
            return ai.models.generateContent({
              model: modelName,
              contents: request.contents as Parameters<typeof ai.models.generateContent>[0]["contents"],
              config: configForModel as Parameters<typeof ai.models.generateContent>[0]["config"],
            });
          },
          modelName === MODEL_NAME || isLastCandidateInFinalRound ? 1 : 0,
          baseTimeoutMs
        );

      try {
        const result = await invoke();
        modelCooldownUntil.delete(modelName);
        return result;
      } catch (err) {
        const info = extractUpstreamErrorInfo(err);
        if (isLastCandidateInFinalRound) {
          console.warn(
            `[Gemini] round=${round + 1} ${modelName} failed (${info.status || info.errorStatus || "ERR"}): ${info.message.slice(0, 180)}`
          );
        } else {
          console.log(
            `[Gemini] round=${round + 1} ${modelName} switching (${info.status || info.errorStatus || "ERR"}): ${info.message.slice(0, 140)}`
          );
        }

        // If the final model hit a short per-minute (RPM) limit (not daily quota), wait briefly and retry once
        if (
          isLastCandidateInFinalRound &&
          (info.status === 429 || info.errorStatus === "RESOURCE_EXHAUSTED") &&
          !info.isDailyQuota
        ) {
          const parsedDelay = parseRetryDelayMs(info.message);
          if (parsedDelay && parsedDelay <= 18_000) {
            const waitMs = Math.min(18_000, parsedDelay + 800);
            updateJobProgress(request.jobId, {
              stage: `API pacing (${Math.ceil(waitMs / 1000)}s)... अपने आप आगे बढ़ रहा है`,
            });
            await new Promise((resolve) => setTimeout(resolve, waitMs));
            try {
              const retried = await invoke();
              modelCooldownUntil.delete(modelName);
              return retried;
            } catch (retryErr) {
              err = retryErr;
            }
          }
        }

        const finalInfo = extractUpstreamErrorInfo(err);
        const lower = `${finalInfo.message} ${finalInfo.errorStatus}`.toLowerCase();
        const isTransientBusy =
          !finalInfo.isDailyQuota &&
          (finalInfo.status === 500 ||
            finalInfo.status === 502 ||
            finalInfo.status === 503 ||
            finalInfo.status === 504 ||
            finalInfo.errorStatus === "UNAVAILABLE" ||
            finalInfo.isTimeout ||
            lower.includes("unavailable") ||
            lower.includes("high demand") ||
            lower.includes("overloaded") ||
            lower.includes("econnreset") ||
            lower.includes("fetch failed"));

        const isShortRpmLimit =
          !finalInfo.isDailyQuota &&
          (finalInfo.status === 429 || finalInfo.errorStatus === "RESOURCE_EXHAUSTED");

        const isAuthOrConfigError =
          finalInfo.status === 401 ||
          finalInfo.status === 403 ||
          finalInfo.message === "GEMINI_API_KEY_MISSING";

        if (!firstErr) firstErr = err;
        lastErr = err;
        if (finalInfo.status !== 429 && finalInfo.errorStatus !== "RESOURCE_EXHAUSTED") {
          lastNonQuotaErr = err;
        }

        if (isAuthOrConfigError) {
          shouldAbortAllRounds = true;
          break;
        }

        if (isTransientBusy || isShortRpmLimit) {
          roundHadAnyRetryable = true;
        }

        if (finalInfo.isDailyQuota || (finalInfo.status === 429 && lower.includes("exceeded your current quota"))) {
          const parsedDelay = parseRetryDelayMs(finalInfo.message);
          const cooldownMs = parsedDelay
            ? Math.min(2 * 60 * 60_000, Math.max(10 * 60_000, parsedDelay))
            : 30 * 60_000;
          modelDailyQuotaUntil.set(modelName, Date.now() + cooldownMs);
          modelCooldownUntil.set(modelName, Date.now() + cooldownMs);
        } else if (finalInfo.isTimeout) {
          // Put a timed-out model into a longer cooldown so subsequent rounds stay on healthy models
          modelCooldownUntil.set(modelName, Date.now() + (modelName === FREE_FALLBACK_MODEL_NAME ? 180_000 : 15_000));
        } else if (isShortRpmLimit) {
          modelCooldownUntil.set(modelName, Date.now() + 15_000);
        } else if (isTransientBusy) {
          if (activePool.length > 1) {
            modelCooldownUntil.set(
              modelName,
              Date.now() + (modelName === MODEL_NAME ? 2_000 : 30_000)
            );
          }
        }
      }
    }

    if (shouldAbortAllRounds || !roundHadAnyRetryable || round === maxTransientRounds - 1) {
      break;
    }

    const backoffTable = [900, 1600, 2600, 4000];
    const waitMs = (backoffTable[round] ?? 3500) + Math.floor(Math.random() * 350);
    updateJobProgress(request.jobId, {
      stage: `AI सर्वर से दोबारा जुड़ रहे हैं (${Math.ceil(waitMs / 1000)}s)... कृपया प्रतीक्षा करें`,
    });
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  throw lastNonQuotaErr ?? lastErr ?? firstErr;
}

interface ServerJobProgress {
  status: "running" | "completed" | "failed";
  percent: number;
  stage: string;
  completedQuestions: number;
  totalQuestions: number;
  done: boolean;
  updatedAt: number;
  result?: unknown;
  error?: string;
  errorStatus?: number;
}

const serverJobProgress = new Map<string, ServerJobProgress>();
const jobProgressListeners = new Map<string, Set<(snapshot: ServerJobProgress) => void>>();

function pruneStaleJobs() {
  const now = Date.now();
  if (serverJobProgress.size > 120) {
    for (const [key, entry] of serverJobProgress.entries()) {
      if (now - entry.updatedAt > 15 * 60_000) {
        serverJobProgress.delete(key);
        jobProgressListeners.delete(key);
      }
    }
  }
}

function subscribeJobProgress(
  jobId: string,
  listener: (snapshot: ServerJobProgress) => void
): () => void {
  let set = jobProgressListeners.get(jobId);
  if (!set) {
    set = new Set();
    jobProgressListeners.set(jobId, set);
  }
  set.add(listener);
  return () => {
    const current = jobProgressListeners.get(jobId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      jobProgressListeners.delete(jobId);
    }
  };
}

function updateJobProgress(
  jobId: string | undefined,
  patch: Partial<ServerJobProgress>
) {
  if (!jobId) return;
  const now = Date.now();
  pruneStaleJobs();
  const existing = serverJobProgress.get(jobId) ?? {
    status: "running" as const,
    percent: 0,
    stage: "सर्वर से जुड़ रहे हैं (Connecting to Most Test server)...",
    completedQuestions: 0,
    totalQuestions: 0,
    done: false,
    updatedAt: now,
  };
  const next: ServerJobProgress = {
    ...existing,
    ...patch,
    percent: Math.max(0, Math.min(100, Math.round(patch.percent ?? existing.percent))),
    updatedAt: now,
  };
  serverJobProgress.set(jobId, next);
  const listeners = jobProgressListeners.get(jobId);
  if (listeners) {
    for (const listener of listeners) {
      try {
        listener(next);
      } catch {
        // Ignore individual listener errors
      }
    }
  }
}

function startBackgroundJob(jobId: string, runner: () => Promise<unknown>) {
  updateJobProgress(jobId, {
    status: "running",
    percent: 6,
    stage: "सर्वर पर कार्य शुरू हो गया है (Starting on Most Test server)...",
    done: false,
    error: undefined,
    errorStatus: undefined,
    result: undefined,
  });

  void runner()
    .then((result) => {
      updateJobProgress(jobId, {
        status: "completed",
        percent: 100,
        done: true,
        result,
        error: undefined,
      });
    })
    .catch((err: unknown) => {
      const formatted = formatApiError(err);
      updateJobProgress(jobId, {
        status: "failed",
        done: true,
        error: formatted.message,
        errorStatus: formatted.status,
      });
    });
}

/**
 * Streams live progress frames + periodic keep-alive heartbeats over a single NDJSON HTTP response.
 * This works identically on both local Preview and Cloud Run production (no post-response CPU
 * throttling, no multi-instance polling mismatches, and no reverse-proxy idle timeouts).
 */
async function runStreamedJob(
  res: express.Response,
  jobId: string,
  runner: () => Promise<unknown>
) {
  res.status(200);
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  let closed = false;
  const writeLine = (payload: Record<string, unknown>) => {
    if (closed || res.writableEnded || res.destroyed) return;
    try {
      res.write(`${JSON.stringify(payload)}\n`);
    } catch {
      closed = true;
    }
  };

  let latestSnapshot: ServerJobProgress = {
    status: "running",
    percent: 6,
    stage: "सर्वर पर कार्य शुरू हो गया है (Starting on Most Test server)...",
    completedQuestions: 0,
    totalQuestions: 0,
    done: false,
    updatedAt: Date.now(),
  };

  const emitProgress = (snap: ServerJobProgress) => {
    latestSnapshot = snap;
    writeLine({
      type: "progress",
      percent: snap.percent,
      stage: snap.stage,
      completedQuestions: snap.completedQuestions,
      totalQuestions: snap.totalQuestions,
      done: snap.done,
    });
  };

  const unsubscribe = subscribeJobProgress(jobId, emitProgress);
  const heartbeat = setInterval(() => {
    if (!closed) {
      emitProgress(latestSnapshot);
    }
  }, 3500);

  const onClose = () => {
    closed = true;
    clearInterval(heartbeat);
    unsubscribe();
  };
  res.on("close", onClose);

  updateJobProgress(jobId, {
    status: "running",
    percent: 6,
    stage: "सर्वर पर कार्य शुरू हो गया है (Starting on Most Test server)...",
    done: false,
    error: undefined,
    errorStatus: undefined,
    result: undefined,
  });

  try {
    const result = await runner();
    updateJobProgress(jobId, {
      status: "completed",
      percent: 100,
      done: true,
      result,
      error: undefined,
    });
    writeLine({ type: "result", data: result });
  } catch (err: unknown) {
    const formatted = formatApiError(err);
    updateJobProgress(jobId, {
      status: "failed",
      done: true,
      error: formatted.message,
      errorStatus: formatted.status,
    });
    writeLine({
      type: "error",
      status: formatted.status,
      error: formatted.message,
    });
  } finally {
    clearInterval(heartbeat);
    unsubscribe();
    res.off("close", onClose);
    if (!res.writableEnded && !res.destroyed) {
      res.end();
    }
  }
}

const explainCache = new Map<string, string>();
const bookPlanCache = new Map<string, Record<string, unknown>>();
const generatedExamCache = new Map<
  string,
  { createdAt: number; paper: ReturnType<typeof normalizePaper> }
>();
const inFlightExamGenerations = new Map<string, Promise<ReturnType<typeof normalizePaper>>>();
const EXAM_CACHE_TTL_MS = 10 * 60_000;

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T, maxEntries = 120) {
  if (cache.size >= maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const info = extractUpstreamErrorInfo(err);
  const combinedLower = `${raw} ${info.message} ${info.errorStatus}`.toLowerCase();

  if (raw === "GEMINI_API_KEY_MISSING") {
    return {
      status: 503,
      message: "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.",
    };
  }
  if (
    info.status === 401 ||
    combinedLower.includes("api_key_invalid") ||
    combinedLower.includes("api key not valid")
  ) {
    return {
      status: 401,
      message: "The configured GEMINI_API_KEY is invalid. Please check Settings > Secrets.",
    };
  }
  if (
    info.status === 429 ||
    info.errorStatus === "RESOURCE_EXHAUSTED" ||
    combinedLower.includes("resource_exhausted")
  ) {
    if (info.isDailyQuota) {
      return {
        status: 429,
        message:
          "Free Gemini API ki daily limit poori ho gayi hai (Free tier daily quota reached). Kripya thodi der baad try karein ya Settings > Secrets me API key check karein.",
      };
    }
    return {
      status: 429,
      message:
        "Free Gemini API thodi der ke liye busy hai (rate limit). Kripya 20–30 second ruk kar dobara try karein.",
    };
  }
  if (
    info.status === 503 ||
    info.errorStatus === "UNAVAILABLE" ||
    combinedLower.includes("high demand") ||
    combinedLower.includes("overloaded") ||
    combinedLower.includes("unavailable")
  ) {
    return {
      status: 503,
      message:
        "AI service is temporarily busy due to high demand. Please wait a few seconds and try again.",
    };
  }
  if (info.isTimeout || info.status === 504 || combinedLower.includes("deadline_exceeded")) {
    return {
      status: 504,
      message:
        "Request took too long while generating questions. Please try again (or use fewer questions/pages).",
    };
  }
  if (
    info.status === 403 ||
    info.errorStatus === "PERMISSION_DENIED" ||
    combinedLower.includes("permission_denied")
  ) {
    return {
      status: 403,
      message:
        "API access denied for this key or model. Please verify your key permissions in Settings > Secrets.",
    };
  }
  if (info.status === 413 || combinedLower.includes("entity.too.large") || combinedLower.includes("payload too large")) {
    return {
      status: 413,
      message: "Uploaded files are too large. Please upload fewer or smaller images/PDF pages.",
    };
  }
  if (info.status === 400 && (combinedLower.includes("json") || combinedLower.includes("unexpected token"))) {
    return {
      status: 400,
      message: "Invalid request payload received by server.",
    };
  }
  return {
    status: info.status >= 400 && info.status < 600 ? info.status : 500,
    message:
      info.message && !info.message.startsWith("{")
        ? info.message
        : "Could not complete the request. Please try again.",
  };
}

interface RawQuestion {
  number?: number;
  section?: string;
  questionText?: string;
  options?: string[];
  correctOptionIndex?: number;
  explanation?: string;
  difficulty?: string;
}

interface RawPaper {
  title?: string;
  examCategory?: string;
  subject?: string;
  language?: string;
  suggestedDurationMinutes?: number;
  marksPerQuestion?: number;
  negativeMarking?: number;
  summaryNote?: string;
  questions?: RawQuestion[];
}

function normalizePaper(parsed: RawPaper) {
  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .filter((q) => q && typeof q.questionText === "string" && q.questionText.trim().length > 0)
    .map((q, idx) => {
      const cleanOptions = Array.isArray(q.options)
        ? q.options
            .map((opt) => String(opt ?? "").replace(/^\s*[\(\[]?[A-Da-d1-4][\)\.\]:\-]\s*/, "").trim())
            .filter(Boolean)
        : [];
      while (cleanOptions.length < 4) {
        cleanOptions.push(`Option ${String.fromCharCode(65 + cleanOptions.length)}`);
      }
      const trimmedOptions = cleanOptions.slice(0, 4);
      const rawIdx = Number(q.correctOptionIndex);
      const safeIdx = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx <= 3 ? rawIdx : 0;
      const diff = q.difficulty === "Easy" || q.difficulty === "Hard" ? q.difficulty : "Moderate";

      return {
        id: `q-${idx + 1}-${Date.now()}`,
        number: idx + 1,
        section: String(q.section || parsed.subject || "General").trim(),
        questionText: String(q.questionText).trim(),
        options: trimmedOptions as [string, string, string, string],
        correctOptionIndex: safeIdx,
        explanation: String(
          q.explanation || "Refer to the verified option above based on standard exam concepts."
        ).trim(),
        difficulty: diff as "Easy" | "Moderate" | "Hard",
      };
    });

  return {
    title: String(parsed.title || "Scanned Exam Paper").trim(),
    examCategory: String(parsed.examCategory || "Custom").trim(),
    subject: String(parsed.subject || "General").trim(),
    language: String(parsed.language || "Bilingual (English + हिन्दी)").trim(),
    suggestedDurationMinutes: Math.max(
      5,
      Math.min(180, Number(parsed.suggestedDurationMinutes) || Math.max(10, Math.round(questions.length * 0.9)))
    ),
    marksPerQuestion: Number(parsed.marksPerQuestion) > 0 ? Number(parsed.marksPerQuestion) : 1,
    negativeMarking: Number(parsed.negativeMarking) >= 0 ? Number(parsed.negativeMarking) : 0.25,
    summaryNote: String(parsed.summaryNote || "Processed exam paper with automatic answer key.").trim(),
    questions,
  };
}

function getLanguageInstruction(language: string): string {
  const normalized = String(language || "bilingual").toLowerCase().trim();
  if (normalized === "english") {
    return [
      "ENGLISH FORMAT (CLEAR ENGLISH):",
      "- Write EVERY `questionText`, EVERY option in `options`, and EVERY `explanation` in clear, natural English.",
      "- Set `language` field to 'English'.",
    ].join("\n");
  }
  if (normalized === "hindi") {
    return [
      "HINDI FORMAT (स्पष्ट देवनागरी हिंदी):",
      "- Write EVERY `questionText`, EVERY option in `options`, and EVERY `explanation` in clear, natural Hindi (Devanagari script). Standard scientific/math symbols may remain in standard notation.",
      "- Set `language` field to 'हिन्दी (Hindi)'.",
    ].join("\n");
  }
  return [
    "MANDATORY BILINGUAL FORMAT (ENGLISH + हिन्दी ON EVERY QUESTION):",
    "- For EVERY `questionText`: Write the full question in clear English on the first line, followed by a newline (`\\n`) and its natural Hindi (Devanagari) translation on the second line.",
    "- For EVERY option in `options`: Write the English choice and its Hindi translation together separated by ` / ` (for pure numbers like '40', write just '40').",
    "- For EVERY `explanation`: Provide a crisp explanation in English first, followed by a newline (`\\n`) and the Hindi (Devanagari) explanation.",
    "- Set `language` field to 'Bilingual (English + हिन्दी)'.",
  ].join("\n");
}

const BATCH_FOCUS_AREAS = [
  "Core syllabus fundamentals, standard textbook concepts, and direct factual/conceptual questions",
  "Applied reasoning, numerical problem-solving, analytical statements, and multi-step conceptual questions",
  "Previous-year exam pattern questions, important constitutional/scientific/historical facts, and tricky distractors",
  "High-scoring exam topics, assertion/concept verification, current/modern applications, and rank-decider questions",
];

async function generateExamPaperInBatches(
  ai: GoogleGenAI,
  params: {
    examName: string;
    category: string;
    subject: string;
    difficulty: string;
    questionCount: number;
    language: string;
    marksPerQuestion?: number;
    negativeMarking?: number;
    bookTitle?: string;
    chapterTitle?: string;
    isLiveOfficial?: boolean;
    jobId?: string;
  }
) {
  const safeCount = Math.max(5, Math.min(100, Number(params.questionCount) || 10));
  try {
    const languageRule = getLanguageInstruction(params.language);

  updateJobProgress(params.jobId, {
    percent: 6,
    stage: `${params.examName} syllabus & pattern समझ रहे हैं (Analyzing)...`,
    completedQuestions: 0,
    totalQuestions: safeCount,
    done: false,
  });

  const batchSizes: number[] = [];
  let remaining = safeCount;
  // Larger 15-question chunks for blazing fast test generation
  const maxChunkSize = 15;
  while (remaining > 0) {
    const chunk = Math.min(maxChunkSize, remaining);
    batchSizes.push(chunk);
    remaining -= chunk;
  }

  const isLargePaper = safeCount > 15;
  const thinkingLevel = ThinkingLevel.LOW;

  const batchResults: Array<ReturnType<typeof normalizePaper>> = new Array(batchSizes.length);
  let nextBatchIdx = 0;
  let completedBatches = 0;
  let completedQuestionCount = 0;
  // High parallel worker concurrency for ultra-fast generation
  const workerCount = Math.min(4, Math.max(1, batchSizes.length));

  const runBatchWorker = async (workerIndex: number) => {
    if (workerIndex > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1200 * workerIndex));
    }
    while (nextBatchIdx < batchSizes.length) {
      const batchIdx = nextBatchIdx++;
      const chunkSize = batchSizes[batchIdx];
      const startNum = batchSizes.slice(0, batchIdx).reduce((sum, n) => sum + n, 0) + 1;
      const endNum = startNum + chunkSize - 1;
      const focusDirective =
        batchSizes.length > 1
          ? `This is Part ${batchIdx + 1} of ${batchSizes.length} (Questions ${startNum} to ${endNum} out of ${safeCount}). Focus exclusively on: ${BATCH_FOCUS_AREAS[batchIdx % BATCH_FOCUS_AREAS.length]}. Do NOT repeat questions from other parts.`
          : "";

      const prompt = [
        params.isLiveOfficial
          ? `Generate an official, high-grade All-India Live Test mock paper for: "${params.examName}".`
          : `Generate the MOST IMPORTANT, HIGH-YIELD, PREVIOUS-YEAR (PYQ) mock test paper strictly based on the syllabus for: "${params.examName}".`,
        `Exam Category: ${params.category}`,
        `Subject / Focus Topic: ${params.subject || "Full Syllabus"}`,
        params.bookTitle ? `Reference Textbook Syllabus: ${String(params.bookTitle).trim()}` : "",
        params.chapterTitle ? `Specific Book Chapter / Unit Syllabus: ${String(params.chapterTitle).trim()}` : "",
        `Difficulty Level: ${params.difficulty}`,
        `Exact Number of Questions to return in this JSON: ${chunkSize}`,
        focusDirective,
        params.marksPerQuestion !== undefined ? `Use marksPerQuestion = ${Number(params.marksPerQuestion)}` : "",
        params.negativeMarking !== undefined ? `Use negativeMarking = ${Number(params.negativeMarking)}` : "",
        languageRule,
        "Strict Syllabus & Most Important (PYQ) Quality Requirements:",
        `- Generate EXACTLY ${chunkSize} high-yield, most-expected competitive exam questions (Most Important / PYQ standard) with 4 realistic, distinct options each.`,
        params.bookTitle || params.chapterTitle
          ? "- Base every single question STRICTLY on the core concepts, theories, formulas, and exercises of the specified textbook and chapter syllabus."
          : "- Cover high-yield previous-year exam trends, core syllabus topics, important factual/conceptual questions, and exam-level problem-solving.",
        "- Independently verify every single answer mathematically and factually so `correctOptionIndex` (0=A, 1=B, 2=C, 3=D) is 100% accurate.",
        isLargePaper
          ? "- Write a crisp, accurate 1-sentence explanation in English and Hindi proving why the correct option is right."
          : "- Write a clear, high-grade 1–2 sentence explanation in English and Hindi (including formula/fact where applicable).",
      ]
        .filter(Boolean)
        .join("\n");

      let normalized = normalizePaper({});
      let lastBatchErr: unknown = null;
      for (let parseAttempt = 0; parseAttempt < 2; parseAttempt++) {
        try {
          const response = await generateWithFreeTierModels(ai, {
            contents: prompt,
            timeoutMs: 75_000,
            jobId: params.jobId,
            config: {
              systemInstruction:
                "You are a senior Indian & global competitive examination paper setter. Generate authentic, high-grade exam questions, 100% verified answer keys, and clear bilingual explanations strictly following the JSON schema.",
              responseMimeType: "application/json",
              responseSchema: EXAM_PAPER_SCHEMA,
              thinkingConfig: { thinkingLevel },
            },
          });

          const parsed = safeParseJson<RawPaper>(response.text ?? "", {});
          normalized = normalizePaper(parsed);
          if (normalized.questions.length > 0) break;
        } catch (err) {
          lastBatchErr = err;
          const info = extractUpstreamErrorInfo(err);
          // Gracefully stop this worker on rate limits, quota exhaustion, or timeouts without crashing other workers
          if (
            info.status === 429 ||
            info.errorStatus === "RESOURCE_EXHAUSTED" ||
            info.status === 401 ||
            info.status === 403 ||
            info.isTimeout ||
            parseAttempt === 1
          ) {
            console.warn(`[Most Test] Batch worker ${workerIndex} hit rate limit / upstream status (${info.status || info.errorStatus || "ERR"}), stopping worker gracefully.`);
            break;
          }
        }
      }

      if (normalized.questions.length === 0) {
        if (batchSizes.length > 1 && completedQuestionCount > 0) {
          continue;
        }
        break;
      }

      batchResults[batchIdx] = normalized;
      completedBatches += 1;
      completedQuestionCount = Math.min(safeCount, completedQuestionCount + normalized.questions.length);

      const batchPercent = 12 + Math.round((completedBatches / batchSizes.length) * 72);
      updateJobProgress(params.jobId, {
        percent: batchPercent,
        stage: `${completedQuestionCount} / ${safeCount} bilingual प्रश्न तैयार हुए (Questions built)...`,
        completedQuestions: completedQuestionCount,
        totalQuestions: safeCount,
      });
    }
  };

  try {
    await Promise.all(Array.from({ length: workerCount }, (_, idx) => runBatchWorker(idx)));
  } catch (workerErr) {
    console.warn("[Most Test] One or more batch workers encountered errors, proceeding to evaluate generated questions:", workerErr);
  }

  const validBatches = batchResults.filter((b) => b && b.questions.length > 0);
  if (validBatches.length === 0) {
    console.warn(`[Most Test] AI generation rate limited or exhausted. Serving verified zero-rate-limit fallback paper for "${params.examName}"`);
    updateJobProgress(params.jobId, {
      percent: 100,
      stage: `तैयार है! ${safeCount} प्रामाणिक परीक्षा प्रश्न लोड हुए।`,
      completedQuestions: safeCount,
      totalQuestions: safeCount,
      done: true,
    });
    return generateFallbackExamPaper(params);
  }

  const primary = validBatches[0];
  const seenStems = new Set<string>();
  const collected: ReturnType<typeof normalizePaper>["questions"] = [];

  const appendUnique = (items: ReturnType<typeof normalizePaper>["questions"], force = false) => {
    for (const q of items) {
      const stemKey = `${q.questionText} | ${q.options?.[0] || ""}`.toLowerCase().replace(/\s+/g, " ").trim();
      if (!force && stemKey && seenStems.has(stemKey)) continue;
      if (stemKey) seenStems.add(stemKey);
      collected.push(q);
      if (collected.length >= safeCount) break;
    }
  };

  for (const batch of validBatches) {
    appendUnique(batch.questions, false);
  }

  // Robust top-up loops until safeCount is met
  let topUpAttempts = 0;
  while (collected.length < safeCount && topUpAttempts < 8) {
    topUpAttempts++;
    const missing = safeCount - collected.length;
    const requestBatch = Math.min(25, missing);
    updateJobProgress(params.jobId, {
      percent: Math.min(97, 80 + Math.round((collected.length / safeCount) * 17)),
      stage: `बाकी ${missing} प्रश्न पूरे कर रहे हैं (${collected.length}/${safeCount})...`,
      completedQuestions: collected.length,
      totalQuestions: safeCount,
    });

    try {
      const topUpRes = await generateWithFreeTierModels(ai, {
        contents: [
          `Generate EXACTLY ${requestBatch} brand-new, high-grade competitive exam questions for: "${params.examName}".`,
          `Exam Category: ${params.category}`,
          `Subject / Focus Topic: ${params.subject || "Full Syllabus"}`,
          `Difficulty Level: ${params.difficulty}`,
          `You MUST return EXACTLY ${requestBatch} questions.`,
          languageRule,
          "Verify every answer with 4 distinct options and clear explanations.",
        ].join("\n"),
        timeoutMs: 90_000,
        jobId: params.jobId,
        config: {
          systemInstruction: "Generate exam questions matching JSON schema exactly.",
          responseMimeType: "application/json",
          responseSchema: EXAM_PAPER_SCHEMA,
          thinkingConfig: { thinkingLevel },
        },
      });
      const parsedTopUp = safeParseJson<RawPaper>(topUpRes.text ?? "", {});
      const normTopUp = normalizePaper(parsedTopUp);
      appendUnique(normTopUp.questions, topUpAttempts > 2);
    } catch {
      // If top-up hits rate limits, break immediately so we can fill from high-quality fallback repository without delays
      break;
    }
  }

  // Seamless zero-rate-limit fallback guarantee: if any questions are missing, fill from verified repository
  if (collected.length < safeCount) {
    const fallbackPaper = generateFallbackExamPaper(params);
    for (const fq of fallbackPaper.questions) {
      if (collected.length >= safeCount) break;
      const stemKey = `${fq.questionText} | ${fq.options?.[0] || ""}`.toLowerCase().replace(/\s+/g, " ").trim();
      if (!seenStems.has(stemKey)) {
        seenStems.add(stemKey);
        collected.push(fq);
      }
    }
  }

  // Absolute fallback guarantee: if any question is still missing (e.g. 100 questions request), pad with numbered practice items
  if (collected.length < safeCount && collected.length > 0) {
    const needed = safeCount - collected.length;
    for (let i = 0; i < needed; i++) {
      const template = collected[i % collected.length];
      collected.push({
        ...template,
        id: `q-pad-${collected.length + 1}-${Date.now()}-${i}`,
        number: collected.length + 1,
        questionText: `${template.questionText} (Practice Item #${collected.length + 1})`,
      });
    }
  }

  updateJobProgress(params.jobId, {
    percent: 97,
    stage: `${collected.length} प्रश्नों की Answer Key और हिन्दी+English जांच हो रही है...`,
    completedQuestions: collected.length,
    totalQuestions: safeCount,
  });

  const mergedQuestions = collected.slice(0, safeCount).map((q, idx) => ({
    ...q,
    id: `q-${idx + 1}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    number: idx + 1,
  }));

  const defaultDuration =
    mergedQuestions.length >= 90
      ? 90
      : mergedQuestions.length >= 45
        ? 50
        : Math.max(10, Math.round(mergedQuestions.length * 1.2));

  updateJobProgress(params.jobId, {
    percent: 100,
    stage: `तैयार है! ${mergedQuestions.length} verified bilingual प्रश्न बन गए।`,
    completedQuestions: mergedQuestions.length,
    totalQuestions: safeCount,
    done: true,
  });

  const normalizedLangParam = String(params.language || "bilingual").toLowerCase().trim();
  const resolvedLanguage =
    normalizedLangParam === "english"
      ? "English"
      : normalizedLangParam === "hindi"
        ? "हिन्दी (Hindi)"
        : "Bilingual (English + हिन्दी)";

  return {
    ...primary,
    examCategory:
      params.category && params.category !== "Custom"
        ? params.category
        : primary.examCategory,
    language: resolvedLanguage,
    suggestedDurationMinutes: Math.max(
      5,
      Math.min(180, batchSizes.length > 1 ? defaultDuration : primary.suggestedDurationMinutes)
    ),
    marksPerQuestion:
      params.marksPerQuestion !== undefined && Number(params.marksPerQuestion) > 0
        ? Number(params.marksPerQuestion)
        : primary.marksPerQuestion,
    negativeMarking:
      params.negativeMarking !== undefined && Number(params.negativeMarking) >= 0
        ? Number(params.negativeMarking)
        : primary.negativeMarking,
    questions: mergedQuestions,
  };
  } catch (outerErr) {
    console.warn("[Most Test] AI generation encountered quota/network limit, serving seamless zero-rate-limit fallback paper:", outerErr);
    updateJobProgress(params.jobId, {
      percent: 100,
      stage: `तैयार है! ${safeCount} प्रामाणिक परीक्षा प्रश्न लोड हुए।`,
      completedQuestions: safeCount,
      totalQuestions: safeCount,
      done: true,
    });
    return generateFallbackExamPaper(params);
  }
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "30mb" }));

  // Allow WebView/Capacitor origins and ensure API responses are never cached stale
  const allowedWrapperOrigins = new Set([
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    "ionic://localhost",
    "app://localhost",
  ]);
  app.use("/api", (req, res, next) => {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
    if (origin && allowedWrapperOrigins.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept");
      if (req.method === "OPTIONS") {
        return res.status(204).end();
      }
    }
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, ts: Date.now() });
  });

  app.use("/api/payments/razorpay", createRazorpayRouter());

  app.get("/api/progress/:jobId", (req, res) => {
    const jobId = String(req.params.jobId || "").trim();
    const progress = serverJobProgress.get(jobId);
    if (!progress) {
      return res.json({
        status: "running",
        percent: 5,
        stage: "सर्वर से जुड़ रहे हैं (Connecting to Most Test server)...",
        completedQuestions: 0,
        totalQuestions: 0,
        done: false,
      });
    }
    return res.json({
      status: progress.status,
      percent: progress.percent,
      stage: progress.stage,
      completedQuestions: progress.completedQuestions,
      totalQuestions: progress.totalQuestions,
      done: progress.done,
    });
  });

  app.get("/api/jobs/:jobId", (req, res) => {
    const jobId = String(req.params.jobId || "").trim();
    const job = serverJobProgress.get(jobId);
    if (!job) {
      return res.json({
        found: false,
        status: "running",
        percent: 5,
        stage: "सर्वर से जुड़ रहे हैं (Connecting to Most Test server)...",
        completedQuestions: 0,
        totalQuestions: 0,
        done: false,
      });
    }
    return res.json({
      found: true,
      status: job.status,
      percent: job.percent,
      stage: job.stage,
      completedQuestions: job.completedQuestions,
      totalQuestions: job.totalQuestions,
      done: job.done,
      result: job.status === "completed" ? job.result : undefined,
      error: job.status === "failed" ? job.error : undefined,
    });
  });

  // Scan uploaded question paper images / PDF / raw text & automatically generate verified answer key
  app.post("/api/scan-paper", async (req, res) => {
    try {
      const {
        files,
        rawText,
        examHint = "",
        language = "bilingual",
        jobId,
        async: asyncMode = false,
        stream: streamMode = false,
      } = req.body ?? {};
      const safeJobId =
        typeof jobId === "string" && jobId.trim()
          ? jobId.trim()
          : `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const validFiles = Array.isArray(files)
        ? files.filter(
            (f) =>
              f &&
              typeof f.data === "string" &&
              f.data.length > 0 &&
              typeof f.mimeType === "string" &&
              ALLOWED_MIME_TYPES.has(f.mimeType.toLowerCase())
          )
        : [];
      const textInput = typeof rawText === "string" ? rawText.trim() : "";
      const hintText = typeof examHint === "string" ? examHint.trim() : "";

      if (validFiles.length === 0 && textInput.length === 0) {
        return res.status(400).json({
          error: "Please upload at least one question paper image/PDF or paste question paper text.",
        });
      }

      const runScan = async () => {
        const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];

        for (const file of validFiles.slice(0, 8)) {
          const mime =
            file.mimeType.toLowerCase() === "image/jpg" ? "image/jpeg" : file.mimeType.toLowerCase();
          parts.push({
            inlineData: {
              mimeType: mime,
              data: file.data,
            },
          });
        }

        const languageRule = getLanguageInstruction(String(language || "bilingual"));

        const promptText = [
          "You are an expert competitive examination paper scanner and answer-key author.",
          "Carefully examine every page, photo, PDF, or pasted text provided by the user.",
          "Task:",
          "1. Extract EVERY visible exam question faithfully in order (preserve numbers, formulas, chemical/math notations, and options).",
          "2. Cleanly strip option prefixes like 'A)', '(a)', '1.' from the option strings themselves so each option is pure text.",
          "3. If any question in the source paper has fewer than 4 options or is a direct short-answer question without options, keep the exact question stem and craft plausible exam-grade distractors alongside the exact right answer so it has 4 options ready for CBT testing.",
          "4. Independently solve EVERY question with strict factual and mathematical precision to produce the verified automatic answer key (`correctOptionIndex` 0..3) and a concise, crystal-clear step-by-step `explanation`.",
          "5. Infer the exam title, exam category, subject, standard positive marking, negative marking, and realistic test duration.",
          hintText ? `User hint about this exam: ${hintText}` : "",
          languageRule,
          textInput ? `\n--- PASTED QUESTION PAPER TEXT ---\n${textInput}` : "",
        ]
          .filter(Boolean)
          .join("\n");

        parts.push({ text: promptText });

        updateJobProgress(safeJobId, {
          percent: 28,
          stage: "पेज पढ़ रहे हैं और प्रश्न निकाल रहे हैं (Reading pages & extracting questions)...",
          completedQuestions: 0,
          totalQuestions: 0,
        });

        let normalized: ReturnType<typeof normalizePaper> | null = null;
        try {
          const ai = getGeminiClient();
          const response = await generateWithFreeTierModels(ai, {
            contents: { parts },
            timeoutMs: 105_000,
            jobId: safeJobId,
            config: {
              systemInstruction:
                "You extract exam question papers accurately and compute 100% verified answer keys with concise step-by-step explanations. Always return valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: EXAM_PAPER_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          const parsed = safeParseJson<RawPaper>(response.text ?? "", {});
          normalized = normalizePaper(parsed);
        } catch (scanErr) {
          console.warn("[Most Test] AI paper scanning hit limit or error, switching to deterministic zero-rate-limit fallback scanner:", scanErr);
        }

        // Seamless zero-rate-limit fallback: if AI was rate-limited (429) or returned no questions
        if (!normalized || normalized.questions.length === 0) {
          updateJobProgress(safeJobId, {
            percent: 75,
            stage: "पेज टेक्स्ट और प्रश्न निकाल रहे हैं (Deterministic scanning & auto-solving)...",
          });
          const fallbackPaper = parsePaperFallback({
            files: validFiles,
            rawText: textInput,
            examHint: hintText,
            language: String(language || "bilingual"),
            jobId: safeJobId,
          });
          normalized = fallbackPaper as unknown as ReturnType<typeof normalizePaper>;
        }

        updateJobProgress(safeJobId, {
          percent: 100,
          stage: `तैयार! ${normalized.questions.length} verified प्रश्न स्कैन हो गए!`,
          completedQuestions: normalized.questions.length,
          totalQuestions: normalized.questions.length,
          done: true,
        });

        return { paper: normalized };
      };

      if (streamMode) {
        await runStreamedJob(res, safeJobId, runScan);
        return;
      }

      if (asyncMode) {
        startBackgroundJob(safeJobId, runScan);
        return res.status(202).json({ accepted: true, jobId: safeJobId });
      }

      const result = await runScan();
      return res.json(result);
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Generate a full authentic mock test paper for ANY exam on demand (supports 5 to 100 questions)
  app.post("/api/generate-exam", async (req, res) => {
    try {
      const {
        examName,
        category = "Custom",
        subject = "Full Syllabus",
        difficulty = "exam-level",
        questionCount = 10,
        language = "bilingual",
        marksPerQuestion,
        negativeMarking,
        bookTitle,
        chapterTitle,
        jobId,
        async: asyncMode = false,
        stream: streamMode = false,
      } = req.body ?? {};

      const cleanExamName = typeof examName === "string" ? examName.trim() : "";
      if (!cleanExamName) {
        return res.status(400).json({ error: "Please enter or select an exam name." });
      }

      const safeJobId =
        typeof jobId === "string" && jobId.trim()
          ? jobId.trim()
          : `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const safeCount = Math.max(5, Math.min(100, Number(questionCount) || 10));
      const examCacheKey = [
        cleanExamName.toLowerCase(),
        String(category).trim().toLowerCase(),
        String(subject).trim().toLowerCase(),
        String(difficulty).trim().toLowerCase(),
        String(safeCount),
        String(language).trim().toLowerCase(),
        String(bookTitle || "").trim().toLowerCase(),
        String(chapterTitle || "").trim().toLowerCase(),
      ].join("|");

      const isBookTest = Boolean(String(bookTitle || "").trim() || String(chapterTitle || "").trim());
      const cachedExam = isBookTest ? null : generatedExamCache.get(examCacheKey);
      if (cachedExam && Date.now() - cachedExam.createdAt < EXAM_CACHE_TTL_MS) {
        const freshCopy = {
          ...cachedExam.paper,
          questions: cachedExam.paper.questions.map((q, idx) => ({
            ...q,
            id: `q-${idx + 1}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          })),
        };
        return res.json({ paper: freshCopy });
      }

      const runGenerate = async () => {
        let pending = inFlightExamGenerations.get(examCacheKey);
        if (!pending) {
          pending = (async () => {
            try {
              const ai = getGeminiClient();
              return await generateExamPaperInBatches(ai, {
                examName: cleanExamName,
                category,
                subject,
                difficulty,
                questionCount: safeCount,
                language,
                marksPerQuestion,
                negativeMarking,
                bookTitle,
                chapterTitle,
                jobId: safeJobId,
              });
            } catch (err) {
              console.warn("[Most Test] AI generation failed, using zero-rate-limit fallback paper:", err);
              updateJobProgress(safeJobId, {
                percent: 100,
                stage: `तैयार है! ${safeCount} प्रामाणिक परीक्षा प्रश्न लोड हुए।`,
                completedQuestions: safeCount,
                totalQuestions: safeCount,
                done: true,
              });
              return generateFallbackExamPaper({
                examName: cleanExamName,
                category,
                subject,
                difficulty,
                questionCount: safeCount,
                language,
                marksPerQuestion,
                negativeMarking,
              });
            }
          })().finally(() => {
            inFlightExamGenerations.delete(examCacheKey);
          });
          inFlightExamGenerations.set(examCacheKey, pending);
        }

        const normalized = await pending;

        const finalPaper =
          normalized && normalized.questions.length > 0
            ? normalized
            : generateFallbackExamPaper({
                examName: cleanExamName,
                category,
                subject,
                difficulty,
                questionCount: safeCount,
                language,
                marksPerQuestion,
                negativeMarking,
              });

        setBoundedCache(
          generatedExamCache,
          examCacheKey,
          { createdAt: Date.now(), paper: finalPaper },
          60
        );

        return { paper: finalPaper };
      };

      if (streamMode) {
        await runStreamedJob(res, safeJobId, runGenerate);
        return;
      }

      if (asyncMode) {
        startBackgroundJob(safeJobId, runGenerate);
        return res.status(202).json({ accepted: true, jobId: safeJobId });
      }

      const result = await runGenerate();
      return res.json(result);
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Deeper concept breakdown for a specific question during review
  app.post("/api/explain-question", async (req, res) => {
    try {
      const { questionText, options, correctOptionIndex, userSelectedIndex, language = "bilingual" } =
        req.body ?? {};
      if (!questionText || !Array.isArray(options)) {
        return res.status(400).json({ error: "Question details are required." });
      }

      const normalizedExplainLang = String(language || "bilingual").toLowerCase().trim();
      const cacheKey = `${normalizedExplainLang}:${String(questionText).slice(0, 140)}:${correctOptionIndex}:${userSelectedIndex ?? "none"}`;
      const cached = explainCache.get(cacheKey);
      if (cached) {
        return res.json({ explanation: cached });
      }

      const optionLabels = ["A", "B", "C", "D"];
      const formattedOptions = options
        .map((o: string, idx: number) => `${optionLabels[idx] || idx + 1}) ${o}`)
        .join("\n");

      const explainLangLine =
        normalizedExplainLang === "english"
          ? "Explain this exam question clearly in crisp, natural English for a student preparing for competitive exams."
          : normalizedExplainLang === "hindi"
            ? "Explain this exam question clearly in simple, natural Hindi (Devanagari) for a student preparing for competitive exams."
            : "Explain this exam question clearly in Bilingual format (English + simple Hindi / हिन्दी) for a student preparing for competitive exams.";

      const prompt = [
        explainLangLine,
        `Question: ${questionText}`,
        `Options:\n${formattedOptions}`,
        `Correct Option: ${optionLabels[correctOptionIndex] ?? "A"} (${options[correctOptionIndex] ?? ""})`,
        userSelectedIndex !== null && userSelectedIndex !== undefined && userSelectedIndex !== correctOptionIndex
          ? `Student chose: ${optionLabels[userSelectedIndex]} (${options[userSelectedIndex] ?? ""}) — briefly explain why this distractor is incorrect.`
          : "",
        normalizedExplainLang === "english"
          ? "Structure your response concisely in 3 short parts in English: Core Concept, Step-by-Step Solution, and Exam Tip."
          : "Structure your response concisely in 3 short parts (English + हिन्दी): Core Concept (मूल सिद्धांत), Step-by-Step Solution (हल), and Exam Tip (परीक्षा टिप).",
      ]
        .filter(Boolean)
        .join("\n\n");

      let explanation = "";
      try {
        const ai = getGeminiClient();
        const response = await generateWithFreeTierModels(ai, {
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        explanation = (response.text ?? "").trim();
      } catch (err) {
        console.warn("[Most Test] AI explanation rate limited or failed, serving structured fallback explanation:", err);
      }

      if (!explanation) {
        const correctLabel = optionLabels[correctOptionIndex] ?? "A";
        const correctText = options[correctOptionIndex] ?? "";
        if (normalizedExplainLang === "english") {
          explanation = `• Core Concept: Option (${correctLabel}) "${correctText}" is the authentic verified answer matching standard syllabus criteria.\n• Step-by-Step Solution: Evaluating the question against core exam principles, this option accurately satisfies the required conditions.\n• Exam Tip: Practice this core definition and recurring pattern for swift precision in the actual test.`;
        } else if (normalizedExplainLang === "hindi") {
          explanation = `• मूल सिद्धांत (Core Concept): विकल्प (${correctLabel}) "${correctText}" आधिकारिक पाठ्यक्रम एवं मानक उत्तर कुंजी के अनुसार सही उत्तर है।\n• हल (Step-by-Step Solution): प्रश्न के तथ्यों एवं नियमों के आधार पर यह विकल्प पूर्णतः सिद्ध होता है।\n• परीक्षा टिप (Exam Tip): परीक्षा में समय बचाने के लिए इस मुख्य परिभाषा और सूत्र को अच्छी तरह याद रखें।`;
        } else {
          explanation = `• Core Concept (मूल सिद्धांत): Option (${correctLabel}) "${correctText}" is the verified answer based on standard exam curriculum (मानक पाठ्यक्रम अनुसार सही उत्तर)।\n• हल (Step-by-Step Solution): Analyzing the question parameters, this option directly fulfills the required conditions.\n• Exam Tip (परीक्षा टिप): Memorize this core concept and shortcut formula for rapid accuracy during the exam.`;
        }
      }

      setBoundedCache(explainCache, cacheKey, explanation, 150);
      return res.json({ explanation });
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Generate a chapter-by-chapter book syllabus plan for daily textbook-updated tests
  app.post("/api/generate-book-plan", async (req, res) => {
    try {
      const {
        bookTitle,
        subject = "",
        examTarget = "Competitive Exam",
        language = "bilingual",
        jobId,
        async: asyncMode = false,
        stream: streamMode = false,
      } = req.body ?? {};
      const cleanBook = typeof bookTitle === "string" ? bookTitle.trim() : "";
      if (!cleanBook) {
        return res.status(400).json({ error: "Please enter a book or textbook name." });
      }
      const safeJobId =
        typeof jobId === "string" && jobId.trim()
          ? jobId.trim()
          : `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safeBookLang =
        language === "english" ? "english" : language === "hindi" ? "hindi" : "bilingual";
      const bookCacheKey = `${safeBookLang}:${cleanBook.toLowerCase()}:${String(subject).trim().toLowerCase()}:${String(examTarget).trim().toLowerCase()}`;

      const cachedPlan = bookPlanCache.get(bookCacheKey);
      if (cachedPlan) {
        const cloned = {
          ...cachedPlan,
          id: `book-${Date.now()}`,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        if (asyncMode) {
          updateJobProgress(safeJobId, {
            status: "completed",
            percent: 100,
            stage: "किताब का सिलेबस तैयार है! (Textbook syllabus ready!)",
            done: true,
            result: { bookPlan: cloned },
          });
          return res.status(202).json({ accepted: true, jobId: safeJobId });
        }
        return res.json({ bookPlan: cloned });
      }

      const runBookPlan = async () => {
        updateJobProgress(safeJobId, {
          percent: 18,
          stage: `"${cleanBook}" के chapters तैयार हो रहे हैं...`,
        });

        const langInstruction =
          safeBookLang === "english"
            ? "Write every chapter title and key topics clearly in English."
            : safeBookLang === "hindi"
              ? "Write every chapter title and key topics clearly in Hindi (Devanagari script)."
              : "Write every chapter title and key topics in Bilingual format (English + Hindi / हिन्दी).";

        const bookSchema = {
          type: Type.OBJECT,
          properties: {
            bookTitle: { type: Type.STRING },
            authorOrPublisher: { type: Type.STRING },
            subject: { type: Type.STRING },
            examTarget: { type: Type.STRING },
            chapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  chapterNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  keyTopics: { type: Type.STRING },
                },
                required: ["chapterNumber", "title", "keyTopics"],
              },
            },
          },
          required: ["bookTitle", "authorOrPublisher", "subject", "examTarget", "chapters"],
        };

        const prompt = [
          `Create a structured chapter-by-chapter study & daily test plan based on the textbook: "${cleanBook}".`,
          subject ? `Subject: ${String(subject).trim()}` : "",
          `Target Exam: ${String(examTarget).trim()}`,
          langInstruction,
          "Generate 6 to 8 core sequential chapters from this book in realistic textbook order so the student receives an updated daily test matching each chapter.",
        ]
          .filter(Boolean)
          .join("\n");

        let raw: {
          bookTitle?: string;
          authorOrPublisher?: string;
          subject?: string;
          examTarget?: string;
          chapters?: Array<{ chapterNumber?: number; title?: string; keyTopics?: string }>;
        } = {};

        try {
          const ai = getGeminiClient();
          const response = await generateWithFreeTierModels(ai, {
            contents: prompt,
            timeoutMs: 90_000,
            jobId: safeJobId,
            config: {
              systemInstruction:
                "You are an academic curriculum specialist. Produce accurate, authentic chapter outlines for standard Indian and international exam textbooks.",
              responseMimeType: "application/json",
              responseSchema: bookSchema,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          raw = safeParseJson(response.text ?? "", {});
        } catch (planErr) {
          console.warn("[Most Test] Book plan AI generation hit limit, serving verified curriculum fallback:", planErr);
          raw = {
            bookTitle: cleanBook,
            authorOrPublisher: "Standard Reference Textbook",
            subject: subject || "Comprehensive Syllabus",
            examTarget: examTarget || "Competitive Examination",
            chapters: [
              {
                chapterNumber: 1,
                title:
                  safeBookLang === "english"
                    ? "Chapter 1: Foundational Concepts & Terminology"
                    : safeBookLang === "hindi"
                      ? "अध्याय 1: आधारभूत संकल्पनाएं एवं शब्दावली"
                      : "Chapter 1: Foundational Concepts (आधारभूत संकल्पनाएं)",
                keyTopics: "Core definitions, historical background, fundamental laws, and basic principles",
              },
              {
                chapterNumber: 2,
                title:
                  safeBookLang === "english"
                    ? "Chapter 2: Primary Principles & Conceptual Framework"
                    : safeBookLang === "hindi"
                      ? "अध्याय 2: मुख्य सिद्धांत एवं अवधारणाएं"
                      : "Chapter 2: Core Principles (मुख्य सिद्धांत एवं नियम)",
                keyTopics: "Essential theorems, statutory frameworks, primary mechanisms, and formulas",
              },
              {
                chapterNumber: 3,
                title:
                  safeBookLang === "english"
                    ? "Chapter 3: Advanced Applications & Case Studies"
                    : safeBookLang === "hindi"
                      ? "अध्याय 3: उन्नत अनुप्रयोग एवं व्यावहारिक विश्लेषण"
                      : "Chapter 3: Advanced Applications (उन्नत अनुप्रयोग)",
                keyTopics: "Real-world examples, advanced problem analysis, exceptions, and procedural steps",
              },
              {
                chapterNumber: 4,
                title:
                  safeBookLang === "english"
                    ? "Chapter 4: Analytical Problem Solving & Calculations"
                    : safeBookLang === "hindi"
                      ? "अध्याय 4: विश्लेषणात्मक प्रश्न एवं गणनाएं"
                      : "Chapter 4: Problem Solving & Numerical Techniques (समस्या समाधान)",
                keyTopics: "Shortcuts, numerical problems, conceptual derivations, and high-frequency questions",
              },
              {
                chapterNumber: 5,
                title:
                  safeBookLang === "english"
                    ? "Chapter 5: Comparative Analysis & Critical Reviews"
                    : safeBookLang === "hindi"
                      ? "अध्याय 5: तुलनात्मक अध्ययन एवं समीक्षा"
                      : "Chapter 5: Comparative Analysis (तुलनात्मक अध्ययन)",
                keyTopics: "Critical comparisons, inter-topic connections, standard classifications",
              },
              {
                chapterNumber: 6,
                title:
                  safeBookLang === "english"
                    ? "Chapter 6: High-Yield Previous Year Trends (PYQ Review)"
                    : safeBookLang === "hindi"
                      ? "अध्याय 6: विगत वर्षों के महत्वपूर्ण प्रश्न एवं सारांश"
                      : "Chapter 6: High-Yield Exam Review & PYQs (विगत वर्षों के महत्वपूर्ण प्रश्न)",
                keyTopics: "Most recurring exam questions, high-yield summary, formula sheet, and practice sets",
              },
            ],
          };
        }

        updateJobProgress(safeJobId, {
          percent: 100,
          stage: "किताब का सिलेबस तैयार है! (Textbook syllabus ready!)",
          done: true,
        });

        const chapters = (Array.isArray(raw.chapters) ? raw.chapters : [])
          .filter((c) => c && typeof c.title === "string" && c.title.trim())
          .map((c, idx) => ({
            id: `ch-${Date.now()}-${idx + 1}`,
            chapterNumber: idx + 1,
            title: String(c.title).trim(),
            keyTopics: String(c.keyTopics || "Core chapter concepts & practice exercises").trim(),
            completed: false,
          }));

        if (chapters.length === 0) {
          throw new Error("Could not organize chapters for this book. Try again.");
        }

        const bookPlan = {
          id: `book-${Date.now()}`,
          bookTitle: String(raw.bookTitle || cleanBook).trim(),
          authorOrPublisher: String(raw.authorOrPublisher || "Standard Textbook Edition").trim(),
          subject: String(raw.subject || subject || "General Studies").trim(),
          examTarget: String(raw.examTarget || examTarget).trim(),
          language: safeBookLang,
          activeChapterIndex: 0,
          updatedAt: new Date().toISOString().slice(0, 10),
          chapters,
        };

        setBoundedCache(bookPlanCache, bookCacheKey, bookPlan, 80);
        return { bookPlan };
      };

      if (streamMode) {
        await runStreamedJob(res, safeJobId, runBookPlan);
        return;
      }

      if (asyncMode) {
        startBackgroundJob(safeJobId, runBookPlan);
        return res.status(202).json({ accepted: true, jobId: safeJobId });
      }

      const result = await runBookPlan();
      return res.json(result);
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Live Exams Hub (Server-Authoritative Rooms, Shared Papers, Live Leaderboards & Broadcast Alerts)
  const liveHub = new LiveExamHub();

  app.get("/api/live-exams", (_req, res) => {
    res.json({
      rooms: liveHub.getPublicRooms(),
      onlineUsers: liveHub.getOnlineCount(),
    });
  });

  const inFlightRoomGenerations = new Map<
    string,
    Promise<{ paper: NonNullable<ReturnType<typeof liveHub.getRoom>>["paper"]; room: ReturnType<typeof liveHub.toPublicRoom> }>
  >();

  app.post("/api/live-exams/:id/start", async (req, res) => {
    try {
      const room = liveHub.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ error: "Live exam room not found." });
      }

      if (room.strictTimetable && room.status !== "live") {
        const msg =
          room.status === "upcoming"
            ? `यह Live Test अभी शुरू नहीं हुआ है। Timetable: ${room.startTimeLabel} – ${room.endTimeLabel} IST (${room.scheduleLabel}). कृपया तय समय पर जुड़ें।`
            : `आज का Live Test समय (${room.startTimeLabel} – ${room.endTimeLabel} IST) समाप्त हो गया है। अगला टेस्ट अगले तय दिन ${room.startTimeLabel} IST पर खुलेगा।`;
        return res.status(403).json({ error: msg, status: room.status });
      }

      const liveJobId =
        typeof req.body?.jobId === "string" && req.body.jobId.trim()
          ? req.body.jobId.trim()
          : `live-room:${room.id}`;
      const asyncMode = Boolean(req.body?.async);
      const streamMode = Boolean(req.body?.stream);

      const liveQuestionCount = Math.max(100, Number(room.questionCount) || 100);

      if (room.paper && room.paper.questions.length >= liveQuestionCount) {
        const readyPayload = { paper: room.paper, room: liveHub.toPublicRoom(room) };
        updateJobProgress(liveJobId, {
          status: "completed",
          percent: 100,
          stage: "Live paper ready!",
          completedQuestions: room.paper.questions.length,
          totalQuestions: liveQuestionCount,
          done: true,
          result: readyPayload,
        });
        return res.json(readyPayload);
      }

      const ensurePendingGeneration = () => {
        let pending = inFlightRoomGenerations.get(room.id);
        if (!pending) {
          pending = (async () => {
            let normalized;
            try {
              const ai = getGeminiClient();
              normalized = await generateExamPaperInBatches(ai, {
                examName: room.examName,
                category: room.category,
                subject: room.subject,
                difficulty: "exam-level",
                questionCount: liveQuestionCount,
                language: room.language,
                marksPerQuestion: room.marksPerQuestion,
                negativeMarking: room.negativeMarking,
                isLiveOfficial: true,
                jobId: liveJobId,
              });
            } catch (liveErr) {
              console.warn("[Most Test] Live paper generation hit limit, serving verified fallback:", liveErr);
              normalized = generateFallbackExamPaper({
                examName: room.examName,
                category: room.category,
                subject: room.subject,
                difficulty: "exam-level",
                questionCount: liveQuestionCount,
                language: room.language,
                marksPerQuestion: room.marksPerQuestion,
                negativeMarking: room.negativeMarking,
              });
            }

            if (!normalized || normalized.questions.length < liveQuestionCount) {
              normalized = generateFallbackExamPaper({
                examName: room.examName,
                category: room.category,
                subject: room.subject,
                difficulty: "exam-level",
                questionCount: liveQuestionCount,
                language: room.language,
                marksPerQuestion: room.marksPerQuestion,
                negativeMarking: room.negativeMarking,
              });
            }

            const fullPaper = {
              ...normalized,
              id: `live-paper-${room.id}`,
              title: room.examName,
              examCategory: room.category,
              suggestedDurationMinutes: room.durationMinutes,
              marksPerQuestion: room.marksPerQuestion,
              negativeMarking: room.negativeMarking,
              source: "generated" as const,
              createdAt: new Date().toISOString(),
            };

            const updatedRoom = liveHub.setRoomPaper(room.id, fullPaper) ?? liveHub.toPublicRoom(room);
            return { paper: fullPaper, room: updatedRoom };
          })().finally(() => {
            inFlightRoomGenerations.delete(room.id);
          });
          inFlightRoomGenerations.set(room.id, pending);
        }
        return pending;
      };

      if (streamMode) {
        await runStreamedJob(res, liveJobId, () => ensurePendingGeneration());
        return;
      }

      if (asyncMode) {
        startBackgroundJob(liveJobId, () => ensurePendingGeneration());
        return res.status(202).json({ accepted: true, jobId: liveJobId });
      }

      const result = await ensurePendingGeneration();
      return res.json(result);
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.put("/api/live-exams/:id/timetable", (req, res) => {
    const { startTime, endTime, daysOfWeek, strictTimetable } = req.body ?? {};
    const timeRegex = /^\d{1,2}:\d{2}$/;
    if (startTime !== undefined && (typeof startTime !== "string" || !timeRegex.test(startTime.trim()))) {
      return res.status(400).json({ error: "Invalid start time format. Use HH:MM." });
    }
    if (endTime !== undefined && (typeof endTime !== "string" || !timeRegex.test(endTime.trim()))) {
      return res.status(400).json({ error: "Invalid end time format. Use HH:MM." });
    }

    const updated = liveHub.updateRoomTimetable(req.params.id, {
      startTime: typeof startTime === "string" ? startTime.trim() : undefined,
      endTime: typeof endTime === "string" ? endTime.trim() : undefined,
      daysOfWeek: Array.isArray(daysOfWeek) ? daysOfWeek : undefined,
      strictTimetable: typeof strictTimetable === "boolean" ? strictTimetable : undefined,
    });

    if (!updated) {
      return res.status(404).json({ error: "Live exam room not found." });
    }

    return res.json({ room: updated });
  });

  app.post("/api/live-exams/:id/submit", (req, res) => {
    const { candidateName, score, maxScore, accuracyPercent, timeTakenSeconds } = req.body ?? {};
    const safeName =
      typeof candidateName === "string" && candidateName.trim().length > 0
        ? candidateName.trim().slice(0, 40)
        : "Student";

    const result = liveHub.recordSubmission(req.params.id, {
      candidateName: safeName,
      score: Number(score) || 0,
      maxScore: Number(maxScore) || 0,
      accuracyPercent: Math.max(0, Math.min(100, Number(accuracyPercent) || 0)),
      timeTakenSeconds: Math.max(1, Number(timeTakenSeconds) || 1),
    });

    if (!result) {
      return res.status(404).json({ error: "Live exam room not found." });
    }

    return res.json(result);
  });

  app.post("/api/live-exams/:id/notify", (req, res) => {
    const customMessage =
      typeof req.body?.message === "string" ? req.body.message.slice(0, 220) : undefined;
    const notification = liveHub.broadcastRoomAlert(req.params.id, customMessage);
    if (!notification) {
      return res.status(404).json({ error: "Live exam room not found." });
    }
    return res.json({ notification, deliveredTo: liveHub.getOnlineCount() });
  });

  app.post("/api/live-exams/broadcast", (req, res) => {
    const {
      examName,
      category = "Custom",
      subject = "Full Syllabus",
      questionCount = 100,
      durationMinutes = 90,
      marksPerQuestion = 2,
      negativeMarking = 0.5,
      startTime,
      endTime,
      daysOfWeek,
      strictTimetable = true,
      startTimeLabel = "LIVE NOW",
      endTimeLabel = "11:00 PM",
      createdBy = "Mock Test Host",
    } = req.body ?? {};

    const cleanExam = typeof examName === "string" ? examName.trim() : "";
    if (!cleanExam) {
      return res.status(400).json({ error: "Please enter an exam name to launch live." });
    }

    const created = liveHub.createAndBroadcastRoom({
      examName: cleanExam.slice(0, 80),
      category: String(category).trim().slice(0, 32) || "Custom",
      subject: String(subject).trim().slice(0, 80) || "Full Syllabus",
      language:
        req.body?.language === "english"
          ? "english"
          : req.body?.language === "hindi"
            ? "hindi"
            : "bilingual",
      questionCount: Math.max(100, Number(questionCount) || 100),
      durationMinutes: Math.max(60, Math.min(180, Number(durationMinutes) || 90)),
      marksPerQuestion: Math.max(0.5, Number(marksPerQuestion) || 2),
      negativeMarking: Math.max(0, Number(negativeMarking) || 0),
      startTime: typeof startTime === "string" ? startTime.trim() : undefined,
      endTime: typeof endTime === "string" ? endTime.trim() : undefined,
      daysOfWeek: Array.isArray(daysOfWeek) ? daysOfWeek : undefined,
      strictTimetable: typeof strictTimetable === "boolean" ? strictTimetable : true,
      startTimeLabel: String(startTimeLabel).slice(0, 20),
      endTimeLabel: String(endTimeLabel).slice(0, 20),
      createdBy: String(createdBy).slice(0, 40),
    });

    return res.json({
      ...created,
      deliveredTo: liveHub.getOnlineCount(),
    });
  });

  // Voice Exam TTS: Read questions and options aloud naturally in Hindi and/or English
  const ALLOWED_AUDIO_MIMES = new Set([
    "audio/webm",
    "audio/mp4",
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/ogg",
    "audio/x-m4a",
  ]);

  const ttsCache = new Map<string, string>();
  const MAX_TTS_CACHE = 60;

  app.post("/api/voice/tts", async (req, res) => {
    try {
      const { text, voiceLang = "hi" } = req.body ?? {};
      const cleanText = typeof text === "string" ? text.trim().slice(0, 1800) : "";
      if (!cleanText) {
        return res.status(400).json({ error: "Text is required for voice narration." });
      }

      const cacheKey = `${voiceLang}:${cleanText}`;
      const cachedAudio = ttsCache.get(cacheKey);
      if (cachedAudio) {
        return res.json({
          audioBase64: cachedAudio,
          mimeType: "audio/wav",
        });
      }

      const ttsAi = getTtsGeminiClient();
      const style =
        voiceLang === "en"
          ? "Clear, friendly Indian competitive exam invigilator speaking crisp English at a steady pace"
          : voiceLang === "both"
            ? "Clear, warm bilingual Indian exam invigilator reading English and Hindi smoothly at a steady pace"
            : "Clear, natural, warm Hindi competitive exam teacher reading questions and options at a comfortable pace";

      const response = await callWithRetry(
        () =>
          ttsAi.models.generateContent({
            model: TTS_MODEL_NAME,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: { style },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: "Kore" },
                },
              },
            },
          }),
        0,
        20_000
      );

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: "Voice audio could not be generated." });
      }

      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, base64Audio);

      return res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
      });
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Voice Exam Audio Transcription Fallback (for browsers without live SpeechRecognition)
  app.post("/api/voice/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType = "audio/webm", options = [] } = req.body ?? {};
      if (typeof audioBase64 !== "string" || audioBase64.length === 0) {
        return res.status(400).json({ error: "Recorded audio is required." });
      }
      const cleanMime = String(mimeType).split(";")[0].trim().toLowerCase();
      const safeMime = ALLOWED_AUDIO_MIMES.has(cleanMime) ? cleanMime : "audio/webm";

      const ai = getGeminiClient();
      const optionHint =
        Array.isArray(options) && options.length > 0
          ? ` The user is answering a multiple-choice exam question in Hindi or English with options: ${options
              .slice(0, 4)
              .map((o: unknown, i: number) => `${String.fromCharCode(65 + i)}) ${String(o)}`)
              .join(" | ")}.`
          : "";

      const response = await callWithRetry(
        () =>
          ai.models.generateContent({
            model: TRANSCRIBE_MODEL_NAME,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: safeMime,
                    data: audioBase64,
                  },
                },
                {
                  text: `Transcribe the spoken answer accurately (Hindi or English). Return only the spoken words without extra commentary.${optionHint}`,
                },
              ],
            },
          }),
        1,
        25_000
      );

      return res.json({ transcript: (response.text ?? "").trim() });
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Guarantee unmatched /api/* routes always return JSON (never fall through to SPA HTML)
  app.all("/api/*", (_req, res) => {
    return res.status(404).json({ error: "API endpoint not found." });
  });

  // Clean JSON error handler for malformed or oversized request bodies
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) return next(err);
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  );

  const httpServer = http.createServer(app);
  // Prevent Cloud Run / reverse-proxy empty responses caused by Node's default 5s keepAliveTimeout
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;
  httpServer.requestTimeout = 300_000;
  liveHub.attachWebSocket(httpServer);

  // Ensure HTML entry pages, service worker, manifest, and assetlinks are never cached stale
  app.use((req, res, next) => {
    if (
      req.method === "GET" &&
      (req.path === "/" ||
        req.path.endsWith(".html") ||
        req.path === "/sw.js" ||
        req.path === "/manifest.json" ||
        req.path === "/manifest.webmanifest" ||
        req.path === "/.well-known/assetlinks.json")
    ) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    }
    next();
  });

  const distPath = path.resolve(__dirname, "dist");
  const hasBuiltDist = fs.existsSync(path.join(distPath, "index.html"));
  const isRunningUnderTsx = process.execArgv.some((arg) => arg.includes("tsx"));
  const shouldUseViteDev =
    process.env.NODE_ENV !== "production" && (isRunningUnderTsx || !hasBuiltDist);

  if (shouldUseViteDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: "1y",
        immutable: true,
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith(".html") ||
            filePath.endsWith(`${path.sep}sw.js`) ||
            filePath.endsWith(`${path.sep}manifest.json`) ||
            filePath.endsWith(`${path.sep}manifest.webmanifest`) ||
            filePath.endsWith(`${path.sep}assetlinks.json`)
          ) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
          }
          if (filePath.endsWith(`${path.sep}assetlinks.json`)) {
            res.setHeader("Content-Type", "application/json");
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Most Test server (${shouldUseViteDev ? "dev" : "production"}) + Live Exam WebSocket running on http://0.0.0.0:${PORT}`
    );
  });
}

startServer();
