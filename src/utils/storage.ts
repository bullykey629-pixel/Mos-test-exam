import { ExamPaper, OPTION_LABELS, TestAttempt } from "../types/exam";

const PAPERS_KEY = "testbox_saved_papers_v1";
const ATTEMPTS_KEY = "testbox_attempts_v1";
const FREE_TESTS_USED_KEY = "vt_free_tests_used_v1";

function getFreeTestsStorageKey(uid?: string | null): string {
  return uid ? `${FREE_TESTS_USED_KEY}_${uid}` : FREE_TESTS_USED_KEY;
}

export function loadFreeTestsUsedCount(uid?: string | null): number {
  try {
    const raw = Number(localStorage.getItem(getFreeTestsStorageKey(uid)) || "0");
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

export function incrementFreeTestsUsedCount(uid?: string | null): number {
  const next = loadFreeTestsUsedCount(uid) + 1;
  try {
    localStorage.setItem(getFreeTestsStorageKey(uid), String(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadSavedPapers(): ExamPaper[] {
  try {
    const raw = localStorage.getItem(PAPERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePaperToStorage(paper: ExamPaper): ExamPaper[] {
  const existing = loadSavedPapers().filter((p) => p.id !== paper.id);
  const updated = [paper, ...existing].slice(0, 50);
  try {
    localStorage.setItem(PAPERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors gracefully
  }
  return updated;
}

export function deletePaperFromStorage(paperId: string): ExamPaper[] {
  const updated = loadSavedPapers().filter((p) => p.id !== paperId);
  try {
    localStorage.setItem(PAPERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function loadTestAttempts(): TestAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTestAttempt(attempt: TestAttempt): TestAttempt[] {
  const existing = loadTestAttempts();
  const updated = [attempt, ...existing].slice(0, 100);
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function clearTestAttempts(): void {
  try {
    localStorage.removeItem(ATTEMPTS_KEY);
  } catch {
    // Ignore
  }
}

export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function downloadAnswerKeyText(paper: ExamPaper): void {
  const lines: string[] = [
    `MOST TEST — OFFICIAL ANSWER KEY & SOLUTIONS`,
    `============================================================`,
    `Exam: ${paper.title}`,
    `Category: ${paper.examCategory} | Subject: ${paper.subject} | Language: ${paper.language}`,
    `Questions: ${paper.questions.length} | Marking: +${paper.marksPerQuestion} / -${paper.negativeMarking} | Time: ${paper.suggestedDurationMinutes} min`,
    ``,
    `QUICK ANSWER KEY TABLE`,
    `------------------------------------------------------------`,
    paper.questions
      .map((q) => `Q${q.number}: ${OPTION_LABELS[q.correctOptionIndex]}`)
      .join("   |   "),
    ``,
    `DETAILED SOLUTIONS`,
    `------------------------------------------------------------`,
  ];

  paper.questions.forEach((q) => {
    lines.push(``);
    lines.push(`Q${q.number}. [${q.section}] ${q.questionText}`);
    q.options.forEach((opt, idx) => {
      const marker = idx === q.correctOptionIndex ? " [CORRECT]" : "";
      lines.push(`   ${OPTION_LABELS[idx]}) ${opt}${marker}`);
    });
    lines.push(`   Answer: Option ${OPTION_LABELS[q.correctOptionIndex]}`);
    lines.push(`   Explanation: ${q.explanation}`);
  });

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${paper.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-answer-key.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadAnswerKeyCsv(paper: ExamPaper): void {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const header = [
    "Q.No",
    "Section",
    "Difficulty",
    "Question",
    "Option A",
    "Option B",
    "Option C",
    "Option D",
    "Correct Answer",
    "Explanation",
  ].join(",");

  const rows = paper.questions.map((q) =>
    [
      q.number,
      q.section,
      q.difficulty,
      q.questionText,
      q.options[0],
      q.options[1],
      q.options[2],
      q.options[3],
      `${OPTION_LABELS[q.correctOptionIndex]} - ${q.options[q.correctOptionIndex]}`,
      q.explanation,
    ]
      .map(escape)
      .join(",")
  );

  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${paper.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-answer-key.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
