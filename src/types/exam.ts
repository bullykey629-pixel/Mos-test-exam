export type DifficultyLevel = "Easy" | "Moderate" | "Hard";

export type ExamSource = "built-in" | "scanned" | "generated";

export interface ExamQuestion {
  id: string;
  number: number;
  section: string;
  questionText: string;
  options: [string, string, string, string];
  correctOptionIndex: number; // 0 = A, 1 = B, 2 = C, 3 = D
  explanation: string;
  difficulty: DifficultyLevel;
}

export interface ExamPaper {
  id: string;
  title: string;
  examCategory: string;
  subject: string;
  language: string;
  suggestedDurationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
  summaryNote: string;
  source: ExamSource;
  createdAt: string;
  questions: ExamQuestion[];
}

export interface TestAttempt {
  id: string;
  paperId: string;
  paperTitle: string;
  examCategory: string;
  completedAt: string;
  durationMinutes: number;
  timeTakenSeconds: number;
  marksPerQuestion: number;
  negativeMarking: number;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  answers: Record<string, number | null>; // questionId -> selected option index or null
  markedIds: string[];
}

export interface ExamPreset {
  id: string;
  examName: string;
  category:
    | "SSC"
    | "UPSC"
    | "Medical"
    | "Engineering"
    | "Railway"
    | "Banking"
    | "State & Police"
    | "Boards & Entrance";
  subjects: string[];
  defaultQuestionCount: number;
  marksPerQuestion: number;
  negativeMarking: number;
  durationMinutes: number;
  description: string;
}

export interface BookChapter {
  id: string;
  chapterNumber: number;
  title: string;
  keyTopics: string;
  completed: boolean;
  lastScorePercent?: number;
}

export interface BookPlan {
  id: string;
  bookTitle: string;
  authorOrPublisher: string;
  subject: string;
  examTarget: string;
  language: "english" | "hindi" | "bilingual";
  activeChapterIndex: number;
  updatedAt: string;
  chapters: BookChapter[];
}

export interface ScheduledTestSlot {
  id: string;
  dateKey: string; // YYYY-MM-DD (or 'daily' recurring)
  startTime: string; // "HH:MM" 24-hour format
  endTime: string; // "HH:MM" 24-hour format
  subject: string;
  examName: string;
  bookId?: string;
  bookTitle?: string;
  chapterTitle?: string;
  questionCount: number;
  language: "english" | "hindi" | "bilingual";
  notifyEnabled: boolean;
  completedDateKey?: string; // YYYY-MM-DD when completed today
}

export interface NotificationSettings {
  enabled: boolean;
  browserAlertsEnabled: boolean;
  soundEnabled: boolean;
  remindBeforeMinutes: number; // e.g. 15 min before start
}

export interface NotificationLogItem {
  id: string;
  slotId: string;
  title: string;
  message: string;
  timeWindow: string;
  subject: string;
  kind: "upcoming" | "live" | "book-update" | "reminder";
  timestamp: string;
  read: boolean;
}

export interface LiveLeaderboardEntry {
  id: string;
  candidateName: string;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  submittedAt: string;
}

export interface LiveExamRoom {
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
  daysOfWeek: number[]; // 0=Sun..6=Sat
  scheduleLabel: string;
  strictTimetable: boolean;
  activeCandidates: number;
  totalSubmissions: number;
  hasReadyPaper: boolean;
  createdBy?: string;
  leaderboard: LiveLeaderboardEntry[];
}

export type AppView =
  | "home"
  | "live-tests"
  | "schedule"
  | "scanner"
  | "answer-key"
  | "cbt-exam"
  | "result"
  | "library"
  | "history";

export const OPTION_LABELS = ["A", "B", "C", "D"] as const;
