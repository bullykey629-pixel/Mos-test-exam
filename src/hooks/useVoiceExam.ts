import { useCallback, useEffect, useRef, useState } from "react";
import { ExamQuestion, OPTION_LABELS } from "../types/exam";
import { resolveApiUrl } from "../utils/env";
import {
  blobToBase64,
  BrowserSpeechRecognition,
  buildQuestionNarration,
  getSpeechRecognitionConstructor,
  parseVoiceCommand,
  speakWithBrowserSpeech,
  stopBrowserSpeech,
  VoiceEngine,
  VoiceLang,
} from "../utils/voiceExam";

export type VoiceStatus =
  | "idle"
  | "loading-audio"
  | "speaking"
  | "listening"
  | "recording"
  | "transcribing";

// Tiny valid silent PCM WAV to unlock HTMLAudioElement inside a synchronous user click gesture
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

interface UseVoiceExamParams {
  question: ExamQuestion | undefined;
  questionIndex: number;
  totalQuestions: number;
  paused: boolean;
  onSelectOption: (optionIndex: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onMarkReview: () => void;
  onClearResponse: () => void;
  onRequestSubmit: () => void;
}

export function useVoiceExam({
  question,
  questionIndex,
  totalQuestions,
  paused,
  onSelectOption,
  onNext,
  onPrevious,
  onMarkReview,
  onClearResponse,
  onRequestSubmit,
}: UseVoiceExamParams) {
  const [voiceModeEnabled, setVoiceModeEnabled] = useState(false);
  const [voiceLang, setVoiceLang] = useState<VoiceLang>("hi");
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngine>("device");
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const playerRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const ttsCooldownUntilRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const speechRunIdRef = useRef(0);
  const keepMicActiveRef = useRef(false);
  const cancelRecordingRef = useRef(false);
  const pausedRef = useRef(paused);

  const voiceModeRef = useRef(voiceModeEnabled);
  const voiceLangRef = useRef(voiceLang);
  const voiceEngineRef = useRef(voiceEngine);
  const autoAdvanceRef = useRef(autoAdvance);
  const questionRef = useRef(question);
  const questionIndexRef = useRef(questionIndex);
  const totalQuestionsRef = useRef(totalQuestions);

  pausedRef.current = paused;
  voiceModeRef.current = voiceModeEnabled;
  voiceLangRef.current = voiceLang;
  voiceEngineRef.current = voiceEngine;
  autoAdvanceRef.current = autoAdvance;
  questionRef.current = question;
  questionIndexRef.current = questionIndex;
  totalQuestionsRef.current = totalQuestions;

  const callbacksRef = useRef({
    onSelectOption,
    onNext,
    onPrevious,
    onMarkReview,
    onClearResponse,
    onRequestSubmit,
  });
  callbacksRef.current = {
    onSelectOption,
    onNext,
    onPrevious,
    onMarkReview,
    onClearResponse,
    onRequestSubmit,
  };

  // Unlock a single reusable HTMLAudioElement inside a user click gesture for iOS/Android/Chrome autoplay
  const unlockAudioPlayer = useCallback(() => {
    if (typeof window === "undefined") return;
    if (!playerRef.current) {
      playerRef.current = new Audio();
      playerRef.current.preload = "auto";
    }
    if (!audioUnlockedRef.current) {
      try {
        const player = playerRef.current;
        player.src = SILENT_WAV_DATA_URI;
        player.muted = true;
        const playPromise = player.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              player.pause();
              player.muted = false;
              audioUnlockedRef.current = true;
            })
            .catch(() => {
              player.muted = false;
            });
        } else {
          player.muted = false;
          audioUnlockedRef.current = true;
        }
      } catch {
        // Ignore unlock errors; fallback speechSynthesis still works
      }
    }
  }, []);

  const stopAudioPlayback = useCallback(() => {
    speechRunIdRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (playerRef.current) {
      try {
        playerRef.current.onended = null;
        playerRef.current.onerror = null;
        playerRef.current.pause();
      } catch {
        // ignore
      }
    }
    stopBrowserSpeech();
  }, []);

  const stopMicCapture = useCallback(() => {
    cancelRecordingRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onstop = null;
        if (mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopAllVoice = useCallback(() => {
    keepMicActiveRef.current = false;
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    stopAudioPlayback();
    stopMicCapture();
    setStatus("idle");
  }, [stopAudioPlayback, stopMicCapture]);

  const askQuestionRef = useRef<(listenAfter: boolean) => Promise<void>>(async () => {});
  const startListeningRef = useRef<() => void>(() => {});

  const handleRecognizedTranscript = useCallback(
    (spokenText: string): boolean => {
      const q = questionRef.current;
      if (!q) return false;

      const clean = spokenText.trim();
      setTranscript(clean);
      setVoiceError(null);

      const cmd = parseVoiceCommand(clean, q.options);

      if (cmd.type === "select") {
        keepMicActiveRef.current = false;
        stopMicCapture();
        setStatus("idle");
        callbacksRef.current.onSelectOption(cmd.optionIndex);
        const lang = voiceLangRef.current;
        const isLastQuestion = questionIndexRef.current >= totalQuestionsRef.current - 1;

        const msg = isLastQuestion
          ? `Option ${cmd.label} selected. This is the last question — say "Submit" or click Submit Test.`
          : `Option ${cmd.label} selected`;
        setFeedback(msg);

        const confirmSpeech =
          lang === "en"
            ? isLastQuestion
              ? `Option ${cmd.label} selected. That was the last question. Say Submit to finish.`
              : `Option ${cmd.label} selected.`
            : isLastQuestion
              ? `ऑप्शन ${cmd.label} चुना गया। यह आखिरी प्रश्न है। सबमिट करने के लिए सबमिट बोलें।`
              : `ऑप्शन ${cmd.label} चुना गया।`;
        void speakWithBrowserSpeech(confirmSpeech, lang);

        if (voiceModeRef.current && autoAdvanceRef.current && !isLastQuestion) {
          if (advanceTimerRef.current !== null) {
            window.clearTimeout(advanceTimerRef.current);
          }
          advanceTimerRef.current = window.setTimeout(() => {
            advanceTimerRef.current = null;
            callbacksRef.current.onNext();
          }, 1450);
        }
        return true;
      }

      if (cmd.type === "next") {
        keepMicActiveRef.current = false;
        stopMicCapture();
        setStatus("idle");
        setFeedback("Moving to next question (Next)");
        callbacksRef.current.onNext();
        return true;
      }

      if (cmd.type === "previous") {
        keepMicActiveRef.current = false;
        stopMicCapture();
        setStatus("idle");
        setFeedback("Moving to previous question (Previous)");
        callbacksRef.current.onPrevious();
        return true;
      }

      if (cmd.type === "repeat") {
        keepMicActiveRef.current = false;
        stopMicCapture();
        setStatus("idle");
        setFeedback("Repeating question...");
        void askQuestionRef.current(voiceModeRef.current);
        return true;
      }

      if (cmd.type === "mark") {
        keepMicActiveRef.current = false;
        stopMicCapture();
        setStatus("idle");
        callbacksRef.current.onMarkReview();
        setFeedback("Toggled Mark for Review");
        return true;
      }

      if (cmd.type === "clear") {
        keepMicActiveRef.current = false;
        stopMicCapture();
        setStatus("idle");
        callbacksRef.current.onClearResponse();
        setFeedback("Answer cleared");
        return true;
      }

      if (cmd.type === "submit") {
        setFeedback("Opening Submit confirmation");
        stopAllVoice();
        callbacksRef.current.onRequestSubmit();
        return true;
      }

      setFeedback(
        `Heard: "${clean}" — Still listening. Please say Option A, B, C, D or the answer.`
      );
      return false;
    },
    [stopAllVoice, stopMicCapture]
  );

  // Fallback audio recording + Gemini transcription (/api/voice/transcribe)
  const startRecordedAnswerFallback = useCallback(async () => {
    stopAudioPlayback();
    stopMicCapture();
    setVoiceError(null);

    if (!keepMicActiveRef.current || pausedRef.current) {
      setStatus("idle");
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      keepMicActiveRef.current = false;
      setVoiceError(
        "Microphone capture is not supported in this browser. Please select an option by tapping or using keys A–D."
      );
      setStatus("idle");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!keepMicActiveRef.current || pausedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        setStatus("idle");
        return;
      }
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (recordTimerRef.current !== null) {
          window.clearTimeout(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        if (mediaStreamRef.current === stream) {
          mediaStreamRef.current = null;
        }
        if (mediaRecorderRef.current === recorder) {
          mediaRecorderRef.current = null;
        }

        if (chunks.length === 0 || cancelRecordingRef.current || pausedRef.current) {
          setStatus("idle");
          return;
        }

        const audioBlob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        setStatus("transcribing");
        setFeedback("Matching your spoken answer...");

        let matched = false;
        try {
          const base64 = await blobToBase64(audioBlob);
          const res = await fetch(resolveApiUrl("/api/voice/transcribe"), {
            method: "POST",
            credentials: "include",
            cache: "no-store",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: audioBlob.type || "audio/webm",
              options: questionRef.current?.options ?? [],
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(data?.error || "Could not transcribe voice answer.");
          }
          const heard = typeof data?.transcript === "string" ? data.transcript.trim() : "";
          if (heard) {
            matched = handleRecognizedTranscript(heard);
          } else {
            setFeedback("Still listening — please say Option A, B, C, or D.");
          }
        } catch {
          setVoiceError(null);
          setFeedback("Still listening — please speak Option A, B, C, or D clearly.");
        }

        if (matched || !keepMicActiveRef.current || pausedRef.current) {
          setStatus("idle");
          return;
        }

        // Keep microphone running in a loop until a valid answer is matched or user stops
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null;
          if (keepMicActiveRef.current && !pausedRef.current) {
            void startRecordedAnswerFallback();
          } else {
            setStatus("idle");
          }
        }, 250);
      };

      cancelRecordingRef.current = false;
      setStatus("recording");
      setTranscript("");
      setFeedback("Listening... Say Option A, B, C, or D (mic stays on until matched).");
      recorder.start();

      // Capture 4.5-second segments continuously until an answer is found or user taps Stop
      recordTimerRef.current = window.setTimeout(() => {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }, 4500);
    } catch {
      keepMicActiveRef.current = false;
      setStatus("idle");
      setVoiceError(
        "Microphone permission blocked. Please allow microphone access in your browser to speak answers."
      );
    }
  }, [handleRecognizedTranscript, stopAudioPlayback, stopMicCapture]);

  const startSpeechRecognitionLoop = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      void startRecordedAnswerFallback();
      return;
    }

    if (!keepMicActiveRef.current || pausedRef.current) {
      setStatus("idle");
      return;
    }

    stopMicCapture();
    try {
      const recognition = new RecognitionCtor();
      recognitionRef.current = recognition;
      recognition.lang = voiceLangRef.current === "en" ? "en-IN" : "hi-IN";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      let latestInterim = "";
      let processedResultCount = 0;

      const tryAlternatives = (altList: ArrayLike<{ transcript: string }>): boolean => {
        const count = Math.min(3, altList.length || 0);
        let fallbackHeard = "";
        for (let altIdx = 0; altIdx < count; altIdx += 1) {
          const text = (altList[altIdx]?.transcript ?? "").trim();
          if (!text) continue;
          if (!fallbackHeard) fallbackHeard = text;
          const q = questionRef.current;
          if (q && parseVoiceCommand(text, q.options).type !== "unknown") {
            return handleRecognizedTranscript(text);
          }
        }
        if (fallbackHeard) {
          return handleRecognizedTranscript(fallbackHeard);
        }
        return false;
      };

      const scheduleRestartIfStillActive = () => {
        if (!keepMicActiveRef.current || pausedRef.current) {
          setStatus("idle");
          return;
        }
        setStatus("listening");
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null;
          if (keepMicActiveRef.current && !pausedRef.current) {
            startSpeechRecognitionLoop();
          } else {
            setStatus("idle");
          }
        }, 200);
      };

      recognition.onstart = () => {
        setStatus("listening");
        setFeedback((prev) =>
          prev && prev.startsWith("Heard:")
            ? prev
            : "Listening... Say Option A, B, C, or D (mic stays on until answered)."
        );
      };

      recognition.onresult = (event) => {
        if (!keepMicActiveRef.current || pausedRef.current) return;

        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) {
            if (i >= processedResultCount) {
              processedResultCount = i + 1;
              if (tryAlternatives(result as unknown as ArrayLike<{ transcript: string }>)) {
                return;
              }
            }
          } else {
            interim += result[0]?.transcript ?? "";
          }
        }
        latestInterim = interim.trim();
        if (latestInterim) {
          setTranscript(latestInterim);
        }
      };

      recognition.onerror = (event) => {
        recognition.onresult = null;
        recognition.onend = null;
        recognition.onerror = null;
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }

        if (event.error === "not-allowed" || event.error === "audio-capture") {
          keepMicActiveRef.current = false;
          setStatus("idle");
          setVoiceError(
            "Microphone access was denied. Please allow microphone permission to speak answers."
          );
          return;
        }
        if (event.error === "service-not-allowed" || event.error === "network") {
          void startRecordedAnswerFallback();
          return;
        }
        if (event.error === "aborted") {
          if (keepMicActiveRef.current && !pausedRef.current) {
            scheduleRestartIfStillActive();
          } else {
            setStatus("idle");
          }
          return;
        }
        if (event.error === "no-speech" && keepMicActiveRef.current && !pausedRef.current) {
          setFeedback("Still listening... Say Option A, B, C, D or the answer.");
          scheduleRestartIfStillActive();
          return;
        }
        if (keepMicActiveRef.current && !pausedRef.current) {
          scheduleRestartIfStillActive();
          return;
        }
        setStatus("idle");
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        if (!keepMicActiveRef.current || pausedRef.current) {
          setStatus("idle");
          return;
        }
        if (latestInterim) {
          const matched = handleRecognizedTranscript(latestInterim);
          if (matched) return;
        }
        scheduleRestartIfStillActive();
      };

      recognition.start();
    } catch {
      void startRecordedAnswerFallback();
    }
  }, [handleRecognizedTranscript, startRecordedAnswerFallback, stopMicCapture]);

  const startListening = useCallback(() => {
    unlockAudioPlayer();
    stopAudioPlayback();
    setVoiceError(null);

    if (status === "recording" && mediaRecorderRef.current) {
      keepMicActiveRef.current = false;
      cancelRecordingRef.current = false;
      if (mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    keepMicActiveRef.current = true;
    setTranscript("");
    setFeedback("Listening... Say Option A, B, C, or D (mic stays on until answered).");
    startSpeechRecognitionLoop();
  }, [startSpeechRecognitionLoop, status, stopAudioPlayback, unlockAudioPlayer]);

  startListeningRef.current = startListening;

  const askCurrentQuestion = useCallback(
    async (listenAfter: boolean) => {
      const q = questionRef.current;
      if (!q) return;

      unlockAudioPlayer();
      stopMicCapture();
      stopAudioPlayback();
      setVoiceError(null);

      const runId = speechRunIdRef.current;
      const lang = voiceLangRef.current;
      const engine = voiceEngineRef.current;
      const narration = buildQuestionNarration(q, questionIndexRef.current, lang);

      setFeedback(`प्रश्न ${questionIndexRef.current + 1} पूछा जा रहा है...`);

      const finishAndMaybeListen = () => {
        if (speechRunIdRef.current !== runId) return;
        setStatus("idle");
        if (listenAfter && voiceModeRef.current) {
          startListeningRef.current();
        }
      };

      if (engine === "device") {
        setStatus("speaking");
        await speakWithBrowserSpeech(narration, lang);
        finishAndMaybeListen();
        return;
      }

      // AI Natural Voice (Gemini 3.8 Flash Lite TTS) with instant cache, rate-limit cooldown & browser fallback
      const cacheKey = `${q.id}:${lang}`;
      let audioSrc = audioCacheRef.current.get(cacheKey);

      if (!audioSrc && Date.now() >= ttsCooldownUntilRef.current) {
        setStatus("loading-audio");
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const res = await fetch(resolveApiUrl("/api/voice/tts"), {
            method: "POST",
            credentials: "include",
            cache: "no-store",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({ text: narration, voiceLang: lang }),
            signal: controller.signal,
          });
          if (!res.ok) {
            ttsCooldownUntilRef.current = Date.now() + 10 * 60_000;
            setVoiceEngine("device");
          }
          const data = await res.json().catch(() => null);
          if (speechRunIdRef.current !== runId) return;
          if (res.ok && data?.audioBase64) {
            audioSrc = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
            audioCacheRef.current.set(cacheKey, audioSrc);
          }
        } catch {
          if (speechRunIdRef.current !== runId) return;
        } finally {
          if (abortRef.current === controller) {
            abortRef.current = null;
          }
        }
      }

      if (speechRunIdRef.current !== runId) return;

      if (audioSrc) {
        setStatus("speaking");
        try {
          const player = playerRef.current ?? new Audio();
          playerRef.current = player;
          player.muted = false;
          player.src = audioSrc;

          await new Promise<void>((resolve, reject) => {
            player.onended = () => resolve();
            player.onerror = () => reject(new Error("Audio playback failed"));
            const playPromise = player.play();
            if (playPromise && typeof playPromise.catch === "function") {
              playPromise.catch(reject);
            }
          });
          finishAndMaybeListen();
          return;
        } catch {
          if (speechRunIdRef.current !== runId) return;
        }
      }

      // Seamless fallback to browser speech synthesis if AI TTS is offline/unavailable
      setStatus("speaking");
      await speakWithBrowserSpeech(narration, lang);
      finishAndMaybeListen();
    },
    [stopAudioPlayback, stopMicCapture, unlockAudioPlayer]
  );

  askQuestionRef.current = askCurrentQuestion;

  const toggleVoiceMode = useCallback(() => {
    unlockAudioPlayer();
    setVoiceModeEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopAllVoice();
        setFeedback("");
        setTranscript("");
      } else {
        setVoiceError(null);
      }
      return next;
    });
  }, [stopAllVoice, unlockAudioPlayer]);

  const stopListening = useCallback(() => {
    keepMicActiveRef.current = false;
    if (status === "recording" && mediaRecorderRef.current) {
      cancelRecordingRef.current = false;
      if (mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      return;
    }
    stopMicCapture();
    setStatus("idle");
  }, [status, stopMicCapture]);

  // Auto-read question whenever Voice Mode is enabled or question changes
  useEffect(() => {
    if (paused) {
      stopAllVoice();
      return;
    }
    if (voiceModeEnabled && question) {
      setTranscript("");
      void askCurrentQuestion(true);
    } else {
      stopAllVoice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceModeEnabled, questionIndex, voiceLang, paused]);

  // Full cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllVoice();
    };
  }, [stopAllVoice]);

  return {
    voiceModeEnabled,
    voiceLang,
    voiceEngine,
    autoAdvance,
    status,
    transcript,
    feedback,
    voiceError,
    setVoiceLang,
    setVoiceEngine,
    setAutoAdvance,
    toggleVoiceMode,
    askCurrentQuestion,
    startListening,
    stopListening,
    stopAllVoice,
    optionLabels: OPTION_LABELS,
  };
}
