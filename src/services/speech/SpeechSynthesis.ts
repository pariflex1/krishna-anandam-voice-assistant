export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export interface SpeakOptions {
  rate?: number;
  preferFemale?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: unknown) => void;
}

export class SpeechSynthesisService {
  private voices: SpeechSynthesisVoice[] = [];
  private utterance: SpeechSynthesisUtterance | null = null;
  private token = 0;

  constructor() {
    if (isSpeechSynthesisSupported()) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.(
        "voiceschanged",
        this.handleVoicesChanged,
      );
    }
  }

  private handleVoicesChanged = () => {
    this.refreshVoices();
  };

  private refreshVoices(): void {
    if (!isSpeechSynthesisSupported()) return;
    this.voices = window.speechSynthesis.getVoices();
  }

  get speaking(): boolean {
    return isSpeechSynthesisSupported() && window.speechSynthesis.speaking;
  }

  private isFemaleVoice = (voice: SpeechSynthesisVoice): boolean => {
    const name = voice.name.toLowerCase();
    if (/\b(female|woman|women)\b/i.test(name)) return true;
    if (
      /\b(male|man|rishi|hemant|vivek|mohan|rajeev|david|daniel|george|mark)\b/i.test(
        name,
      )
    ) {
      return false;
    }
    return /\b(zira|samantha|chitra|kavya|nicky|raveena|meera|neerja|swara|sakshi|anushka|sneha|diya|priya|sonia|vidya|lakshmi|padma)\b/i.test(
      name,
    );
  };

  private preferredVoice(
    candidates: SpeechSynthesisVoice[],
    preferFemale: boolean,
  ): SpeechSynthesisVoice | undefined {
    if (!preferFemale) return candidates[0];
    return candidates.find(this.isFemaleVoice) ?? candidates[0];
  }

  private pickVoice(
    lang: string,
    preferFemale: boolean,
  ): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) this.refreshVoices();
    if (this.voices.length === 0) return null;

    const target = lang.toLowerCase();
    const exact = this.preferredVoice(
      this.voices.filter((voice) => voice.lang.toLowerCase() === target),
      preferFemale,
    );
    if (exact) return exact;

    const base = target.split("-")[0];
    const prefix = this.preferredVoice(
      this.voices.filter((voice) => voice.lang.toLowerCase().startsWith(base)),
      preferFemale,
    );
    if (prefix) return prefix;

    if (base === "hi") {
      const indianEnglish = this.preferredVoice(
        this.voices.filter((voice) => voice.lang.toLowerCase() === "en-in"),
        preferFemale,
      );
      if (indianEnglish) return indianEnglish;
    }

    return this.preferredVoice(this.voices, preferFemale) ?? null;
  }

  speak(text: string, lang: string, options: SpeakOptions = {}): void {
    if (!isSpeechSynthesisSupported()) {
      options.onError?.(new Error("unsupported"));
      return;
    }

    this.cancel();
    const myToken = ++this.token;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;

    const voice = this.pickVoice(lang, options.preferFemale ?? false);
    if (voice) utterance.voice = voice;

    utterance.rate = options.rate ?? 1;
    utterance.pitch = options.preferFemale ? 1.08 : 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      if (myToken !== this.token) return;
      options.onStart?.();
    };

    utterance.onend = () => {
      if (myToken !== this.token) return;
      if (this.utterance === utterance) this.utterance = null;
      options.onEnd?.();
    };

    utterance.onerror = (event) => {
      if (myToken !== this.token) return;
      if (this.utterance === utterance) this.utterance = null;
      const reason = (event as SpeechSynthesisErrorEvent).error;
      if (reason === "interrupted" || reason === "canceled") return;
      options.onError?.(event);
    };

    this.utterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  cancel(): void {
    if (!isSpeechSynthesisSupported()) return;
    this.token += 1;
    this.utterance = null;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancellation errors.
    }
  }

  dispose(): void {
    this.cancel();
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.removeEventListener?.(
        "voiceschanged",
        this.handleVoicesChanged,
      );
    }
  }
}
