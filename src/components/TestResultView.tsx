import {
  ArrowLeft,
  Check,
  Download,
  HelpCircle,
  Loader2,
  Minus,
  RotateCcw,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ExamPaper, LiveLeaderboardEntry, OPTION_LABELS, TestAttempt } from "../types/exam";
import { fetchApiJson } from "../utils/api";
import {
  downloadAnswerKeyCsv,
  downloadAnswerKeyText,
  formatDurationClock,
} from "../utils/storage";

interface TestResultViewProps {
  paper: ExamPaper;
  attempt: TestAttempt;
  liveRank?: number | null;
  liveLeaderboard?: LiveLeaderboardEntry[];
  onReattempt: (paper: ExamPaper) => void;
  onOpenAnswerKey: (paper: ExamPaper) => void;
  onOpenLiveArena?: () => void;
  onBackHome: () => void;
}

type ReviewFilter = "all" | "correct" | "incorrect" | "unattempted" | "marked";

export function TestResultView({
  paper,
  attempt,
  liveRank,
  liveLeaderboard,
  onReattempt,
  onOpenAnswerKey,
  onOpenLiveArena,
  onBackHome,
}: TestResultViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [deepExplanations, setDeepExplanations] = useState<Record<string, string>>({});
  const [loadingExplainId, setLoadingExplainId] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);

  const markedSet = useMemo(() => new Set(attempt.markedIds), [attempt.markedIds]);

  const sectionBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; correct: number; wrong: number }>();
    paper.questions.forEach((q) => {
      const entry = map.get(q.section) ?? { total: 0, correct: 0, wrong: 0 };
      entry.total += 1;
      const ans = attempt.answers[q.id];
      if (ans !== undefined && ans !== null) {
        if (ans === q.correctOptionIndex) entry.correct += 1;
        else entry.wrong += 1;
      }
      map.set(q.section, entry);
    });
    return Array.from(map.entries()).map(([section, data]) => ({
      section,
      ...data,
      percent: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
    }));
  }, [attempt.answers, paper.questions]);

  const filteredQuestions = useMemo(() => {
    return paper.questions.filter((q) => {
      const ans = attempt.answers[q.id];
      const isAttempted = ans !== undefined && ans !== null;
      const isCorrect = isAttempted && ans === q.correctOptionIndex;
      const isIncorrect = isAttempted && ans !== q.correctOptionIndex;

      if (filter === "correct") return isCorrect;
      if (filter === "incorrect") return isIncorrect;
      if (filter === "unattempted") return !isAttempted;
      if (filter === "marked") return markedSet.has(q.id);
      return true;
    });
  }, [attempt.answers, filter, markedSet, paper.questions]);

  const scorePercent =
    attempt.maxScore > 0 ? Math.max(0, Math.round((attempt.score / attempt.maxScore) * 100)) : 0;

  const clampedRingPercent = Math.max(0, Math.min(100, scorePercent));
  const ringCircumference = 2 * Math.PI * 34;
  const ringOffset = ringCircumference * (1 - clampedRingPercent / 100);
  const performanceMessage =
    scorePercent >= 80
      ? { title: "शानदार प्रदर्शन! (Excellent Performance)", color: "text-[#059669]", stroke: "#059669" }
      : scorePercent >= 55
        ? { title: "अच्छा प्रयास! (Good Progress)", color: "text-[#1D4ED8]", stroke: "#1D4ED8" }
        : {
            title: "अभ्यास जारी रखें! (Keep Practicing)",
            color: "text-amber-700",
            stroke: "#D97706",
          };

  const handleDeepExplain = async (questionId: string) => {
    const q = paper.questions.find((item) => item.id === questionId);
    if (!q || loadingExplainId) return;
    setExplainError(null);
    setLoadingExplainId(questionId);
    try {
      const data = await fetchApiJson<{ explanation?: string; error?: string }>(
        "/api/explain-question",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionText: q.questionText,
            options: q.options,
            correctOptionIndex: q.correctOptionIndex,
            userSelectedIndex: attempt.answers[q.id] ?? null,
            language: paper.language,
          }),
        },
        40_000
      );
      if (!data?.explanation) {
        throw new Error(data?.error || "Failed to load explanation.");
      }
      setDeepExplanations((prev) => ({ ...prev, [questionId]: data.explanation! }));
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "Could not explain question.");
    } finally {
      setLoadingExplainId(null);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="pressable inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Exam Catalog
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadAnswerKeyText(paper)}
            className="pressable inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Key (TXT)
          </button>
          <button
            type="button"
            onClick={() => downloadAnswerKeyCsv(paper)}
            className="pressable inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => onOpenAnswerKey(paper)}
            className="pressable px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl whitespace-nowrap cursor-pointer"
          >
            Full Answer Sheet
          </button>
          <button
            type="button"
            onClick={() => onReattempt(paper)}
            className="pressable inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Re-attempt Test
          </button>
        </div>
      </div>

      {/* Score Summary Header with Visual Progress Ring */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">
              Test Result & Answer Key · {paper.examCategory} · +{attempt.marksPerQuestion} / -
              {attempt.negativeMarking} marking
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
              {paper.title}
            </h1>
            <p className={`text-sm font-semibold ${performanceMessage.color}`}>
              {performanceMessage.title}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 self-start sm:self-center">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke={performanceMessage.stroke}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className="absolute font-mono text-base font-bold text-slate-950 tabular-nums">
                {scorePercent}%
              </span>
            </div>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-xs font-medium text-slate-500">Net Score</p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-1">
              {attempt.score}
              <span className="text-sm font-normal text-slate-500"> / {attempt.maxScore}</span>
            </p>
            <p className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
              {scorePercent}% of max marks
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-xs font-medium text-slate-500">Accuracy</p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#1D4ED8] tabular-nums mt-1">
              {attempt.accuracyPercent}%
            </p>
            <p className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
              {attempt.attemptedCount} of {attempt.totalQuestions} attempted
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-xs font-medium text-slate-500">Response Split</p>
            <div className="mt-2 flex items-center gap-3 font-mono text-sm font-bold tabular-nums">
              <span className="text-emerald-700">✓ {attempt.correctCount}</span>
              <span className="text-red-700">✕ {attempt.incorrectCount}</span>
              <span className="text-slate-500">— {attempt.unattemptedCount}</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">Correct · Wrong · Skipped</p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-xs font-medium text-slate-500">Time Taken</p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-1">
              {formatDurationClock(attempt.timeTakenSeconds)}
            </p>
            <p className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
              Allowed: {attempt.durationMinutes} min
            </p>
          </div>
        </div>

        {/* Live Exam Rank & Leaderboard (shown when attempt came from Live Tests Arena) */}
        {liveRank && liveLeaderboard && liveLeaderboard.length > 0 && (
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Your Live Exam Rank:{" "}
                <span className="font-mono text-[#1D4ED8] tabular-nums">
                  #{liveRank} of {liveLeaderboard.length}
                </span>
              </h2>
              {onOpenLiveArena && (
                <button
                  type="button"
                  onClick={onOpenLiveArena}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Open Live Tests Arena
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {liveLeaderboard.slice(0, 3).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-slate-900 mr-2">#{idx + 1}</span>
                    <span className="font-semibold text-slate-800 truncate">
                      {entry.candidateName}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-slate-950 tabular-nums shrink-0 ml-2">
                    {entry.score}/{entry.maxScore}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section-wise Breakdown */}
        {sectionBreakdown.length > 0 && (
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Section-Wise Performance</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sectionBreakdown.map((sec) => (
                <div key={sec.section} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{sec.section}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {sec.correct}/{sec.total} correct ({sec.percent}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] rounded-full transition-all"
                      style={{ width: `${sec.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {explainError && (
        <div
          role="alert"
          className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {explainError}
        </div>
      )}

      {/* Question-by-Question Review & Answer Key */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-950">
            Detailed Question Review & Answer Key
          </h2>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            {(
              [
                { id: "all", label: `All (${paper.questions.length})` },
                { id: "correct", label: `Correct (${attempt.correctCount})` },
                { id: "incorrect", label: `Wrong (${attempt.incorrectCount})` },
                { id: "unattempted", label: `Skipped (${attempt.unattemptedCount})` },
                { id: "marked", label: `Marked (${attempt.markedIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const userChoice = attempt.answers[q.id];
              const isAttempted = userChoice !== undefined && userChoice !== null;
              const isCorrect = isAttempted && userChoice === q.correctOptionIndex;

              return (
                <article
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="font-mono font-bold text-slate-950 tabular-nums">
                        Q{q.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.section}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.difficulty}</span>
                    </div>

                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                        Correct (+{attempt.marksPerQuestion})
                      </span>
                    ) : isAttempted ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                        <X className="w-3.5 h-3.5" />
                        Incorrect (-{attempt.negativeMarking})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                        <Minus className="w-3.5 h-3.5" />
                        Unattempted (0)
                      </span>
                    )}
                  </div>

                  <p className="text-base font-medium text-slate-950 leading-relaxed whitespace-pre-line">
                    {q.questionText}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {q.options.map((opt, idx) => {
                      const isRightOption = idx === q.correctOptionIndex;
                      const isWrongUserPick = isAttempted && userChoice === idx && !isRightOption;

                      let boxClass = "bg-slate-50/70 border-slate-200 text-slate-700";
                      let badgeClass = "bg-white border border-slate-300 text-slate-600";

                      if (isRightOption) {
                        boxClass = "bg-emerald-50 border-emerald-300 text-emerald-950 font-medium";
                        badgeClass = "bg-emerald-600 text-white";
                      } else if (isWrongUserPick) {
                        boxClass = "bg-red-50 border-red-300 text-red-950 font-medium";
                        badgeClass = "bg-red-600 text-white";
                      }

                      return (
                        <div
                          key={idx}
                          className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm ${boxClass}`}
                        >
                          <span
                            className={`w-6 h-6 rounded font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                          >
                            {OPTION_LABELS[idx]}
                          </span>
                          <span className="flex-1 leading-snug whitespace-pre-line">{opt}</span>
                          {isRightOption && (
                            <span className="text-xs font-semibold text-emerald-700 shrink-0">
                              ✓ Answer Key
                            </span>
                          )}
                          {isWrongUserPick && (
                            <span className="text-xs font-semibold text-red-700 shrink-0">
                              ✕ Your Pick
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-700">
                          Solution (Correct Option: {OPTION_LABELS[q.correctOptionIndex]})
                        </p>
                        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{q.explanation}</p>
                      </div>

                      <button
                        type="button"
                        disabled={loadingExplainId === q.id}
                        onClick={() => handleDeepExplain(q.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 border border-[#1D4ED8]/25 rounded-lg whitespace-nowrap shrink-0 self-start cursor-pointer"
                      >
                        {loadingExplainId === q.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Explaining...
                          </>
                        ) : (
                          <>
                            <HelpCircle className="w-3.5 h-3.5" />
                            Step-by-Step Breakdown
                          </>
                        )}
                      </button>
                    </div>

                    {deepExplanations[q.id] && (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                        {deepExplanations[q.id]}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
