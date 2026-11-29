import type { VoiceState } from "@/types";

interface AudioWaveformProps {
  state: VoiceState;
  bars?: number;
  className?: string;
}

const IDLE_HEIGHTS = [28, 44, 34, 58, 40, 52, 30, 46, 36, 54, 32];

function colorForState(state: VoiceState): string {
  switch (state) {
    case "listening":
      return "bg-ink";
    case "speaking":
      return "bg-ink-soft";
    case "thinking":
      return "bg-muted";
    case "error":
      return "bg-ink/60";
    default:
      return "bg-line";
  }
}

export function AudioWaveform({
  state,
  bars = 9,
  className = "",
}: AudioWaveformProps) {
  const active = state === "listening" || state === "speaking" || state === "thinking";
  const color = colorForState(state);
  const count = Math.max(3, bars);

  return (
    <div
      className={`flex h-full items-center justify-center gap-1 ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, index) => {
        const idleHeight = IDLE_HEIGHTS[index % IDLE_HEIGHTS.length];
        return (
          <span
            key={index}
            className={`wave-bar w-1 rounded-full ${color}`}
            style={
              active
                ? {
                    height: "100%",
                    animationName: "wave",
                    animationDuration: state === "thinking" ? "1.6s" : "1.05s",
                    animationDelay: `${index * 0.08}s`,
                    animationIterationCount: "infinite",
                    animationTimingFunction: "ease-in-out",
                  }
                : { height: `${idleHeight}%` }
            }
          />
        );
      })}
    </div>
  );
}
