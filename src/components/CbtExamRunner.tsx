import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  LayoutGrid,
  Loader2,
  LogOut,
  Mic,
  MicOff,
  Send,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVoiceExam } from "../hooks/useVoiceExam";
import { ExamPaper, OPTION_LABELS, TestAttempt } from "../types/exam";
import { formatDurationClock } from "../utils/storage";
import { VoiceEngine, VoiceLang } from "../utils/voiceExam";

interface CbtExamRunnerProps {
  paper: ExamPaper;
  onComplete: (attempt: TestAttempt) => void;
  onExit: () => void;
}

export function CbtExamRunner({ paper, onComplete, onExit }: CbtExamRunnerProps) {
  const totalSeconds = Math.max(60, paper.suggestedDurationMinutes * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(totalSeconds);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => {
    const first = paper.questions[0]?.id;
    return first ? new Set([first]) : new Set();
  });
  const [markedIds, setMarkedIds] = useState<Set<string>>(new Set());

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [textScale, setTextScale] = useState<"normal" | "large" | "xlarge">("normal");

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const markedRef = useRef(markedIds);
  const remainingRef = useRef(remainingSeconds);

  answersRef.current = answers;
  markedRef.current = markedIds;
  remainingRef.current = remainingSeconds;

  const currentQuestion = paper.questions[currentIndex];

  const sections = useMemo(() => {
    const seen = new Map<string, number>();
    paper.questions.forEach((q, idx) => {
      if (!seen.has(q.section)) {
        seen.set(q.section, idx);
      }
    });
    return Array.from(seen.entries()).map(([name, firstIndex]) => ({ name, firstIndex }));
  }, [paper.questions]);

  const finalizeSubmit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const finalAnswers = answersRef.current;
    const finalMarked = Array.from(markedRef.current);

    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;

    paper.questions.forEach((q) => {
      const selected = finalAnswers[q.id];
      if (selected === undefined || selected === null) {
        unattemptedCount += 1;
      } else if (selected === q.correctOptionIndex) {
        correctCount += 1;
      } else {
        incorrectCount += 1;
      }
    });

    const attemptedCount = correctCount + incorrectCount;
    const rawScore =
      correctCount * paper.marksPerQuestion - incorrectCount * paper.negativeMarking;
    const score = Math.round(rawScore * 100) / 100;
    const maxScore = Math.round(paper.questions.length * paper.marksPerQuestion * 100) / 100;
    const accuracyPercent =
      attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    const attempt: TestAttempt = {
      id: `attempt-${Date.now()}`,
      paperId: paper.id,
      paperTitle: paper.title,
      examCategory: paper.examCategory,
      completedAt: new Date().toISOString(),
      durationMinutes: paper.suggestedDurationMinutes,
      timeTakenSeconds: Math.max(1, totalSeconds - remainingRef.current),
      marksPerQuestion: paper.marksPerQuestion,
      negativeMarking: paper.negativeMarking,
      totalQuestions: paper.questions.length,
      attemptedCount,
      correctCount,
      incorrectCount,
      unattemptedCount,
      score,
      maxScore,
      accuracyPercent,
      answers: { ...finalAnswers },
      markedIds: finalMarked,
    };

    onComplete(attempt);
  }, [onComplete, paper, totalSeconds]);

  // Countdown timer
  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setTimeout(() => finalizeSubmit(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [finalizeSubmit]);

  const jumpToQuestion = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(paper.questions.length - 1, idx));
      setCurrentIndex(clamped);
      const qId = paper.questions[clamped]?.id;
      if (qId) {
        setVisitedIds((prev) => {
          if (prev.has(qId)) return prev;
          const next = new Set(prev);
          next.add(qId);
          return next;
        });
      }
    },
    [paper.questions]
  );

  const selectOption = useCallback(
    (optionIndex: number) => {
      if (!currentQuestion) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
    },
    [currentQuestion]
  );

  const clearResponse = useCallback(() => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: null }));
  }, [currentQuestion]);

  const toggleMarkForReview = useCallback(() => {
    if (!currentQuestion) return;
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestion.id)) {
        next.delete(currentQuestion.id);
      } else {
        next.add(currentQuestion.id);
      }
      return next;
    });
  }, [currentQuestion]);

  const voice = useVoiceExam({
    question: currentQuestion,
    questionIndex: currentIndex,
    totalQuestions: paper.questions.length,
    paused: showSubmitModal || showExitModal,
    onSelectOption: selectOption,
    onNext: () => jumpToQuestion(currentIndex + 1),
    onPrevious: () => jumpToQuestion(currentIndex - 1),
    onMarkReview: toggleMarkForReview,
    onClearResponse: clearResponse,
    onRequestSubmit: () => setShowSubmitModal(true),
  });

  // Keyboard shortcuts for fast CBT navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showSubmitModal || showExitModal) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === "1" || key === "a") selectOption(0);
      else if (key === "2" || key === "b") selectOption(1);
      else if (key === "3" || key === "c") selectOption(2);
      else if (key === "4" || key === "d") selectOption(3);
      else if (key === "arrowright") jumpToQuestion(currentIndex + 1);
      else if (key === "arrowleft") jumpToQuestion(currentIndex - 1);
      else if (key === "m") toggleMarkForReview();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentIndex,
    jumpToQuestion,
    selectOption,
    showExitModal,
    showSubmitModal,
    toggleMarkForReview,
  ]);

  // Status tallies
  const stats = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let marked = 0;
    let notVisited = 0;

    paper.questions.forEach((q) => {
      const hasAns = answers[q.id] !== undefined && answers[q.id] !== null;
      const isMarked = markedIds.has(q.id);
      const isVisited = visitedIds.has(q.id);

      if (isMarked) marked += 1;
      if (hasAns) answered += 1;
      else if (isVisited) notAnswered += 1;
      else notVisited += 1;
    });

    return { answered, notAnswered, marked, notVisited };
  }, [answers, markedIds, paper.questions, visitedIds]);

  const isLowTime = remainingSeconds <= 120;
  const selectedOption = currentQuestion ? answers[currentQuestion.id] ?? null : null;
  const isCurrentMarked = currentQuestion ? markedIds.has(currentQuestion.id) : false;

  if (!currentQuestion) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Focused CBT Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-lg font-bold text-slate-950 truncate">
              {paper.title}
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">
              {paper.examCategory} · +{paper.marksPerQuestion} / -{paper.negativeMarking} marking ·{" "}
              <span className="font-mono tabular-nums text-slate-700 font-medium">
                {stats.answered}/{paper.questions.length}
              </span>{" "}
              answered
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                isLowTime
                  ? "bg-red-50 border-red-300 text-red-700"
                  : "bg-slate-50 border-slate-200 text-slate-900"
              }`}
              aria-live="polite"
            >
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{formatDurationClock(remainingSeconds)}</span>
              {isLowTime && <span className="hidden sm:inline text-[11px] font-sans font-bold">LOW TIME</span>}
            </div>

            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              className="pressable inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-950 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="pressable inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit</span>
              <span className="hidden sm:inline">Test</span>
            </button>
          </div>
        </div>
        {/* Crisp answered-progress rail */}
        <div className="h-[3px] w-full bg-slate-100 overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[#1D4ED8] transition-all duration-300 ease-out"
            style={{
              width: `${
                paper.questions.length > 0
                  ? Math.round((stats.answered / paper.questions.length) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
      </header>

      {/* Main Two-Zone CBT Workspace */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone (68%): Active Question Canvas */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col justify-between min-h-[540px]">
          <div>
            {/* Section Switcher Bar if multiple sections */}
            {sections.length > 1 && (
              <div className="px-6 pt-4 pb-3 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
                {sections.map((sec) => {
                  const active = currentQuestion.section === sec.name;
                  return (
                    <button
                      key={sec.name}
                      type="button"
                      onClick={() => jumpToQuestion(sec.firstIndex)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:text-slate-950"
                      }`}
                    >
                      {sec.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Question Meta Row with Font Size Controls & Mobile Palette Trigger */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-slate-950 text-sm tabular-nums">
                  Q {currentIndex + 1} / {paper.questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.section}</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline">{currentQuestion.difficulty}</span>
                {isCurrentMarked && (
                  <span className="inline-flex items-center gap-1 font-sans font-semibold text-amber-700">
                    <Flag className="w-3.5 h-3.5" />
                    Marked
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600">
                  <span className="text-emerald-700 font-semibold">+{paper.marksPerQuestion}</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-red-700 font-semibold">-{paper.negativeMarking}</span>
                </span>

                {/* Student-Friendly Text Size Toggle */}
                <div
                  className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
                  role="group"
                  aria-label="Question text size"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setTextScale((prev) => (prev === "xlarge" ? "large" : "normal"))
                    }
                    disabled={textScale === "normal"}
                    title="Decrease text size"
                    className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-white rounded-md disabled:opacity-35 cursor-pointer"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTextScale((prev) => (prev === "normal" ? "large" : "xlarge"))
                    }
                    disabled={textScale === "xlarge"}
                    title="Increase text size"
                    className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-white rounded-md disabled:opacity-35 cursor-pointer"
                  >
                    A+
                  </button>
                </div>

                {/* Mobile Instant Question Palette Sheet Trigger */}
                <button
                  type="button"
                  onClick={() => setShowMobilePalette(true)}
                  className="lg:hidden pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span className="font-mono tabular-nums">
                    {stats.answered}/{paper.questions.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Compact Voice Examiner Toolbar (Clean 1-row default, expandable settings) */}
            <div className="px-4 sm:px-6 py-2.5 border-b border-slate-100 bg-slate-50/70 space-y-2.5">
              <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={voice.toggleVoiceMode}
                    className={`pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      voice.voiceModeEnabled
                        ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                        : "bg-white text-slate-800 border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    }`}
                  >
                    {voice.voiceModeEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    {voice.voiceModeEnabled ? "Voice: ON" : "Voice Mode"}
                  </button>

                  {voice.status === "speaking" || voice.status === "loading-audio" ? (
                    <button
                      type="button"
                      onClick={voice.stopAllVoice}
                      className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {voice.status === "loading-audio" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-red-600" />
                      )}
                      {voice.status === "loading-audio" ? "Loading..." : "Stop"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void voice.askCurrentQuestion(voice.voiceModeEnabled)}
                      className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      Listen
                    </button>
                  )}

                  {voice.status === "listening" || voice.status === "recording" ? (
                    <button
                      type="button"
                      onClick={voice.stopListening}
                      className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MicOff className="w-3.5 h-3.5" />
                      {voice.status === "recording" ? "Stop & Match" : "Stop Mic"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={voice.status === "transcribing"}
                      onClick={voice.startListening}
                      className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {voice.status === "transcribing" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Mic className="w-3.5 h-3.5" />
                      )}
                      {voice.status === "transcribing" ? "Matching..." : "Speak Answer"}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowVoiceSettings((prev) => !prev)}
                  className={`pressable inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                    showVoiceSettings
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:text-slate-950"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Settings</span>
                </button>
              </div>

              {(showVoiceSettings || voice.voiceModeEnabled) && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                  <div className="flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: "hi", label: "हिन्दी" },
                        { id: "en", label: "English" },
                        { id: "both", label: "Both" },
                      ] as Array<{ id: VoiceLang; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => voice.setVoiceLang(item.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          voice.voiceLang === item.id
                            ? "bg-white text-slate-950 shadow-xs"
                            : "text-slate-600 hover:text-slate-950"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: "ai", label: "AI Voice" },
                        { id: "device", label: "Device" },
                      ] as Array<{ id: VoiceEngine; label: string }>
                    ).map((eng) => (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => voice.setVoiceEngine(eng.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          voice.voiceEngine === eng.id
                            ? "bg-white text-slate-950 shadow-xs"
                            : "text-slate-600 hover:text-slate-950"
                        }`}
                      >
                        {eng.label}
                      </button>
                    ))}
                  </div>

                  {voice.voiceModeEnabled && (
                    <button
                      type="button"
                      onClick={() => voice.setAutoAdvance(!voice.autoAdvance)}
                      className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        voice.autoAdvance
                          ? "bg-blue-50 border-blue-200 text-[#1D4ED8]"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      Auto-Next: {voice.autoAdvance ? "ON" : "OFF"}
                    </button>
                  )}
                </div>
              )}

              {(voice.voiceModeEnabled ||
                voice.status !== "idle" ||
                voice.feedback ||
                voice.transcript ||
                voice.voiceError) && (
                <div
                  aria-live="polite"
                  className={`flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200/70 ${
                    voice.voiceError ? "text-red-700" : "text-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {voice.status === "listening" || voice.status === "recording" ? (
                      <Mic className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    ) : voice.status === "speaking" ? (
                      <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    ) : voice.status === "loading-audio" || voice.status === "transcribing" ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#1D4ED8] animate-spin shrink-0" />
                    ) : null}
                    <span className="truncate font-medium">
                      {voice.voiceError ||
                        voice.feedback ||
                        "Voice Mode चालू है — Option A, B, C, D, Repeat या Next बोलें।"}
                    </span>
                  </div>
                  {voice.transcript && !voice.voiceError && (
                    <span className="font-mono text-[11px] text-slate-500 truncate max-w-xs">
                      Heard: &ldquo;{voice.transcript}&rdquo;
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Question Stem & Options */}
            <div key={currentQuestion.id} className="p-5 sm:p-8 space-y-6 animate-panel-enter">
              <p
                className={`font-medium text-slate-950 leading-relaxed max-w-3xl whitespace-pre-line ${
                  textScale === "xlarge"
                    ? "text-xl sm:text-2xl"
                    : textScale === "large"
                      ? "text-lg sm:text-xl"
                      : "text-base sm:text-lg"
                }`}
              >
                {currentQuestion.questionText}
              </p>

              <div className="space-y-3 max-w-3xl" role="radiogroup" aria-label="Answer options">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedOption === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => selectOption(idx)}
                      className={`pressable w-full min-h-[56px] text-left flex items-start gap-3.5 sm:gap-4 px-4 py-3.5 sm:py-4 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        isSelected
                          ? "bg-blue-50/85 border-[#1D4ED8] ring-1 ring-[#1D4ED8]/20 text-slate-950 font-medium shadow-xs"
                          : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/90 text-slate-800"
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isSelected
                            ? "bg-[#1D4ED8] text-white"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {OPTION_LABELS[idx]}
                      </span>
                      <span
                        className={`flex-1 leading-snug pt-1 whitespace-pre-line ${
                          textScale === "xlarge"
                            ? "text-lg sm:text-xl"
                            : textScale === "large"
                              ? "text-base sm:text-lg"
                              : "text-sm sm:text-base"
                        }`}
                      >
                        {option}
                      </span>
                      {isSelected && (
                        <Check className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CBT Action Footer */}
          <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50/80 rounded-b-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => jumpToQuestion(currentIndex - 1)}
                  className="pressable inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={clearResponse}
                  className="pressable inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleMarkForReview();
                    if (currentIndex < paper.questions.length - 1) {
                      jumpToQuestion(currentIndex + 1);
                    }
                  }}
                  className={`pressable inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border whitespace-nowrap cursor-pointer ${
                    isCurrentMarked
                      ? "bg-amber-50 border-amber-300 text-amber-800"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {isCurrentMarked ? "Unmark" : "Mark & Next"}
                </button>

                {currentIndex < paper.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => jumpToQuestion(currentIndex + 1)}
                    className="pressable inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg shadow-xs whitespace-nowrap cursor-pointer"
                  >
                    Save & Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="pressable inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs whitespace-nowrap cursor-pointer"
                  >
                    Finish & Submit
                    <Send className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-400">
              Keyboard shortcuts: <span className="font-mono text-slate-500">1–4</span> or{" "}
              <span className="font-mono text-slate-500">A–D</span> to answer ·{" "}
              <span className="font-mono text-slate-500">← / →</span> to switch question ·{" "}
              <span className="font-mono text-slate-500">M</span> to mark for review
            </p>
          </div>
        </section>

        {/* Right Zone (Desktop 32%): Question Palette & Status Legend */}
        <aside className="hidden lg:block lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-base font-bold text-slate-950">Question Palette</h2>

            {/* Explicit symbol + label status summary (no hue-only signaling) */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
                <span className="font-medium">✓ Answered</span>
                <span className="font-mono font-bold tabular-nums">{stats.answered}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-red-900">
                <span className="font-medium">○ Skipped</span>
                <span className="font-mono font-bold tabular-nums">{stats.notAnswered}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                <span className="font-medium">⚑ Marked</span>
                <span className="font-mono font-bold tabular-nums">{stats.marked}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
                <span className="font-medium">— Unvisited</span>
                <span className="font-mono font-bold tabular-nums">{stats.notVisited}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="grid grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
              {paper.questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const hasAns = answers[q.id] !== undefined && answers[q.id] !== null;
                const isMarked = markedIds.has(q.id);
                const isVisited = visitedIds.has(q.id);

                let styleClass = "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400";
                let statusHint = "Not visited";

                if (isMarked && hasAns) {
                  styleClass = "bg-amber-100 text-amber-950 border-amber-400 font-bold";
                  statusHint = "Answered & Marked";
                } else if (isMarked) {
                  styleClass = "bg-amber-50 text-amber-900 border-amber-300 font-semibold";
                  statusHint = "Marked for Review";
                } else if (hasAns) {
                  styleClass = "bg-emerald-600 text-white border-emerald-600 font-bold";
                  statusHint = "Answered";
                } else if (isVisited) {
                  styleClass = "bg-red-50 text-red-800 border-red-300 font-semibold";
                  statusHint = "Visited, not answered";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => jumpToQuestion(idx)}
                    title={`Q${idx + 1}: ${statusHint}`}
                    className={`pressable h-10 rounded-lg border font-mono text-xs tabular-nums transition-all relative flex items-center justify-center cursor-pointer ${styleClass} ${
                      isCurrent ? "ring-2 ring-offset-2 ring-[#1D4ED8]" : ""
                    }`}
                  >
                    {idx + 1}
                    {isMarked && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0.5 right-1 text-[9px] leading-none"
                      >
                        ⚑
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-[11px] text-slate-500">
              Voice: बोलें <span className="font-semibold text-slate-700">Option A–D</span>,{" "}
              <span className="font-semibold text-slate-700">अगला / Next</span> या{" "}
              <span className="font-semibold text-slate-700">दोबारा / Repeat</span>।
            </p>
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="pressable w-full py-3 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer"
            >
              Submit Exam ({stats.answered}/{paper.questions.length} Answered)
            </button>
          </div>
        </aside>
      </main>

      {/* Mobile Question Palette Bottom Sheet (Thumb-Reach Friendly) */}
      {showMobilePalette && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question Palette"
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end"
          onClick={() => setShowMobilePalette(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-7 max-h-[82vh] flex flex-col gap-4 shadow-2xl animate-panel-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Question Palette (प्रश्न सूची)
                </h2>
                <p className="text-xs text-slate-500">
                  किसी भी प्रश्न पर तुरंत जाने के लिए नंबर पर टैप करें
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMobilePalette(false)}
                aria-label="Close question palette"
                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900">
                <span className="font-medium">✓ Answered</span>
                <span className="font-mono font-bold tabular-nums">{stats.answered}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-red-900">
                <span className="font-medium">○ Skipped</span>
                <span className="font-mono font-bold tabular-nums">{stats.notAnswered}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                <span className="font-medium">⚑ Marked</span>
                <span className="font-mono font-bold tabular-nums">{stats.marked}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700">
                <span className="font-medium">— Unvisited</span>
                <span className="font-mono font-bold tabular-nums">{stats.notVisited}</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5 overflow-y-auto py-1">
              {paper.questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const hasAns = answers[q.id] !== undefined && answers[q.id] !== null;
                const isMarked = markedIds.has(q.id);
                const isVisited = visitedIds.has(q.id);

                let styleClass = "bg-slate-50 text-slate-700 border-slate-200";
                if (isMarked && hasAns) {
                  styleClass = "bg-amber-100 text-amber-950 border-amber-400 font-bold";
                } else if (isMarked) {
                  styleClass = "bg-amber-50 text-amber-900 border-amber-300 font-semibold";
                } else if (hasAns) {
                  styleClass = "bg-emerald-600 text-white border-emerald-600 font-bold";
                } else if (isVisited) {
                  styleClass = "bg-red-50 text-red-800 border-red-300 font-semibold";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      jumpToQuestion(idx);
                      setShowMobilePalette(false);
                    }}
                    className={`pressable h-11 rounded-xl border font-mono text-sm tabular-nums relative flex items-center justify-center cursor-pointer ${styleClass} ${
                      isCurrent ? "ring-2 ring-offset-2 ring-[#1D4ED8]" : ""
                    }`}
                  >
                    {idx + 1}
                    {isMarked && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0.5 right-1 text-[9px] leading-none"
                      >
                        ⚑
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowMobilePalette(false);
                setShowSubmitModal(true);
              }}
              className="pressable w-full min-h-[46px] text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
            >
              Submit Exam ({stats.answered}/{paper.questions.length} Answered)
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="space-y-1.5">
              <h2 id="submit-modal-title" className="font-display text-xl font-bold text-slate-950">
                Submit Your Exam?
              </h2>
              <p className="text-sm text-slate-600">
                Once submitted, your score, accuracy, and complete answer key solutions will be
                calculated immediately.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {stats.answered}
                </div>
                <div className="text-xs text-emerald-800 mt-0.5">Answered</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="font-mono text-xl font-bold text-slate-800 tabular-nums">
                  {paper.questions.length - stats.answered}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">Unanswered</div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="font-mono text-xl font-bold text-amber-700 tabular-nums">
                  {stats.marked}
                </div>
                <div className="text-xs text-amber-800 mt-0.5">Marked</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => {
                  voice.stopAllVoice();
                  finalizeSubmit();
                }}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 id="exit-modal-title" className="font-display text-lg font-bold text-slate-950">
                  Leave Exam Without Submitting?
                </h2>
                <p className="text-sm text-slate-600">
                  Your current responses in this session will not be saved if you exit now.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowExitModal(false)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
              >
                Stay in Exam
              </button>
              <button
                type="button"
                onClick={() => {
                  voice.stopAllVoice();
                  onExit();
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Exit Exam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
