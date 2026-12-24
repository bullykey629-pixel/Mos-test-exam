import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Clock,
  FileScan,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Play,
  Radio,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import {
  formatTime12h,
  getSlotTimingStatus,
  getTodayDateKey,
  timeToMinutes,
} from "../data/bookSchedules";
import { EXAM_CATEGORIES, EXAM_PRESETS } from "../data/examPresets";
import {
  ALL_STATE_JOB_EXAMS,
  STATE_REGIONS,
  StateExamOption,
  StateJobGroup,
  StateRegion,
} from "../data/stateJobExams";
import { ExamPaper, ExamPreset, ScheduledTestSlot } from "../types/exam";
import { PWAInstallButton } from "./PWAInstallButton";

type StudioTab = "state-jobs" | "national" | "custom" | "timeline";

const QUESTION_COUNT_OPTIONS = [
  { count: 10, mins: "10m" },
  { count: 15, mins: "15m" },
  { count: 25, mins: "25m" },
  { count: 50, mins: "45m" },
  { count: 100, mins: "90m" },
] as const;

const QUICK_POPULAR_PICKS = [
  { label: "Rajasthan High Court", tab: "state-jobs" as StudioTab, query: "Rajasthan High Court" },
  { label: "UP Police SI", tab: "state-jobs" as StudioTab, query: "UP Police" },
  { label: "Bihar BPSC", tab: "state-jobs" as StudioTab, query: "Bihar" },
  { label: "Rajasthan RAS", tab: "state-jobs" as StudioTab, query: "Rajasthan" },
  { label: "MP Patwari", tab: "state-jobs" as StudioTab, query: "Madhya Pradesh" },
  { label: "SSC CGL", tab: "national" as StudioTab, query: "SSC CGL" },
] as const;

const STATE_MONOG_COLORS = [
  "bg-[#0F172A] text-white",
  "bg-[#1E3A8A] text-white",
  "bg-[#065F46] text-white",
  "bg-[#1E293B] text-white",
  "bg-[#1D4ED8] text-white",
  "bg-[#0F766E] text-white",
] as const;

interface GenerateExamPayload {
  examName: string;
  category: string;
  subject: string;
  difficulty: "easy" | "moderate" | "exam-level" | "hard";
  questionCount: number;
  language: "english" | "hindi" | "bilingual";
  marksPerQuestion?: number;
  negativeMarking?: number;
  bookTitle?: string;
  chapterTitle?: string;
}

interface HomeCatalogProps {
  candidateName?: string;
  builtInPapers: ExamPaper[];
  savedPaperCount: number;
  attemptCount: number;
  schedule: ScheduledTestSlot[];
  nowMinutes: number;
  notificationsEnabled: boolean;
  liveExamCount: number;
  onlineUsers: number;
  isGenerating: boolean;
  generatingSlotId: string | null;
  generationError: string | null;
  hasActivePass: boolean;
  freeTestsRemaining: number;
  onStartTest: (paper: ExamPaper) => void;
  onViewAnswerKey: (paper: ExamPaper) => void;
  onOpenScanner: () => void;
  onOpenSchedule: () => void;
  onOpenLiveArena: () => void;
  onOpenSubscription: () => void;
  onAppInstalled: () => void;
  onStartScheduledSlot: (slot: ScheduledTestSlot) => Promise<void>;
  onGenerateExam: (payload: GenerateExamPayload, startImmediately: boolean) => Promise<void>;
}

type InstantMatch =
  | {
      key: string;
      kind: "state";
      title: string;
      meta: string;
      stateGroup: StateJobGroup;
      exam: StateExamOption;
    }
  | {
      key: string;
      kind: "national";
      title: string;
      meta: string;
      preset: ExamPreset;
    };

export function HomeCatalog({
  candidateName = "Student",
  builtInPapers,
  savedPaperCount,
  attemptCount,
  schedule,
  nowMinutes,
  notificationsEnabled,
  liveExamCount,
  onlineUsers,
  isGenerating,
  generatingSlotId,
  generationError,
  hasActivePass,
  freeTestsRemaining,
  onStartTest,
  onViewAnswerKey,
  onOpenScanner,
  onOpenSchedule,
  onOpenLiveArena,
  onOpenSubscription,
  onAppInstalled,
  onStartScheduledSlot,
  onGenerateExam,
}: HomeCatalogProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("state-jobs");
  const [heroQuickQuery, setHeroQuickQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  // Shared Question Count & Custom Builder State
  const [examName, setExamName] = useState("SSC CGL Tier-1");
  const [subject, setSubject] = useState("Full Syllabus");
  const [questionCount, setQuestionCount] = useState<number>(15);
  const [difficulty, setDifficulty] = useState<"easy" | "moderate" | "exam-level" | "hard">(
    "exam-level"
  );
  const language = "bilingual" as const;

  // Directory Filter State
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<StateRegion>("All States");
  const [stateSearchQuery, setStateSearchQuery] = useState("");
  const [showAllStates, setShowAllStates] = useState(false);
  const [activeStateExamId, setActiveStateExamId] = useState<string | null>(null);

  const totalStateExamCount = useMemo(
    () => ALL_STATE_JOB_EXAMS.reduce((sum, group) => sum + group.exams.length, 0),
    []
  );

  // Instant Live Autocomplete Suggestions as Student Types
  const instantMatches = useMemo<InstantMatch[]>(() => {
    const q = heroQuickQuery.trim().toLowerCase();
    if (!q) return [];
    const results: InstantMatch[] = [];

    for (const group of ALL_STATE_JOB_EXAMS) {
      const stateHit =
        group.stateName.toLowerCase().includes(q) ||
        group.stateNameHi.toLowerCase().includes(q) ||
        group.stateCode.toLowerCase().includes(q);

      for (const exam of group.exams) {
        const examHit =
          exam.examName.toLowerCase().includes(q) ||
          exam.shortLabel.toLowerCase().includes(q) ||
          exam.subjects.toLowerCase().includes(q);
        if (stateHit || examHit) {
          results.push({
            key: `state-${group.stateCode}-${exam.id}`,
            kind: "state",
            title: `${group.stateName} · ${exam.shortLabel}`,
            meta: `${group.stateNameHi} · +${exam.marksPerQuestion} / -${exam.negativeMarking}`,
            stateGroup: group,
            exam,
          });
          if (results.length >= 4) break;
        }
      }
      if (results.length >= 4) break;
    }

    for (const preset of EXAM_PRESETS) {
      if (
        preset.examName.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q) ||
        preset.subjects.some((s) => s.toLowerCase().includes(q))
      ) {
        results.push({
          key: `nat-${preset.id}`,
          kind: "national",
          title: preset.examName,
          meta: `${preset.category} · +${preset.marksPerQuestion} / -${preset.negativeMarking}`,
          preset,
        });
        if (results.length >= 6) break;
      }
    }

    return results.slice(0, 6);
  }, [heroQuickQuery]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXAM_PRESETS.filter((preset) => {
      const catMatch = selectedCategory === "All" || preset.category === selectedCategory;
      const textMatch =
        !q ||
        preset.examName.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q) ||
        preset.subjects.some((s) => s.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [selectedCategory, searchQuery]);

  const filteredStates = useMemo(() => {
    const q = stateSearchQuery.trim().toLowerCase();
    return ALL_STATE_JOB_EXAMS.filter((group) => {
      const regionMatch = selectedRegion === "All States" || group.region === selectedRegion;
      if (!regionMatch) return false;
      if (!q) return true;
      return (
        group.stateName.toLowerCase().includes(q) ||
        group.stateNameHi.toLowerCase().includes(q) ||
        group.stateCode.toLowerCase().includes(q) ||
        group.exams.some(
          (ex) =>
            ex.examName.toLowerCase().includes(q) ||
            ex.shortLabel.toLowerCase().includes(q) ||
            ex.subjects.toLowerCase().includes(q)
        )
      );
    });
  }, [selectedRegion, stateSearchQuery]);

  const visibleStates =
    showAllStates || selectedRegion !== "All States" || stateSearchQuery.trim().length > 0
      ? filteredStates
      : filteredStates.slice(0, 6);

  const jumpToStudio = (targetTab: StudioTab, query?: string) => {
    setActiveTab(targetTab);
    setSearchFocused(false);
    if (query !== undefined) {
      if (targetTab === "state-jobs") {
        setSelectedRegion("All States");
        setStateSearchQuery(query);
      } else if (targetTab === "national") {
        setSelectedCategory("All");
        setSearchQuery(query);
      } else if (targetTab === "custom") {
        setExamName(query);
      }
    }
    window.setTimeout(() => {
      document.getElementById("exam-studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = heroQuickQuery.trim();
    setSearchFocused(false);
    if (!q) {
      jumpToStudio("state-jobs");
      return;
    }
    const lower = q.toLowerCase();
    const matchesState = ALL_STATE_JOB_EXAMS.some(
      (g) =>
        g.stateName.toLowerCase().includes(lower) ||
        g.stateNameHi.toLowerCase().includes(lower) ||
        g.exams.some(
          (ex) =>
            ex.examName.toLowerCase().includes(lower) ||
            ex.shortLabel.toLowerCase().includes(lower)
        )
    );
    if (matchesState) {
      jumpToStudio("state-jobs", q);
      return;
    }
    const matchesNational = EXAM_PRESETS.some(
      (p) =>
        p.examName.toLowerCase().includes(lower) ||
        p.category.toLowerCase().includes(lower)
    );
    if (matchesNational) {
      jumpToStudio("national", q);
      return;
    }
    jumpToStudio("custom", q);
  };

  const handleCustomSubmit = async (e: FormEvent, startImmediately: boolean) => {
    e.preventDefault();
    if (!examName.trim() || isGenerating) return;
    setActivePresetId(null);
    setActiveStateExamId(null);
    await onGenerateExam(
      {
        examName: examName.trim(),
        category: "Custom",
        subject: subject.trim() || "Full Syllabus",
        difficulty,
        questionCount,
        language,
      },
      startImmediately
    );
  };

  const handlePresetQuickGenerate = async (preset: ExamPreset, startImmediately: boolean) => {
    if (isGenerating) return;
    setActiveStateExamId(null);
    setActivePresetId(preset.id);
    await onGenerateExam(
      {
        examName: preset.examName,
        category: preset.category,
        subject: preset.subjects[0] || "Full Syllabus",
        difficulty: "exam-level",
        questionCount,
        language,
        marksPerQuestion: preset.marksPerQuestion,
        negativeMarking: preset.negativeMarking,
      },
      startImmediately
    );
    setActivePresetId(null);
  };

  const handleStateJobExamStart = async (stateGroup: StateJobGroup, exam: StateExamOption) => {
    if (isGenerating) return;
    setActivePresetId(null);
    setActiveStateExamId(exam.id);
    await onGenerateExam(
      {
        examName: `${stateGroup.stateName} — ${exam.examName}`,
        category: `${stateGroup.stateName} Govt Job`,
        subject: exam.subjects,
        difficulty: "exam-level",
        questionCount,
        language,
        marksPerQuestion: exam.marksPerQuestion,
        negativeMarking: exam.negativeMarking,
      },
      true
    );
    setActiveStateExamId(null);
  };

  const showInstantDropdown = searchFocused && heroQuickQuery.trim().length > 0;
  const firstName = (candidateName || "Student").trim().split(/\s+/)[0] || "Student";
  const canStartWithoutLock = hasActivePass || freeTestsRemaining > 0;

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-7">
      {/* 1. Native App Dark Command Header Card (Greeting + Instant 1-Tap Search + Stats) */}
      <section className="relative bg-[#0F172A] text-white rounded-3xl p-5 sm:p-7 lg:p-8 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300 flex items-center gap-2 flex-wrap">
              <span className="text-[#60A5FA] font-semibold">नमस्ते, {firstName}</span>
              <span aria-hidden="true">·</span>
              <span>28 States + Central Govt. Exams</span>
              <span aria-hidden="true">·</span>
              <span>English + हिन्दी</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-balance">
              Which exam test would you like to take today?
            </h1>
          </div>

          {/* Crisp Unboxed App Stats Strip */}
          <div className="flex items-center gap-5 sm:gap-6 text-xs shrink-0">
            <div>
              <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-white">
                {totalStateExamCount + EXAM_PRESETS.length}+
              </div>
              <div className="text-slate-400">Tests</div>
            </div>
            <div className="w-px h-8 bg-white/15" aria-hidden="true" />
            <div>
              <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-emerald-300">
                {liveExamCount}
              </div>
              <div className="text-slate-400">Live Now</div>
            </div>
            <div className="w-px h-8 bg-white/15" aria-hidden="true" />
            <div>
              <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-white">
                {attemptCount}
              </div>
              <div className="text-slate-400">Completed</div>
            </div>
          </div>
        </div>

        {/* Prominent App Search Bar + Instant Autocomplete */}
        <div className="relative z-20 space-y-3">
          <form
            onSubmit={handleHeroSearch}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 bg-white rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-[#60A5FA] transition-all"
          >
            <div className="relative flex-1 flex items-center min-h-[44px]">
              <Search className="w-4 h-4 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="text"
                value={heroQuickQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  setHeroQuickQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search exam or state (UP Police, BPSC, Patwari, SSC CGL, NEET)..."
                aria-label="Search any state or exam"
                className="w-full px-3 py-2 text-sm text-slate-950 bg-transparent focus:outline-none placeholder:text-slate-400"
              />
              {heroQuickQuery && (
                <button
                  type="button"
                  onClick={() => setHeroQuickQuery("")}
                  aria-label="Clear search"
                  className="p-2 mr-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="pressable inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find Test
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Instant 1-Tap Search Suggestions Dropdown */}
          {showInstantDropdown && (
            <div
              role="listbox"
              aria-label="Instant matching exams"
              className="absolute left-0 right-0 top-[62px] bg-white text-slate-950 border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-panel-enter"
            >
              {instantMatches.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {instantMatches.map((match) => (
                    <div
                      key={match.key}
                      className="px-4 py-3 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-950 truncate">
                          {match.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{match.meta}</p>
                      </div>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSearchFocused(false);
                          if (match.kind === "state") {
                            void handleStateJobExamStart(match.stateGroup, match.exam);
                          } else {
                            void handlePresetQuickGenerate(match.preset, true);
                          }
                        }}
                        className="pressable inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {canStartWithoutLock ? (
                          <Play className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        Start ({questionCount}Q)
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-4 flex items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-slate-600 truncate">
                    Create custom test for{" "}
                    <strong className="text-slate-950">“{heroQuickQuery.trim()}”</strong>
                  </p>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      jumpToStudio("custom", heroQuickQuery.trim());
                    }}
                    className="pressable px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Create Test
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quick 1-Tap Popular Exam Shortcuts */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
            <span className="text-xs text-slate-400 font-medium whitespace-nowrap shrink-0">
              Popular:
            </span>
            {QUICK_POPULAR_PICKS.map((pick) => (
              <button
                key={pick.label}
                type="button"
                onClick={() => jumpToStudio(pick.tab, pick.query)}
                className="pressable px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                {pick.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. 4-Tile Native App Quick Launcher Grid */}
      <section
        aria-label="App quick launcher"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <button
          type="button"
          onClick={() => jumpToStudio("state-jobs")}
          className={`pressable text-left p-4 sm:p-5 rounded-2xl border bg-white transition-all flex items-center gap-3.5 cursor-pointer ${
            activeTab === "state-jobs"
              ? "border-[#2563EB] shadow-sm ring-1 ring-[#2563EB]/20"
              : "border-slate-200/90 hover:border-slate-300 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          }`}
        >
          <span className="w-11 h-11 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-sm sm:text-base font-bold text-slate-950 truncate">
              State Jobs
            </span>
            <span className="block text-xs text-slate-500 truncate mt-0.5">
              All 28 States + UTs
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => jumpToStudio("national")}
          className={`pressable text-left p-4 sm:p-5 rounded-2xl border bg-white transition-all flex items-center gap-3.5 cursor-pointer ${
            activeTab === "national"
              ? "border-[#2563EB] shadow-sm ring-1 ring-[#2563EB]/20"
              : "border-slate-200/90 hover:border-slate-300 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          }`}
        >
          <span className="w-11 h-11 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-sm sm:text-base font-bold text-slate-950 truncate">
              Central Exams
            </span>
            <span className="block text-xs text-slate-500 truncate mt-0.5">
              SSC, UPSC, NEET
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenLiveArena}
          className="pressable text-left p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-slate-300 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all flex items-center gap-3.5 cursor-pointer"
        >
          <span className="w-11 h-11 rounded-2xl bg-[#059669] text-white flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-sm sm:text-base font-bold text-slate-950 truncate">
              Live Tests
            </span>
            <span className="block text-xs text-slate-500 truncate mt-0.5">
              {liveExamCount} live · {onlineUsers} online
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenScanner}
          className="pressable text-left p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-slate-300 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all flex items-center gap-3.5 cursor-pointer"
        >
          <span className="w-11 h-11 rounded-2xl bg-[#D97706] text-white flex items-center justify-center shrink-0">
            <FileScan className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-sm sm:text-base font-bold text-slate-950 truncate">
              Scan Paper
            </span>
            <span className="block text-xs text-slate-500 truncate mt-0.5">
              Photo / PDF to CBT
            </span>
          </span>
        </button>
      </section>

      {/* 3. Interactive App Exam Studio */}
      <section id="exam-studio" className="space-y-5 scroll-mt-16">
        {/* App Segmented Switcher + Shared Test Length Selector */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div
            role="tablist"
            aria-label="Exam Studio Categories"
            className="flex items-center gap-1 p-1 bg-[#F4F6FA] rounded-xl overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "state-jobs"}
              onClick={() => setActiveTab("state-jobs")}
              className={`pressable inline-flex items-center gap-2 px-4 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "state-jobs"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <MapPin className="w-4 h-4 text-[#2563EB]" />
              State Govt. Jobs
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "national"}
              onClick={() => setActiveTab("national")}
              className={`pressable inline-flex items-center gap-2 px-4 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "national"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <GraduationCap className="w-4 h-4 text-[#2563EB]" />
              Central & National
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "custom"}
              onClick={() => setActiveTab("custom")}
              className={`pressable inline-flex items-center gap-2 px-4 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "custom"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <Layers className="w-4 h-4 text-[#2563EB]" />
              Custom Test
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "timeline"}
              onClick={() => setActiveTab("timeline")}
              className={`pressable inline-flex items-center gap-2 px-4 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "timeline"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <CalendarClock className="w-4 h-4 text-[#2563EB]" />
              Daily & Live
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 px-1">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Questions:
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F6FA] rounded-xl overflow-x-auto no-scrollbar">
              {QUESTION_COUNT_OPTIONS.map((item) => {
                const active = questionCount === item.count;
                return (
                  <button
                    key={item.count}
                    type="button"
                    onClick={() => setQuestionCount(item.count)}
                    title={`${item.count} Questions (~${item.mins})`}
                    className={`pressable px-2.5 sm:px-3 min-h-[34px] text-xs font-mono font-semibold rounded-lg tabular-nums whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#0F172A] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    {item.count}Q
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Global Generation Error */}
        {generationError && (
          <div
            role="alert"
            className="px-4 py-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <span>{generationError}</span>
            {(generationError.includes("रीलोड") ||
              generationError.includes("Refresh") ||
              generationError.includes("refresh") ||
              generationError.includes("interrupted")) && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="shrink-0 px-3.5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer transition-colors"
              >
                Refresh / Reconnect
              </button>
            )}
          </div>
        )}

        {/* TAB 1: All-India State Govt. Job Exams (App Monogram Cards) */}
        {activeTab === "state-jobs" && (
          <div className="space-y-5 animate-panel-enter">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                  All-India State Govt. Job Exams
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  All 28 States + Union Territories · Police, Patwari, PSC, TET &amp; Clerk ·{" "}
                  <span
                    className={
                      hasActivePass || freeTestsRemaining > 0
                        ? "text-[#059669] font-semibold"
                        : "text-slate-700 font-semibold"
                    }
                  >
                    {hasActivePass
                      ? "Pass Active"
                      : freeTestsRemaining > 0
                        ? `${freeTestsRemaining} Free Test${freeTestsRemaining > 1 ? "s" : ""} Left · Subscription After`
                        : "2 Free Tests Used · Pass from ₹1 Autopay"}
                  </span>
                </p>
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={stateSearchQuery}
                  onChange={(e) => setStateSearchQuery(e.target.value)}
                  placeholder="Search state or exam (UP, Bihar)..."
                  aria-label="Search state or state exam"
                  className="w-full pl-10 pr-9 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
                {stateSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setStateSearchQuery("")}
                    aria-label="Clear state search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Region Filter Row */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {STATE_REGIONS.map((region) => {
                const active = selectedRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setSelectedRegion(region)}
                    className={`pressable px-4 min-h-[38px] text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-[#0F172A] text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-950"
                    }`}
                  >
                    {region}
                  </button>
                );
              })}
            </div>

            {visibleStates.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  No state exams found for “{stateSearchQuery}”.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStateSearchQuery("");
                      setSelectedRegion("All States");
                    }}
                    className="pressable px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    Show All States
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStudio("custom", stateSearchQuery)}
                    className="pressable px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
                  >
                    Create Custom Test for “{stateSearchQuery}”
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleStates.map((stateGroup, idx) => {
                    const monoTone = STATE_MONOG_COLORS[idx % STATE_MONOG_COLORS.length];
                    return (
                      <article
                        key={stateGroup.stateCode}
                        className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-all"
                      >
                        <div className="flex items-center gap-3.5 pb-3.5 border-b border-slate-100">
                          <span
                            aria-hidden="true"
                            className={`w-11 h-11 rounded-2xl font-mono text-sm font-bold flex items-center justify-center shrink-0 ${monoTone}`}
                          >
                            {stateGroup.stateCode.slice(0, 2)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-display text-base font-bold text-slate-950 truncate leading-snug">
                              {stateGroup.stateName}
                            </h3>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {stateGroup.stateNameHi} ·{" "}
                              <span className="font-mono tabular-nums">
                                {stateGroup.exams.length} Tests
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-100 flex-1">
                          {stateGroup.exams.map((exam) => {
                            const loadingThis = isGenerating && activeStateExamId === exam.id;
                            return (
                              <div
                                key={exam.id}
                                className="flex items-center justify-between gap-3 py-3 first:pt-0.5 last:pb-0.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-slate-900 truncate">
                                    {exam.shortLabel}
                                  </p>
                                  <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                                    +{exam.marksPerQuestion} / -{exam.negativeMarking} ·{" "}
                                    {questionCount}Q
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  disabled={isGenerating}
                                  onClick={() => void handleStateJobExamStart(stateGroup, exam)}
                                  className="pressable inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                                >
                                  {loadingThis ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : canStartWithoutLock ? (
                                    <Play className="w-3 h-3" />
                                  ) : (
                                    <Lock className="w-3 h-3" />
                                  )}
                                  Start
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {selectedRegion === "All States" &&
                  !stateSearchQuery.trim() &&
                  filteredStates.length > 6 && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAllStates((prev) => !prev)}
                        className="pressable inline-flex items-center gap-2 px-6 min-h-[44px] text-sm font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-xs cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-4 h-4 text-slate-500 transition-transform ${
                            showAllStates ? "rotate-180" : ""
                          }`}
                        />
                        {showAllStates
                          ? "Show Fewer States"
                          : `View All ${filteredStates.length} States & Union Territories`}
                      </button>
                    </div>
                  )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: Central & National Exams + Ready-to-Take Instant Papers */}
        {activeTab === "national" && (
          <div className="space-y-8 animate-panel-enter">
            {/* Instant Ready-to-Take Mock Papers */}
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-950">
                  Instant Ready-to-Take Tests
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  बिना इंतज़ार तुरंत शुरू करें ({savedPaperCount + builtInPapers.length} तैयार)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {builtInPapers.map((paper) => (
                  <article
                    key={paper.id}
                    className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-5 flex flex-col justify-between gap-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-all"
                  >
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-slate-500 flex items-center gap-2 flex-wrap">
                        <span className="text-[#2563EB] font-semibold">{paper.examCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{paper.questions.length} Qs</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {paper.suggestedDurationMinutes} min
                        </span>
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-slate-950 leading-snug">
                        {paper.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {paper.summaryNote}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => onStartTest(paper)}
                        className="pressable flex-1 inline-flex items-center justify-center gap-2 px-4 min-h-[42px] text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        {canStartWithoutLock ? (
                          <Play className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        Start Test
                      </button>
                      <button
                        type="button"
                        onClick={() => onViewAnswerKey(paper)}
                        className="pressable px-3.5 min-h-[42px] text-xs font-medium text-slate-700 hover:text-slate-950 bg-[#F4F6FA] hover:bg-slate-200/70 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Key
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* National & Central Exam Directory */}
            <div className="space-y-4 pt-4 border-t border-slate-200/80">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Central & National Exams
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Fresh{" "}
                    <span className="font-mono font-semibold text-slate-800">{questionCount}Q</span>{" "}
                    mock tests for SSC, UPSC, NEET, JEE, Railway & Banking.
                  </p>
                </div>

                <div className="relative w-full lg:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search SSC, UPSC, NEET..."
                    aria-label="Search central exam or subject"
                    className="w-full pl-10 pr-9 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear central exam search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {EXAM_CATEGORIES.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`pressable px-4 min-h-[38px] text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-[#0F172A] text-white"
                          : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-950"
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              {filteredPresets.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <SlidersHorizontal className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-medium text-slate-800">
                    No preset found for “{searchQuery}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => jumpToStudio("custom", searchQuery)}
                    className="pressable inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] rounded-xl cursor-pointer"
                  >
                    Create Custom Test for “{searchQuery}”
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredPresets.map((preset) => {
                    const loadingThis = isGenerating && activePresetId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-all"
                      >
                        <div className="space-y-2">
                          <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-700">{preset.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              +{preset.marksPerQuestion} / -{preset.negativeMarking}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums font-semibold text-slate-900">{questionCount}Q</span>
                            {questionCount === 50 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#2563EB] font-medium">4 Sections (13+13+12+12)</span>
                              </>
                            )}
                            {questionCount === 100 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#2563EB] font-medium">Full CBT (25×4 Sections)</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display text-base sm:text-lg font-bold text-slate-950">
                            {preset.examName}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {preset.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => void handlePresetQuickGenerate(preset, true)}
                            className="pressable flex-1 inline-flex items-center justify-center gap-2 px-3.5 min-h-[40px] text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#2563EB] rounded-xl whitespace-nowrap disabled:opacity-50 cursor-pointer"
                          >
                            {loadingThis ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Building...
                              </>
                            ) : (
                              <>
                                {canStartWithoutLock ? (
                                  <Play className="w-3.5 h-3.5" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" />
                                )}
                                Start Test
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => {
                              setExamName(preset.examName);
                              setSubject(preset.subjects[0] || "Full Syllabus");
                              setActiveTab("custom");
                            }}
                            className="pressable px-3.5 min-h-[40px] text-xs font-medium text-slate-700 hover:text-slate-950 bg-[#F4F6FA] hover:bg-slate-200/70 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Focused Custom Any-Exam Builder */}
        {activeTab === "custom" && (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 space-y-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] animate-panel-enter">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-xs font-medium text-[#2563EB] mb-1">
                Custom CBT Generator · 5 to 100 Questions
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                किसी भी परीक्षा का कस्टम टेस्ट बनाएं
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                NDA, CTET, UP Lekhpal, Bihar Daroga, Class 10/12 या किसी भी विषय का नाम लिखें।
              </p>
            </div>

            <form onSubmit={(e) => handleCustomSubmit(e, true)} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 space-y-1.5">
                  <label
                    htmlFor="exam-name-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Exam Name
                  </label>
                  <input
                    id="exam-name-input"
                    type="text"
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. UP Police SI, BPSC TRE, Class 12 Physics"
                    className="w-full px-3.5 py-3 text-sm text-slate-950 bg-[#F4F6FA] border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                    required
                  />
                </div>

                <div className="md:col-span-3 space-y-1.5">
                  <label
                    htmlFor="subject-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Subject / Topic
                  </label>
                  <input
                    id="subject-input"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Full Syllabus, Maths, Polity..."
                    className="w-full px-3.5 py-3 text-sm text-slate-950 bg-[#F4F6FA] border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label
                    htmlFor="q-count-select"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Questions
                  </label>
                  <select
                    id="q-count-select"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3 py-3 text-sm font-mono tabular-nums text-slate-950 bg-[#F4F6FA] border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#2563EB]"
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                    <option value={25}>25 Questions</option>
                    <option value={50}>50 Questions</option>
                    <option value={100}>100 Questions</option>
                  </select>
                </div>

                <div className="md:col-span-3 space-y-1.5">
                  <label
                    htmlFor="difficulty-select"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Difficulty
                  </label>
                  <select
                    id="difficulty-select"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as "easy" | "moderate" | "exam-level" | "hard")
                    }
                    className="w-full px-3 py-3 text-sm text-slate-950 bg-[#F4F6FA] border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#2563EB]"
                  >
                    <option value="easy">Foundation (Easy)</option>
                    <option value="moderate">Practice (Moderate)</option>
                    <option value="exam-level">Real Exam Level</option>
                    <option value="hard">Rank Booster (Hard)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  Bilingual (English + हिन्दी), verified answer key, negative marking और विस्तृत हल के साथ।
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isGenerating || !examName.trim()}
                    onClick={(e) => handleCustomSubmit(e, false)}
                    className="pressable inline-flex items-center gap-2 px-4 min-h-[44px] text-sm font-semibold text-slate-800 bg-[#F4F6FA] hover:bg-slate-200/70 rounded-xl whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-slate-500" />
                    Answer Key
                  </button>
                  <button
                    type="submit"
                    disabled={isGenerating || !examName.trim()}
                    className="pressable inline-flex items-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    {isGenerating && !activePresetId && !activeStateExamId ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Building {questionCount} Qs...
                      </>
                    ) : (
                      <>
                        {canStartWithoutLock ? (
                          <Play className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                        Start CBT Test
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: Today's Daily Schedule & Live Arena Hub */}
        {activeTab === "timeline" && (
          <div className="space-y-6 animate-panel-enter">
            {/* Live Arena & Install App Strip */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669]">
                    <Radio className="w-3.5 h-3.5" />
                    {liveExamCount} Live Exams Open
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{onlineUsers} online</span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950">
                  All-India Live Exam Rooms & Mobile App Install
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                  पूरे भारत के छात्रों के साथ लाइव टेस्ट दें और Mock Test ऐप अपने फ़ोन में इंस्टॉल करें।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <PWAInstallButton
                  onInstalled={onAppInstalled}
                  variant="outline"
                  label="Install App"
                />
                <button
                  type="button"
                  onClick={onOpenLiveArena}
                  className="pressable inline-flex items-center gap-2 px-4 min-h-[42px] text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5" />
                  Join Live Tests
                </button>
              </div>
            </div>

            {/* Today's Book-Synced Schedule */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950">
                    Today’s Test Timetable
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <Bell className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Daily Alerts: {notificationsEnabled ? "ON" : "OFF"}</span>
                    <span aria-hidden="true">·</span>
                    <span>Synced with your book chapters</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onOpenSchedule}
                  className="pressable inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-semibold text-[#2563EB] bg-white hover:bg-blue-50 border border-slate-200 rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  Manage Schedule
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[...schedule]
                  .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
                  .slice(0, 4)
                  .map((slot) => {
                    const todayKey = getTodayDateKey();
                    const status = getSlotTimingStatus(slot, nowMinutes, todayKey);
                    const loadingThis = isGenerating && generatingSlotId === slot.id;

                    return (
                      <article
                        key={slot.id}
                        className={`p-5 rounded-2xl border bg-white flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
                          status === "live"
                            ? "border-[#2563EB] ring-1 ring-[#2563EB]/20"
                            : "border-slate-200/90"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="text-xs font-mono font-bold tabular-nums text-slate-950 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                            {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                          </div>
                          <p className="text-sm font-semibold text-slate-950">{slot.subject}</p>
                          {slot.chapterTitle && (
                            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                              {slot.chapterTitle}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <span
                            className={`text-[11px] font-semibold ${
                              status === "live"
                                ? "text-[#2563EB]"
                                : status === "completed"
                                  ? "text-[#059669]"
                                  : status === "missed"
                                    ? "text-amber-700"
                                    : "text-slate-500"
                            }`}
                          >
                            {status === "live"
                              ? "LIVE NOW"
                              : status === "completed"
                                ? "DONE"
                                : status === "missed"
                                  ? "ENDED"
                                  : "UPCOMING"}
                          </span>

                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => void onStartScheduledSlot(slot)}
                            className="pressable inline-flex items-center gap-1.5 px-3.5 min-h-[36px] text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#2563EB] rounded-xl whitespace-nowrap disabled:opacity-50 cursor-pointer"
                          >
                            {loadingThis ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : canStartWithoutLock ? (
                              <Play className="w-3 h-3" />
                            ) : (
                              <Lock className="w-3 h-3" />
                            )}
                            {status === "live" ? "Start" : "Practice"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. Compact App Pass Banner (Only when locked) */}
      {!hasActivePass && (
        <section
          onClick={onOpenSubscription}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenSubscription();
            }
          }}
          className="pressable bg-white border border-slate-200/90 hover:border-[#2563EB]/40 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] cursor-pointer"
        >
          <div className="flex items-center gap-4 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold text-slate-950 truncate">
                Mock Test All-Exam Pass — ₹51/mo · ₹599/yr · ₹1 Autopay
              </p>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                सभी 28 राज्यों की सरकारी नौकरी व राष्ट्रीय परीक्षाएं अनलॉक करें (1 माह ₹699 ऑटोपे नियम सहित)
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-4 min-h-[40px] text-xs font-semibold text-white bg-[#2563EB] rounded-xl whitespace-nowrap shrink-0">
            Plans
            <ChevronRight className="w-4 h-4" />
          </span>
        </section>
      )}
    </div>
  );
}
