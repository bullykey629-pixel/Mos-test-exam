import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Play,
  Printer,
} from "lucide-react";
import { useState } from "react";
import { ExamPaper, OPTION_LABELS } from "../types/exam";
import { fetchApiJson } from "../utils/api";
import { downloadAnswerKeyCsv, downloadAnswerKeyText } from "../utils/storage";

interface AnswerKeyViewProps {
  paper: ExamPaper;
  onStartExam: (configuredPaper: ExamPaper) => void;
  onUpdatePaper: (updatedPaper: ExamPaper) => void;
  onBack: () => void;
}

export function AnswerKeyView({
  paper,
  onStartExam,
  onUpdatePaper,
  onBack,
}: AnswerKeyViewProps) {
  const [revealAnswers, setRevealAnswers] = useState(true);
  const [durationMinutes, setDurationMinutes] = useState(paper.suggestedDurationMinutes);
  const [marksPerQuestion, setMarksPerQuestion] = useState(paper.marksPerQuestion);
  const [negativeMarking, setNegativeMarking] = useState(paper.negativeMarking);
  const [copied, setCopied] = useState(false);

  const [deepExplanations, setDeepExplanations] = useState<Record<string, string>>({});
  const [loadingExplainId, setLoadingExplainId] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);

  const handleLaunchExam = () => {
    const configured: ExamPaper = {
      ...paper,
      suggestedDurationMinutes: Math.max(1, durationMinutes),
      marksPerQuestion: Math.max(0.5, marksPerQuestion),
      negativeMarking: Math.max(0, negativeMarking),
    };
    onUpdatePaper(configured);
    onStartExam(configured);
  };

  const handleOverrideCorrectAnswer = (questionId: string, newCorrectIndex: number) => {
    const updated: ExamPaper = {
      ...paper,
      questions: paper.questions.map((q) =>
        q.id === questionId ? { ...q, correctOptionIndex: newCorrectIndex } : q
      ),
    };
    onUpdatePaper(updated);
  };

  const handleCopyKey = async () => {
    const summary = [
      `${paper.title} — Answer Key`,
      paper.questions
        .map(
          (q) =>
            `Q${q.number}: ${OPTION_LABELS[q.correctOptionIndex]} (${q.options[q.correctOptionIndex]})`
        )
        .join("\n"),
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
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
            language: paper.language,
          }),
        },
        40_000
      );
      if (!data?.explanation) {
        throw new Error(data?.error || "Could not load detailed explanation.");
      }
      setDeepExplanations((prev) => ({ ...prev, [questionId]: data.explanation! }));
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "Explanation request failed.");
    } finally {
      setLoadingExplainId(null);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRevealAnswers((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
          >
            {revealAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {revealAnswers ? "Hide Answers" : "Show Answer Key"}
          </button>
          <button
            type="button"
            onClick={handleCopyKey}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy Key"}
          </button>
          <button
            type="button"
            onClick={() => downloadAnswerKeyText(paper)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            TXT
          </button>
          <button
            type="button"
            onClick={() => downloadAnswerKeyCsv(paper)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Paper Header & CBT Exam Launch Config */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-[#1D4ED8]">{paper.examCategory}</span>
              <span aria-hidden="true">·</span>
              <span>{paper.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{paper.language}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{paper.questions.length} Questions</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              {paper.title}
            </h1>
            <p className="text-sm text-slate-600">{paper.summaryNote}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 shrink-0 no-print">
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="cfg-dur" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Minutes
                </label>
                <input
                  id="cfg-dur"
                  type="number"
                  min={1}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label htmlFor="cfg-pos" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  +Marks
                </label>
                <input
                  id="cfg-pos"
                  type="number"
                  step={0.5}
                  min={0.5}
                  max={10}
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label htmlFor="cfg-neg" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  -Negative
                </label>
                <input
                  id="cfg-neg"
                  type="number"
                  step={0.25}
                  min={0}
                  max={5}
                  value={negativeMarking}
                  onChange={(e) => setNegativeMarking(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleLaunchExam}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer h-[42px]"
            >
              <Play className="w-4 h-4" />
              Take CBT Exam Now
            </button>
          </div>
        </div>

        {/* Quick OMR Answer Key Table */}
        {revealAnswers && (
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Automatic Answer Key Summary
              </h2>
              <span className="text-xs text-slate-500">
                Click any question number to jump to its solution
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2 max-h-[260px] overflow-y-auto pr-1">
              {paper.questions.map((q) => (
                <a
                  key={q.id}
                  href={`#key-q-${q.number}`}
                  className="flex items-center justify-between px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-[#1D4ED8]/40 rounded-lg transition-colors"
                >
                  <span className="text-slate-500">Q{q.number}</span>
                  <span className="font-bold text-emerald-700">
                    {OPTION_LABELS[q.correctOptionIndex]}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {explainError && (
        <div
          role="alert"
          className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg no-print"
        >
          {explainError}
        </div>
      )}

      {/* Detailed Questions & Solutions */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-950">
          Extracted Questions & Verified Solutions
        </h2>

        <div className="space-y-4">
          {paper.questions.map((q) => (
            <article
              key={q.id}
              id={`key-q-${q.number}`}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 scroll-mt-24"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-slate-950 tabular-nums">
                    Question {q.number}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.section}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.difficulty}</span>
                </div>

                {revealAnswers && (
                  <div className="flex items-center gap-2 no-print">
                    <label htmlFor={`override-${q.id}`} className="text-xs text-slate-500">
                      Key:
                    </label>
                    <select
                      id={`override-${q.id}`}
                      value={q.correctOptionIndex}
                      onChange={(e) => handleOverrideCorrectAnswer(q.id, Number(e.target.value))}
                      className="px-2 py-1 text-xs font-mono font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded"
                    >
                      {OPTION_LABELS.map((label, idx) => (
                        <option key={label} value={idx}>
                          Option {label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <p className="text-base font-medium text-slate-950 leading-relaxed whitespace-pre-line">
                {q.questionText}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {q.options.map((option, idx) => {
                  const isCorrect = revealAnswers && idx === q.correctOptionIndex;
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm ${
                        isCorrect
                          ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 font-medium"
                          : "bg-slate-50/70 border-slate-200 text-slate-800"
                      }`}
                    >
                      <span
                        className={`font-mono text-xs font-bold w-6 h-6 rounded flex items-center justify-center shrink-0 mt-0.5 ${
                          isCorrect
                            ? "bg-emerald-600 text-white"
                            : "bg-white border border-slate-300 text-slate-600"
                        }`}
                      >
                        {OPTION_LABELS[idx]}
                      </span>
                      <span className="flex-1 leading-snug whitespace-pre-line">{option}</span>
                      {isCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Correct
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {revealAnswers && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-700">
                        Explanation (Answer: Option {OPTION_LABELS[q.correctOptionIndex]})
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{q.explanation}</p>
                    </div>

                    <button
                      type="button"
                      disabled={loadingExplainId === q.id}
                      onClick={() => handleDeepExplain(q.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 border border-[#1D4ED8]/25 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start no-print cursor-pointer"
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
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
