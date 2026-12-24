import {
  Bell,
  BellOff,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import {
  formatTime12h,
  getSlotTimingStatus,
  getTodayDateKey,
  timeToMinutes,
} from "../data/bookSchedules";
import {
  BookPlan,
  NotificationLogItem,
  NotificationSettings,
  ScheduledTestSlot,
} from "../types/exam";
import {
  createJobId,
  runServerJob,
  ServerProgressSnapshot,
} from "../utils/api";
import { ServerProgressOverlay } from "./ServerProgressModal";

interface DailyScheduleViewProps {
  nowMinutes: number;
  books: BookPlan[];
  schedule: ScheduledTestSlot[];
  notifSettings: NotificationSettings;
  notifLog: NotificationLogItem[];
  browserPermission: NotificationPermission | "unsupported";
  isGeneratingTest: boolean;
  generatingSlotId: string | null;
  generationError: string | null;
  onUpdateNotifSettings: (next: NotificationSettings) => void;
  onRequestBrowserPermission: () => Promise<void>;
  onSendTestNotification: () => void;
  onMarkAllNotificationsRead: () => void;
  onAddSlot: (slot: ScheduledTestSlot) => void;
  onToggleSlotNotify: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onStartScheduledTest: (slot: ScheduledTestSlot) => Promise<void>;
  onAddBookPlan: (book: BookPlan, scheduleTime?: { startTime: string; endTime: string }) => void;
  onAdvanceBookChapter: (bookId: string) => void;
  onSelectBookChapter: (bookId: string, chapterIndex: number) => void;
  onDeleteBook: (bookId: string) => void;
  onStartBookChapterTest: (book: BookPlan, chapterIndex: number) => Promise<void>;
}

export function DailyScheduleView({
  nowMinutes,
  books,
  schedule,
  notifSettings,
  notifLog,
  browserPermission,
  isGeneratingTest,
  generatingSlotId,
  generationError,
  onUpdateNotifSettings,
  onRequestBrowserPermission,
  onSendTestNotification,
  onMarkAllNotificationsRead,
  onAddSlot,
  onToggleSlotNotify,
  onDeleteSlot,
  onStartScheduledTest,
  onAddBookPlan,
  onAdvanceBookChapter,
  onSelectBookChapter,
  onDeleteBook,
  onStartBookChapterTest,
}: DailyScheduleViewProps) {
  const todayKey = getTodayDateKey();
  const [rightTab, setRightTab] = useState<"books" | "alerts">("books");
  const [showAddSlotForm, setShowAddSlotForm] = useState(false);

  // Add Slot form state
  const [slotStart, setSlotStart] = useState("16:00");
  const [slotEnd, setSlotEnd] = useState("17:00");
  const [slotBookId, setSlotBookId] = useState<string>(books[0]?.id ?? "");
  const [slotSubject, setSlotSubject] = useState("");
  const [slotExamName, setSlotExamName] = useState("Daily Book Chapter Test");
  const [slotQuestions, setSlotQuestions] = useState(10);
  const [slotLang, setSlotLang] = useState<"english" | "hindi" | "bilingual">("bilingual");

  // Add Custom Book form state
  const [showAddBookForm, setShowAddBookForm] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookSubject, setNewBookSubject] = useState("");
  const [newBookExam, setNewBookExam] = useState("SSC / UPSC / State Exam");
  const [newBookLang, setNewBookLang] = useState<"english" | "hindi" | "bilingual">("bilingual");
  const [newBookStartTime, setNewBookStartTime] = useState("18:00");
  const [newBookEndTime, setNewBookEndTime] = useState("19:00");
  const [isCreatingBook, setIsCreatingBook] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  const sortedSchedule = useMemo(() => {
    return [...schedule].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [schedule]);

  const unreadCount = useMemo(() => notifLog.filter((n) => !n.read).length, [notifLog]);

  const todayDisplay = useMemo(() => {
    return new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  const currentClockDisplay = useMemo(() => {
    const h = Math.floor(nowMinutes / 60);
    const m = nowMinutes % 60;
    return formatTime12h(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  }, [nowMinutes]);

  const liveCount = sortedSchedule.filter(
    (s) => getSlotTimingStatus(s, nowMinutes, todayKey) === "live"
  ).length;
  const completedCount = sortedSchedule.filter(
    (s) => getSlotTimingStatus(s, nowMinutes, todayKey) === "completed"
  ).length;

  const handleCreateSlot = (e: FormEvent) => {
    e.preventDefault();
    if (timeToMinutes(slotEnd) <= timeToMinutes(slotStart)) return;

    const linkedBook = books.find((b) => b.id === slotBookId);
    const activeChapter = linkedBook?.chapters[linkedBook.activeChapterIndex];

    const newSlot: ScheduledTestSlot = {
      id: `slot-${Date.now()}`,
      dateKey: "daily",
      startTime: slotStart,
      endTime: slotEnd,
      subject: slotSubject.trim() || linkedBook?.subject || "General Studies",
      examName: slotExamName.trim() || linkedBook?.examTarget || "Daily Scheduled Test",
      bookId: linkedBook?.id,
      bookTitle: linkedBook?.bookTitle,
      chapterTitle: activeChapter
        ? `Ch. ${activeChapter.chapterNumber}: ${activeChapter.title}`
        : undefined,
      questionCount: slotQuestions,
      language: slotLang,
      notifyEnabled: true,
    };

    onAddSlot(newSlot);
    setShowAddSlotForm(false);
    setSlotSubject("");
  };

  const [bookProgress, setBookProgress] = useState<ServerProgressSnapshot>({
    percent: 0,
    stage: "",
    completedQuestions: 0,
    totalQuestions: 0,
    done: false,
  });

  const handleCreateBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim() || isCreatingBook) return;
    setBookError(null);
    setIsCreatingBook(true);
    const jobId = createJobId("book");

    try {
      const data = await runServerJob<{ bookPlan?: BookPlan; error?: string }>(
        "/api/generate-book-plan",
        {
          bookTitle: newBookTitle.trim(),
          subject: newBookSubject.trim(),
          examTarget: newBookExam.trim(),
          language: newBookLang,
        },
        setBookProgress,
        { jobId, maxWaitMs: 120_000 }
      );
      if (!data?.bookPlan) {
        throw new Error(data?.error || "Could not create textbook syllabus.");
      }

      setBookProgress({
        percent: 100,
        stage: "किताब का सिलेबस तैयार है! (Textbook syllabus ready!)",
        completedQuestions: 0,
        totalQuestions: 0,
        done: true,
      });

      const validWindow =
        timeToMinutes(newBookEndTime) > timeToMinutes(newBookStartTime)
          ? { startTime: newBookStartTime, endTime: newBookEndTime }
          : undefined;

      await new Promise((resolve) => window.setTimeout(resolve, 250));
      onAddBookPlan(data.bookPlan as BookPlan, validWindow);
      setNewBookTitle("");
      setNewBookSubject("");
      setShowAddBookForm(false);
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "Failed to generate book chapters.");
    } finally {
      setIsCreatingBook(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <ServerProgressOverlay
        visible={isCreatingBook}
        title="Building Textbook Study & Test Plan"
        subtitle={newBookTitle.trim() || "Textbook Syllabus"}
        progress={bookProgress}
      />
      {/* Page Title & Live Clock Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#1D4ED8] flex items-center gap-2">
            <span>{todayDisplay}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold tabular-nums">{currentClockDisplay}</span>
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-950 tracking-tight">
            Daily Test Timeline & Book Syllabus Updater
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Every day’s tests stay automatically updated according to your selected books, with
            fixed start–end time windows and timely subject reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSendTestNotification}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Send Reminder Preview
          </button>
          <button
            type="button"
            onClick={() => setShowAddSlotForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Daily Time Slot
          </button>
        </div>
      </div>

      {/* Notification Control Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            {notifSettings.enabled ? (
              <Bell className="w-5 h-5 text-[#1D4ED8]" />
            ) : (
              <BellOff className="w-5 h-5 text-slate-500" />
            )}
          </div>
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-950">
              App Test Notifications: {notifSettings.enabled ? "ON" : "OFF"}
            </h2>
            <p className="text-xs text-slate-600">
              Alerts notify you before and during every scheduled subject window (start time to end
              time) and when your book chapter updates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onUpdateNotifSettings({ ...notifSettings, enabled: !notifSettings.enabled })
            }
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              notifSettings.enabled
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-slate-100 border-slate-300 text-slate-700"
            }`}
          >
            {notifSettings.enabled ? "✓ Notifications ON" : "Notifications OFF"}
          </button>

          {browserPermission !== "unsupported" && (
            <button
              type="button"
              onClick={onRequestBrowserPermission}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                browserPermission === "granted" && notifSettings.browserAlertsEnabled
                  ? "bg-blue-50 border-blue-300 text-[#1D4ED8]"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {browserPermission === "granted" && notifSettings.browserAlertsEnabled
                ? "✓ Browser Alerts Enabled"
                : browserPermission === "denied"
                  ? "Browser Blocked (In-App Active)"
                  : "Enable Browser Pop-ups"}
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onUpdateNotifSettings({ ...notifSettings, soundEnabled: !notifSettings.soundEnabled })
            }
            aria-label="Toggle notification sound chime"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap cursor-pointer"
          >
            {notifSettings.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
            {notifSettings.soundEnabled ? "Sound ON" : "Muted"}
          </button>

          <select
            aria-label="Reminder lead time"
            value={notifSettings.remindBeforeMinutes}
            onChange={(e) =>
              onUpdateNotifSettings({
                ...notifSettings,
                remindBeforeMinutes: Number(e.target.value),
              })
            }
            className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value={5}>Remind 5 min before</option>
            <option value={15}>Remind 15 min before</option>
            <option value={30}>Remind 30 min before</option>
          </select>
        </div>
      </section>

      {generationError && (
        <div
          role="alert"
          className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{generationError}</span>
          {(generationError.includes("रीलोड") ||
            generationError.includes("Refresh") ||
            generationError.includes("refresh") ||
            generationError.includes("interrupted")) && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="shrink-0 px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer transition-colors"
            >
              Refresh / Reconnect
            </button>
          )}
        </div>
      )}

      {/* Add Daily Time Slot Inline Form */}
      {showAddSlotForm && (
        <form
          onSubmit={handleCreateSlot}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Schedule New Daily Test Window
            </h2>
            <button
              type="button"
              onClick={() => setShowAddSlotForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label htmlFor="slot-start" className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time
              </label>
              <input
                id="slot-start"
                type="time"
                value={slotStart}
                onChange={(e) => setSlotStart(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="slot-end" className="block text-xs font-semibold text-slate-700 mb-1">
                End Time
              </label>
              <input
                id="slot-end"
                type="time"
                value={slotEnd}
                onChange={(e) => setSlotEnd(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="slot-book" className="block text-xs font-semibold text-slate-700 mb-1">
                Link Book (Auto-Updates Chapter)
              </label>
              <select
                id="slot-book"
                value={slotBookId}
                onChange={(e) => setSlotBookId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="">Custom Subject (No Book)</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookTitle} — Ch. {b.activeChapterIndex + 1}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="slot-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                Subject Name
              </label>
              <input
                id="slot-subject"
                type="text"
                value={slotSubject}
                onChange={(e) => setSlotSubject(e.target.value)}
                placeholder="Auto from book"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="slot-lang" className="block text-xs font-semibold text-slate-700 mb-1">
                Language
              </label>
              <select
                id="slot-lang"
                value={slotLang}
                onChange={(e) =>
                  setSlotLang(e.target.value as "english" | "hindi" | "bilingual")
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="bilingual">Bilingual (English + हिन्दी)</option>
                <option value="english">English</option>
                <option value="hindi">हिन्दी (Hindi)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
                Exam Title:
                <input
                  type="text"
                  value={slotExamName}
                  onChange={(e) => setSlotExamName(e.target.value)}
                  className="px-3 py-1.5 text-xs font-normal bg-slate-50 border border-slate-300 rounded-lg w-48"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
                Questions:
                <select
                  value={slotQuestions}
                  onChange={(e) => setSlotQuestions(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                >
                  <option value={5}>5 Qs</option>
                  <option value={10}>10 Qs</option>
                  <option value={15}>15 Qs</option>
                  <option value={20}>20 Qs</option>
                  <option value={25}>25 Qs</option>
                  <option value={50}>50 Qs</option>
                  <option value={100}>100 Qs</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={timeToMinutes(slotEnd) <= timeToMinutes(slotStart)}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Save to Daily Timeline
            </button>
          </div>
        </form>
      )}

      {/* Main Two-Zone Split: Daily Timeline (Left 7 cols) + Book Updater & Alerts (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Zone: Today's Test Timeline */}
        <section className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-950">
                Today’s Test Timeline ({sortedSchedule.length} Slots)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {liveCount} Live Now · {completedCount} Completed Today
              </p>
            </div>
          </div>

          {sortedSchedule.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <CalendarClock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">No daily test slots scheduled</p>
              <p className="text-xs text-slate-500">
                Click "Add Daily Time Slot" to set a fixed start and end time for each subject.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedSchedule.map((slot) => {
                const status = getSlotTimingStatus(slot, nowMinutes, todayKey);
                const startMin = timeToMinutes(slot.startTime);
                const endMin = timeToMinutes(slot.endTime);
                const minsUntilStart = startMin - nowMinutes;
                const minsLeft = endMin - nowMinutes;
                const isLoadingThis = isGeneratingTest && generatingSlotId === slot.id;

                return (
                  <article
                    key={slot.id}
                    className={`bg-white border rounded-xl p-5 space-y-4 transition-colors ${
                      status === "live"
                        ? "border-[#1D4ED8] ring-1 ring-[#1D4ED8]/20"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 text-sm font-mono font-bold text-slate-950 tabular-nums">
                        <Clock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                        <span>
                          {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-semibold">
                        {status === "live" && (
                          <span className="text-[#1D4ED8] flex items-center gap-1">
                            <Play className="w-3.5 h-3.5" />
                            LIVE NOW · {minsLeft} min left
                          </span>
                        )}
                        {status === "upcoming" && (
                          <span className="text-slate-600 flex items-center gap-1">
                            <CalendarClock className="w-3.5 h-3.5" />
                            UPCOMING · Starts in{" "}
                            {minsUntilStart >= 60
                              ? `${Math.floor(minsUntilStart / 60)}h ${minsUntilStart % 60}m`
                              : `${minsUntilStart}m`}
                          </span>
                        )}
                        {status === "completed" && (
                          <span className="text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            COMPLETED TODAY
                          </span>
                        )}
                        {status === "missed" && (
                          <span className="text-amber-700 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            WINDOW ENDED
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-800">{slot.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{slot.examName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{slot.questionCount} Qs</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {slot.language === "bilingual"
                            ? "Bilingual (English + हिन्दी)"
                            : slot.language === "hindi"
                              ? "हिन्दी"
                              : "English"}
                        </span>
                      </div>

                      {slot.bookTitle && (
                        <p className="text-sm font-medium text-slate-900 flex items-center gap-2 pt-0.5">
                          <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />
                          <span>
                            {slot.bookTitle}
                            {slot.chapterTitle ? ` — ${slot.chapterTitle}` : ""}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSlotNotify(slot.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            slot.notifyEnabled
                              ? "bg-slate-50 border-slate-200 text-slate-700"
                              : "bg-white border-slate-200 text-slate-400"
                          }`}
                        >
                          {slot.notifyEnabled ? (
                            <>
                              <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              Alert ON
                            </>
                          ) : (
                            <>
                              <BellOff className="w-3.5 h-3.5" />
                              Muted
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteSlot(slot.id)}
                          aria-label={`Remove ${slot.subject} slot`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isGeneratingTest}
                        onClick={() => onStartScheduledTest(slot)}
                        className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer ${
                          status === "live"
                            ? "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                            : "bg-slate-900 hover:bg-[#1D4ED8] text-white"
                        }`}
                      >
                        {isLoadingThis ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Preparing Chapter Test...
                          </>
                        ) : status === "live" ? (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Start Live Test Now
                          </>
                        ) : status === "completed" ? (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Re-attempt Test
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Practice Test Early
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Zone: Book Syllabus Auto-Updater & Notification Feed */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setRightTab("books")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  rightTab === "books"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                Book Syllabus ({books.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab("alerts")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  rightTab === "alerts"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
              </button>
            </div>

            {rightTab === "books" ? (
              <button
                type="button"
                onClick={() => setShowAddBookForm((prev) => !prev)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-white hover:bg-blue-50 border border-[#1D4ED8]/30 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Book
              </button>
            ) : (
              notifLog.length > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllNotificationsRead}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  Mark all read
                </button>
              )
            )}
          </div>

          {rightTab === "books" ? (
            <div className="space-y-4">
              {showAddBookForm && (
                <form
                  onSubmit={handleCreateBook}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-950">
                      Add Any Textbook for Daily Auto-Tests
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddBookForm(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label htmlFor="book-title-in" className="block text-xs font-semibold text-slate-700 mb-1">
                        Book Name (Kitab ka Naam)
                      </label>
                      <input
                        id="book-title-in"
                        type="text"
                        required
                        value={newBookTitle}
                        onChange={(e) => setNewBookTitle(e.target.value)}
                        placeholder="e.g. Spectrum Modern History, NCERT Class 12 Physics"
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="book-sub-in" className="block text-xs font-semibold text-slate-700 mb-1">
                          Subject
                        </label>
                        <input
                          id="book-sub-in"
                          type="text"
                          value={newBookSubject}
                          onChange={(e) => setNewBookSubject(e.target.value)}
                          placeholder="e.g. History / Physics"
                          className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label htmlFor="book-lang-in" className="block text-xs font-semibold text-slate-700 mb-1">
                          Language
                        </label>
                        <select
                          id="book-lang-in"
                          value={newBookLang}
                          onChange={(e) =>
                            setNewBookLang(e.target.value as "english" | "hindi" | "bilingual")
                          }
                          className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                        >
                          <option value="bilingual">Bilingual (English + हिन्दी)</option>
                          <option value="english">English</option>
                          <option value="hindi">हिन्दी (Hindi)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label htmlFor="book-exam-in" className="block text-xs font-semibold text-slate-700 mb-1">
                          Target Exam
                        </label>
                        <input
                          id="book-exam-in"
                          type="text"
                          value={newBookExam}
                          onChange={(e) => setNewBookExam(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label htmlFor="book-st" className="block text-xs font-semibold text-slate-700 mb-1">
                          Daily Start
                        </label>
                        <input
                          id="book-st"
                          type="time"
                          value={newBookStartTime}
                          onChange={(e) => setNewBookStartTime(e.target.value)}
                          className="w-full px-2 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label htmlFor="book-et" className="block text-xs font-semibold text-slate-700 mb-1">
                          Daily End
                        </label>
                        <input
                          id="book-et"
                          type="time"
                          value={newBookEndTime}
                          onChange={(e) => setNewBookEndTime(e.target.value)}
                          className="w-full px-2 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {bookError && (
                    <p role="alert" className="text-xs text-red-700 bg-red-50 p-2.5 rounded-lg">
                      {bookError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isCreatingBook || !newBookTitle.trim()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    {isCreatingBook ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Building Book Chapters & Timeline...
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-3.5 h-3.5" />
                        Generate Book Chapters & Schedule Daily Test
                      </>
                    )}
                  </button>
                </form>
              )}

              {books.map((book) => {
                const activeChapter = book.chapters[book.activeChapterIndex] ?? book.chapters[0];
                const completedChapters = book.chapters.filter((c) => c.completed).length;

                return (
                  <article
                    key={book.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500">
                          {book.subject} · {book.examTarget}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-950 mt-0.5">
                          {book.bookTitle}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {book.authorOrPublisher} ·{" "}
                          <span className="font-mono tabular-nums">
                            {completedChapters}/{book.chapters.length} chapters done
                          </span>
                        </p>
                      </div>

                      {books.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteBook(book.id)}
                          aria-label={`Remove ${book.bookTitle}`}
                          className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {activeChapter && (
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#1D4ED8]">
                            Today’s Active Chapter (Ch. {activeChapter.chapterNumber})
                          </span>
                          <select
                            aria-label={`Select active chapter for ${book.bookTitle}`}
                            value={book.activeChapterIndex}
                            onChange={(e) =>
                              onSelectBookChapter(book.id, Number(e.target.value))
                            }
                            className="text-xs font-mono bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700"
                          >
                            {book.chapters.map((ch, idx) => (
                              <option key={ch.id} value={idx}>
                                Ch. {ch.chapterNumber} {ch.completed ? "✓" : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{activeChapter.title}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {activeChapter.keyTopics}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isGeneratingTest}
                        onClick={() => onStartBookChapterTest(book, book.activeChapterIndex)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Take Chapter Test
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdvanceBookChapter(book.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Next Chapter
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {notifLog.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Bell className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900">No alerts triggered yet</p>
                  <p className="text-xs text-slate-500">
                    When a scheduled test window is approaching or starts, reminders appear here
                    automatically. Click "Send Reminder Preview" to test now.
                  </p>
                </div>
              ) : (
                notifLog.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 space-y-1 ${item.read ? "bg-white" : "bg-blue-50/40"}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                        {item.read ? (
                          <Check className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        )}
                        {item.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {item.timeWindow} · {item.subject}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
