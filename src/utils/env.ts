/**
 * Runtime environment helpers for browser, PWA/TWA, and Android WebView / Capacitor APKs.
 */

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

/**
 * Returns the configured external backend origin (if set for a bundled WebView/Capacitor APK),
 * or empty string for same-origin requests (AI Studio preview, Published Cloud Run, and TWA APKs).
 */
export function getApiBaseUrl(): string {
  return RAW_API_BASE;
}

/**
 * Resolves a relative API path (e.g. "/api/generate-exam") against VITE_API_BASE_URL when present.
 */
export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${normalized}` : normalized;
}

/**
 * Resolves a WebSocket path (e.g. "/ws/live-exams") for both same-origin and external-backend APKs.
 */
export function resolveWsUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (RAW_API_BASE) {
    try {
      const parsed = new URL(RAW_API_BASE);
      const wsProto = parsed.protocol === "https:" ? "wss:" : "ws:";
      return `${wsProto}//${parsed.host}${normalized}`;
    } catch {
      // Fall back to window.location below
    }
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}${normalized}`;
}

/**
 * Returns true when running inside a local-scheme native wrapper (e.g. file://, capacitor://, ionic://).
 */
export function isLocalWrapperOrigin(): boolean {
  if (typeof window === "undefined") return false;
  const proto = window.location.protocol;
  return proto === "file:" || proto === "capacitor:" || proto === "ionic:" || proto === "app:";
}

/**
 * Detects an embedded Android WebView (where OAuth popups often fail and Google enforces Chrome Custom Tabs/TWA).
 */
export function isEmbeddedWebView(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const hasWvToken = /;\s*wv\b/i.test(ua) || /\bWebView\b/i.test(ua);
  const isAndroidLegacyWebView = isAndroid && /Version\/\d+\.\d+/i.test(ua) && !/\bChrome\/\d+\b.*Mobile Safari/i.test(ua);
  const win = window as unknown as {
    Capacitor?: unknown;
    cordova?: unknown;
    ReactNativeWebView?: unknown;
  };
  const hasNativeBridge = Boolean(win.Capacitor || win.cordova || win.ReactNativeWebView);
  return hasWvToken || isAndroidLegacyWebView || hasNativeBridge || isLocalWrapperOrigin();
}
