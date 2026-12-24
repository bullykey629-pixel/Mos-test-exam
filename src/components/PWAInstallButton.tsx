import { Check, Download, Share, WifiOff, X } from "lucide-react";
import { useState } from "react";
import { useOnlineStatus, usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  onInstalled?: () => void;
  variant?: "primary" | "outline";
  label?: string;
}

export function PWAInstallButton({
  onInstalled,
  variant = "primary",
  label = "Install Most Test App",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall(onInstalled);
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
        <Check className="w-3.5 h-3.5" />
        App Installed
      </span>
    );
  }

  const buttonClass =
    variant === "primary"
      ? "inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      : "inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer";

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <Download className="w-3.5 h-3.5" />
        {isIOS ? "Install on iPhone / iPad" : label}
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display text-lg font-bold text-slate-950"
                >
                  Download & Install Most Test App
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Install to your home screen for 1-tap access and Live Test notifications.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-slate-700 space-y-2.5 list-decimal list-inside">
                <li>
                  Tap the{" "}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-950">
                    <Share className="w-3.5 h-3.5" /> Share
                  </span>{" "}
                  button in Safari.
                </li>
                <li>
                  Scroll down and tap <strong className="text-slate-950">Add to Home Screen</strong>.
                </li>
                <li>
                  Open <strong className="text-slate-950">Most Test</strong> from your Home Screen
                  and turn on Live Test Notifications.
                </li>
              </ol>
            ) : (
              <ol className="text-sm text-slate-700 space-y-2.5 list-decimal list-inside">
                <li>
                  Open the browser menu (<strong className="text-slate-950">⋮</strong> in Chrome /
                  Edge on Android or Desktop) or click the install icon in the address bar.
                </li>
                <li>
                  Select <strong className="text-slate-950">Install App</strong> or{" "}
                  <strong className="text-slate-950">Add to Home screen</strong>.
                </li>
                <li>
                  Enable <strong className="text-slate-950">Live Test Notifications</strong> so you
                  receive instant alerts whenever any exam’s Live Test starts.
                </li>
              </ol>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg no-print"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Saved papers & answer keys remain available.</span>
    </div>
  );
}
