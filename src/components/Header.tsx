"use client";

import Image from "next/image";
import { Gauge, Languages, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { brandAssets, projectInfo } from "@/data/project";
import type { LanguageCode } from "@/types";

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: "hi-IN", label: "हिंदी" },
  { code: "en-IN", label: "Hinglish" },
  { code: "en-US", label: "English" },
];

interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (language: LanguageCode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  rate: number;
  onRateChange: (rate: number) => void;
  onReset: () => void;
  modeLabel: string;
}

export function Header({
  language,
  onLanguageChange,
  soundEnabled,
  onToggleSound,
  rate,
  onRateChange,
  onReset,
  modeLabel,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-1 px-2 py-2 sm:gap-2 sm:px-6 sm:py-3">
        <div className="relative h-8 w-[88px] shrink-0 sm:h-11 sm:w-[148px]">
          <Image
            src={brandAssets.logoDark}
            alt={`${projectInfo.name} logo`}
            fill
            unoptimized
            priority
            className="object-contain object-left"
          />
        </div>

        <div className="flex min-w-0 shrink items-center gap-1 sm:gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-ink" />
            {modeLabel}
          </span>

          <label className="flex min-w-0 items-center gap-1 rounded-full border border-line bg-white px-1.5 py-1 text-ink transition hover:border-ink/30 sm:gap-1.5 sm:px-2.5 sm:py-1.5">
            <Languages className="hidden h-3.5 w-3.5 shrink-0 text-muted sm:block" aria-hidden="true" />
            <select
              value={language}
              onChange={(event) =>
                onLanguageChange(event.target.value as LanguageCode)
              }
              aria-label="Select language"
              className="max-w-[68px] min-w-0 cursor-pointer appearance-none truncate bg-transparent text-[11px] font-medium outline-none sm:max-w-none sm:text-xs"
            >
              {LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1.5 text-ink transition hover:border-ink/30 sm:flex">
            <Gauge className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            <select
              value={rate}
              onChange={(event) => onRateChange(Number(event.target.value))}
              aria-label="Voice speed"
              className="cursor-pointer appearance-none bg-transparent text-xs font-medium outline-none"
            >
              <option value={0.8}>0.8x</option>
              <option value={1}>1x</option>
              <option value={1.2}>1.2x</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? "Mute voice" : "Unmute voice"}
            aria-pressed={!soundEnabled}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-white text-ink-soft transition hover:border-ink/30 hover:text-ink sm:h-9 sm:w-9"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="Restart conversation"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-white text-ink-soft transition hover:border-ink/30 hover:text-ink sm:h-9 sm:w-9"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
