export type SpeechErrorCode =
  | "not-allowed"
  | "no-speech"
  | "network"
  | "audio-capture"
  | "aborted"
  | "unsupported"
  | "unknown";

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}

interface RecognitionResultList {
  length: number;
  [index: number]: RecognitionResult;
}

interface RecognitionEvent {
  resultIndex: number;
  results: RecognitionResultList;
}

interface RecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const scoped = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return scoped.SpeechRecognition ?? scoped.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export interface RecognitionHandlers {
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (code: SpeechErrorCode) => void;
  onEnd?: () => void;
}

function mapError(code: string): SpeechErrorCode {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "not-allowed";
    case "no-speech":
      return "no-speech";
    case "network":
      return "network";
    case "audio-capture":
      return "audio-capture";
    case "aborted":
      return "aborted";
    default:
      return "unknown";
  }
}

export class SpeechRecognitionService {
  private ctor: SpeechRecognitionCtor | null;
  private recognition: SpeechRecognitionLike | null = null;
  private handlers: RecognitionHandlers;
  private lang = "hi-IN";
  private finalTranscript = "";
  private continuousMode = false;
  private restartTimer: number | null = null;

  constructor(handlers: RecognitionHandlers) {
    this.handlers = handlers;
    this.ctor = getRecognitionCtor();
  }

  get supported(): boolean {
    return this.ctor !== null;
  }

  setLanguage(lang: string): void {
    this.lang = lang;
    if (this.recognition) this.recognition.lang = lang;
  }

  private clearRestartTimer(): void {
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
  }

  private ensureRecognition(): SpeechRecognitionLike | null {
    if (!this.ctor) return null;
    if (this.recognition) return this.recognition;

    const recognition = new this.ctor();
    recognition.lang = this.lang;
    recognition.continuous = this.continuousMode;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      this.handlers.onStart?.();
    };

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript ?? "";
        if (result.isFinal) final += transcript;
        else interim += transcript;
      }

      if (interim) this.handlers.onInterim?.(interim);

      if (final) {
        this.finalTranscript += final;
      }

      const combined = this.finalTranscript.trim();
      if (combined) {
        this.finalTranscript = "";
        this.handlers.onFinal?.(combined);
      }
    };

    recognition.onerror = (event) => {
      this.handlers.onError?.(mapError(event.error));
    };

    recognition.onend = () => {
      this.finalTranscript = "";
      if (this.continuousMode) {
        this.clearRestartTimer();
        this.restartTimer = window.setTimeout(() => {
          this.restartTimer = null;
          if (!this.continuousMode) return;
          try {
            recognition.start();
          } catch {}
        }, 250);
      }
      this.handlers.onEnd?.();
    };

    this.recognition = recognition;
    return recognition;
  }

  start(continuous = true): void {
    const recognition = this.ensureRecognition();
    if (!recognition) {
      this.handlers.onError?.("unsupported");
      return;
    }

    this.clearRestartTimer();
    this.continuousMode = continuous;
    this.finalTranscript = "";
    recognition.lang = this.lang;
    recognition.continuous = continuous;

    try {
      recognition.start();
    } catch {}
  }

  pause(): void {
    this.continuousMode = false;
    this.clearRestartTimer();
    this.finalTranscript = "";
    try {
      this.recognition?.stop();
    } catch {}
  }

  stop(): void {
    this.pause();
  }

  abort(): void {
    this.continuousMode = false;
    this.clearRestartTimer();
    this.finalTranscript = "";
    try {
      this.recognition?.abort();
    } catch {}
  }

  dispose(): void {
    this.abort();
    this.recognition = null;
  }
}
