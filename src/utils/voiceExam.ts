import { ExamQuestion, OPTION_LABELS } from "../types/exam";

export type VoiceLang = "hi" | "en" | "both";
export type VoiceEngine = "ai" | "device";

export type VoiceCommandResult =
  | { type: "select"; optionIndex: number; label: string }
  | { type: "next" }
  | { type: "previous" }
  | { type: "repeat" }
  | { type: "mark" }
  | { type: "clear" }
  | { type: "submit" }
  | { type: "unknown" };

const DEVANAGARI_RE = /[\u0900-\u097F]/;

export function extractStemForLanguage(questionText: string, lang: VoiceLang): string {
  const lines = questionText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length <= 1 || lang === "both") {
    return lines.join(". ");
  }

  const hindiLines = lines.filter((l) => DEVANAGARI_RE.test(l));
  const englishLines = lines.filter((l) => !DEVANAGARI_RE.test(l));

  if (lang === "hi") {
    return hindiLines.length > 0 ? hindiLines.join(". ") : lines.join(". ");
  }
  return englishLines.length > 0 ? englishLines.join(". ") : lines.join(". ");
}

export function extractOptionForLanguage(optionText: string, lang: VoiceLang): string {
  const clean = optionText.trim();
  if (lang === "both") {
    return clean.replace(/\s*\/\s*/g, ", ");
  }

  const slashParts = clean
    .split(/\s+\/\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (slashParts.length >= 2) {
    const hindiPart = slashParts.find((p) => DEVANAGARI_RE.test(p));
    const englishPart = slashParts.find((p) => !DEVANAGARI_RE.test(p));
    if (lang === "hi") return hindiPart || clean;
    if (lang === "en") return englishPart || clean;
  }

  return clean;
}

export function buildQuestionNarration(
  question: ExamQuestion,
  questionIndex: number,
  lang: VoiceLang
): string {
  const qNum = questionIndex + 1;
  const stem = extractStemForLanguage(question.questionText, lang);
  const opts = question.options.map((opt) => extractOptionForLanguage(opt, lang));

  if (lang === "hi") {
    return [
      `प्रश्न ${qNum}: ${stem}`,
      `ऑप्शन ए: ${opts[0]}.`,
      `ऑप्शन बी: ${opts[1]}.`,
      `ऑप्शन सी: ${opts[2]}.`,
      `ऑप्शन डी: ${opts[3]}.`,
      `कृपया अपना उत्तर बोलें — ए, बी, सी या डी.`,
    ].join(" ");
  }

  if (lang === "en") {
    return [
      `Question ${qNum}: ${stem}`,
      `Option A: ${opts[0]}.`,
      `Option B: ${opts[1]}.`,
      `Option C: ${opts[2]}.`,
      `Option D: ${opts[3]}.`,
      `Please speak your answer: A, B, C, or D.`,
    ].join(" ");
  }

  return [
    `Question ${qNum}: ${stem}`,
    `Option A: ${opts[0]}.`,
    `Option B: ${opts[1]}.`,
    `Option C: ${opts[2]}.`,
    `Option D: ${opts[3]}.`,
    `Please speak Option A, B, C, or D.`,
  ].join(" ");
}

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[।.,!?;:'"()[\]{}–—\-_/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseVoiceCommand(
  rawTranscript: string,
  options: [string, string, string, string]
): VoiceCommandResult {
  const norm = normalizeForMatch(rawTranscript);
  if (!norm) return { type: "unknown" };

  // 1. Navigation & exam control commands
  if (
    /\b(next|agla|aage|skip)\b/.test(norm) ||
    /(अगला|आगे बढ़ो|आगे चलो|नेक्स्ट|स्किप)/.test(norm)
  ) {
    return { type: "next" };
  }
  if (
    /\b(previous|prev|pichla|pichhla|back)\b/.test(norm) ||
    /(पिछला|पीछे|प्रीवियस)/.test(norm)
  ) {
    return { type: "previous" };
  }
  if (
    /\b(repeat|again|dobara|phir se|sunao|read again)\b/.test(norm) ||
    /(दोबारा|फिर से|रिपीट|सुनाओ)/.test(norm)
  ) {
    return { type: "repeat" };
  }
  if (/\b(mark|review|bookmark)\b/.test(norm) || /(मार्क|रिव्यू)/.test(norm)) {
    return { type: "mark" };
  }
  if (/\b(clear|erase|remove|hatao|mitao)\b/.test(norm) || /(हटाओ|मिटाओ|क्लियर)/.test(norm)) {
    return { type: "clear" };
  }
  if (/\b(submit|finish exam|finish test)\b/.test(norm) || /(सबमिट|जमा करो|परीक्षा समाप्त)/.test(norm)) {
    return { type: "submit" };
  }

  // 2. Explicit option letter / ordinal phrases (highest priority)
  const explicitPatterns: Array<{ idx: number; re: RegExp }> = [
    {
      idx: 0,
      re: /(?:option|answer|choice|uttar|vikalp|number|no)\s*(?:a|1|one|first|ek|ए|एक|पहला)\b|(?:ऑप्शन|विकल्प|उत्तर|जवाब)\s*(?:ए|a|1|एक|पहला)|(?:^|\s)(?:pehla|pahla|first|पहला|पहला वाला)(?:\s|$)/i,
    },
    {
      idx: 1,
      re: /(?:option|answer|choice|uttar|vikalp|number|no)\s*(?:b|be|bee|2|two|second|do|बी|दो|दूसरा)\b|(?:ऑप्शन|विकल्प|उत्तर|जवाब)\s*(?:बी|b|2|दो|दूसरा)|(?:^|\s)(?:dusra|doosra|second|दूसरा|दूसरा वाला)(?:\s|$)/i,
    },
    {
      idx: 2,
      re: /(?:option|answer|choice|uttar|vikalp|number|no)\s*(?:c|see|sea|3|three|third|teen|सी|तीन|तीसरा)\b|(?:ऑप्शन|विकल्प|उत्तर|जवाब)\s*(?:सी|c|3|तीन|तीसरा)|(?:^|\s)(?:teesra|tisra|third|तीसरा|तीसरा वाला)(?:\s|$)/i,
    },
    {
      idx: 3,
      re: /(?:option|answer|choice|uttar|vikalp|number|no)\s*(?:d|dee|4|four|fourth|char|chaar|डी|चार|चौथा)\b|(?:ऑप्शन|विकल्प|उत्तर|जवाब)\s*(?:डी|d|4|चार|चौथा)|(?:^|\s)(?:chautha|fourth|चौथा|चौथा वाला)(?:\s|$)/i,
    },
  ];

  for (const pat of explicitPatterns) {
    if (pat.re.test(norm)) {
      return { type: "select", optionIndex: pat.idx, label: OPTION_LABELS[pat.idx] };
    }
  }

  // 3. Direct short letter utterance ("a", "b", "c", "d", "ए", "बी", "सी", "डी")
  const tokens = norm.split(" ");
  if (tokens.length <= 2) {
    const single = norm;
    if (/^(a|ay|eh|ए)$/.test(single)) return { type: "select", optionIndex: 0, label: "A" };
    if (/^(b|be|bee|bi|बी)$/.test(single)) return { type: "select", optionIndex: 1, label: "B" };
    if (/^(c|see|sea|si|सी)$/.test(single)) return { type: "select", optionIndex: 2, label: "C" };
    if (/^(d|dee|di|डी)$/.test(single)) return { type: "select", optionIndex: 3, label: "D" };
  }

  // 4. Match against actual spoken option text (English or Hindi side of each option)
  let bestIdx = -1;
  let bestScore = 0;

  options.forEach((opt, idx) => {
    const variants = opt
      .split(/\s*\/\s*/)
      .map((v) => normalizeForMatch(v))
      .filter(Boolean);
    variants.push(normalizeForMatch(opt));

    for (const variant of variants) {
      if (!variant) continue;
      if (variant === norm) {
        bestIdx = idx;
        bestScore = 10;
        return;
      }
      if (norm.length >= 3 && (variant.includes(norm) || norm.includes(variant))) {
        const ratio = Math.min(norm.length, variant.length) / Math.max(norm.length, variant.length);
        const score = 2 + ratio * 3;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      }

      const vWords = variant.split(" ").filter((w) => w.length >= 2);
      const tWords = tokens.filter((w) => w.length >= 2);
      if (vWords.length > 0 && tWords.length > 0) {
        let overlap = 0;
        for (const tw of tWords) {
          if (vWords.some((vw) => vw === tw || (tw.length >= 4 && vw.startsWith(tw.slice(0, 4))))) {
            overlap += 1;
          }
        }
        const coverage = overlap / Math.max(vWords.length, tWords.length);
        if (overlap >= 1 && coverage >= 0.45 && coverage * 3 > bestScore) {
          bestScore = coverage * 3;
          bestIdx = idx;
        }
      }
    }
  });

  if (bestIdx >= 0 && bestScore >= 1.2) {
    return { type: "select", optionIndex: bestIdx, label: OPTION_LABELS[bestIdx] };
  }

  // 5. Bare number fallback ("1" / "ek" / "एक" .. "4" / "char" / "चार") if no option text matched
  if (tokens.length <= 2) {
    if (/^(1|one|ek|एक)$/.test(norm)) return { type: "select", optionIndex: 0, label: "A" };
    if (/^(2|two|do|दो)$/.test(norm)) return { type: "select", optionIndex: 1, label: "B" };
    if (/^(3|three|teen|तीन)$/.test(norm)) return { type: "select", optionIndex: 2, label: "C" };
    if (/^(4|four|char|chaar|चार)$/.test(norm)) return { type: "select", optionIndex: 3, label: "D" };
  }

  return { type: "unknown" };
}

export function speakWithBrowserSpeech(text: string, lang: VoiceLang): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang = lang === "en" ? "en-IN" : "hi-IN";
      utterance.lang = targetLang;
      utterance.rate = lang === "hi" ? 0.96 : 1.0;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(lang === "en" ? "en" : "hi")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));

      if (preferred) {
        utterance.voice = preferred;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve();
    }
  });
}

export function stopBrowserSpeech(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string; confidence: number };
    };
  };
}

export interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read recorded audio."));
    reader.readAsDataURL(blob);
  });
}
