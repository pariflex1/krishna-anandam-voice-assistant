"use client";

import {
  Home,
  IndianRupee,
  Landmark,
  LayoutGrid,
  MapPin,
  MousePointerClick,
  Sparkles,
} from "lucide-react";
import type { LanguageCode } from "@/types";

interface Suggestion {
  label: string;
  question: string;
}

const SUGGESTIONS: Record<"hi" | "en" | "hinglish", Suggestion[]> = {
  hi: [
    { label: "विला की कीमत", question: "विला की कीमत कितनी है?" },
    { label: "प्लॉट की जानकारी", question: "प्लॉट की जानकारी दीजिए।" },
    { label: "प्रोजेक्ट कहाँ है?", question: "प्रोजेक्ट कहाँ स्थित है?" },
    { label: "सुविधाएँ", question: "प्रोजेक्ट में कौन सी सुविधाएँ हैं?" },
    { label: "लेआउट प्लान", question: "प्रोजेक्ट का लेआउट प्लान दिखाइए।" },
    { label: "यूनिट प्लान", question: "विला का यूनिट प्लान दिखाइए।" },
    { label: "होम लोन", question: "होम लोन के विकल्प क्या हैं?" },
  ],
  en: [
    { label: "Villa price", question: "What is the villa price?" },
    { label: "Plot details", question: "Tell me about the plots." },
    { label: "Project location", question: "Where is the project located?" },
    { label: "Amenities", question: "What amenities are available?" },
    { label: "Layout plan", question: "Show me the project layout plan." },
    { label: "Unit plan", question: "Show me the villa unit plan." },
    { label: "Home loan", question: "What home loan options are available?" },
  ],
  hinglish: [
    { label: "Villa ka price", question: "Villa ka price kitna hai?" },
    { label: "Plot ki details", question: "Plot ki details bataiye." },
    { label: "Project kahan hai?", question: "Project kahan located hai?" },
    { label: "Amenities", question: "Project mein kaun si amenities hain?" },
    { label: "Layout plan", question: "Project ka layout plan dikhao." },
    { label: "Unit plan", question: "Villa ka unit plan dikhao." },
    { label: "Home loan", question: "Home loan ke kya options hain?" },
  ],
};

const ICONS = [
  IndianRupee,
  Home,
  MapPin,
  Sparkles,
  LayoutGrid,
  Home,
  Landmark,
];

type LangKey = "hi" | "en" | "hinglish";

function langKey(language: LanguageCode): LangKey {
  if (language === "hi-IN") return "hi";
  if (language === "en-US") return "en";
  return "hinglish";
}

const COPY: Record<LangKey, { questions: string; tap: string }> = {
  hi: { questions: "झटपट प्रश्न", tap: "पूछने के लिए टैप करें" },
  en: { questions: "Quick questions", tap: "Tap to ask" },
  hinglish: { questions: "Quick questions", tap: "Poochhne ke liye tap karein" },
};

function setForLanguage(language: LanguageCode): Suggestion[] {
  if (language === "hi-IN") return SUGGESTIONS.hi;
  if (language === "en-US") return SUGGESTIONS.en;
  return SUGGESTIONS.hinglish;
}

interface SuggestedQuestionsProps {
  language: LanguageCode;
  onSelect: (question: string) => void;
  disabled?: boolean;
}

export function SuggestedQuestions({
  language,
  onSelect,
  disabled = false,
}: SuggestedQuestionsProps) {
  const suggestions = setForLanguage(language);
  const copy = COPY[langKey(language)];

  return (
    <section aria-label={copy.questions} className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted sm:text-[11px]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.questions}
        </p>
        <p className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-ink-soft sm:text-[11px]">
          <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.tap}
        </p>
      </div>

      <div className="-mx-2.5 flex min-w-0 gap-2 overflow-x-auto px-2.5 pb-2 pt-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-1">
        {suggestions.map((suggestion, index) => {
          const Icon = ICONS[index % ICONS.length];
          return (
            <button
              key={suggestion.question}
              type="button"
              onClick={() => onSelect(suggestion.question)}
              disabled={disabled}
              className="group flex shrink-0 items-center gap-1.5 rounded-full border border-ink/20 bg-white px-3 py-2 text-[11px] font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-white transition hover:border-ink hover:bg-ink hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-ink/20 disabled:hover:bg-white disabled:hover:text-ink sm:text-xs"
            >
              <Icon className="h-3.5 w-3.5 text-ink-soft transition group-hover:text-white" />
              {suggestion.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
