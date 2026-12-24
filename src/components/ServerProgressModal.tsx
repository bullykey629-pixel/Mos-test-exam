import { CheckCircle2, Loader2 } from "lucide-react";
import { ServerProgressSnapshot } from "../utils/api";

interface ServerProgressOverlayProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  progress: ServerProgressSnapshot;
}

export function ServerProgressOverlay({
  visible,
  title,
  subtitle,
  progress,
}: ServerProgressOverlayProps) {
  if (!visible) return null;

  const pct = Math.max(0, Math.min(100, Math.round(progress.percent)));
  const isDone = pct >= 100 || progress.done;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!isDone}
      className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
              {isDone ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <Loader2 className="w-5 h-5 text-[#1D4ED8] animate-spin" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-950 leading-snug">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
              {pct}%
            </span>
          </div>
        </div>

        {/* Live Progress Track */}
        <div className="space-y-2">
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isDone ? "bg-emerald-600" : "bg-[#1D4ED8]"
              }`}
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-700 font-medium leading-snug">
              {progress.stage}
            </span>
            {progress.totalQuestions > 0 && (
              <span className="font-mono font-semibold text-slate-600 tabular-nums shrink-0">
                {progress.completedQuestions}/{progress.totalQuestions} Qs
              </span>
            )}
          </div>
        </div>

        <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 leading-relaxed">
          High-grade bilingual (English + हिन्दी) exam questions with verified answer keys are being
          built on the server. Please keep this tab open.
        </p>
      </div>
    </div>
  );
}
