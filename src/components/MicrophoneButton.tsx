"use client";

import { Loader2, Mic, Square } from "lucide-react";
import type { VoiceState } from "@/types";

const LABELS: Record<VoiceState, string> = {
  idle: "Tap to speak",
  listening: "Listening. Tap to stop.",
  thinking: "Thinking",
  speaking: "Tap to interrupt",
  error: "Tap to try again",
};

interface MicrophoneButtonProps {
  state: VoiceState;
  onClick: () => void;
}

export function MicrophoneButton({ state, onClick }: MicrophoneButtonProps) {
  const isThinking = state === "thinking";
  const isLive = state === "listening" || state === "speaking";

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center sm:h-16 sm:w-16">
      {isLive && (
        <>
          <span
            className="absolute inset-0 animate-ping rounded-full border border-ink/30"
            style={{ animationDuration: "2.4s" }}
          />
          <span
            className="absolute -inset-1.5 animate-ping rounded-full border border-ink/15"
            style={{ animationDuration: "3s", animationDelay: "0.4s" }}
          />
        </>
      )}

      <button
        type="button"
        onClick={onClick}
        disabled={isThinking}
        aria-label={LABELS[state]}
        className={`group relative grid h-14 w-14 place-items-center rounded-full transition active:scale-95 sm:h-16 sm:w-16 ${
          isThinking ? "cursor-wait bg-muted" : "cursor-pointer bg-ink hover:bg-ink-soft"
        } shadow-[0_8px_24px_-8px_rgba(0,0,0,0.55)] ring-1 ring-black/10`}
      >
        <span className="absolute inset-1 rounded-full bg-white/10" />
        {state === "speaking" && (
          <span className="absolute inset-0 animate-pulse rounded-full ring-2 ring-ink/30" />
        )}
        <span className="relative text-white">
          {isThinking ? (
            <Loader2 className="h-5 w-5 animate-spin sm:h-6 sm:w-6" />
          ) : state === "listening" ? (
            <Square className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
          ) : (
            <Mic className="h-5 w-5 sm:h-6 sm:w-6" />
          )}
        </span>
      </button>
    </div>
  );
}
