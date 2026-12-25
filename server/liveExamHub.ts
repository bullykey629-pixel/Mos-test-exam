import type { Server as HttpServer } from "http";
import { WebSocket, WebSocketServer } from "ws";

export interface ServerExamQuestion {
  id: string;
  number: number;
  section: string;
  questionText: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
  explanation: string;
  difficulty: "Easy" | "Moderate" | "Hard";
}

export interface ServerExamPaper {
  id: string;
  title: string;
  examCategory: string;
  subject: string;
  language: string;
  suggestedDurationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
  summaryNote: string;
  source: "built-in" | "scanned" | "generated";
  createdAt: string;
  questions: ServerExamQuestion[];
}

export interface ServerLeaderboardEntry {
  id: string;
  candidateName: string;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  submittedAt: string;
}

export interface ServerLiveRoom {
  id: string;
  examName: string;
  category: string;
  subject: string;
  language: "english" | "hindi" | "bilingual";
  questionCount: number;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
  status: "live" | "upcoming" | "ended";
  startTime: string; // "HH:MM" 24-hour IST
  endTime: string; // "HH:MM" 24-hour IST
  startTimeLabel: string;
  endTimeLabel: string;
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  scheduleLabel: string;
  strictTimetable: boolean;
  createdBy?: string;
  paper: ServerExamPaper | null;
  leaderboard: ServerLeaderboardEntry[];
  activeSockets: Set<WebSocket>;
}

export interface PublicLiveRoom {
  id: string;
  examName: string;
  category: string;
  subject: string;
  language: "english" | "hindi" | "bilingual";
  questionCount: number;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
  status: "live" | "upcoming" | "ended";
  startTime: string;
  endTime: string;
  startTimeLabel: string;
  endTimeLabel: string;
  daysOfWeek: number[];
  scheduleLabel: string;
  strictTimetable: boolean;
  activeCandidates: number;
  totalSubmissions: number;
  hasReadyPaper: boolean;
  createdBy?: string;
  leaderboard: ServerLeaderboardEntry[];
}

export interface LiveBroadcastNotification {
  id: string;
  roomId: string;
  examName: string;
  category: string;
  timeWindow: string;
  title: string;
  message: string;
  timestamp: string;
}

const INSTANT_SSC_PAPER: ServerExamPaper = {
  id: "live-paper-ssc-cgl",
  title: "All-India SSC CGL Tier-1 Live Test",
  examCategory: "SSC",
  subject: "Full Syllabus",
  language: "Bilingual (English + हिन्दी)",
  suggestedDurationMinutes: 12,
  marksPerQuestion: 2,
  negativeMarking: 0.5,
  summaryNote:
    "Official live bilingual SSC CGL Tier-1 paper covering Reasoning, Quant, GA, and English.",
  source: "built-in",
  createdAt: new Date().toISOString(),
  questions: [
    {
      id: "lssc-1",
      number: 1,
      section: "General Awareness",
      questionText:
        "Which Constitutional Amendment lowered the voting age in India from 21 years to 18 years?\nभारत में किस संविधान संशोधन द्वारा मतदान की आयु 21 वर्ष से घटाकर 18 वर्ष की गई?",
      options: [
        "42nd Amendment / 42वाँ संशोधन",
        "44th Amendment / 44वाँ संशोधन",
        "61st Amendment / 61वाँ संशोधन",
        "73rd Amendment / 73वाँ संशोधन",
      ],
      correctOptionIndex: 2,
      explanation:
        "The 61st Constitutional Amendment Act, 1988 amended Article 326 to lower the voting age from 21 to 18 years.\n61वें संविधान संशोधन अधिनियम, 1988 द्वारा अनुच्छेद 326 में संशोधन करके मतदान आयु 21 से 18 वर्ष की गई।",
      difficulty: "Easy",
    },
    {
      id: "lssc-2",
      number: 2,
      section: "Quantitative Aptitude",
      questionText:
        "If the ratio of two numbers is 3 : 5 and their LCM is 75, what is the sum of the two numbers?\nयदि दो संख्याओं का अनुपात 3 : 5 है और उनका लघुत्तम समापवर्त्य (LCM) 75 है, तो दोनों संख्याओं का योग क्या है?",
      options: ["32", "40", "48", "56"],
      correctOptionIndex: 1,
      explanation:
        "Let the numbers be 3x and 5x. LCM = 15x = 75 ⇒ x = 5. The numbers are 15 and 25, so sum = 40.\nमाना संख्याएँ 3x और 5x हैं। LCM = 15x = 75 ⇒ x = 5। संख्याएँ 15 और 25 हैं, अतः योग = 40।",
      difficulty: "Easy",
    },
    {
      id: "lssc-3",
      number: 3,
      section: "Reasoning",
      questionText:
        "Find the next number in the series: 4, 9, 20, 43, 90, ?\nश्रृंखला में अगली संख्या ज्ञात कीजिए: 4, 9, 20, 43, 90, ?",
      options: ["180", "185", "183", "187"],
      correctOptionIndex: 1,
      explanation:
        "Pattern is (previous × 2) + 1, +2, +3, +4, +5: 90×2 + 5 = 185.\nपैटर्न (पिछली संख्या × 2) + 1, +2, +3, +4, +5 है: 90×2 + 5 = 185।",
      difficulty: "Moderate",
    },
    {
      id: "lssc-4",
      number: 4,
      section: "General Awareness",
      questionText:
        "Which gland in the human body is called the 'Master Gland'?\nमानव शरीर की किस ग्रंथि को 'मास्टर ग्रंथि' कहा जाता है?",
      options: [
        "Thyroid gland / थायरॉइड ग्रंथि",
        "Adrenal gland / एड्रिनल ग्रंथि",
        "Pituitary gland / पीयूष ग्रंथि",
        "Pancreas / अग्न्याशय",
      ],
      correctOptionIndex: 2,
      explanation:
        "The Pituitary gland secretes trophic hormones that regulate most other endocrine glands.\nपीयूष ग्रंथि (Pituitary gland) ऐसे हार्मोन स्रावित करती है जो अन्य अंतःस्रावी ग्रंथियों को नियंत्रित करते हैं।",
      difficulty: "Easy",
    },
    {
      id: "lssc-5",
      number: 5,
      section: "Quantitative Aptitude",
      questionText:
        "A sum doubles itself in 8 years at simple interest. What is the annual rate of interest?\nएक धनराशि साधारण ब्याज पर 8 वर्षों में स्वयं की दोगुनी हो जाती है। वार्षिक ब्याज दर क्या है?",
      options: ["10%", "12%", "12.5%", "15%"],
      correctOptionIndex: 2,
      explanation:
        "If principal P doubles, SI = P. Using SI = (P × R × 8)/100 ⇒ R = 100/8 = 12.5%.\nयदि मूलधन P दोगुना हो जाता है, तो साधारण ब्याज SI = P। सूत्र से R = 100/8 = 12.5%।",
      difficulty: "Easy",
    },
    {
      id: "lssc-6",
      number: 6,
      section: "English Comprehension",
      questionText:
        "Select the word closest in meaning (SYNONYM) to 'METICULOUS'.\n'METICULOUS' के सबसे निकट अर्थ वाला समानार्थी शब्द चुनिए।",
      options: [
        "Careless / लापरवाह",
        "Thorough / सूक्ष्म व सावधानीपूर्ण",
        "Hasty / जल्दबाज़",
        "Vague / अस्पष्ट",
      ],
      correctOptionIndex: 1,
      explanation:
        "'Meticulous' means showing great attention to detail and being very careful and thorough.\n'Meticulous' का अर्थ हर विवरण पर अत्यधिक ध्यान देने वाला और सावधानीपूर्ण (Thorough) होता है।",
      difficulty: "Easy",
    },
  ],
};

const INSTANT_NEET_PAPER: ServerExamPaper = {
  id: "live-paper-neet-ug",
  title: "All-India NEET UG Live Sprint Test",
  examCategory: "Medical",
  subject: "Biology, Physics & Chemistry",
  language: "Bilingual (English + हिन्दी)",
  suggestedDurationMinutes: 12,
  marksPerQuestion: 4,
  negativeMarking: 1,
  summaryNote: "Live bilingual NCERT-aligned NEET UG +4 / -1 ranking paper.",
  source: "built-in",
  createdAt: new Date().toISOString(),
  questions: [
    {
      id: "lneet-1",
      number: 1,
      section: "Biology",
      questionText:
        "Which enzyme is responsible for unwinding the DNA double helix at the replication fork?\nप्रतिकृति द्विशाख (Replication fork) पर DNA द्विकुंडली को खोलने के लिए कौन-सा एंजाइम उत्तरदायी है?",
      options: [
        "DNA ligase / डीएनए लाइगेज",
        "DNA helicase / डीएनए हेलिकेज",
        "RNA primase / आरएनए प्राइमेज",
        "DNA polymerase I / डीएनए पॉलीमरेज I",
      ],
      correctOptionIndex: 1,
      explanation:
        "DNA helicase breaks hydrogen bonds between complementary base pairs to unwind the DNA double helix.\nDNA हेलिकेज पूरक क्षार युग्मों के बीच हाइड्रोजन बंधों को तोड़कर DNA द्विकुंडली को खोलता है।",
      difficulty: "Easy",
    },
    {
      id: "lneet-2",
      number: 2,
      section: "Biology",
      questionText:
        "The functional unit of contraction in a striated skeletal muscle fiber is the:\nरेखित कंकाल पेशी तंतु में संकुचन की कार्यात्मक इकाई है:",
      options: [
        "Myofibril / मायोफाइब्रिल",
        "Sarcomere / सार्कोमियर",
        "Sarcolemma / सार्कोलेमा",
        "Sarcoplasm / सार्कोप्लाज्म",
      ],
      correctOptionIndex: 1,
      explanation:
        "A sarcomere (between two successive Z-lines) is the structural and functional unit of muscle contraction.\nदो क्रमागत Z-रेखाओं के बीच का सार्कोमियर पेशी संकुचन की संरचनात्मक व कार्यात्मक इकाई है।",
      difficulty: "Easy",
    },
    {
      id: "lneet-3",
      number: 3,
      section: "Physics",
      questionText:
        "A body of mass 2 kg moves with a velocity of 10 m/s. What is its kinetic energy?\n2 kg द्रव्यमान का एक पिंड 10 m/s के वेग से गतिमान है। इसकी गतिज ऊर्जा क्या है?",
      options: ["20 J", "50 J", "100 J", "200 J"],
      correctOptionIndex: 2,
      explanation:
        "Kinetic energy KE = ½ mv² = ½ × 2 × 10² = 100 Joules.\nगतिज ऊर्जा KE = ½ mv² = ½ × 2 × 10² = 100 जूल।",
      difficulty: "Easy",
    },
    {
      id: "lneet-4",
      number: 4,
      section: "Chemistry",
      questionText:
        "What is the pH of a neutral aqueous solution at 25°C (298 K)?\n25°C (298 K) पर उदासीन जलीय विलयन का pH मान क्या होता है?",
      options: ["0", "5", "7", "14"],
      correctOptionIndex: 2,
      explanation:
        "At 25°C, pure water has [H⁺] = 10⁻⁷ M, giving pH = -log(10⁻⁷) = 7.\n25°C पर शुद्ध जल में [H⁺] = 10⁻⁷ M होता है, अतः pH = 7 होता है।",
      difficulty: "Easy",
    },
    {
      id: "lneet-5",
      number: 5,
      section: "Biology",
      questionText:
        "Which plant hormone promotes cell division (cytokinesis) and delays leaf senescence?\nकौन-सा पादप हार्मोन कोशिका विभाजन को बढ़ावा देता है और पत्तियों की जीर्णता (senescence) को विलंबित करता है?",
      options: [
        "Abscisic acid / एब्सिसिक अम्ल",
        "Ethylene / एथिलीन",
        "Cytokinin / साइटोकाइनिन",
        "Gibberellin / जिबरेलिन",
      ],
      correctOptionIndex: 2,
      explanation:
        "Cytokinins stimulate cell division and delay leaf senescence (Richmond–Lang effect).\nसाइटोकाइनिन कोशिका विभाजन को प्रेरित करता है और पत्तियों की जीर्णता को रोकता है।",
      difficulty: "Moderate",
    },
  ],
};

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const DAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function parseHHMMToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return 0;
  const h = Math.max(0, Math.min(23, Number(match[1])));
  const m = Math.max(0, Math.min(59, Number(match[2])));
  return h * 60 + m;
}

export function normalizeHHMM(input: string, fallback: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(input ?? "").trim());
  if (!match) return fallback;
  const h = Math.max(0, Math.min(23, Number(match[1])));
  const m = Math.max(0, Math.min(59, Number(match[2])));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatHHMMTo12Hour(hhmm: string): string {
  const totalMin = parseHHMMToMinutes(hhmm);
  const h24 = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export function formatScheduleDaysLabel(daysOfWeek: number[]): string {
  const unique = Array.from(new Set(daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort(
    (a, b) => a - b
  );
  if (unique.length === 7) return "Daily";
  if (unique.length === 0) return "Daily";
  if (unique.join(",") === "1,2,3,4,5,6") return "Mon – Sat";
  if (unique.join(",") === "1,2,3,4,5") return "Mon – Fri";
  if (unique.join(",") === "0,6") return "Sat & Sun";
  return unique.map((d) => DAY_SHORT_NAMES[d]).join(", ");
}

export function getISTClockParts(date = new Date()): { dayOfWeek: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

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
  };
}

export function computeTimetableStatus(
  room: Pick<ServerLiveRoom, "startTime" | "endTime" | "daysOfWeek" | "strictTimetable">,
  date = new Date()
): "live" | "upcoming" | "ended" {
  if (!room.strictTimetable) {
    return "live";
  }
  const { dayOfWeek, minutes } = getISTClockParts(date);
  const days = room.daysOfWeek.length > 0 ? room.daysOfWeek : ALL_DAYS;
  if (!days.includes(dayOfWeek)) {
    return "upcoming";
  }

  const startMin = parseHHMMToMinutes(room.startTime);
  const endMin = parseHHMMToMinutes(room.endTime);

  if (endMin > startMin) {
    if (minutes >= startMin && minutes < endMin) return "live";
    if (minutes < startMin) return "upcoming";
    return "ended";
  }

  // Overnight window (e.g., 22:00 to 01:00)
  if (endMin < startMin) {
    if (minutes >= startMin || minutes < endMin) return "live";
    return "upcoming";
  }

  // Equal start and end means full-day open slot
  return "live";
}

function buildPresetRoom(
  config: Omit<
    ServerLiveRoom,
    "status" | "startTimeLabel" | "endTimeLabel" | "scheduleLabel" | "leaderboard" | "activeSockets"
  >
): ServerLiveRoom {
  const startTime = normalizeHHMM(config.startTime, "09:00");
  const endTime = normalizeHHMM(config.endTime, "11:00");
  const daysOfWeek = config.daysOfWeek.length > 0 ? config.daysOfWeek : [...ALL_DAYS];
  const base = {
    ...config,
    startTime,
    endTime,
    startTimeLabel: formatHHMMTo12Hour(startTime),
    endTimeLabel: formatHHMMTo12Hour(endTime),
    daysOfWeek,
    scheduleLabel: formatScheduleDaysLabel(daysOfWeek),
    leaderboard: [] as ServerLeaderboardEntry[],
    activeSockets: new Set<WebSocket>(),
  };
  return {
    ...base,
    status: computeTimetableStatus(base),
  };
}

function createInitialRooms(): Map<string, ServerLiveRoom> {
  const presets: ServerLiveRoom[] = [
    buildPresetRoom({
      id: "live-ssc-cgl",
      examName: "SSC CGL Tier-1 100-Q Live Test",
      category: "SSC",
      subject: "Reasoning, Quant, GA & English",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 90,
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      startTime: "07:00",
      endTime: "09:00",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-neet-ug",
      examName: "NEET UG Medical 100-Q Live Sprint",
      category: "Medical",
      subject: "Biology, Physics & Chemistry",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 100,
      marksPerQuestion: 4,
      negativeMarking: 1,
      startTime: "09:00",
      endTime: "11:30",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-ssc-50-mega",
      examName: "SSC & Railway 100-Question Mega Live Test",
      category: "SSC",
      subject: "GK/GS, Reasoning, Maths & English",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 90,
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      startTime: "11:30",
      endTime: "13:30",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-ibps-po",
      examName: "Banking IBPS PO / SBI 100-Q Live Mock",
      category: "Banking",
      subject: "Reasoning, Quant & English",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 90,
      marksPerQuestion: 1,
      negativeMarking: 0.25,
      startTime: "13:30",
      endTime: "15:30",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-board-cuet",
      examName: "Class 12 Board & CUET UG 100-Q Live Test",
      category: "Boards & Entrance",
      subject: "General Test & NCERT Core",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 90,
      marksPerQuestion: 5,
      negativeMarking: 1,
      startTime: "15:30",
      endTime: "17:30",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-jee-main",
      examName: "JEE Main PCM 100-Q Live Test",
      category: "Engineering",
      subject: "Physics, Chemistry & Mathematics",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 120,
      marksPerQuestion: 4,
      negativeMarking: 1,
      startTime: "17:30",
      endTime: "19:30",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-rrb-ntpc",
      examName: "Railway RRB NTPC CBT-1 100-Q Live Mock",
      category: "Railway",
      subject: "General Awareness, Math & Reasoning",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 90,
      marksPerQuestion: 1,
      negativeMarking: 0.33,
      startTime: "19:30",
      endTime: "21:00",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-state-police",
      examName: "UP Police / State PSC 100-Q Live Test",
      category: "State & Police",
      subject: "सामान्य ज्ञान, हिंदी, गणित & Reasoning",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 120,
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      startTime: "21:00",
      endTime: "22:30",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
    buildPresetRoom({
      id: "live-all-india-100-full",
      examName: "All-India 100-Question Full-Length Live Mock",
      category: "UPSC",
      subject: "Complete GS, Polity, History, Science & Aptitude",
      language: "bilingual",
      questionCount: 100,
      durationMinutes: 90,
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      startTime: "22:30",
      endTime: "23:55",
      daysOfWeek: [...ALL_DAYS],
      strictTimetable: true,
      paper: null,
    }),
  ];

  const map = new Map<string, ServerLiveRoom>();
  for (const room of presets) {
    map.set(room.id, room);
  }
  return map;
}

export class LiveExamHub {
  private rooms: Map<string, ServerLiveRoom>;
  private wss: WebSocketServer | null = null;
  private socketRoomMap = new Map<WebSocket, string>();
  private timetableTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.rooms = createInitialRooms();
    this.startTimetableScheduler();
  }

  private startTimetableScheduler() {
    if (this.timetableTimer) return;
    this.timetableTimer = setInterval(() => {
      this.syncAllRoomStatuses();
    }, 5_000);
  }

  syncAllRoomStatuses() {
    const now = new Date();
    for (const room of this.rooms.values()) {
      const nextStatus = computeTimetableStatus(room, now);
      if (nextStatus !== room.status) {
        const prevStatus = room.status;
        room.status = nextStatus;
        const pub = this.toPublicRoom(room);
        this.broadcast({ type: "live:room_updated", room: pub });

        if (prevStatus !== "live" && nextStatus === "live") {
          const notification: LiveBroadcastNotification = {
            id: `timetable-live-${room.id}-${Date.now()}`,
            roomId: room.id,
            examName: room.examName,
            category: room.category,
            timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel} IST`,
            title: `Live Test Started: ${room.examName}`,
            message: `${room.examName} ab timetable ke hisaab se LIVE shuru ho gaya hai (${room.startTimeLabel} – ${room.endTimeLabel} IST). Abhi join karein!`,
            timestamp: now.toISOString(),
          };
          this.broadcast({ type: "live:notification", notification });
        }
      }
    }
  }

  attachWebSocket(httpServer: HttpServer) {
    this.wss = new WebSocketServer({ noServer: true });
    this.wss.on("error", (err) => {
      console.warn("[LiveExamHub] WebSocketServer error recovered:", err.message);
    });

    httpServer.on("upgrade", (req, socket, head) => {
      socket.on("error", () => {
        // Ignore abrupt mobile socket resets during upgrade
      });
      const urlPath = (req.url || "").split("?")[0];
      if (urlPath === "/ws/live-exams" && this.wss) {
        try {
          this.wss.handleUpgrade(req, socket, head, (ws) => {
            this.wss?.emit("connection", ws, req);
          });
        } catch {
          socket.destroy();
        }
      }
    });

    this.wss.on("connection", (ws) => {
      ws.on("error", () => {
        // Ignore broken pipe / mobile sleep disconnects
      });

      // Send initial authoritative state sync
      this.sendTo(ws, {
        type: "live:init",
        rooms: this.getPublicRooms(),
        onlineUsers: this.getOnlineCount(),
      });

      this.broadcastPresence();

      ws.on("message", (raw) => {
        try {
          const msg = JSON.parse(String(raw));
          if (msg?.type === "live:join" && typeof msg.roomId === "string") {
            this.handleSocketJoinRoom(ws, msg.roomId);
          } else if (msg?.type === "live:leave") {
            this.handleSocketLeaveRoom(ws);
          } else if (msg?.type === "live:sync") {
            this.sendTo(ws, {
              type: "live:init",
              rooms: this.getPublicRooms(),
              onlineUsers: this.getOnlineCount(),
            });
          }
        } catch {
          // Ignore malformed WS payloads
        }
      });

      ws.on("close", () => {
        this.handleSocketLeaveRoom(ws);
        this.broadcastPresence();
      });
    });
  }

  private sendTo(ws: WebSocket, payload: unknown) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload));
      } catch {
        // Ignore closed socket send races
      }
    }
  }

  broadcast(payload: unknown) {
    if (!this.wss) return;
    const serialized = JSON.stringify(payload);
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(serialized);
        } catch {
          // Ignore individual client write failures
        }
      }
    }
  }

  getOnlineCount(): number {
    return this.wss ? this.wss.clients.size : 0;
  }

  private broadcastPresence() {
    this.broadcast({
      type: "presence:update",
      onlineUsers: this.getOnlineCount(),
    });
  }

  private handleSocketJoinRoom(ws: WebSocket, roomId: string) {
    this.handleSocketLeaveRoom(ws);
    const room = this.rooms.get(roomId);
    if (!room) return;
    room.activeSockets.add(ws);
    this.socketRoomMap.set(ws, roomId);
    this.broadcast({
      type: "live:room_updated",
      room: this.toPublicRoom(room),
    });
  }

  private handleSocketLeaveRoom(ws: WebSocket) {
    const prevId = this.socketRoomMap.get(ws);
    if (!prevId) return;
    this.socketRoomMap.delete(ws);
    const prevRoom = this.rooms.get(prevId);
    if (prevRoom) {
      prevRoom.activeSockets.delete(ws);
      this.broadcast({
        type: "live:room_updated",
        room: this.toPublicRoom(prevRoom),
      });
    }
  }

  toPublicRoom(room: ServerLiveRoom): PublicLiveRoom {
    const liveStatus = computeTimetableStatus(room);
    room.status = liveStatus;
    return {
      id: room.id,
      examName: room.examName,
      category: room.category,
      subject: room.subject,
      language: room.language,
      questionCount: Math.max(100, room.paper ? room.paper.questions.length : room.questionCount),
      durationMinutes: Math.max(60, room.durationMinutes),
      marksPerQuestion: room.marksPerQuestion,
      negativeMarking: room.negativeMarking,
      status: liveStatus,
      startTime: room.startTime,
      endTime: room.endTime,
      startTimeLabel: room.startTimeLabel,
      endTimeLabel: room.endTimeLabel,
      daysOfWeek: room.daysOfWeek,
      scheduleLabel: room.scheduleLabel,
      strictTimetable: room.strictTimetable,
      activeCandidates: room.activeSockets.size,
      totalSubmissions: room.leaderboard.length,
      hasReadyPaper: room.paper !== null,
      createdBy: room.createdBy,
      leaderboard: room.leaderboard.slice(0, 25),
    };
  }

  getPublicRooms(): PublicLiveRoom[] {
    return Array.from(this.rooms.values())
      .map((r) => this.toPublicRoom(r))
      .sort((a, b) => parseHHMMToMinutes(a.startTime) - parseHHMMToMinutes(b.startTime));
  }

  getRoom(roomId: string): ServerLiveRoom | undefined {
    const room = this.rooms.get(roomId);
    if (room) {
      room.status = computeTimetableStatus(room);
    }
    return room;
  }

  setRoomPaper(roomId: string, paper: ServerExamPaper): PublicLiveRoom | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    room.paper = paper;
    room.questionCount = paper.questions.length;
    const pub = this.toPublicRoom(room);
    this.broadcast({ type: "live:room_updated", room: pub });
    return pub;
  }

  updateRoomTimetable(
    roomId: string,
    patch: {
      startTime?: string;
      endTime?: string;
      daysOfWeek?: number[];
      strictTimetable?: boolean;
    }
  ): PublicLiveRoom | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const prevStatus = computeTimetableStatus(room);

    if (typeof patch.startTime === "string") {
      room.startTime = normalizeHHMM(patch.startTime, room.startTime);
      room.startTimeLabel = formatHHMMTo12Hour(room.startTime);
    }
    if (typeof patch.endTime === "string") {
      room.endTime = normalizeHHMM(patch.endTime, room.endTime);
      room.endTimeLabel = formatHHMMTo12Hour(room.endTime);
    }
    if (Array.isArray(patch.daysOfWeek)) {
      const validDays = Array.from(
        new Set(patch.daysOfWeek.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
      ).sort((a, b) => a - b);
      if (validDays.length > 0) {
        room.daysOfWeek = validDays;
        room.scheduleLabel = formatScheduleDaysLabel(validDays);
      }
    }
    if (typeof patch.strictTimetable === "boolean") {
      room.strictTimetable = patch.strictTimetable;
    }

    const pub = this.toPublicRoom(room);
    this.broadcast({ type: "live:room_updated", room: pub });

    if (prevStatus !== "live" && pub.status === "live") {
      const notification: LiveBroadcastNotification = {
        id: `timetable-open-${room.id}-${Date.now()}`,
        roomId: room.id,
        examName: room.examName,
        category: room.category,
        timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel} IST`,
        title: `Live Test Now Open: ${room.examName}`,
        message: `${room.examName} ka timetable update ho gaya (${room.startTimeLabel} – ${room.endTimeLabel} IST) aur test ab LIVE hai!`,
        timestamp: new Date().toISOString(),
      };
      this.broadcast({ type: "live:notification", notification });
    }

    return pub;
  }

  createAndBroadcastRoom(input: {
    examName: string;
    category: string;
    subject: string;
    language: "english" | "hindi" | "bilingual";
    questionCount: number;
    durationMinutes: number;
    marksPerQuestion: number;
    negativeMarking: number;
    startTime?: string;
    endTime?: string;
    startTimeLabel?: string;
    endTimeLabel?: string;
    daysOfWeek?: number[];
    strictTimetable?: boolean;
    createdBy?: string;
    paper?: ServerExamPaper | null;
  }): { room: PublicLiveRoom; notification: LiveBroadcastNotification } {
    const id = `live-custom-${Date.now()}`;
    const istNow = getISTClockParts();
    const defaultStart = `${String(Math.floor(istNow.minutes / 60)).padStart(2, "0")}:${String(
      istNow.minutes % 60
    ).padStart(2, "0")}`;
    const endTotal = (istNow.minutes + Math.max(30, input.durationMinutes)) % (24 * 60);
    const defaultEnd = `${String(Math.floor(endTotal / 60)).padStart(2, "0")}:${String(
      endTotal % 60
    ).padStart(2, "0")}`;

    const startTime = normalizeHHMM(input.startTime ?? "", defaultStart);
    const endTime = normalizeHHMM(input.endTime ?? "", defaultEnd);
    const daysOfWeek =
      Array.isArray(input.daysOfWeek) && input.daysOfWeek.length > 0
        ? Array.from(
            new Set(input.daysOfWeek.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
          ).sort((a, b) => a - b)
        : [...ALL_DAYS];
    const strictTimetable = input.strictTimetable !== false;

    const room = buildPresetRoom({
      id,
      examName: input.examName,
      category: input.category || "Custom",
      subject: input.subject || "Full Syllabus",
      language: input.language,
      questionCount: Math.max(100, Number(input.questionCount) || 100),
      durationMinutes: Math.max(60, Number(input.durationMinutes) || 90),
      marksPerQuestion: input.marksPerQuestion,
      negativeMarking: input.negativeMarking,
      startTime,
      endTime,
      daysOfWeek,
      strictTimetable,
      createdBy: input.createdBy || "Mock Test Host",
      paper: input.paper ?? null,
    });

    this.rooms.set(id, room);
    const pub = this.toPublicRoom(room);
    this.broadcast({ type: "live:room_updated", room: pub });

    const notification: LiveBroadcastNotification = {
      id: `bcast-${Date.now()}`,
      roomId: room.id,
      examName: room.examName,
      category: room.category,
      timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel} IST`,
      title:
        pub.status === "live"
          ? `Live Test Started: ${room.examName}`
          : `Scheduled Live Test: ${room.examName}`,
      message:
        pub.status === "live"
          ? `${room.examName} (${room.subject}) abhi LIVE chal raha hai (${room.startTimeLabel} – ${room.endTimeLabel} IST). Turant join karke live CBT test dein.`
          : `${room.examName} (${room.subject}) ka timetable ${room.startTimeLabel} – ${room.endTimeLabel} IST (${room.scheduleLabel}) set hua hai. Samay par apne aap open hoga.`,
      timestamp: new Date().toISOString(),
    };

    this.broadcast({ type: "live:notification", notification });
    return { room: pub, notification };
  }

  broadcastRoomAlert(roomId: string, customMessage?: string): LiveBroadcastNotification | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const status = computeTimetableStatus(room);

    const notification: LiveBroadcastNotification = {
      id: `bcast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      roomId: room.id,
      examName: room.examName,
      category: room.category,
      timeWindow: `${room.startTimeLabel} – ${room.endTimeLabel} IST`,
      title:
        status === "live"
          ? `Live Exam Open: ${room.examName}`
          : `Timetable Reminder: ${room.examName}`,
      message:
        customMessage?.trim() ||
        (status === "live"
          ? `${room.examName} (${room.subject}) Live Test abhi open hai (${room.startTimeLabel} – ${room.endTimeLabel} IST). Abhi join karein aur live test dein!`
          : `${room.examName} (${room.subject}) ka time ${room.startTimeLabel} – ${room.endTimeLabel} IST (${room.scheduleLabel}) hai. Samay par join karein!`),
      timestamp: new Date().toISOString(),
    };

    this.broadcast({ type: "live:notification", notification });
    return notification;
  }

  recordSubmission(
    roomId: string,
    entry: Omit<ServerLeaderboardEntry, "id" | "submittedAt">
  ): { rank: number; room: PublicLiveRoom } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const fullEntry: ServerLeaderboardEntry = {
      ...entry,
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      submittedAt: new Date().toISOString(),
    };

    room.leaderboard.push(fullEntry);
    room.leaderboard.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.timeTakenSeconds - b.timeTakenSeconds;
    });

    const rank = room.leaderboard.findIndex((item) => item.id === fullEntry.id) + 1;
    const pub = this.toPublicRoom(room);

    this.broadcast({
      type: "live:leaderboard_updated",
      roomId: room.id,
      leaderboard: pub.leaderboard,
      totalSubmissions: pub.totalSubmissions,
    });

    return { rank, room: pub };
  }
}
