// Ensures Vite's React Refresh preamble globals exist in dev mode even if a browser
// briefly serves a stale cached index.html while upgrading its dev service worker.
if (import.meta.env.DEV && typeof window !== "undefined") {
  const win = window as unknown as {
    $RefreshReg$?: (...args: unknown[]) => void;
    $RefreshSig$?: () => <T>(type: T) => T;
    __vite_plugin_react_preamble_installed__?: boolean;
  };

  if (typeof win.$RefreshReg$ !== "function") {
    win.$RefreshReg$ = () => {};
  }
  if (typeof win.$RefreshSig$ !== "function") {
    win.$RefreshSig$ = () => (type) => type;
  }
  win.__vite_plugin_react_preamble_installed__ = true;

  if ("caches" in window) {
    window.caches
      .keys()
      .then((names) => Promise.all(names.map((name) => window.caches.delete(name))))
      .catch(() => {});
  }
}

export {};
