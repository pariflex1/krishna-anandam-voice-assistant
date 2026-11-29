"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Landmark,
  MapPin,
  Mic,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import type { LanguageCode, VoiceState } from "@/types";
import { Header } from "./Header";
import { AudioWaveform } from "./AudioWaveform";
import { MicrophoneButton } from "./MicrophoneButton";
import { Conversation } from "./Conversation";
import { InfoPanel } from "./InfoPanel";
import { SuggestedQuestions } from "./SuggestedQuestions";
import { ContactActions } from "./ContactActions";

type LangKey = "hi" | "en" | "hinglish";

function langKey(language: LanguageCode): LangKey {
  if (language === "hi-IN") return "hi";
  if (language === "en-US") return "en";
  return "hinglish";
}

const WELCOME_TITLE: Record<LangKey, string> = {
  hi: "अपने सपने का घर, अब आवाज़ से खोजें",
  en: "Find your dream home by voice",
  hinglish: "Apne sapne ka ghar, ab awaaz se khojein",
};

const WELCOME_BODY: Record<LangKey, string> = {
  hi: "कृष्णा आनंदम के बारे में हिंदी, हिंग्लिश या इंग्लिश में सवाल पूछें। विला, प्लॉट, कीमत, लोकेशन और सुविधाओं की पूरी जानकारी सीधे आवाज़ में पाएँ।",
  en: "Ask about Krishna Anandam in Hindi, Hinglish or English. Get clear answers about the villas, plots, pricing, location and amenities, spoken back to you.",
  hinglish:
    "Krishna Anandam ke baare mein Hindi, Hinglish ya English mein sawaal poochhein. Villa, plot, price, location aur amenities ki poori jaankari seedhe awaaz mein paayein.",
};

const HERO_CTA: Record<LangKey, string> = {
  hi: "माइक से पूछें",
  en: "Ask with mic",
  hinglish: "Mic se poochhein",
};

const HERO_HINT: Record<LangKey, string> = {
  hi: "या नीचे टाइप करें / झटपट प्रश्न चुनें",
  en: "or type below / pick a quick question",
  hinglish: "ya neeche type karein / quick question chunein",
};

const HERO_NOTE: Record<LangKey, string> = {
  hi: "आवाज़ में स्पष्ट जानकारी",
  en: "Clear answers by voice",
  hinglish: "Awaaz mein clear jaankari",
};

const STATUS: Record<VoiceState, Record<LangKey, string>> = {
  idle: {
    hi: "माइक दबाकर बोलें",
    en: "Tap the mic to speak",
    hinglish: "Mic dabakar bolein",
  },
  listening: {
    hi: "सुन रहा हूँ…",
    en: "Listening…",
    hinglish: "Sun raha hoon…",
  },
  thinking: {
    hi: "जानकारी देख रहा हूँ…",
    en: "Checking project details…",
    hinglish: "Jaankari dekh raha hoon…",
  },
  speaking: {
    hi: "बोल रहा हूँ — रोकने के लिए माइक दबाएँ",
    en: "Speaking — tap mic to interrupt",
    hinglish: "Bol raha hoon — rokne ke liye mic dabayein",
  },
  error: {
    hi: "कुछ गड़बड़ हुई",
    en: "Something went wrong",
    hinglish: "Kuch gadbad hui",
  },
};

const SUB_STATUS: Record<VoiceState, Record<LangKey, string>> = {
  idle: {
    hi: "हिंदी, हिंग्लिश या इंग्लिश",
    en: "Hindi, Hinglish or English",
    hinglish: "Hindi, Hinglish ya English",
  },
  listening: {
    hi: "अब बोलिए",
    en: "Speak now",
    hinglish: "Ab boliye",
  },
  thinking: {
    hi: "प्रोजेक्ट जानकारी खोज रहा हूँ",
    en: "Searching project knowledge",
    hinglish: "Project knowledge search kar raha hoon",
  },
  speaking: {
    hi: "रोकने के लिए माइक दबाएँ",
    en: "Tap the microphone to interrupt",
    hinglish: "Rokne ke liye mic dabayein",
  },
  error: {
    hi: "दोबारा कोशिश करें या लिखें",
    en: "Please try again or type",
    hinglish: "Dobara try karein ya likhein",
  },
};

const INPUT_PLACEHOLDER: Record<LangKey, string> = {
  hi: "अपना सवाल लिखें…",
  en: "Type your question…",
  hinglish: "Apna sawaal likhein…",
};

function stateTone(state: VoiceState): string {
  switch (state) {
    case "listening":
      return "border-ink bg-white";
    case "speaking":
      return "border-ink-soft bg-surface-2";
    case "thinking":
      return "border-line bg-surface-2";
    case "error":
      return "border-ink bg-surface-2";
    default:
      return "border-line bg-surface-2";
  }
}

interface HeroProps {
  language: LanguageCode;
  state: VoiceState;
  onStart: () => void;
}

function Hero({ language, state, onStart }: HeroProps) {
  const key = langKey(language);
  const facts = [
    { icon: MapPin, label: "4.4 Acres" },
    { icon: Building2, label: "97 Villas" },
    { icon: ShieldCheck, label: "JDA Approved" },
    { icon: Landmark, label: "RERA Registered" },
  ];

  return (
    <div className="panel welcome-card relative overflow-hidden p-4 sm:p-7 lg:p-9">
      <div className="relative grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_210px] lg:items-center">
        <div className="min-w-0">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white sm:text-[10px]">
            <Sparkles className="h-3 w-3" />
            Krishna Anandam · Voice concierge
          </span>
          <h1 className="mt-4 font-display text-[1.75rem] leading-[1.12] tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
            {WELCOME_TITLE[key]}
          </h1>
          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-ink-soft sm:text-sm">
            {WELCOME_BODY[key]}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {facts.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/80 px-3 py-1.5 text-[10px] font-semibold text-ink-soft shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:text-[11px]"
              >
                <Icon className="h-3.5 w-3.5 text-ink" />
                {label}
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-12px_rgba(0,0,0,0.8)] transition hover:bg-ink-soft active:scale-[0.98]"
            >
              <Mic className="h-4 w-4" />
              {HERO_CTA[key]}
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-[11px] leading-snug text-muted">{HERO_HINT[key]}</p>
          </div>
        </div>

        <div className="hidden justify-self-end sm:grid">
          <div className="welcome-orb animate-float relative grid h-40 w-40 place-items-center rounded-full border border-line shadow-[0_18px_40px_-24px_rgba(0,0,0,0.5)] lg:h-48 lg:w-48">
            <div className="absolute inset-3 rounded-full border border-line" />
            <div className="absolute inset-7 rounded-full border border-line" />
            <div className="relative flex flex-col items-center gap-3">
              <AudioWaveform state={state} bars={5} className="h-10 w-14" />
              <span className="text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                {HERO_NOTE[key]}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VoiceAssistant() {
  const va = useVoiceAssistant();
  const [draft, setDraft] = useState("");

  const key = langKey(va.language);
  const isWelcomeScreen =
    va.messages.length <= 1 && va.messages.every((message) => message.role === "assistant");
  const modeLabel =
    va.provider === "openrouter"
      ? "AI Live"
      : va.provider === "demo"
        ? "Demo Mode"
        : "AI Concierge";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    void va.sendText(text);
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden">
      <div className="app-bg" aria-hidden="true" />

      <Header
        language={va.language}
        onLanguageChange={va.setLanguage}
        soundEnabled={va.soundEnabled}
        onToggleSound={va.toggleSound}
        rate={va.rate}
        onRateChange={va.setRate}
        onReset={va.clearConversation}
        modeLabel={modeLabel}
      />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-2.5 pb-52 pt-3 sm:px-6 sm:pb-40 sm:pt-5 lg:pb-36">
        <div className="grid min-w-0 gap-3 md:gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="flex min-w-0 flex-col gap-3 sm:gap-4">
            {isWelcomeScreen ? (
              <Hero
                language={va.language}
                state={va.voiceState}
                onStart={va.toggleMic}
              />
            ) : (
              <div className="panel p-3 sm:p-4">
                <Conversation
                  messages={va.messages}
                  interim={va.interim}
                  state={va.voiceState}
                />
              </div>
            )}

            <SuggestedQuestions
              language={va.language}
              onSelect={(question) => void va.sendText(question)}
              disabled={va.voiceState === "thinking"}
            />

            {va.error && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-ink px-3.5 py-3 text-xs text-white">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="flex-1 leading-relaxed">{va.error}</p>
                <button
                  type="button"
                  onClick={va.dismissError}
                  aria-label="Dismiss error"
                  className="text-white/60 transition hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>

          <aside className="lg:sticky lg:top-20 lg:self-start">
            <InfoPanel panel={va.activePanel} onClose={va.dismissPanel} />
          </aside>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-2 sm:px-6 sm:pb-4">
        <div className="mx-auto w-full max-w-3xl">
          <div className="dock p-2.5 sm:p-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <div
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border sm:h-10 sm:w-10 ${stateTone(
                    va.voiceState,
                  )}`}
                >
                  <AudioWaveform
                    state={va.voiceState}
                    bars={4}
                    className="h-5 w-6"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    {STATUS[va.voiceState][key]}
                  </p>
                  <p className="truncate text-[10px] text-muted">
                    {SUB_STATUS[va.voiceState][key]}
                  </p>
                </div>
              </div>

              <div className="hidden sm:block">
                <ContactActions compact />
              </div>

              <MicrophoneButton state={va.voiceState} onClick={va.toggleMic} />
            </div>

            <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-2">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={INPUT_PLACEHOLDER[key]}
                maxLength={500}
                disabled={va.voiceState === "thinking"}
                className="min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-ink/40 focus:bg-white disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!draft.trim() || va.voiceState === "thinking"}
                aria-label="Send message"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
