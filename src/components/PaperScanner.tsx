import {
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  ScanLine,
  Trash2,
  Upload,
} from "lucide-react";
import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { SAMPLE_SCAN_TEXT } from "../data/examPresets";
import { ExamPaper } from "../types/exam";
import {
  createJobId,
  runServerJob,
  ServerProgressSnapshot,
} from "../utils/api";
import { ServerProgressOverlay } from "./ServerProgressModal";

interface UploadedPage {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64: string;
  previewUrl?: string;
}

interface PaperScannerProps {
  onPaperScanned: (paper: ExamPaper) => void;
}

const ACCEPTED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

function inferMimeType(file: File): string {
  const raw = (file.type || "").toLowerCase().trim();
  if (raw === "image/jpg") return "image/jpeg";
  if (ACCEPTED_MIME.has(raw)) return raw;
  const name = file.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".pdf")) return "application/pdf";
  return "";
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Could not read file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PaperScanner({ onPaperScanned }: PaperScannerProps) {
  const [inputMode, setInputMode] = useState<"files" | "text">("files");
  const [pages, setPages] = useState<UploadedPage[]>([]);
  const [rawText, setRawText] = useState("");
  const [examHint, setExamHint] = useState("");
  const [language, setLanguage] = useState<"auto" | "english" | "hindi" | "bilingual">("bilingual");
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ingestFiles = async (fileList: FileList | File[]) => {
    setError(null);
    const incoming = Array.from(fileList);
    const nextPages: UploadedPage[] = [];

    for (const file of incoming) {
      const mimeType = inferMimeType(file);
      if (!mimeType) {
        setError(`Unsupported file type (${file.name}). Please upload JPG, PNG, WebP, or PDF.`);
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        setError(`${file.name} exceeds 15 MB. Please upload a smaller scan or split pages.`);
        continue;
      }
      try {
        const base64 = await readFileAsBase64(file);
        const previewUrl = mimeType.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined;
        nextPages.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType,
          sizeBytes: file.size,
          base64,
          previewUrl,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to read uploaded file.");
      }
    }

    if (nextPages.length > 0) {
      setPages((prev) => [...prev, ...nextPages].slice(0, 8));
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void ingestFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void ingestFiles(e.dataTransfer.files);
    }
  };

  const removePage = (id: string) => {
    setPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const [scanProgress, setScanProgress] = useState<ServerProgressSnapshot>({
    percent: 0,
    stage: "",
    completedQuestions: 0,
    totalQuestions: 0,
    done: false,
  });

  const handleScan = async () => {
    if (isScanning) return;
    setError(null);

    const hasFiles = pages.length > 0;
    const hasText = rawText.trim().length > 0;

    if (!hasFiles && !hasText) {
      setError("Upload at least one question paper photo/PDF or paste question paper text first.");
      return;
    }

    setIsScanning(true);
    const jobId = createJobId("scan");

    try {
      const data = await runServerJob<{ paper?: ExamPaper; error?: string }>(
        "/api/scan-paper",
        {
          files: pages.map((p) => ({
            data: p.base64,
            mimeType: p.mimeType,
            name: p.name,
          })),
          rawText: rawText.trim(),
          language,
          examHint: examHint.trim(),
        },
        setScanProgress,
        { jobId, maxWaitMs: 180_000 }
      );

      if (!data?.paper) {
        throw new Error(data?.error || "Scanning failed. Please try again.");
      }

      setScanProgress({
        percent: 100,
        stage: `तैयार! ${data.paper.questions.length} verified प्रश्न स्कैन हो गए!`,
        completedQuestions: data.paper.questions.length,
        totalQuestions: data.paper.questions.length,
        done: true,
      });

      const paper: ExamPaper = {
        ...data.paper,
        id: `scanned-${Date.now()}`,
        source: "scanned",
        createdAt: new Date().toISOString(),
      };

      await new Promise((resolve) => window.setTimeout(resolve, 300));
      onPaperScanned(paper);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan question paper.");
    } finally {
      setIsScanning(false);
    }
  };

  const loadSamplePaper = () => {
    setInputMode("text");
    setRawText(SAMPLE_SCAN_TEXT);
    setExamHint("Railway RRB NTPC Practice Paper");
    setError(null);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <ServerProgressOverlay
        visible={isScanning}
        title="Scanning Question Paper & Building Answer Key"
        subtitle={examHint.trim() || (pages.length > 0 ? `${pages.length} uploaded page(s)` : "Pasted paper text")}
        progress={scanProgress}
      />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold text-slate-950 tracking-tight">
            Question Paper Scanner & Auto Answer Key
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Upload photos of any printed or handwritten question paper, a PDF exam booklet, or paste
            questions directly. Most Test extracts every question, generates a verified answer key
            with solutions, and converts it into a timed CBT exam.
          </p>
          <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5 mt-1">
            ✓ 100% Free & Zero-Rate-Limit: Paper scanner & auto answer-key work continuously with instant fallback even when cloud AI is busy.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSamplePaper}
          className="self-start sm:self-auto px-4 py-2 text-xs font-semibold text-[#1D4ED8] bg-white hover:bg-blue-50 border border-[#1D4ED8]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Load Sample Paper to Test
        </button>
      </div>

      {/* Two-Zone Educational Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Zone (65%): Upload / Text Stage */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setInputMode("files")}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === "files"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                Upload Photos / PDF {pages.length > 0 ? `(${pages.length})` : ""}
              </button>
              <button
                type="button"
                onClick={() => setInputMode("text")}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === "text"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                Paste Question Text
              </button>
            </div>

            <span className="text-xs text-slate-500 hidden sm:inline">
              Up to 8 pages · JPG, PNG, WebP, PDF
            </span>
          </div>

          {inputMode === "files" ? (
            <div className="space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? "border-[#1D4ED8] bg-blue-50/50"
                    : "border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Upload className="w-8 h-8 text-[#1D4ED8] mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-900">
                  Drop question paper photos or PDF here, or click to browse
                </p>
                <p className="text-xs text-slate-500 mt-1.5">
                  Multi-page exam papers, coaching test sheets, Hindi & English papers supported
                </p>
              </div>

              {pages.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Uploaded Pages ({pages.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        pages.forEach((p) => {
                          if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
                        });
                        setPages([]);
                      }}
                      className="text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pages.map((page, index) => (
                      <div
                        key={page.id}
                        className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        {page.previewUrl ? (
                          <img
                            src={page.previewUrl}
                            alt={`Question paper page ${index + 1}`}
                            className="w-12 h-14 object-cover rounded border border-slate-200 shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-12 h-14 rounded border border-slate-200 bg-white flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-[#1D4ED8]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            Page {index + 1}: {page.name}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            {page.mimeType === "application/pdf" ? "PDF Document" : "Image"} ·{" "}
                            {formatBytes(page.sizeBytes)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePage(page.id)}
                          aria-label={`Remove ${page.name}`}
                          className="p-2 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <label htmlFor="raw-paper-textarea" className="block text-xs font-semibold text-slate-700">
                Paste Question Paper Content
              </label>
              <textarea
                id="raw-paper-textarea"
                rows={13}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`Paste any exam questions here (English or Hindi)...\n\nQ1. Which Article deals with Right to Equality?\n(A) Article 12  (B) Article 14  (C) Article 19  (D) Article 21`}
                className="w-full p-4 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 leading-relaxed font-sans"
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Works with numbered MCQs, coaching sheets, or raw question lists.</span>
                <span className="font-mono tabular-nums">{rawText.length} chars</span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {error}
            </div>
          )}
        </div>

        {/* Right Zone (35%): Scan Options & Action Deck */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-950">Scan Settings</h2>

            <div className="space-y-1.5">
              <label htmlFor="exam-hint-input" className="block text-xs font-semibold text-slate-700">
                Exam Title or Context (Optional)
              </label>
              <input
                id="exam-hint-input"
                type="text"
                value={examHint}
                onChange={(e) => setExamHint(e.target.value)}
                placeholder="e.g. SSC GD 2025 Shift 1, NEET Mock"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="scan-lang-select" className="block text-xs font-semibold text-slate-700">
                Output Language
              </label>
              <select
                id="scan-lang-select"
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as "auto" | "english" | "hindi" | "bilingual")
                }
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
              >
                <option value="bilingual">Bilingual (English + हिन्दी)</option>
                <option value="english">English</option>
                <option value="hindi">हिन्दी (Hindi)</option>
                <option value="auto">Auto (Match Paper)</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-slate-700">Automatic Pipeline</p>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Extracts every question, numbering, and options cleanly</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Solves each question to generate an accurate Answer Key</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Writes step-by-step explanations and saves to My Papers</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Converts the exact paper into a timed CBT mock exam</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={isScanning || (pages.length === 0 && rawText.trim().length === 0)}
            onClick={handleScan}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Scanning & Generating Answer Key...
              </>
            ) : (
              <>
                <ScanLine className="w-4 h-4" />
                Scan Paper & Generate Answer Key
              </>
            )}
          </button>

          {pages.length > 0 && rawText.trim().length > 0 && (
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              Both uploaded files ({pages.length}) and pasted text will be processed together.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
