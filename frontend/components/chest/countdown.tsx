"use client";

import { useCountdown } from "@/hooks/use-countdown";
import { formatDuration } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { GameStatus } from "@/lib/types/game";

interface CountdownProps {
  expiresAt: number | null;
  status: GameStatus | "loading";
}

const CAPTION: Record<GameStatus | "loading", string> = {
  loading: "Loading round…",
  idle: "The clock starts with the first deposit",
  active: "Resets to 24:00:00 on every deposit",
  expired: "Time's up. The last depositor wins.",
  settled: "Round settled",
};

export function Countdown({ expiresAt, status }: CountdownProps) {
  const { formatted } = useCountdown(status === "active" ? expiresAt : null, 86_400);

  let display = formatted;
  if (status === "idle") display = formatDuration(86400);
  if (status === "expired" || status === "settled") display = "00:00:00";
  if (status === "loading") display = "--:--:--";

  return (
    <section aria-label="Time remaining" className="text-center">
      <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-white/80">
        Time remaining
      </p>
      {/* role=timer is not a live region, so ticks are never announced. */}
      <p
        role="timer"
        aria-live="off"
        className={cn(
          "mt-1 min-h-[1em] font-mono font-bold leading-none tabular-nums tracking-tight text-[clamp(2.25rem,7vh,3.75rem)]",
          status === "idle" || status === "loading" ? "text-white/60" : "text-white",
          status === "expired" && "text-orange-200",
        )}
      >
        {display}
      </p>
      <p className="mt-1 text-xs font-semibold text-white/70">{CAPTION[status]}</p>
    </section>
  );
}
