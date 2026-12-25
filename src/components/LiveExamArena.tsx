import {
  Bell,
  CalendarClock,
  Clock,
  Edit3,
  Loader2,
  Lock,
  Play,
  Plus,
  Radio,
  Send,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { LiveExamRoom } from "../types/exam";
import { formatDurationClock } from "../utils/storage";
import { PWAInstallButton } from "./PWAInstallButton";

interface LiveExamArenaProps {
  rooms: LiveExamRoom[];
  onlineUsers: number;
  isConnected: boolean;
  candidateName: string;
  browserPermission: NotificationPermission | "unsupported";
  notificationsEnabled: boolean;
  notifiedRoomIds: string[];
  joiningRoomId: string | null;
  liveError: string | null;
  onChangeCandidateName: (name: string) => void;
  onEnableNotifications: () => Promise<void>;
  onAppInstalled: () => void;
  onJoinLiveExam: (room: LiveExamRoom) => Promise<void>;
  onToggleRoomNotify: (room: LiveExamRoom) => void;
  onCreateLiveExam: (payload: {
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
  }) => Promise<void>;
  onUpdateTimetable: (
    roomId: string,
    patch: {
      startTime: string;
      endTime: string;
      daysOfWeek: number[];
      strictTimetable: boolean;
    }
  ) => Promise<void>;
}

const LIVE_CATEGORIES = [
  "All",
  "SSC",
  "UPSC",
  "Medical",
  "Engineering",
  "Railway",
  "Banking",
  "State & Police",
  "Boards & Entrance",
  "Custom",
] as const;

const WEEKDAYS = [
  { id: 1, short: "Mon" },
  { id: 2, short: "Tue" },
  { id: 3, short: "Wed" },
  { id: 4, short: "Thu" },
  { id: 5, short: "Fri" },
  { id: 6, short: "Sat" },
  { id: 0, short: "Sun" },
] as const;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function parseHHMM(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || "").trim());
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

function getISTNowInfo(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const month = parts.find((p) => p.type === "month")?.value ?? "Jan";
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const second = Number(parts.find((p) => p.type === "second")?.value ?? "0");

  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const clock12 = `${String(h12).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(
    second
  ).padStart(2, "0")} ${period}`;
  const hhmm24 = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

  return {
    dayOfWeek: dayMap[weekday] ?? 0,
    dateLabel: `${weekday}, ${day} ${month}`,
    clock12,
    hhmm24,
    minutes: hour * 60 + minute,
  };
}

function formatMinutesGap(totalMinutes: number): string {
  const safe = Math.max(1, Math.round(totalMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

function computeClientStatus(
  room: LiveExamRoom,
  istDay: number,
  istMinutes: number
): "live" | "upcoming" | "ended" {
  if (!room.strictTimetable) return "live";
  const days = room.daysOfWeek?.length ? room.daysOfWeek : ALL_DAYS;
  if (!days.includes(istDay)) return "upcoming";

  const startMin = parseHHMM(room.startTime);
  const endMin = parseHHMM(room.endTime);

  if (endMin > startMin) {
    if (istMinutes >= startMin && istMinutes < endMin) return "live";
    if (istMinutes < startMin) return "upcoming";
    return "ended";
  }
  if (endMin < startMin) {
    if (istMinutes >= startMin || istMinutes < endMin) return "live";
    return "upcoming";
  }
  return "live";
}

function getSlotCountdownText(
  room: LiveExamRoom,
  status: "live" | "upcoming" | "ended",
  istDay: number,
  istMinutes: number
): string {
  if (!room.strictTimetable) {
    return "Open anytime";
  }
  const days = room.daysOfWeek?.length ? room.daysOfWeek : ALL_DAYS;
  const startMin = parseHHMM(room.startTime);
  const endMin = parseHHMM(room.endTime);

  if (status === "live") {
    const remaining =
      endMin > startMin
        ? endMin - istMinutes
        : istMinutes >= startMin
          ? 24 * 60 - istMinutes + endMin
          : endMin - istMinutes;
    return `Ends in ${formatMinutesGap(remaining)}`;
  }

  if (status === "upcoming") {
    if (days.includes(istDay) && startMin > istMinutes) {
      return `Starts in ${formatMinutesGap(startMin - istMinutes)}`;
    }
    return `Scheduled ${room.scheduleLabel}`;
  }

  return `Next slot ${room.startTimeLabel} IST`;
}

function addMinutesToHHMM(baseMinutes: number, addMins: number): string {
  const total = (baseMinutes + addMins) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function LiveExamArena({
  rooms,
  onlineUsers,
  isConnected,
  candidateName,
  browserPermission,
  notificationsEnabled,
  notifiedRoomIds,
  joiningRoomId,
  liveError,
  onChangeCandidateName,
  onEnableNotifications,
  onAppInstalled,
  onJoinLiveExam,
  onToggleRoomNotify,
  onCreateLiveExam,
  onUpdateTimetable,
}: LiveExamArenaProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "live" | "upcoming" | "ended">("all");
  const [selectedLeaderboardRoomId, setSelectedLeaderboardRoomId] = useState<string>(
    rooms[0]?.id ?? "live-ssc-cgl"
  );
  const [showBroadcastForm, setShowBroadcastForm] = useState(false);

  // Live IST clock ticking every second
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNowDate(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const istNow = useMemo(() => getISTNowInfo(nowDate), [nowDate]);

  // New Live Broadcast / Schedule Form
  const [newExamName, setNewExamName] = useState("");
  const [newCategory, setNewCategory] = useState("SSC");
  const [newSubject, setNewSubject] = useState("Full Syllabus");
  const [newLanguage, setNewLanguage] = useState<"english" | "hindi" | "bilingual">("bilingual");
  const [newQCount, setNewQCount] = useState(100);
  const [newDuration, setNewDuration] = useState(90);
  const [newStartTime, setNewStartTime] = useState(() => getISTNowInfo(new Date()).hhmm24);
  const [newEndTime, setNewEndTime] = useState(() =>
    addMinutesToHHMM(getISTNowInfo(new Date()).minutes, 120)
  );
  const [newDays, setNewDays] = useState<number[]>(ALL_DAYS);
  const [newStrictTimetable, setNewStrictTimetable] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);

  // Edit Timetable Modal State
  const [editingRoom, setEditingRoom] = useState<LiveExamRoom | null>(null);
  const [editStartTime, setEditStartTime] = useState("09:00");
  const [editEndTime, setEditEndTime] = useState("11:00");
  const [editDays, setEditDays] = useState<number[]>(ALL_DAYS);
  const [editStrict, setEditStrict] = useState(true);
  const [isSavingTimetable, setIsSavingTimetable] = useState(false);

  const enrichedRooms = useMemo(() => {
    return rooms
      .map((room) => {
        const liveStatus = computeClientStatus(room, istNow.dayOfWeek, istNow.minutes);
        return {
          ...room,
          liveStatus,
          countdownLabel: getSlotCountdownText(room, liveStatus, istNow.dayOfWeek, istNow.minutes),
        };
      })
      .sort((a, b) => parseHHMM(a.startTime) - parseHHMM(b.startTime));
  }, [rooms, istNow.dayOfWeek, istNow.minutes]);

  const counts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let ended = 0;
    for (const r of enrichedRooms) {
      if (r.liveStatus === "live") live += 1;
      else if (r.liveStatus === "upcoming") upcoming += 1;
      else ended += 1;
    }
    return { all: enrichedRooms.length, live, upcoming, ended };
  }, [enrichedRooms]);

  const filteredRooms = useMemo(() => {
    return enrichedRooms.filter((r) => {
      if (selectedCategory !== "All" && r.category !== selectedCategory) return false;
      if (statusFilter !== "all" && r.liveStatus !== statusFilter) return false;
      return true;
    });
  }, [enrichedRooms, selectedCategory, statusFilter]);

  const activeLeaderboardRoom = useMemo(() => {
    return (
      enrichedRooms.find((r) => r.id === selectedLeaderboardRoomId) ??
      enrichedRooms.find((r) => r.liveStatus === "live") ??
      enrichedRooms[0] ??
      null
    );
  }, [enrichedRooms, selectedLeaderboardRoomId]);

  const openTimetableEditor = (room: LiveExamRoom) => {
    setEditingRoom(room);
    setEditStartTime(room.startTime || "09:00");
    setEditEndTime(room.endTime || "11:00");
    setEditDays(room.daysOfWeek?.length ? [...room.daysOfWeek] : [...ALL_DAYS]);
    setEditStrict(room.strictTimetable !== false);
  };

  const toggleDayInList = (list: number[], dayId: number): number[] => {
    const exists = list.includes(dayId);
    if (exists && list.length === 1) return list; // Keep at least 1 day selected
    return exists ? list.filter((d) => d !== dayId) : [...list, dayId].sort((a, b) => a - b);
  };

  const handleSaveTimetable = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingRoom || isSavingTimetable) return;
    setIsSavingTimetable(true);
    try {
      await onUpdateTimetable(editingRoom.id, {
        startTime: editStartTime,
        endTime: editEndTime,
        daysOfWeek: editDays,
        strictTimetable: editStrict,
      });
      setEditingRoom(null);
    } finally {
      setIsSavingTimetable(false);
    }
  };

  const handleSetOpenNowPreset = () => {
    const current = getISTNowInfo(new Date());
    setEditStartTime(current.hhmm24);
    setEditEndTime(addMinutesToHHMM(current.minutes, 120));
    if (!editDays.includes(current.dayOfWeek)) {
      setEditDays([...editDays, current.dayOfWeek].sort((a, b) => a - b));
    }
  };

  const handleLaunchBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!newExamName.trim() || isLaunching) return;
    setIsLaunching(true);
    try {
      await onCreateLiveExam({
        examName: newExamName.trim(),
        category: newCategory,
        subject: newSubject.trim() || "Full Syllabus",
        language: newLanguage,
        questionCount: Math.max(100, newQCount),
        durationMinutes: Math.max(60, newDuration),
        marksPerQuestion: 2,
        negativeMarking: 0.5,
        startTime: newStartTime,
        endTime: newEndTime,
        daysOfWeek: newDays,
        strictTimetable: newStrictTimetable,
        createdBy: candidateName.trim() || "Mock Test Host",
      });
      setNewExamName("");
      setShowBroadcastForm(false);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-xs text-slate-600 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
              <Radio className="w-3.5 h-3.5" />
              {isConnected ? "Live Hub Connected" : "Syncing Live Hub"}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {onlineUsers} {onlineUsers === 1 ? "student" : "students"} online
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-700 font-semibold">
              {counts.live} Live Now
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {counts.upcoming} Upcoming Today
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-950 tracking-tight">
            All-Exam Live Test Timetable & Arena
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            All live tests open automatically on time according to the official IST timetable. You
            can edit any test&apos;s timetable or schedule a new live test.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton onInstalled={onAppInstalled} variant="outline" />
          <button
            type="button"
            onClick={onEnableNotifications}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
              notificationsEnabled && browserPermission === "granted"
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
            {browserPermission === "granted" && notificationsEnabled
              ? "Live Alerts ON"
              : "Enable Live Alerts"}
          </button>
          <button
            type="button"
            onClick={() => setShowBroadcastForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Schedule New Live Test
          </button>
        </div>
      </div>

      {/* Live Official IST Clock & Candidate Identity Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5 text-[#1D4ED8]" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Official Exam Timetable Clock (IST) · {istNow.dateLabel}
              </p>
              <p className="font-mono text-xl font-bold text-slate-950 tabular-nums tracking-tight">
                {istNow.clock12}
              </p>
            </div>
          </div>

          <div className="hidden sm:block h-9 w-px bg-slate-200" aria-hidden="true" />

          <div className="text-xs text-slate-600 space-y-0.5">
            <p className="font-semibold text-slate-900">
              Selective Exam Alerts ({notifiedRoomIds.length} Exam Bell ON)
            </p>
            <p>
              Sirf unhi Live Tests ka notification aayega jinka Bell aapne ON kiya hai.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-slate-700" />
          </div>
          <input
            type="text"
            value={candidateName}
            onChange={(e) => onChangeCandidateName(e.target.value)}
            placeholder="Your Leaderboard Name (e.g. Rahul Verma)"
            aria-label="Candidate leaderboard name"
            maxLength={40}
            className="w-full lg:w-64 px-3.5 py-2 text-sm font-medium text-slate-950 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
          />
        </div>
      </section>

      {/* Schedule & Broadcast New Live Exam Form */}
      {showBroadcastForm && (
        <form
          onSubmit={handleLaunchBroadcast}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Schedule a Live Test on the Official Timetable
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Set exact start & end time in IST. Students will receive a notification and can join
                during the scheduled time window.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBroadcastForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="live-exam-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Live Exam Title
              </label>
              <input
                id="live-exam-name"
                type="text"
                required
                value={newExamName}
                onChange={(e) => setNewExamName(e.target.value)}
                placeholder="e.g. SSC GD Constable Live Mega Test, Bihar Police Live"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label htmlFor="live-exam-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Category
              </label>
              <select
                id="live-exam-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                {LIVE_CATEGORIES.filter((c) => c !== "All").map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="live-exam-lang" className="block text-xs font-semibold text-slate-700 mb-1">
                Language
              </label>
              <select
                id="live-exam-lang"
                value={newLanguage}
                onChange={(e) =>
                  setNewLanguage(e.target.value as "english" | "hindi" | "bilingual")
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="bilingual">Bilingual (English + हिन्दी)</option>
                <option value="english">English</option>
                <option value="hindi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <div>
              <label htmlFor="live-exam-sub" className="block text-xs font-semibold text-slate-700 mb-1">
                Subject / Syllabus
              </label>
              <input
                id="live-exam-sub"
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="live-exam-q" className="block text-xs font-semibold text-slate-700 mb-1">
                Questions & Minutes
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  id="live-exam-q"
                  value={newQCount}
                  onChange={(e) => {
                    const count = Number(e.target.value);
                    setNewQCount(count);
                    setNewDuration(
                      count >= 100 ? 90 : count >= 50 ? 50 : Math.max(10, Math.round(count * 1.2))
                    );
                  }}
                  className="px-2 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                >
                  <option value={100}>100 Qs (Minimum 100)</option>
                </select>
                <input
                  type="number"
                  min={60}
                  max={180}
                  value={newDuration}
                  onChange={(e) => setNewDuration(Math.max(60, Number(e.target.value) || 90))}
                  aria-label="Duration in minutes"
                  className="px-2 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="live-st" className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time (IST)
              </label>
              <input
                id="live-st"
                type="time"
                required
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="live-et" className="block text-xs font-semibold text-slate-700 mb-1">
                End Time (IST)
              </label>
              <input
                id="live-et"
                type="time"
                required
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-slate-700 mr-1">Days:</span>
                {WEEKDAYS.map((day) => {
                  const selected = newDays.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setNewDays((prev) => toggleDayInList(prev, day.id))}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                        selected
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newStrictTimetable}
                  onChange={(e) => setNewStrictTimetable(e.target.checked)}
                  className="rounded border-slate-300 text-[#1D4ED8]"
                />
                Enforce Timetable Lock (केवल निर्धारित समय पर ही टेस्ट खुलेगा)
              </label>
            </div>

            <button
              type="submit"
              disabled={isLaunching || !newExamName.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLaunching ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Adding to Timetable...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Add to Timetable & Enable My Bell
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {liveError && (
        <div
          role="alert"
          className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {liveError}
        </div>
      )}

      {/* Filters Row: Status Segmented Control + Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: "all", label: `All Slots (${counts.all})` },
              { id: "live", label: `Live Now (${counts.live})` },
              { id: "upcoming", label: `Upcoming (${counts.upcoming})` },
              { id: "ended", label: `Ended (${counts.ended})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {LIVE_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-950"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Zone Split: Official Live Test Timetable (8 cols) + Real-Time Rank Leaderboard (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Daily Live Test Timetable
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Showing {filteredRooms.length} of {rooms.length} slots
            </span>
          </div>

          {filteredRooms.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <Clock className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                No live tests match this timetable filter
              </p>
              <p className="text-xs text-slate-500">
                Switch to “All Slots” to view the full daily exam schedule or edit any test’s time.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSelectedCategory("All");
                }}
                className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Show Full Timetable
              </button>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {filteredRooms.map((room) => {
                const isJoining = joiningRoomId === room.id;
                const isSelectedBoard = activeLeaderboardRoom?.id === room.id;
                const isLive = room.liveStatus === "live";
                const isUpcoming = room.liveStatus === "upcoming";

                return (
                  <article
                    key={room.id}
                    className={`p-5 transition-colors ${
                      isSelectedBoard ? "bg-blue-50/40" : "bg-white hover:bg-slate-50/60"
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      {/* Left: Time Column + Exam Details */}
                      <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0 flex-1">
                        {/* Time Window Block */}
                        <div className="sm:w-40 shrink-0 space-y-1">
                          <div className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                            {room.startTimeLabel}
                          </div>
                          <div className="font-mono text-xs text-slate-500 tabular-nums">
                            to {room.endTimeLabel} IST
                          </div>
                          <div className="text-xs text-slate-500">{room.scheduleLabel}</div>
                        </div>

                        {/* Exam Title & Metadata */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs flex-wrap">
                            <span
                              className={`font-semibold ${
                                isLive
                                  ? "text-emerald-700"
                                  : isUpcoming
                                    ? "text-[#1D4ED8]"
                                    : "text-slate-500"
                              }`}
                            >
                              {isLive ? "LIVE NOW" : isUpcoming ? "UPCOMING" : "TIME OVER"}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="font-mono tabular-nums text-slate-600">
                              {room.countdownLabel}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-600 font-medium">{room.category}</span>
                          </div>

                          <h3 className="font-display text-base sm:text-lg font-bold text-slate-950 leading-snug">
                            {room.examName}
                          </h3>

                          <p className="text-xs text-slate-600">{room.subject}</p>

                          <div className="text-xs text-slate-500 font-mono tabular-nums flex items-center gap-2 flex-wrap pt-0.5">
                            <span>{room.questionCount} Qs</span>
                            <span aria-hidden="true">·</span>
                            <span>{room.durationMinutes} min</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              +{room.marksPerQuestion} / -{room.negativeMarking}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-sans">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              {room.activeCandidates} live · {room.totalSubmissions} submitted
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                        {isLive ? (
                          <button
                            type="button"
                            disabled={Boolean(joiningRoomId)}
                            onClick={() => onJoinLiveExam(room)}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                          >
                            {isJoining ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Loading {room.questionCount} Qs...
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5" />
                                Join Live Test
                              </>
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openTimetableEditor(room)}
                            title="Locked until scheduled start time. Click to adjust timetable."
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                            {isUpcoming ? `Opens ${room.startTimeLabel}` : "Closed Today"}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openTimetableEditor(room)}
                          title="Edit Timetable for this Live Test"
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                          Set Time
                        </button>

                        {(() => {
                          const isRoomNotifyOn = notifiedRoomIds.includes(room.id);
                          return (
                            <button
                              type="button"
                              onClick={() => onToggleRoomNotify(room)}
                              title={
                                isRoomNotifyOn
                                  ? "Is exam ka notification ON hai (tap to turn OFF)"
                                  : "Is exam ka notification ON karein"
                              }
                              aria-label={`Toggle notification for ${room.examName}`}
                              className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                                isRoomNotifyOn
                                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-500"
                              }`}
                            >
                              <Bell
                                className={`w-3.5 h-3.5 ${
                                  isRoomNotifyOn ? "text-emerald-600 fill-emerald-600" : "text-slate-400"
                                }`}
                              />
                              <span>{isRoomNotifyOn ? "Alert ON" : "Notify Me"}</span>
                            </button>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={() => setSelectedLeaderboardRoomId(room.id)}
                          aria-label={`View rank list for ${room.examName}`}
                          className={`p-2 rounded-lg border shrink-0 cursor-pointer ${
                            isSelectedBoard
                              ? "bg-blue-50 border-[#1D4ED8]/40 text-[#1D4ED8]"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Trophy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Zone: Real-Time Server Leaderboard */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 lg:sticky lg:top-24">
          <div className="space-y-1 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <Trophy className="w-4 h-4" />
              Live Rank Leaderboard
            </div>
            <h2 className="font-display text-base font-bold text-slate-950">
              {activeLeaderboardRoom?.examName ?? "Select a Live Exam"}
            </h2>
            {activeLeaderboardRoom && (
              <p className="text-xs font-mono text-slate-500 tabular-nums">
                Slot: {activeLeaderboardRoom.startTimeLabel} – {activeLeaderboardRoom.endTimeLabel} IST
              </p>
            )}
          </div>

          {!activeLeaderboardRoom || activeLeaderboardRoom.leaderboard.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Trophy className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">No submissions yet</p>
              <p className="text-xs text-slate-500">
                {activeLeaderboardRoom?.liveStatus === "live"
                  ? "Be the first student to join and submit this Live Exam to claim Rank #1."
                  : "This slot opens according to the timetable. Adjust its time or join a LIVE slot now."}
              </p>
              {activeLeaderboardRoom && activeLeaderboardRoom.liveStatus === "live" && (
                <button
                  type="button"
                  disabled={Boolean(joiningRoomId)}
                  onClick={() => onJoinLiveExam(activeLeaderboardRoom)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start & Claim Rank #1
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeLeaderboardRoom.leaderboard.map((entry, idx) => (
                <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        idx === 0
                          ? "bg-amber-100 text-amber-900"
                          : idx === 1
                            ? "bg-slate-200 text-slate-800"
                            : idx === 2
                              ? "bg-orange-100 text-orange-900"
                              : "bg-slate-50 text-slate-600"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-950 truncate">
                        {entry.candidateName}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {entry.accuracyPercent}% acc · {formatDurationClock(entry.timeTakenSeconds)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                      {entry.score}
                      <span className="text-xs font-normal text-slate-400">
                        /{entry.maxScore}
                      </span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Edit Timetable Modal */}
      {editingRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-timetable-title"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveTimetable}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2
                  id="edit-timetable-title"
                  className="font-display text-lg font-bold text-slate-950"
                >
                  Set Live Test Timetable (टाइमटेबल बदलें)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{editingRoom.examName}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                aria-label="Close timetable editor"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-start-time"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Start Time (IST)
                </label>
                <input
                  id="edit-start-time"
                  type="time"
                  required
                  value={editStartTime}
                  onChange={(e) => setEditStartTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-end-time"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  End Time (IST)
                </label>
                <input
                  id="edit-end-time"
                  type="time"
                  required
                  value={editEndTime}
                  onChange={(e) => setEditEndTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Schedule Days</span>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setEditDays([...ALL_DAYS])}
                    className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                  >
                    Daily
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => setEditDays([1, 2, 3, 4, 5, 6])}
                    className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                  >
                    Mon–Sat
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => setEditDays([0])}
                    className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                  >
                    Sunday
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {WEEKDAYS.map((day) => {
                  const selected = editDays.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setEditDays((prev) => toggleDayInList(prev, day.id))}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                        selected
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editStrict}
                  onChange={(e) => setEditStrict(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#1D4ED8]"
                />
                <span>
                  <strong className="font-semibold text-slate-900 block">
                    Follow Timetable Strictly
                  </strong>
                  When enabled, students can join only between Start Time and End Time on selected
                  days.
                </span>
              </label>

              <button
                type="button"
                onClick={handleSetOpenNowPreset}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Quick Preset: Set slot to start right now ({istNow.hhmm24} IST) for 2 hours
              </button>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingTimetable}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {isSavingTimetable ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Saving Timetable...
                  </>
                ) : (
                  "Save Timetable"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
