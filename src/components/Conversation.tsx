"use client";

import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import type { ChatMessage, VoiceState } from "@/types";

interface ConversationProps {
  messages: ChatMessage[];
  interim: string;
  state: VoiceState;
}

export function Conversation({ messages, interim, state }: ConversationProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, interim, state]);

  return (
    <div className="flex max-h-[42vh] min-w-0 flex-col gap-2.5 overflow-y-auto pr-1 sm:max-h-[52vh] lg:max-h-[58vh]">
      {messages.map((message) =>
        message.role === "user" ? (
          <div key={message.id} className="flex justify-end">
            <div className="max-w-[92%] min-w-0 break-words [overflow-wrap:anywhere] rounded-2xl rounded-br-md bg-ink px-3.5 py-2 text-[13px] leading-relaxed text-white sm:max-w-[88%] sm:px-4 sm:py-2.5 sm:text-sm">
              {message.text}
            </div>
          </div>
        ) : (
          <div key={message.id} className="flex items-start gap-2">
            <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-ink">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div className="max-w-[92%] min-w-0 break-words [overflow-wrap:anywhere] rounded-2xl rounded-bl-md border border-line bg-surface-2 px-3.5 py-2 text-[13px] leading-relaxed text-ink-soft sm:max-w-[88%] sm:px-4 sm:py-2.5 sm:text-sm">
              {message.text}
            </div>
          </div>
        ),
      )}

      {interim && (
        <div className="flex justify-end">
          <div className="max-w-[92%] min-w-0 break-words [overflow-wrap:anywhere] rounded-2xl rounded-br-md border border-dashed border-line bg-surface-2 px-3.5 py-2 text-[13px] italic leading-relaxed text-muted sm:max-w-[88%] sm:px-4 sm:py-2.5 sm:text-sm">
            {interim}
            <span className="ml-0.5 animate-pulse">…</span>
          </div>
        </div>
      )}

      {state === "thinking" && (
        <div className="flex items-start gap-2">
          <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-ink">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-surface-2 px-4 py-3">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/70"
                style={{ animationDelay: `${dot * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
