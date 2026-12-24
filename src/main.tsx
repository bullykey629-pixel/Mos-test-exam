import "./devPreambleGuard";
import "./domTranslateGuard";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";

// Clean up any legacy/foreign service workers while keeping our safe /sw.js registered
// (it never intercepts /api/* or serves stale HTML) so APK/TWA/PWABuilder packaging works cleanly.
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        const cleanups = registrations
          .filter((reg) => {
            const scriptUrl =
              reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || "";
            return scriptUrl && !scriptUrl.endsWith("/sw.js");
          })
          .map((reg) => reg.unregister());
        return Promise.all(cleanups);
      })
      .then(() => {
        const isLocalhost =
          window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
        if (window.location.protocol === "https:" || isLocalhost) {
          return navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
        }
        return undefined;
      })
      .catch(() => {});
  });
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
