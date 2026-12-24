import { BookOpen, Clock, FileScan, Play, RotateCcw, Trash2 } from "lucide-react";
import { ExamPaper, TestAttempt } from "../types/exam";
import { formatDurationClock } from "../utils/storage";

interface MyPapersViewProps {
  savedPapers: ExamPaper[];
  builtInPapers: ExamPaper[];
  onStartExam: (paper: ExamPaper) => void;
  onViewAnswerKey: (paper: ExamPaper) => void;
  onDeletePaper: (paperId: string) => void;
  onOpenScanner: () => void;
  onOpenHistory: () => void;
}

export function MyPapersView({
  savedPapers,
  builtInPapers,
  onStartExam,
  onViewAnswerKey,
  onDeletePaper,
  onOpenScanner,
  onOpenHistory,
}: MyPapersViewProps) {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-950 tracking-tight">
            My Papers & Scanned Answer Keys
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Every question paper you scan or generate is automatically saved here for instant
            re-testing and answer key lookup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Clock className="w-4 h-4 text-slate-500" />
            Attempt History
          </button>
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileScan className="w-4 h-4" />
            Scan New Paper
          </button>
        </div>
      </div>

      {/* User Scanned & Generated Papers */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Your Scanned & Generated Papers ({savedPapers.length})
        </h2>

        {savedPapers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">No scanned or custom papers yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Upload any question paper photo/PDF in Scan Paper or generate a mock test from the
              Exam Catalog. It will appear here automatically.
            </p>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Scan Your First Question Paper
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedPapers.map((paper) => (
              <article
                key={paper.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      <strong className="text-[#1D4ED8] font-semibold">
                        {paper.source === "scanned" ? "Scanned Paper" : "Generated Mock"}
                      </strong>{" "}
                      · {paper.examCategory}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePaper(paper.id)}
                      aria-label={`Delete ${paper.title}`}
                      className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-950 leading-snug">
                    {paper.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {paper.questions.length} Qs · {paper.suggestedDurationMinutes} min · +
                    {paper.marksPerQuestion} / -{paper.negativeMarking} · {paper.language}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onStartExam(paper)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start Test
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewAnswerKey(paper)}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Answer Key
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Built-In Starter Papers */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Built-In Starter Mock Papers ({builtInPapers.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {builtInPapers.map((paper) => (
            <article
              key={paper.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <p className="text-xs text-slate-500">
                  {paper.examCategory} · {paper.language} ·{" "}
                  <span className="font-mono tabular-nums">{paper.questions.length} Qs</span>
                </p>
                <h3 className="font-display text-base font-bold text-slate-950">{paper.title}</h3>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onStartExam(paper)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Test
                </button>
                <button
                  type="button"
                  onClick={() => onViewAnswerKey(paper)}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Answer Key
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

interface HistoryViewProps {
  attempts: TestAttempt[];
  allPapers: ExamPaper[];
  onReviewAttempt: (attempt: TestAttempt, paper: ExamPaper) => void;
  onReattempt: (paper: ExamPaper) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  attempts,
  allPapers,
  onReviewAttempt,
  onReattempt,
  onClearHistory,
}: HistoryViewProps) {
  const paperMap = new Map(allPapers.map((p) => [p.id, p]));

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-950 tracking-tight">
            Test Attempt History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track your mock test scores, accuracy trends, and revisit question-by-question
            solutions.
          </p>
        </div>

        {attempts.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="text-xs font-semibold text-slate-500 hover:text-red-600 self-start sm:self-auto cursor-pointer"
          >
            Clear History
          </button>
        )}
      </div>

      {attempts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <Clock className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No completed tests yet</p>
          <p className="text-xs text-slate-500">
            Finish any CBT mock test or scanned question paper exam to see your performance report
            here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Exam Paper</th>
                  <th className="py-3.5 px-4">Score</th>
                  <th className="py-3.5 px-4">Accuracy</th>
                  <th className="py-3.5 px-4">Correct / Wrong / Skip</th>
                  <th className="py-3.5 px-4">Time</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {attempts.map((attempt) => {
                  const paper = paperMap.get(attempt.paperId);
                  return (
                    <tr key={attempt.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <p className="font-semibold text-slate-950">{attempt.paperTitle}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {attempt.examCategory} ·{" "}
                          {new Date(attempt.completedAt).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-slate-950 tabular-nums whitespace-nowrap">
                        {attempt.score} / {attempt.maxScore}
                      </td>
                      <td className="py-4 px-4 font-mono font-semibold text-[#1D4ED8] tabular-nums whitespace-nowrap">
                        {attempt.accuracyPercent}%
                      </td>
                      <td className="py-4 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="text-emerald-700 font-semibold">
                          ✓ {attempt.correctCount}
                        </span>
                        <span className="text-slate-300 mx-1.5">/</span>
                        <span className="text-red-700 font-semibold">
                          ✕ {attempt.incorrectCount}
                        </span>
                        <span className="text-slate-300 mx-1.5">/</span>
                        <span className="text-slate-500">— {attempt.unattemptedCount}</span>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDurationClock(attempt.timeTakenSeconds)}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {paper ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onReviewAttempt(attempt, paper)}
                              className="px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 border border-[#1D4ED8]/25 rounded-lg cursor-pointer"
                            >
                              Review Key
                            </button>
                            <button
                              type="button"
                              onClick={() => onReattempt(paper)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Retake
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Paper removed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
