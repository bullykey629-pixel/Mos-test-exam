import { getApiBaseUrl, isLocalWrapperOrigin, resolveApiUrl } from "./env";

function isAuthInterstitialHtml(raw: string, finalUrl = ""): boolean {
  const lower = raw.toLowerCase();
  const urlLower = finalUrl.toLowerCase();
  return (
    urlLower.includes("__cookie_check") ||
    urlLower.includes("accounts.google.com") ||
    lower.includes("aistudio_auth") ||
    lower.includes("verifycansetcookies") ||
    lower.includes("action required to load your app") ||
    lower.includes("grantstorageaccess") ||
    lower.includes("<title>cookie check</title>") ||
    lower.includes("_aistudio-iframe")
  );
}

function isHtmlPayload(raw: string, contentType: string): boolean {
  if (contentType.toLowerCase().includes("text/html")) return true;
  const trimmed = raw.trimStart().toLowerCase();
  return trimmed.startsWith("<!doctype") || trimmed.startsWith("<html");
}

async function clearStaleServiceWorkers(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
    if ("caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
    }
  } catch {
    // Ignore browser restriction errors
  }
}

let inFlightSessionRefresh: Promise<boolean> | null = null;

/**
 * Silently refreshes the reverse-proxy session cookie using a hidden same-origin iframe
 * so users never get interrupted or forced to reload the page on mobile/desktop Chrome.
 */
export function silentRefreshProxySession(): Promise<boolean> {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    !document.body ||
    Boolean(getApiBaseUrl()) ||
    isLocalWrapperOrigin()
  ) {
    return Promise.resolve(false);
  }
  if (inFlightSessionRefresh) {
    return inFlightSessionRefresh;
  }

  inFlightSessionRefresh = new Promise<boolean>((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;

    let finished = false;
    let loadCount = 0;

    const cleanup = (ok: boolean) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeoutId);
      try {
        iframe.remove();
      } catch {
        // Ignore removal error
      }
      inFlightSessionRefresh = null;
      resolve(ok);
    };

    const timeoutId = window.setTimeout(() => cleanup(true), 3500);

    iframe.onload = () => {
      loadCount += 1;
      // If redirected to /__cookie_check.html first, allow a brief moment for the redirect back to complete
      if (loadCount >= 2) {
        cleanup(true);
      } else {
        window.setTimeout(() => cleanup(true), 1200);
      }
    };

    iframe.onerror = () => cleanup(false);

    try {
      iframe.src = `/api/health?_session=${Date.now()}`;
      document.body.appendChild(iframe);
    } catch {
      cleanup(false);
    }
  });

  return inFlightSessionRefresh;
}

async function probeApiHealth(signal?: AbortSignal): Promise<"ok" | "auth-required" | "unreachable"> {
  try {
    const res = await fetch(resolveApiUrl(`/api/health?_t=${Date.now()}`), {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal,
    });
    const contentType = res.headers.get("content-type") ?? "";
    const text = await res.text();
    if (res.ok && !isHtmlPayload(text, contentType)) {
      return "ok";
    }
    if (
      (res.redirected && !res.url.includes("/api/")) ||
      isAuthInterstitialHtml(text, res.url)
    ) {
      return "auth-required";
    }
    return "unreachable";
  } catch {
    return "unreachable";
  }
}

/**
 * Keeps the server connection & session cookie warm in the background while the app is open,
 * and silently re-syncs whenever the user returns to the tab or regains network connectivity.
 */
export function startSessionKeepAlive(): () => void {
  if (typeof window === "undefined") return () => {};

  const ping = async () => {
    if (document.visibilityState === "hidden") return;
    const status = await probeApiHealth();
    if (status === "auth-required") {
      await silentRefreshProxySession();
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      void ping();
    }
  };

  const onOnline = () => {
    void ping();
  };

  const intervalId = window.setInterval(() => {
    void ping();
  }, 75_000);

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", onOnline);
  void ping();

  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", onOnline);
  };
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const id = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(id);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export interface ServerProgressSnapshot {
  percent: number;
  stage: string;
  completedQuestions: number;
  totalQuestions: number;
  done: boolean;
}

export function createJobId(prefix = "job"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function startServerProgressPoller(
  jobId: string,
  onProgress: (snapshot: ServerProgressSnapshot) => void
): () => void {
  let stopped = false;
  let smoothPercent = 4;
  let latestServer: ServerProgressSnapshot = {
    percent: 4,
    stage: "सर्वर से जुड़ रहे हैं (Connecting to Mock Test server)...",
    completedQuestions: 0,
    totalQuestions: 0,
    done: false,
  };

  onProgress(latestServer);

  const pollServer = async () => {
    if (stopped) return;
    try {
      const res = await fetch(resolveApiUrl(`/api/progress/${encodeURIComponent(jobId)}`), {
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!res.ok || stopped) return;
      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.toLowerCase().includes("text/html")) return;
      const data = (await res.json().catch(() => null)) as ServerProgressSnapshot | null;
      if (!data || typeof data.percent !== "number" || stopped) return;
      latestServer = data;
      smoothPercent = Math.max(smoothPercent, Math.min(99, data.percent));
      onProgress({
        ...latestServer,
        percent: data.done ? 100 : Math.round(smoothPercent),
      });
    } catch {
      // Ignore transient poll errors; main request handles final result
    }
  };

  const tickId = window.setInterval(() => {
    if (stopped) return;
    if (latestServer.done) {
      smoothPercent = 100;
      onProgress({ ...latestServer, percent: 100 });
      return;
    }
    const ceiling = Math.min(96, Math.max(latestServer.percent + 14, 88));
    if (smoothPercent < ceiling) {
      const step = smoothPercent < 30 ? 2 : smoothPercent < 65 ? 1.2 : 0.6;
      smoothPercent = Math.min(ceiling, smoothPercent + step);
      onProgress({
        ...latestServer,
        percent: Math.round(smoothPercent),
      });
    }
  }, 600);

  const pollId = window.setInterval(() => {
    void pollServer();
  }, 1100);

  void pollServer();

  return () => {
    stopped = true;
    window.clearInterval(tickId);
    window.clearInterval(pollId);
  };
}

export async function fetchApiJson<T>(
  url: string,
  init?: RequestInit,
  timeoutMs = 120_000
): Promise<T> {
  const controller = new AbortController();
  const externalSignal = init?.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const mergedHeaders = new Headers(init?.headers);
  if (!mergedHeaders.has("Accept")) {
    mergedHeaders.set("Accept", "application/json");
  }

  const maxAttempts = 3;

  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let response: Response;
      try {
        response = await fetch(resolveApiUrl(url), {
          credentials: "include",
          cache: "no-store",
          ...init,
          headers: mergedHeaders,
          signal: controller.signal,
        });
      } catch (fetchErr) {
        if (fetchErr instanceof TypeError && attempt < maxAttempts) {
          await sleepWithAbort(900 * attempt, controller.signal);
          continue;
        }
        throw fetchErr;
      }

      const contentType = response.headers.get("content-type") ?? "";
      const rawText = await response.text();
      const trimmed = rawText.trim();

      let data: (T & { error?: string }) | null = null;
      if (trimmed && !isHtmlPayload(trimmed, contentType)) {
        try {
          data = JSON.parse(trimmed) as T & { error?: string };
        } catch {
          data = null;
        }
      }

      if (!response.ok) {
        const serverErrorText =
          data && typeof data.error === "string" && data.error.trim().length > 0
            ? data.error.trim()
            : "";
        const isConfigMissing = serverErrorText.includes("GEMINI_API_KEY");

        if (
          !isConfigMissing &&
          (response.status === 502 || response.status === 503 || response.status === 504)
        ) {
          if (attempt < maxAttempts) {
            await sleepWithAbort(1800 * attempt, controller.signal);
            continue;
          }
          throw new Error(
            serverErrorText ||
              "AI service is temporarily busy due to high demand. Please wait a few seconds and try again."
          );
        }
        if (serverErrorText) {
          throw new Error(serverErrorText);
        }
        if (response.status === 413) {
          throw new Error(
            "Uploaded files are too large. Please upload fewer or smaller images/PDF pages."
          );
        }
        if (response.status === 429) {
          throw new Error(
            "API rate limit reached. Please wait a moment and try again, or verify your quota in Settings > Secrets."
          );
        }
        throw new Error(`Request failed (${response.status}). Please try again.`);
      }

      if (data) {
        return data;
      }

      const redirectedAwayFromApi =
        response.redirected && Boolean(response.url) && !response.url.includes("/api/");

      if (redirectedAwayFromApi || isHtmlPayload(trimmed, contentType)) {
        await clearStaleServiceWorkers();

        if (attempt < maxAttempts) {
          await silentRefreshProxySession();
          const health = await probeApiHealth(controller.signal);
          if (health === "ok") {
            await sleepWithAbort(350, controller.signal);
            continue;
          }
          await sleepWithAbort(900 * attempt, controller.signal);
          continue;
        }

        if (redirectedAwayFromApi || isAuthInterstitialHtml(trimmed, response.url)) {
          throw new Error(
            "सेशन रीफ्रेश ज़रूरी है — कृपया पेज को एक बार रीलोड (Reload) करें और फिर से प्रयास करें।"
          );
        }

        throw new Error(
          "सर्वर से कनेक्शन रीफ्रेश हो रहा है — कृपया एक बार पेज रीलोड (Refresh) करके फिर से प्रयास करें।"
        );
      }

      if (attempt < maxAttempts) {
        await sleepWithAbort(900 * attempt, controller.signal);
        continue;
      }

      throw new Error("Server connection dropped before completing. Please try again.");
    }

    throw new Error("Could not complete request. Please try again.");
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      if (timedOut) {
        throw new Error(
          "Request took too long and timed out. Please try again (or select fewer questions/pages)."
        );
      }
      throw new Error("Request was cancelled.");
    }
    if (err instanceof TypeError) {
      throw new Error("Network connection interrupted. Please check your connection and try again.");
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

type StreamJobFrame<T> =
  | {
      type: "progress";
      percent?: number;
      stage?: string;
      completedQuestions?: number;
      totalQuestions?: number;
      done?: boolean;
    }
  | { type: "result"; data: T }
  | { type: "error"; status?: number; error?: string };

/**
 * Runs long-running AI operations (exam generation, PDF/image scanning, book plans, live rooms)
 * over a single keep-alive NDJSON stream so BOTH Preview and Published Cloud Run keep 100% CPU
 * active on a single container with live progress updates and zero proxy idle timeouts.
 */
export async function runServerJob<T extends { error?: string }>(
  url: string,
  payload: Record<string, unknown>,
  onProgress: (snapshot: ServerProgressSnapshot) => void,
  options?: {
    jobId?: string;
    maxWaitMs?: number;
  }
): Promise<T> {
  const jobId = options?.jobId || createJobId("job");
  const maxWaitMs = options?.maxWaitMs ?? 240_000;
  let smoothPercent = 5;
  let latestServer: ServerProgressSnapshot = {
    percent: 5,
    stage: "सर्वर से जुड़ रहे हैं (Connecting to Mock Test server)...",
    completedQuestions: 0,
    totalQuestions: Number(payload.questionCount) || 0,
    done: false,
  };
  let stopped = false;

  onProgress(latestServer);

  const tickId = window.setInterval(() => {
    if (stopped) return;
    if (latestServer.done) {
      smoothPercent = 100;
      onProgress({ ...latestServer, percent: 100 });
      return;
    }
    const ceiling = Math.min(96, Math.max(latestServer.percent + 14, 88));
    if (smoothPercent < ceiling) {
      const step = smoothPercent < 30 ? 2 : smoothPercent < 65 ? 1.2 : 0.6;
      smoothPercent = Math.min(ceiling, smoothPercent + step);
      onProgress({
        ...latestServer,
        percent: Math.round(smoothPercent),
      });
    }
  }, 600);

  const maxAttempts = 3;

  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      let timedOut = false;
      const timer = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, maxWaitMs);

      try {
        const response = await fetch(resolveApiUrl(url), {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/x-ndjson, application/json",
          },
          body: JSON.stringify({ ...payload, jobId, stream: true }),
          signal: controller.signal,
        });

        const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
        const redirectedAwayFromApi =
          response.redirected && Boolean(response.url) && !response.url.includes("/api/");

        // Handle HTML interstitial / stale proxy cookie or reverse proxy error
        if (redirectedAwayFromApi || contentType.includes("text/html")) {
          const rawHtml = await response.text().catch(() => "");
          await clearStaleServiceWorkers();
          if (attempt < maxAttempts) {
            await silentRefreshProxySession();
            await sleepWithAbort(700 * attempt, controller.signal);
            continue;
          }
          if (redirectedAwayFromApi || isAuthInterstitialHtml(rawHtml, response.url)) {
            throw new Error(
              "सेशन रीफ्रेश ज़रूरी है — कृपया पेज को एक बार रीलोड (Reload) करें और फिर से प्रयास करें।"
            );
          }
          throw new Error(
            "सर्वर से कनेक्शन रीफ्रेश हो रहा है — कृपया एक बार पेज रीलोड (Refresh) करके फिर से प्रयास करें।"
          );
        }

        if (!response.ok) {
          const rawErr = (await response.text().catch(() => "")).trim();
          let serverErrMsg = "";
          if (rawErr && !isHtmlPayload(rawErr, contentType)) {
            try {
              const parsed = JSON.parse(rawErr) as { error?: string };
              if (typeof parsed.error === "string" && parsed.error.trim()) {
                serverErrMsg = parsed.error.trim();
              }
            } catch {
              // ignore non-JSON error
            }
          }
          const isConfigMissing = serverErrMsg.includes("GEMINI_API_KEY");
          if (
            !isConfigMissing &&
            (response.status === 502 || response.status === 503 || response.status === 504)
          ) {
            if (attempt < maxAttempts) {
              await sleepWithAbort(1800 * attempt, controller.signal);
              continue;
            }
            throw new Error(
              serverErrMsg ||
                "AI service is temporarily busy due to high demand. Please wait a few seconds and try again."
            );
          }
          if (serverErrMsg) {
            throw new Error(serverErrMsg);
          }
          throw new Error(`Request failed (${response.status}). Please try again.`);
        }

        // Standard single JSON response (e.g., instant cached live paper or cached book plan)
        if (!contentType.includes("ndjson")) {
          const rawText = (await response.text()).trim();
          let parsed: T | null = null;
          if (rawText && !isHtmlPayload(rawText, contentType)) {
            try {
              parsed = JSON.parse(rawText) as T;
            } catch {
              parsed = null;
            }
          }
          if (!parsed) {
            if (attempt < maxAttempts) {
              await silentRefreshProxySession();
              await sleepWithAbort(700 * attempt, controller.signal);
              continue;
            }
            throw new Error("Server connection dropped before completing. Please try again.");
          }
          stopped = true;
          onProgress({ ...latestServer, percent: 100, done: true });
          return parsed;
        }

        // NDJSON streaming response
        let finalResult: T | null = null;
        let streamError: { message: string; status: number } | null = null;

        const processLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed) return;
          let frame: StreamJobFrame<T>;
          try {
            frame = JSON.parse(trimmed) as StreamJobFrame<T>;
          } catch {
            return;
          }
          if (frame.type === "progress") {
            latestServer = {
              percent: typeof frame.percent === "number" ? frame.percent : latestServer.percent,
              stage: frame.stage || latestServer.stage,
              completedQuestions:
                typeof frame.completedQuestions === "number"
                  ? frame.completedQuestions
                  : latestServer.completedQuestions,
              totalQuestions:
                typeof frame.totalQuestions === "number"
                  ? frame.totalQuestions
                  : latestServer.totalQuestions,
              done: Boolean(frame.done),
            };
            smoothPercent = Math.max(smoothPercent, Math.min(99, latestServer.percent));
            onProgress({
              ...latestServer,
              percent: Math.round(smoothPercent),
            });
          } else if (frame.type === "result") {
            finalResult = frame.data;
          } else if (frame.type === "error") {
            streamError = {
              message: frame.error || "Could not complete request. Please try again.",
              status: typeof frame.status === "number" ? frame.status : 500,
            };
          }
        };

        if (response.body && typeof response.body.getReader === "function") {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let nlIndex = buffer.indexOf("\n");
            while (nlIndex !== -1) {
              const line = buffer.slice(0, nlIndex);
              buffer = buffer.slice(nlIndex + 1);
              processLine(line);
              nlIndex = buffer.indexOf("\n");
            }
          }
          buffer += decoder.decode();
          if (buffer.trim()) {
            processLine(buffer);
          }
        } else {
          const fullText = await response.text();
          for (const line of fullText.split("\n")) {
            processLine(line);
          }
        }

        if (finalResult) {
          stopped = true;
          onProgress({ ...latestServer, percent: 100, done: true });
          return finalResult;
        }

        if (streamError) {
          const errObj: { message: string; status: number } = streamError;
          const isConfigMissing = errObj.message.includes("GEMINI_API_KEY");
          if (
            !isConfigMissing &&
            (errObj.status === 502 || errObj.status === 503 || errObj.status === 504) &&
            attempt < maxAttempts
          ) {
            await sleepWithAbort(1800 * attempt, controller.signal);
            continue;
          }
          throw new Error(errObj.message);
        }

        // Stream closed cleanly without result or error — retry if attempts remain
        if (attempt < maxAttempts) {
          await silentRefreshProxySession();
          await sleepWithAbort(1000 * attempt, controller.signal);
          continue;
        }
        throw new Error("Server connection dropped before completing. Please try again.");
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          if (timedOut) {
            throw new Error(
              "Request took too long while building questions. Please try again (or select fewer questions)."
            );
          }
          throw new Error("Request was cancelled.");
        }
        if (err instanceof TypeError && attempt < maxAttempts) {
          await silentRefreshProxySession();
          await sleepWithAbort(1000 * attempt);
          continue;
        }
        throw err;
      } finally {
        window.clearTimeout(timer);
      }
    }

    throw new Error("Could not complete request. Please try again.");
  } finally {
    stopped = true;
    window.clearInterval(tickId);
  }
}
