import { Bell, Play, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnswerKeyView } from "./components/AnswerKeyView";
import { CbtExamRunner } from "./components/CbtExamRunner";
import { DailyScheduleView } from "./components/DailyScheduleView";
import { HomeCatalog } from "./components/HomeCatalog";
import { HistoryView, MyPapersView } from "./components/LibraryAndHistory";
import { LiveExamArena } from "./components/LiveExamArena";
import { Navbar } from "./components/Navbar";
import { CheckCircle2, Loader2 } from "lucide-react";
import { PaperScanner } from "./components/PaperScanner";
import { OfflineIndicator } from "./components/PWAInstallButton";
import { TestResultView } from "./components/TestResultView";
import { GoogleSignInPage } from "./components/GoogleSignInPage";
import {
  formatTime12h,
  getCurrentMinutesOfDay,
  getISTClockParts,
  getTodayDateKey,
  loadBookPlans,
  loadDailySchedule,
  loadNotificationLog,
  loadNotificationSettings,
  loadNotifiedLiveRoomIds,
  playReminderChime,
  saveBookPlans,
  saveDailySchedule,
  saveNotificationLog,
  saveNotificationSettings,
  saveNotifiedLiveRoomIds,
  timeToMinutes,
} from "./data/bookSchedules";
import { BUILT_IN_PAPERS } from "./data/examPresets";
import { IncomingLiveAlert, useLiveExams } from "./hooks/useLiveExams";
import {
  AppView,
  BookPlan,
  ExamPaper,
  LiveExamRoom,
  LiveLeaderboardEntry,
  NotificationLogItem,
  NotificationSettings,
  ScheduledTestSlot,
  TestAttempt,
} from "./types/exam";
import {
  clearTestAttempts,
  deletePaperFromStorage,
  incrementFreeTestsUsedCount,
  loadFreeTestsUsedCount,
  loadSavedPapers,
  loadTestAttempts,
  savePaperToStorage,
  saveTestAttempt,
} from "./utils/storage";
import { ServerProgressOverlay } from "./components/ServerProgressModal";
import { SubscriptionModal } from "./components/SubscriptionModal";
import { useSubscription } from "./hooks/useSubscription";
import {
  createJobId,
  fetchApiJson,
  runServerJob,
  ServerProgressSnapshot,
  startSessionKeepAlive,
} from "./utils/api";

interface ActiveSlotContext {
  slotId?: string;
  bookId?: string;
  chapterIndex?: number;
  liveRoomId?: string;
}

const CANDIDATE_NAME_KEY = "testbox_candidate_name_v1";

function loadCandidateName(): string {
  try {
    return localStorage.getItem(CANDIDATE_NAME_KEY) || "Student";
  } catch {
    return "Student";
  }
}

export default function App() {
  const [view, setView] = useState<AppView>("home");
  const [savedPapers, setSavedPapers] = useState<ExamPaper[]>(() => loadSavedPapers());
  const [attempts, setAttempts] = useState<TestAttempt[]>(() => loadTestAttempts());

  const [books, setBooks] = useState<BookPlan[]>(() => loadBookPlans());
  const [schedule, setSchedule] = useState<ScheduledTestSlot[]>(() => loadDailySchedule());
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [notifLog, setNotifLog] = useState<NotificationLogItem[]>(() => loadNotificationLog());
  const [notifiedLiveRoomIds, setNotifiedLiveRoomIds] = useState<string[]>(() =>
    loadNotifiedLiveRoomIds()
  );
  const [nowMinutes, setNowMinutes] = useState<number>(() => getCurrentMinutesOfDay());
  const [istNow, setIstNow] = useState(() => getISTClockParts());
  const [activeToast, setActiveToast] = useState<NotificationLogItem | null>(null);
  const [candidateName, setCandidateName] = useState<string>(() => loadCandidateName());

  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof window !== "undefined" && "Notification" in window
      ? window.Notification.permission
      : "unsupported"
  );

  const [activePaper, setActivePaper] = useState<ExamPaper | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<TestAttempt | null>(null);
  const [activeSlotContext, setActiveSlotContext] = useState<ActiveSlotContext | null>(null);
  const [lastLiveRank, setLastLiveRank] = useState<number | null>(null);
  const [lastLiveLeaderboard, setLastLiveLeaderboard] = useState<LiveLeaderboardEntry[]>([]);
  const [previousView, setPreviousView] = useState<AppView>("home");

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingSlotId, setGeneratingSlotId] = useState<string | null>(null);
  const [joiningRoomId, setJoiningRoomId] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

  const firedAlertKeysRef = useRef<Set<string>>(new Set());
  const mountTimeRef = useRef<number>(Date.now());

  // Firebase Subscription & 1-Month Autopay Entitlement + 2 Free Exam Tests Quota
  const sub = useSubscription();
  const FREE_TESTS_LIMIT = 2;
  const userUid = sub.user?.uid ?? null;
  const [freeTestsUsed, setFreeTestsUsed] = useState<number>(() => loadFreeTestsUsedCount(userUid));
  const [cbtSessionAuthorized, setCbtSessionAuthorized] = useState(false);

  useEffect(() => {
    setFreeTestsUsed(loadFreeTestsUsedCount(userUid));
  }, [userUid]);

  useEffect(() => {
    if (sub.user?.displayName && candidateName === "Student") {
      setCandidateName(sub.user.displayName);
    }
  }, [sub.user?.displayName, candidateName]);

  const freeTestsRemaining = Math.max(0, FREE_TESTS_LIMIT - freeTestsUsed);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [pendingTestLabel, setPendingTestLabel] = useState<string | null>(null);
  const pendingTestActionRef = useRef<(() => void) | null>(null);

  const recordFreeTestLaunch = useCallback(() => {
    if (sub.checkAccessNow()) return;
    const nextCount = incrementFreeTestsUsedCount(userUid);
    setFreeTestsUsed((prev) => Math.max(prev + 1, nextCount));
  }, [sub, userUid]);

  const requireSubscription = useCallback(
    (label: string, action: () => void) => {
      const usedCount = Math.max(freeTestsUsed, loadFreeTestsUsedCount(userUid));
      if (usedCount < FREE_TESTS_LIMIT || sub.checkAccessNow()) {
        action();
        return;
      }
      pendingTestActionRef.current = action;
      setPendingTestLabel(label);
      setSubscriptionModalOpen(true);
    },
    [freeTestsUsed, sub, userUid]
  );

  const handleSubscriptionUnlocked = useCallback(() => {
    setSubscriptionModalOpen(false);
    setPendingTestLabel(null);
    const nextAction = pendingTestActionRef.current;
    pendingTestActionRef.current = null;
    if (nextAction) {
      window.setTimeout(() => {
        nextAction();
      }, 120);
    }
  }, []);

  const allPapers = useMemo(() => [...savedPapers, ...BUILT_IN_PAPERS], [savedPapers]);

  // Keep backend session warm & silently recover cookies across tab switches or mobile sleep
  useEffect(() => {
    return startSessionKeepAlive();
  }, []);

  // Persist schedule, books, notifications, candidate name
  useEffect(() => {
    saveBookPlans(books);
  }, [books]);

  useEffect(() => {
    saveDailySchedule(schedule);
  }, [schedule]);

  useEffect(() => {
    saveNotificationSettings(notifSettings);
  }, [notifSettings]);

  useEffect(() => {
    saveNotificationLog(notifLog);
  }, [notifLog]);

  useEffect(() => {
    saveNotifiedLiveRoomIds(notifiedLiveRoomIds);
  }, [notifiedLiveRoomIds]);

  useEffect(() => {
    try {
      localStorage.setItem(CANDIDATE_NAME_KEY, candidateName);
    } catch {
      // ignore
    }
  }, [candidateName]);

  // Live clock tick every 5 seconds for prompt IST live exam notifications
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMinutes(getCurrentMinutesOfDay());
      setIstNow(getISTClockParts());
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  const pushNotification = useCallback(
    (item: Omit<NotificationLogItem, "id" | "timestamp" | "read">, showToast = true) => {
      const entry: NotificationLogItem = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifLog((prev) => [entry, ...prev].slice(0, 30));

      if (showToast) {
        setActiveToast(entry);
      }

      if (notifSettings.soundEnabled) {
        playReminderChime();
      }

      if (
        notifSettings.browserAlertsEnabled &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        window.Notification.permission === "granted"
      ) {
        try {
          if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.ready
              .then((reg) =>
                reg.showNotification(entry.title, {
                  body: `${entry.timeWindow} · ${entry.subject}\n${entry.message}`,
                  icon: "/pwa-192x192.png",
                  badge: "/pwa-192x192.png",
                  tag: entry.id,
                })
              )
              .catch(() => {
                new window.Notification(entry.title, {
                  body: `${entry.timeWindow} · ${entry.subject}\n${entry.message}`,
                  icon: "/pwa-192x192.png",
                });
              });
          } else {
            new window.Notification(entry.title, {
              body: `${entry.timeWindow} · ${entry.subject}\n${entry.message}`,
              icon: "/pwa-192x192.png",
            });
          }
        } catch {
          // Ignore browser notification restrictions inside sandboxed frames
        }
      }
    },
    [notifSettings.browserAlertsEnabled, notifSettings.soundEnabled]
  );

  // Real-time Server-Authoritative Live Exams WebSocket Hook
  // Only notify for Live Exam rooms where the user has explicitly turned ON the Bell notification!
  const handleIncomingLiveBroadcast = useCallback(
    (alert: IncomingLiveAlert) => {
      if (!notifSettings.enabled || !alert.roomId) return;
      const isOptedIn = notifiedLiveRoomIds.includes(alert.roomId);
      if (!isOptedIn) return;
      const currentIst = getISTClockParts();
      const dedupKey = `${currentIst.dateKey}:live:${alert.roomId}:live`;
      firedAlertKeysRef.current.add(dedupKey);
      pushNotification(
        {
          slotId: `live-room:${alert.roomId}`,
          title: alert.title,
          message: alert.message,
          timeWindow: alert.timeWindow,
          subject: alert.category,
          kind: "live",
        },
        true
      );
    },
    [notifSettings.enabled, notifiedLiveRoomIds, pushNotification]
  );

  const {
    rooms: liveRooms,
    onlineUsers,
    isConnected: isLiveConnected,
    joinRoomPresence,
    leaveRoomPresence,
  } = useLiveExams(handleIncomingLiveBroadcast);

  // Automatic daily book chapter rotation when a new day starts
  useEffect(() => {
    const todayKey = getTodayDateKey();
    let updatedAny = false;
    const nextBooks = books.map((book) => {
      if (book.updatedAt !== todayKey && book.chapters.length > 0) {
        const currentCh = book.chapters[book.activeChapterIndex];
        const nextIdx =
          currentCh?.completed && book.activeChapterIndex < book.chapters.length - 1
            ? book.activeChapterIndex + 1
            : book.activeChapterIndex;
        updatedAny = true;
        return {
          ...book,
          activeChapterIndex: nextIdx,
          updatedAt: todayKey,
        };
      }
      return book;
    });

    if (updatedAny) {
      setBooks(nextBooks);
      setSchedule((prevSlots) =>
        prevSlots.map((slot) => {
          if (!slot.bookId) return slot;
          const b = nextBooks.find((item) => item.id === slot.bookId);
          if (!b) return slot;
          const ch = b.chapters[b.activeChapterIndex];
          return ch
            ? { ...slot, chapterTitle: `Ch. ${ch.chapterNumber}: ${ch.title}` }
            : slot;
        })
      );
    }
  }, [books]);

  // Live Exam Per-Room Notification Engine (IST Clock — ONLY fires for opted-in Live rooms!)
  useEffect(() => {
    if (!notifSettings.enabled || notifiedLiveRoomIds.length === 0) return;
    const { dateKey, dayOfWeek, minutes } = istNow;

    liveRooms.forEach((room) => {
      if (!notifiedLiveRoomIds.includes(room.id)) return;
      const days = room.daysOfWeek?.length ? room.daysOfWeek : [0, 1, 2, 3, 4, 5, 6];
      const strict = room.strictTimetable !== false;
      if (strict && !days.includes(dayOfWeek)) return;

      const startMin = timeToMinutes(room.startTime);
      const endMin = timeToMinutes(room.endTime);
      const minsUntilStart = startMin - minutes;
      const isLiveNow =
        !strict ||
        (endMin > startMin
          ? minutes >= startMin && minutes < endMin
          : endMin < startMin
            ? minutes >= startMin || minutes < endMin
            : true);

      if (isLiveNow) {
        const key = `${dateKey}:live:${room.id}:live`;
        if (!firedAlertKeysRef.current.has(key)) {
          firedAlertKeysRef.current.add(key);
          pushNotification(
            {
              slotId: `live-room:${room.id}`,
              title: `Live Exam Open: ${room.examName}`,
              message: `${room.subject} (${room.questionCount} Qs · ${room.startTimeLabel} – ${room.endTimeLabel} IST) abhi LIVE shuru ho gaya hai!`,
              timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel}`,
              subject: room.category,
              kind: "live",
            },
            true
          );
        }
      } else if (minsUntilStart > 0 && minsUntilStart <= notifSettings.remindBeforeMinutes) {
        const key = `${dateKey}:live:${room.id}:upcoming`;
        if (!firedAlertKeysRef.current.has(key)) {
          firedAlertKeysRef.current.add(key);
          pushNotification(
            {
              slotId: `live-room:${room.id}`,
              title: `Live Exam in ${minsUntilStart} min: ${room.examName}`,
              message: `${room.subject} (${room.questionCount} Qs) ${room.startTimeLabel} IST par shuru hoga.`,
              timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel}`,
              subject: room.category,
              kind: "upcoming",
            },
            true
          );
        }
      }
    });
  }, [
    istNow,
    liveRooms,
    notifSettings.enabled,
    notifSettings.remindBeforeMinutes,
    notifiedLiveRoomIds,
    pushNotification,
  ]);

  // Scheduled Test Timeline Notification Engine
  useEffect(() => {
    if (!notifSettings.enabled) return;
    const todayKey = getTodayDateKey();
    const allowToast = Date.now() - mountTimeRef.current >= 10000;

    schedule.forEach((slot) => {
      if (!slot.notifyEnabled || slot.completedDateKey === todayKey) return;
      const startMin = timeToMinutes(slot.startTime);
      const endMin = timeToMinutes(slot.endTime);
      const minsUntilStart = startMin - nowMinutes;
      const windowLabel = `${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)}`;

      if (nowMinutes >= startMin && nowMinutes <= endMin) {
        const key = `${todayKey}:${slot.id}:live`;
        if (!firedAlertKeysRef.current.has(key)) {
          firedAlertKeysRef.current.add(key);
          pushNotification(
            {
              slotId: slot.id,
              title: `Live Test Active: ${slot.subject}`,
              message: `Today's test time window (${windowLabel}) is open now${
                slot.chapterTitle ? ` for ${slot.chapterTitle}` : ""
              }. Start your CBT exam before ${formatTime12h(slot.endTime)}.`,
              timeWindow: windowLabel,
              subject: slot.subject,
              kind: "live",
            },
            allowToast
          );
        }
      }

      if (minsUntilStart > 0 && minsUntilStart <= notifSettings.remindBeforeMinutes) {
        const key = `${todayKey}:${slot.id}:upcoming`;
        if (!firedAlertKeysRef.current.has(key)) {
          firedAlertKeysRef.current.add(key);
          pushNotification(
            {
              slotId: slot.id,
              title: `Upcoming Test in ${minsUntilStart} min: ${slot.subject}`,
              message: `Reminder: ${slot.subject} test is scheduled from ${windowLabel}${
                slot.bookTitle ? ` (${slot.bookTitle})` : ""
              }.`,
              timeWindow: windowLabel,
              subject: slot.subject,
              kind: "upcoming",
            },
            allowToast
          );
        }
      }
    });
  }, [
    nowMinutes,
    notifSettings.enabled,
    notifSettings.remindBeforeMinutes,
    pushNotification,
    schedule,
  ]);

  const navigate = (nextView: AppView) => {
    if (view === "cbt-exam" && nextView !== "cbt-exam") {
      leaveRoomPresence();
      setCbtSessionAuthorized(false);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const launchExamDirectly = (paper: ExamPaper, slotCtx?: ActiveSlotContext) => {
    recordFreeTestLaunch();
    setCbtSessionAuthorized(true);
    setActivePaper(paper);
    setActiveSlotContext(slotCtx ?? null);
    setLastLiveRank(null);
    setLastLiveLeaderboard([]);
    navigate("cbt-exam");
  };

  const handleStartExam = (paper: ExamPaper, slotCtx?: ActiveSlotContext) => {
    requireSubscription(paper.title, () => {
      launchExamDirectly(paper, slotCtx);
    });
  };

  const handleViewAnswerKey = (paper: ExamPaper) => {
    setPreviousView(view === "answer-key" ? "home" : view);
    setActivePaper(paper);
    navigate("answer-key");
  };

  const handlePaperScanned = (paper: ExamPaper) => {
    const updated = savePaperToStorage(paper);
    setSavedPapers(updated);
    setPreviousView("scanner");
    setActivePaper(paper);
    navigate("answer-key");
  };

  const handleUpdatePaper = (updatedPaper: ExamPaper) => {
    setActivePaper(updatedPaper);
    if (updatedPaper.source !== "built-in") {
      const updated = savePaperToStorage(updatedPaper);
      setSavedPapers(updated);
    }
  };

  const handleDeletePaper = (paperId: string) => {
    const updated = deletePaperFromStorage(paperId);
    setSavedPapers(updated);
  };

  const handleExamComplete = async (attempt: TestAttempt) => {
    const updatedAttempts = saveTestAttempt(attempt);
    setAttempts(updatedAttempts);
    setActiveAttempt(attempt);
    leaveRoomPresence();

    if (activeSlotContext) {
      const todayKey = getTodayDateKey();
      const scorePct =
        attempt.maxScore > 0 ? Math.max(0, Math.round((attempt.score / attempt.maxScore) * 100)) : 0;

      if (activeSlotContext.slotId) {
        setSchedule((prev) =>
          prev.map((slot) =>
            slot.id === activeSlotContext.slotId ? { ...slot, completedDateKey: todayKey } : slot
          )
        );
      }

      if (activeSlotContext.bookId) {
        setBooks((prevBooks) =>
          prevBooks.map((book) => {
            if (book.id !== activeSlotContext.bookId) return book;
            const chIdx =
              activeSlotContext.chapterIndex !== undefined
                ? activeSlotContext.chapterIndex
                : book.activeChapterIndex;
            const updatedChapters = book.chapters.map((ch, idx) =>
              idx === chIdx ? { ...ch, completed: true, lastScorePercent: scorePct } : ch
            );
            return {
              ...book,
              chapters: updatedChapters,
              updatedAt: todayKey,
            };
          })
        );
      }

      if (activeSlotContext.liveRoomId) {
        try {
          const data = await fetchApiJson<{
            rank?: number | null;
            room?: { leaderboard?: LiveLeaderboardEntry[] };
          }>(
            `/api/live-exams/${activeSlotContext.liveRoomId}/submit`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                candidateName: candidateName.trim() || "Student",
                score: attempt.score,
                maxScore: attempt.maxScore,
                accuracyPercent: attempt.accuracyPercent,
                timeTakenSeconds: attempt.timeTakenSeconds,
              }),
            },
            15_000
          );
          setLastLiveRank(data?.rank ?? null);
          setLastLiveLeaderboard(data?.room?.leaderboard ?? []);
        } catch {
          // Proceed to result screen even if network drops
        }
      }
    }

    navigate("result");
  };

  const [serverBuildMeta, setServerBuildMeta] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);
  const [serverProgress, setServerProgress] = useState<ServerProgressSnapshot>({
    percent: 0,
    stage: "",
    completedQuestions: 0,
    totalQuestions: 0,
    done: false,
  });

  const executeGenerateExam = async (
    payload: {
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
    },
    startImmediately: boolean,
    slotCtx?: ActiveSlotContext
  ) => {
    setGenerationError(null);
    setIsGenerating(true);
    const jobId = createJobId("exam");
    setServerBuildMeta({
      title: `Building ${payload.examName}`,
      subtitle: `${payload.questionCount} Questions · ${payload.subject || "Full Syllabus"}`,
    });

    try {
      const data = await runServerJob<{ paper?: ExamPaper; error?: string }>(
        "/api/generate-exam",
        payload,
        setServerProgress,
        { jobId, maxWaitMs: 240_000 }
      );
      if (!data?.paper) {
        throw new Error(data?.error || "Could not generate exam paper. Please try again.");
      }

      setServerProgress({
        percent: 100,
        stage: `तैयार! ${data.paper.questions.length} verified bilingual questions बन गए हैं।`,
        completedQuestions: data.paper.questions.length,
        totalQuestions: payload.questionCount,
        done: true,
      });

      const paper: ExamPaper = {
        ...data.paper,
        id: `generated-${Date.now()}`,
        source: "generated",
        createdAt: new Date().toISOString(),
      };

      const updated = savePaperToStorage(paper);
      setSavedPapers(updated);
      setActivePaper(paper);
      setActiveSlotContext(slotCtx ?? null);

      await new Promise((resolve) => window.setTimeout(resolve, 350));

      if (startImmediately) {
        recordFreeTestLaunch();
        setCbtSessionAuthorized(true);
        navigate("cbt-exam");
      } else {
        setPreviousView(view === "schedule" ? "schedule" : "home");
        navigate("answer-key");
      }
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : "Failed to generate mock test.");
    } finally {
      setIsGenerating(false);
      setGeneratingSlotId(null);
      setServerBuildMeta(null);
    }
  };

  const handleGenerateExam = async (
    payload: {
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
    },
    startImmediately: boolean,
    slotCtx?: ActiveSlotContext
  ) => {
    requireSubscription(payload.examName, () => {
      void executeGenerateExam(payload, startImmediately, slotCtx);
    });
  };

  const executeJoinLiveExam = async (room: LiveExamRoom) => {
    if (joiningRoomId) return;
    setLiveError(null);
    setJoiningRoomId(room.id);
    const jobId = `live-room:${room.id}`;
    setServerBuildMeta({
      title: `Preparing Live Exam: ${room.examName}`,
      subtitle: `${room.questionCount} Questions · ${room.durationMinutes} min · IST Live Room`,
    });

    try {
      const data = await runServerJob<{ paper?: ExamPaper; error?: string }>(
        `/api/live-exams/${room.id}/start`,
        { questionCount: room.questionCount },
        setServerProgress,
        { jobId, maxWaitMs: 240_000 }
      );
      if (!data?.paper) {
        throw new Error(data?.error || "Could not load this live exam paper.");
      }
      setServerProgress({
        percent: 100,
        stage: `Live paper ready! (${data.paper.questions.length} questions)`,
        completedQuestions: data.paper.questions.length,
        totalQuestions: room.questionCount,
        done: true,
      });
      await new Promise((resolve) => window.setTimeout(resolve, 300));
      const paper = data.paper;
      joinRoomPresence(room.id);
      launchExamDirectly(paper, { liveRoomId: room.id });
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : "Failed to join live exam.");
    } finally {
      setJoiningRoomId(null);
      setServerBuildMeta(null);
    }
  };

  const handleJoinLiveExam = async (room: LiveExamRoom) => {
    requireSubscription(room.examName, () => {
      void executeJoinLiveExam(room);
    });
  };

  const handleCreateLiveExam = async (payload: {
    examName: string;
    category: string;
    subject: string;
    language: "english" | "hindi" | "bilingual";
    questionCount: number;
    durationMinutes: number;
    marksPerQuestion: number;
    negativeMarking: number;
    startTime: string;
    endTime: string;
    daysOfWeek: number[];
    strictTimetable: boolean;
    createdBy: string;
  }) => {
    setLiveError(null);
    try {
      const created = await fetchApiJson<{ room?: LiveExamRoom; error?: string }>(
        "/api/live-exams/broadcast",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        15_000
      );
      if (created?.room?.id) {
        const createdRoomId = created.room.id;
        setNotifiedLiveRoomIds((prev) =>
          prev.includes(createdRoomId) ? prev : [...prev, createdRoomId]
        );
      }
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : "Could not broadcast live exam.");
    }
  };

  const handleToggleRoomNotify = (room: LiveExamRoom) => {
    const isCurrentlyOn = notifiedLiveRoomIds.includes(room.id);
    if (isCurrentlyOn) {
      setNotifiedLiveRoomIds((prev) => prev.filter((id) => id !== room.id));
      for (const key of Array.from(firedAlertKeysRef.current)) {
        if (key.includes(`:live:${room.id}:`)) {
          firedAlertKeysRef.current.delete(key);
        }
      }
      return;
    }

    void handleRequestBrowserPermission();
    setNotifSettings((prev) => ({
      ...prev,
      enabled: true,
      browserAlertsEnabled: true,
    }));

    const currentIst = getISTClockParts();
    const days = room.daysOfWeek?.length ? room.daysOfWeek : [0, 1, 2, 3, 4, 5, 6];
    const strict = room.strictTimetable !== false;
    const startMin = timeToMinutes(room.startTime);
    const endMin = timeToMinutes(room.endTime);
    const isLiveNow =
      !strict ||
      (days.includes(currentIst.dayOfWeek) &&
        (endMin > startMin
          ? currentIst.minutes >= startMin && currentIst.minutes < endMin
          : endMin < startMin
            ? currentIst.minutes >= startMin || currentIst.minutes < endMin
            : true));

    if (isLiveNow) {
      firedAlertKeysRef.current.add(`${currentIst.dateKey}:live:${room.id}:live`);
      pushNotification(
        {
          slotId: `live-room:${room.id}`,
          title: `Live Exam Open: ${room.examName}`,
          message: `${room.subject} (${room.questionCount} Qs · ${room.startTimeLabel} – ${room.endTimeLabel} IST) abhi LIVE chal raha hai!`,
          timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel}`,
          subject: room.category,
          kind: "live",
        },
        true
      );
    } else {
      pushNotification(
        {
          slotId: `live-room:${room.id}`,
          title: `Alert ON: ${room.examName}`,
          message: `Jaise hi ${room.examName} (${room.startTimeLabel} IST) live shuru hoga, turant notification aa jayega.`,
          timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel}`,
          subject: room.category,
          kind: "live",
        },
        true
      );
    }

    setNotifiedLiveRoomIds((prev) => (prev.includes(room.id) ? prev : [...prev, room.id]));
  };

  const handleUpdateLiveTimetable = async (
    roomId: string,
    patch: {
      startTime: string;
      endTime: string;
      daysOfWeek: number[];
      strictTimetable: boolean;
    }
  ) => {
    setLiveError(null);
    try {
      await fetchApiJson<{ error?: string }>(
        `/api/live-exams/${roomId}/timetable`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        },
        15_000
      );
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : "Failed to update live test timetable.");
      throw err;
    }
  };

  const handleStartScheduledSlot = async (slot: ScheduledTestSlot) => {
    if (isGenerating) return;
    requireSubscription(`${slot.examName} (${slot.subject})`, () => {
      setGeneratingSlotId(slot.id);
      const linkedBook = books.find((b) => b.id === slot.bookId);
      const activeChapter = linkedBook?.chapters[linkedBook.activeChapterIndex];

      void executeGenerateExam(
        {
          examName: slot.examName,
          category: linkedBook?.examTarget || "Daily Schedule",
          subject: slot.subject,
          difficulty: "exam-level",
          questionCount: slot.questionCount,
          language: slot.language || "bilingual",
          bookTitle: linkedBook?.bookTitle || slot.bookTitle,
          chapterTitle: activeChapter
            ? `Chapter ${activeChapter.chapterNumber}: ${activeChapter.title} (${activeChapter.keyTopics})`
            : slot.chapterTitle,
        },
        true,
        {
          slotId: slot.id,
          bookId: linkedBook?.id,
          chapterIndex: linkedBook?.activeChapterIndex,
        }
      );
    });
  };

  const handleStartBookChapterTest = async (book: BookPlan, chapterIndex: number) => {
    if (isGenerating) return;
    const chapter = book.chapters[chapterIndex];
    if (!chapter) return;

    await handleGenerateExam(
      {
        examName: `${book.bookTitle} — Chapter ${chapter.chapterNumber} Test`,
        category: book.examTarget,
        subject: book.subject,
        difficulty: "exam-level",
        questionCount: 10,
        language: book.language || "bilingual",
        bookTitle: book.bookTitle,
        chapterTitle: `Chapter ${chapter.chapterNumber}: ${chapter.title} (${chapter.keyTopics})`,
      },
      true,
      {
        bookId: book.id,
        chapterIndex,
      }
    );
  };

  const handleRequestBrowserPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setBrowserPermission(result);
      if (result === "granted") {
        setNotifSettings((prev) => ({
          ...prev,
          enabled: true,
          browserAlertsEnabled: true,
        }));
      }
    } catch {
      // Ignore permission rejection inside sandboxed iframes
    }
  }, []);

  // Triggered immediately when a user downloads/installs the PWA app
  const handleAppInstalled = useCallback(() => {
    void handleRequestBrowserPermission();
    const optedIn = liveRooms.find((r) => notifiedLiveRoomIds.includes(r.id));
    pushNotification(
      {
        slotId: optedIn ? `live-room:${optedIn.id}` : "installed-welcome",
        title: optedIn ? `Alert Ready: ${optedIn.examName}` : "Mock Test Installed!",
        message: optedIn
          ? `${optedIn.examName} (${optedIn.startTimeLabel} – ${optedIn.endTimeLabel} IST) ke alerts ON hain.`
          : "Jis bhi exam ka notification chahiye uspar Alert Bell ON karein — sirf usi exam ka notification milega.",
        timeWindow: optedIn
          ? `${optedIn.startTimeLabel} – ${optedIn.endTimeLabel}`
          : "Live Alerts Ready",
        subject: optedIn?.category ?? "Live Exam",
        kind: "live",
      },
      true
    );
  }, [handleRequestBrowserPermission, liveRooms, notifiedLiveRoomIds, pushNotification]);

  const handleSendTestNotification = () => {
    const sorted = [...schedule]
      .filter((s) => s.notifyEnabled)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    const nextSlot =
      sorted.find((s) => timeToMinutes(s.endTime) >= nowMinutes) ?? sorted[0];

    const optedLive = liveRooms.find((r) => notifiedLiveRoomIds.includes(r.id));
    if (optedLive) {
      pushNotification({
        slotId: `live-room:${optedLive.id}`,
        title: `Live Exam Alert: ${optedLive.examName}`,
        message: `${optedLive.subject} (${optedLive.startTimeLabel} – ${optedLive.endTimeLabel} IST) — aapne is exam ka notification ON kiya hai.`,
        timeWindow: `${optedLive.startTimeLabel} – ${optedLive.endTimeLabel}`,
        subject: optedLive.category,
        kind: "live",
      });
      return;
    }

    if (!nextSlot) {
      pushNotification({
        slotId: "preview",
        title: "Koi Exam Alert Selected Nahi Hai",
        message: "Live Arena ya Daily Timetable me jis exam ka Bell ON karenge, sirf usi ka notification aayega.",
        timeWindow: "Selective Alerts",
        subject: "Exam Alerts",
        kind: "reminder",
      });
      return;
    }

    const windowLabel = `${formatTime12h(nextSlot.startTime)} – ${formatTime12h(nextSlot.endTime)}`;
    pushNotification({
      slotId: nextSlot.id,
      title: `Daily Test Reminder: ${nextSlot.subject}`,
      message: `Aaj ${windowLabel} par aapka ${nextSlot.subject} test scheduled hai${
        nextSlot.chapterTitle ? ` (${nextSlot.chapterTitle})` : ""
      }. Samay par test complete karein.`,
      timeWindow: windowLabel,
      subject: nextSlot.subject,
      kind: "reminder",
    });
  };

  const handleAddBookPlan = (
    book: BookPlan,
    scheduleTime?: { startTime: string; endTime: string }
  ) => {
    setBooks((prev) => [book, ...prev]);
    const firstCh = book.chapters[0];
    if (scheduleTime) {
      const newSlot: ScheduledTestSlot = {
        id: `slot-${Date.now()}`,
        dateKey: "daily",
        startTime: scheduleTime.startTime,
        endTime: scheduleTime.endTime,
        subject: book.subject,
        examName: `${book.examTarget} Book Test`,
        bookId: book.id,
        bookTitle: book.bookTitle,
        chapterTitle: firstCh ? `Ch. ${firstCh.chapterNumber}: ${firstCh.title}` : undefined,
        questionCount: 10,
        language: book.language || "english",
        notifyEnabled: true,
      };
      setSchedule((prev) => [...prev, newSlot]);

      const win = `${formatTime12h(scheduleTime.startTime)} – ${formatTime12h(scheduleTime.endTime)}`;
      pushNotification({
        slotId: newSlot.id,
        title: `New Book Added: ${book.bookTitle}`,
        message: `Daily test timeline updated for ${win} starting with Chapter 1: ${firstCh?.title ?? book.subject}.`,
        timeWindow: win,
        subject: book.subject,
        kind: "book-update",
      });
    }
  };

  const syncBookChapterToSchedule = (bookId: string, nextIndex: number) => {
    const todayKey = getTodayDateKey();
    let updatedChapterLabel = "";
    let bookName = "";
    let bookSubject = "";

    setBooks((prev) =>
      prev.map((book) => {
        if (book.id !== bookId) return book;
        const safeIdx = Math.max(0, Math.min(book.chapters.length - 1, nextIndex));
        const ch = book.chapters[safeIdx];
        if (ch) {
          updatedChapterLabel = `Ch. ${ch.chapterNumber}: ${ch.title}`;
          bookName = book.bookTitle;
          bookSubject = book.subject;
        }
        return { ...book, activeChapterIndex: safeIdx, updatedAt: todayKey };
      })
    );

    if (updatedChapterLabel) {
      setSchedule((prev) =>
        prev.map((slot) =>
          slot.bookId === bookId
            ? { ...slot, chapterTitle: updatedChapterLabel, completedDateKey: undefined }
            : slot
        )
      );
      pushNotification({
        slotId: bookId,
        title: `Book Test Updated: ${bookName}`,
        message: `Today's test syllabus updated to ${updatedChapterLabel}.`,
        timeWindow: "Today's Syllabus",
        subject: bookSubject,
        kind: "book-update",
      });
    }
  };

  if (!sub.authReady) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] text-[#0F172A] flex flex-col items-center justify-center gap-3 p-6">
        <span
          aria-hidden="true"
          className="w-11 h-11 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-xs"
        >
          <CheckCircle2 className="w-6 h-6 text-[#60A5FA]" strokeWidth={2.4} />
        </span>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
          <span>Mock Test लोड हो रहा है...</span>
        </div>
      </div>
    );
  }

  if (!sub.user) {
    return (
      <GoogleSignInPage
        processing={sub.processingAction}
        authError={sub.authError}
        onSignInWithGoogle={sub.signInWithGoogle}
      />
    );
  }

  const navPassLabel = sub.access.hasAccess
    ? sub.subscription?.status === "autopay_trial"
      ? `Autopay · ${sub.access.daysLeft}d`
      : `Pass · ${sub.access.daysLeft}d`
    : sub.access.effectiveStatus === "autopay_cancelled"
      ? "Renew Pass"
      : "Unlock Pass";

  if (view === "cbt-exam" && activePaper && (sub.access.hasAccess || cbtSessionAuthorized)) {
    return (
      <CbtExamRunner
        paper={activePaper}
        onComplete={(attempt) => {
          void handleExamComplete(attempt);
        }}
        onExit={() => navigate("home")}
      />
    );
  }

  const toastLiveRoom =
    activeToast?.slotId.startsWith("live-room:")
      ? liveRooms.find((r) => r.id === activeToast.slotId.replace("live-room:", ""))
      : undefined;

  const toastSlot =
    activeToast && !toastLiveRoom
      ? schedule.find((s) => s.id === activeToast.slotId)
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] text-[#0F172A] lg:pl-[252px]">
      <Navbar
        currentView={view}
        onNavigate={navigate}
        hasActivePass={sub.access.hasAccess}
        passLabel={navPassLabel}
        liveExamCount={liveRooms.length}
        userEmail={sub.user.email}
        onSignOut={sub.signOutUser}
        onOpenSubscription={() => {
          setPendingTestLabel(null);
          pendingTestActionRef.current = null;
          setSubscriptionModalOpen(true);
        }}
      />

      <main className="flex-1 pb-20 lg:pb-6">
        {view === "home" && (
          <HomeCatalog
            candidateName={candidateName}
            builtInPapers={BUILT_IN_PAPERS}
            savedPaperCount={savedPapers.length}
            attemptCount={attempts.length}
            schedule={schedule}
            nowMinutes={nowMinutes}
            notificationsEnabled={notifSettings.enabled}
            liveExamCount={liveRooms.length}
            onlineUsers={onlineUsers}
            isGenerating={isGenerating}
            generatingSlotId={generatingSlotId}
            generationError={generationError}
            hasActivePass={sub.access.hasAccess}
            freeTestsRemaining={freeTestsRemaining}
            onStartTest={(paper) => handleStartExam(paper)}
            onViewAnswerKey={handleViewAnswerKey}
            onOpenScanner={() => navigate("scanner")}
            onOpenSchedule={() => navigate("schedule")}
            onOpenLiveArena={() => navigate("live-tests")}
            onOpenSubscription={() => {
              setPendingTestLabel(null);
              pendingTestActionRef.current = null;
              setSubscriptionModalOpen(true);
            }}
            onAppInstalled={handleAppInstalled}
            onStartScheduledSlot={handleStartScheduledSlot}
            onGenerateExam={(payload, startNow) => handleGenerateExam(payload, startNow)}
          />
        )}

        {view === "live-tests" && (
          <LiveExamArena
            rooms={liveRooms}
            onlineUsers={onlineUsers}
            isConnected={isLiveConnected}
            candidateName={candidateName}
            browserPermission={browserPermission}
            notificationsEnabled={notifSettings.enabled}
            notifiedRoomIds={notifiedLiveRoomIds}
            joiningRoomId={joiningRoomId}
            liveError={liveError}
            onChangeCandidateName={setCandidateName}
            onEnableNotifications={handleRequestBrowserPermission}
            onAppInstalled={handleAppInstalled}
            onJoinLiveExam={handleJoinLiveExam}
            onToggleRoomNotify={handleToggleRoomNotify}
            onCreateLiveExam={handleCreateLiveExam}
            onUpdateTimetable={handleUpdateLiveTimetable}
          />
        )}

        {view === "schedule" && (
          <DailyScheduleView
            nowMinutes={nowMinutes}
            books={books}
            schedule={schedule}
            notifSettings={notifSettings}
            notifLog={notifLog}
            browserPermission={browserPermission}
            isGeneratingTest={isGenerating}
            generatingSlotId={generatingSlotId}
            generationError={generationError}
            onUpdateNotifSettings={setNotifSettings}
            onRequestBrowserPermission={handleRequestBrowserPermission}
            onSendTestNotification={handleSendTestNotification}
            onMarkAllNotificationsRead={() =>
              setNotifLog((prev) => prev.map((item) => ({ ...item, read: true })))
            }
            onAddSlot={(slot) => setSchedule((prev) => [...prev, slot])}
            onToggleSlotNotify={(slotId) =>
              setSchedule((prev) =>
                prev.map((s) =>
                  s.id === slotId ? { ...s, notifyEnabled: !s.notifyEnabled } : s
                )
              )
            }
            onDeleteSlot={(slotId) =>
              setSchedule((prev) => prev.filter((s) => s.id !== slotId))
            }
            onStartScheduledTest={handleStartScheduledSlot}
            onAddBookPlan={handleAddBookPlan}
            onAdvanceBookChapter={(bookId) => {
              const target = books.find((b) => b.id === bookId);
              if (!target) return;
              const nextIdx = (target.activeChapterIndex + 1) % target.chapters.length;
              syncBookChapterToSchedule(bookId, nextIdx);
            }}
            onSelectBookChapter={syncBookChapterToSchedule}
            onDeleteBook={(bookId) =>
              setBooks((prev) => prev.filter((b) => b.id !== bookId))
            }
            onStartBookChapterTest={handleStartBookChapterTest}
          />
        )}

        {view === "scanner" && <PaperScanner onPaperScanned={handlePaperScanned} />}

        {view === "answer-key" && activePaper && (
          <AnswerKeyView
            paper={activePaper}
            onStartExam={(paper) => handleStartExam(paper)}
            onUpdatePaper={handleUpdatePaper}
            onBack={() => navigate(previousView)}
          />
        )}

        {view === "result" && activePaper && activeAttempt && (
          <TestResultView
            paper={activePaper}
            attempt={activeAttempt}
            liveRank={lastLiveRank}
            liveLeaderboard={lastLiveLeaderboard}
            onReattempt={(paper) => handleStartExam(paper, activeSlotContext ?? undefined)}
            onOpenAnswerKey={handleViewAnswerKey}
            onOpenLiveArena={() => navigate("live-tests")}
            onBackHome={() => navigate("home")}
          />
        )}

        {view === "library" && (
          <MyPapersView
            savedPapers={savedPapers}
            builtInPapers={BUILT_IN_PAPERS}
            onStartExam={(paper) => handleStartExam(paper)}
            onViewAnswerKey={handleViewAnswerKey}
            onDeletePaper={handleDeletePaper}
            onOpenScanner={() => navigate("scanner")}
            onOpenHistory={() => navigate("history")}
          />
        )}

        {view === "history" && (
          <HistoryView
            attempts={attempts}
            allPapers={allPapers}
            onReviewAttempt={(attempt, paper) => {
              setActiveAttempt(attempt);
              setActivePaper(paper);
              setLastLiveRank(null);
              setLastLiveLeaderboard([]);
              navigate("result");
            }}
            onReattempt={(paper) => handleStartExam(paper)}
            onClearHistory={() => {
              clearTestAttempts();
              setAttempts([]);
            }}
          />
        )}
      </main>

      {/* Live Scheduled & Broadcast Exam Notification Toast */}
      {activeToast && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] bg-white border border-slate-300 rounded-xl shadow-lg p-4 space-y-3 no-print"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-mono font-bold text-[#1D4ED8] tabular-nums">
                  {activeToast.timeWindow}
                </p>
                <p className="text-sm font-bold text-slate-950 leading-snug">
                  {activeToast.title}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveToast(null)}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{activeToast.message}</p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setActiveToast(null);
                navigate(toastLiveRoom ? "live-tests" : "schedule");
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {toastLiveRoom ? "Open Live Arena" : "Open Timeline"}
            </button>
            {toastLiveRoom && (
              <button
                type="button"
                disabled={Boolean(joiningRoomId)}
                onClick={() => {
                  setActiveToast(null);
                  void handleJoinLiveExam(toastLiveRoom);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                <Play className="w-3 h-3" />
                Join Live Test
              </button>
            )}
            {toastSlot && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => {
                  setActiveToast(null);
                  void handleStartScheduledSlot(toastSlot);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                <Play className="w-3 h-3" />
                Start Test Now
              </button>
            )}
          </div>
        </aside>
      )}

      <ServerProgressOverlay
        visible={Boolean(serverBuildMeta)}
        title={serverBuildMeta?.title ?? "Building Exam Paper"}
        subtitle={serverBuildMeta?.subtitle}
        progress={serverProgress}
      />

      <SubscriptionModal
        open={subscriptionModalOpen}
        user={sub.user}
        authReady={sub.authReady}
        subscription={sub.subscription}
        payments={sub.payments}
        access={sub.access}
        processing={sub.processingAction}
        authError={sub.authError}
        pendingTestLabel={pendingTestLabel}
        onClose={() => {
          setSubscriptionModalOpen(false);
          setPendingTestLabel(null);
          pendingTestActionRef.current = null;
        }}
        onActivatePlan={sub.activatePlan}
        onCompleteAutopayYearly={sub.completeAutopayYearlyPayment}
        onCancelAutopayMissed={() => sub.cancelAutopayMissedPayment()}
        onSubscriptionUnlocked={handleSubscriptionUnlocked}
      />

      <OfflineIndicator />
    </div>
  );
}
