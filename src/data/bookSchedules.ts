import {
  BookPlan,
  NotificationLogItem,
  NotificationSettings,
  ScheduledTestSlot,
} from "../types/exam";

const BOOKS_KEY = "testbox_book_plans_v1";
const SCHEDULE_KEY = "testbox_daily_schedule_v1";
const NOTIF_SETTINGS_KEY = "testbox_notif_settings_v1";
const NOTIF_LOG_KEY = "testbox_notif_log_v1";

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  return (Number(hStr) || 0) * 60 + (Number(mStr) || 0);
}

export function getCurrentMinutesOfDay(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

export function getISTClockParts(date = new Date()): {
  dayOfWeek: number;
  minutes: number;
  dateKey: string;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minStr = parts.find((p) => p.type === "minute")?.value ?? "00";

  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const h = Number(hourStr) === 24 ? 0 : Number(hourStr) || 0;
  const m = Number(minStr) || 0;
  return {
    dayOfWeek: dayMap[weekdayStr] ?? 0,
    minutes: h * 60 + m,
    dateKey: `${year}-${month}-${day}`,
  };
}

export type SlotTimingStatus = "upcoming" | "live" | "completed" | "missed";

export function getSlotTimingStatus(
  slot: ScheduledTestSlot,
  nowMinutes: number,
  todayKey: string
): SlotTimingStatus {
  if (slot.completedDateKey === todayKey) return "completed";
  const startMin = timeToMinutes(slot.startTime);
  const endMin = timeToMinutes(slot.endTime);
  if (nowMinutes >= startMin && nowMinutes <= endMin) return "live";
  if (nowMinutes < startMin) return "upcoming";
  return "missed";
}

export const DEFAULT_BOOK_PLANS: BookPlan[] = [
  {
    id: "book-laxmikanth-polity",
    bookTitle: "Indian Polity (M. Laxmikanth)",
    authorOrPublisher: "M. Laxmikanth · McGraw Hill",
    subject: "Indian Polity",
    examTarget: "UPSC CSE / State PSC / SSC",
    language: "bilingual",
    activeChapterIndex: 1,
    updatedAt: getTodayDateKey(),
    chapters: [
      {
        id: "lax-1",
        chapterNumber: 1,
        title: "Historical Background & Making of the Constitution",
        keyTopics: "Regulating Act 1773, Government of India Act 1935, Constituent Assembly",
        completed: true,
        lastScorePercent: 85,
      },
      {
        id: "lax-2",
        chapterNumber: 2,
        title: "Preamble & Salient Features of the Constitution",
        keyTopics: "Sovereign Socialist Secular Democratic Republic, Kesavananda Bharati, 42nd Amendment",
        completed: false,
      },
      {
        id: "lax-3",
        chapterNumber: 3,
        title: "Fundamental Rights (Articles 12–35)",
        keyTopics: "Right to Equality, Freedom, Against Exploitation, Writ Jurisdiction (Art. 32)",
        completed: false,
      },
      {
        id: "lax-4",
        chapterNumber: 4,
        title: "Directive Principles (DPSP) & Fundamental Duties",
        keyTopics: "Articles 36–51, Swaran Singh Committee, Article 51A",
        completed: false,
      },
      {
        id: "lax-5",
        chapterNumber: 5,
        title: "Parliament, President & Union Executive",
        keyTopics: "Legislative procedure, Money Bills, Ordinance power, Parliamentary Committees",
        completed: false,
      },
    ],
  },
  {
    id: "book-ncert-science",
    bookTitle: "NCERT Science & Biology Master Guide",
    authorOrPublisher: "NCERT Class 10–12 Standard Edition",
    subject: "General Science & Biology",
    examTarget: "NEET UG / Railway RRB / SSC",
    language: "bilingual",
    activeChapterIndex: 0,
    updatedAt: getTodayDateKey(),
    chapters: [
      {
        id: "nc-1",
        chapterNumber: 1,
        title: "Cell Structure, Organelles & Cell Cycle",
        keyTopics: "Mitochondria, Plastids, Mitosis, Meiosis, Biomolecules",
        completed: false,
      },
      {
        id: "nc-2",
        chapterNumber: 2,
        title: "Human Physiology — Circulation & Respiration",
        keyTopics: "Cardiac cycle, ECG, SA node, Bohr effect, Oxygen dissociation",
        completed: false,
      },
      {
        id: "nc-3",
        chapterNumber: 3,
        title: "Electricity, Circuits & Magnetic Effects",
        keyTopics: "Ohm's Law, Kirchhoff's rules, Resistance combinations, Electromagnetic induction",
        completed: false,
      },
      {
        id: "nc-4",
        chapterNumber: 4,
        title: "Chemical Bonding, Periodic Table & Acids-Bases",
        keyTopics: "VSEPR geometry, pH scale, Hybridization, Redox reactions",
        completed: false,
      },
    ],
  },
  {
    id: "book-rs-aggarwal-math",
    bookTitle: "Quantitative Aptitude (R.S. Aggarwal)",
    authorOrPublisher: "Dr. R.S. Aggarwal · S. Chand",
    subject: "Mathematics & Aptitude",
    examTarget: "SSC CGL / Banking / Railway",
    language: "bilingual",
    activeChapterIndex: 0,
    updatedAt: getTodayDateKey(),
    chapters: [
      {
        id: "rsa-1",
        chapterNumber: 1,
        title: "Percentage, Profit & Loss, and Discount",
        keyTopics: "Successive percentage change, Marked price vs CP, Markup-discount shortcuts",
        completed: false,
      },
      {
        id: "rsa-2",
        chapterNumber: 2,
        title: "Time, Work, Pipes & Cisterns",
        keyTopics: "LCM efficiency method, Alternate days work, Combined pipe rates",
        completed: false,
      },
      {
        id: "rsa-3",
        chapterNumber: 3,
        title: "Time, Speed, Distance & Trains",
        keyTopics: "Relative speed, Crossing platforms/poles, Boats & streams",
        completed: false,
      },
      {
        id: "rsa-4",
        chapterNumber: 4,
        title: "Simple & Compound Interest",
        keyTopics: "Effective annual rate, 2-year & 3-year CI-SI difference formula",
        completed: false,
      },
    ],
  },
  {
    id: "book-lucent-gk-hindi",
    bookTitle: "लूसेंट सामान्य ज्ञान (Lucent GK)",
    authorOrPublisher: "Lucent Publications · Latest Edition",
    subject: "सामान्य ज्ञान (GK / GS)",
    examTarget: "SSC GD / UP Police / Railway / State Exam",
    language: "bilingual",
    activeChapterIndex: 0,
    updatedAt: getTodayDateKey(),
    chapters: [
      {
        id: "luc-1",
        chapterNumber: 1,
        title: "प्राचीन एवं आधुनिक भारतीय इतिहास (Indian History)",
        keyTopics: "सिंधु घाटी सभ्यता, मौर्य साम्राज्य, 1857 की क्रांति, राष्ट्रीय आंदोलन",
        completed: false,
      },
      {
        id: "luc-2",
        chapterNumber: 2,
        title: "भारत का भूगोल एवं प्रमुख नदियाँ (Indian Geography)",
        keyTopics: "हिमालय, प्रायद्वीपीय नदियाँ, राष्ट्रीय उद्यान, मानसून एवं कृषि",
        completed: false,
      },
      {
        id: "luc-3",
        chapterNumber: 3,
        title: "भारतीय अर्थव्यवस्था एवं पंचवर्षीय योजनाएँ",
        keyTopics: "RBI मौद्रिक नीति, राष्ट्रीय आय, बजट, बैंकिंग प्रणाली",
        completed: false,
      },
      {
        id: "luc-4",
        chapterNumber: 4,
        title: "कंप्यूटर, खेलकूद एवं विविध सामान्य ज्ञान",
        keyTopics: "प्रमुख पुरस्कार, अंतर्राष्ट्रीय संगठन, प्रमुख दिवस एवं पुस्तकें",
        completed: false,
      },
    ],
  },
];

function pad2(n: number): string {
  return String(Math.max(0, Math.min(23, n))).padStart(2, "0");
}

/**
 * Generates a sensible default today's timeline with one active/upcoming slot
 * close to the user's current hour so they immediately experience live timeline reminders.
 */
export function buildInitialDailySchedule(): ScheduledTestSlot[] {
  const now = new Date();
  const currentHour = now.getHours();
  const liveStartHour = currentHour;
  const liveEndHour = Math.min(23, currentHour + 1);
  const nextStartHour = Math.min(22, currentHour + 2);
  const nextEndHour = Math.min(23, nextStartHour + 1);

  return [
    {
      id: "slot-morning-polity",
      dateKey: "daily",
      startTime: "08:00",
      endTime: "09:00",
      subject: "Indian Polity",
      examName: "UPSC / SSC Polity Daily Test",
      bookId: "book-laxmikanth-polity",
      bookTitle: "Indian Polity (M. Laxmikanth)",
      chapterTitle: "Ch. 2: Preamble & Salient Features of the Constitution",
      questionCount: 10,
      language: "bilingual",
      notifyEnabled: true,
    },
    {
      id: "slot-current-science",
      dateKey: "daily",
      startTime: `${pad2(liveStartHour)}:00`,
      endTime: `${pad2(liveEndHour)}:55`,
      subject: "General Science & Biology",
      examName: "NCERT Chapter Daily Test",
      bookId: "book-ncert-science",
      bookTitle: "NCERT Science & Biology Master Guide",
      chapterTitle: "Ch. 1: Cell Structure, Organelles & Cell Cycle",
      questionCount: 10,
      language: "bilingual",
      notifyEnabled: true,
    },
    {
      id: "slot-next-math",
      dateKey: "daily",
      startTime: `${pad2(nextStartHour)}:00`,
      endTime: `${pad2(nextEndHour)}:00`,
      subject: "Mathematics & Aptitude",
      examName: "SSC / Railway Quantitative Test",
      bookId: "book-rs-aggarwal-math",
      bookTitle: "Quantitative Aptitude (R.S. Aggarwal)",
      chapterTitle: "Ch. 1: Percentage, Profit & Loss, and Discount",
      questionCount: 10,
      language: "bilingual",
      notifyEnabled: true,
    },
    {
      id: "slot-evening-gk",
      dateKey: "daily",
      startTime: "20:00",
      endTime: "21:00",
      subject: "सामान्य ज्ञान (Lucent GK)",
      examName: "Lucent Daily Revision Test",
      bookId: "book-lucent-gk-hindi",
      bookTitle: "लूसेंट सामान्य ज्ञान (Lucent GK)",
      chapterTitle: "अध्याय 1: प्राचीन एवं आधुनिक भारतीय इतिहास",
      questionCount: 10,
      language: "bilingual",
      notifyEnabled: true,
    },
  ];
}

export function loadBookPlans(): BookPlan[] {
  try {
    const raw = localStorage.getItem(BOOKS_KEY);
    if (!raw) return DEFAULT_BOOK_PLANS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_BOOK_PLANS;
    return (parsed as BookPlan[]).map((b) => ({
      ...b,
      language: "bilingual" as const,
    }));
  } catch {
    return DEFAULT_BOOK_PLANS;
  }
}

export function saveBookPlans(books: BookPlan[]): void {
  try {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
  } catch {
    // ignore storage quota
  }
}

export function loadDailySchedule(): ScheduledTestSlot[] {
  try {
    const raw = localStorage.getItem(SCHEDULE_KEY);
    if (!raw) return buildInitialDailySchedule();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return buildInitialDailySchedule();
    return (parsed as ScheduledTestSlot[]).map((s) => ({
      ...s,
      language: "bilingual" as const,
    }));
  } catch {
    return buildInitialDailySchedule();
  }
}

export function saveDailySchedule(slots: ScheduledTestSlot[]): void {
  try {
    localStorage.setItem(SCHEDULE_KEY, JSON.stringify(slots));
  } catch {
    // ignore
  }
}

export function loadNotificationSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(NOTIF_SETTINGS_KEY);
    if (!raw) {
      return {
        enabled: true,
        browserAlertsEnabled:
          typeof window !== "undefined" &&
          "Notification" in window &&
          window.Notification.permission === "granted",
        soundEnabled: true,
        remindBeforeMinutes: 15,
      };
    }
    return JSON.parse(raw) as NotificationSettings;
  } catch {
    return {
      enabled: true,
      browserAlertsEnabled: false,
      soundEnabled: true,
      remindBeforeMinutes: 15,
    };
  }
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  try {
    localStorage.setItem(NOTIF_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadNotificationLog(): NotificationLogItem[] {
  try {
    const raw = localStorage.getItem(NOTIF_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNotificationLog(items: NotificationLogItem[]): void {
  try {
    localStorage.setItem(NOTIF_LOG_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore
  }
}

const NOTIFIED_LIVE_ROOMS_KEY = "mosttest_notified_live_rooms_v1";

export function loadNotifiedLiveRoomIds(): string[] {
  try {
    const raw = localStorage.getItem(NOTIFIED_LIVE_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveNotifiedLiveRoomIds(roomIds: string[]): void {
  try {
    localStorage.setItem(NOTIFIED_LIVE_ROOMS_KEY, JSON.stringify(Array.from(new Set(roomIds))));
  } catch {
    // ignore
  }
}

/**
 * Play a gentle acoustic bell chime using Web Audio API when a test notification fires.
 */
export function playReminderChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    // Browser autoplay policies may block chime until user interaction
  }
}
