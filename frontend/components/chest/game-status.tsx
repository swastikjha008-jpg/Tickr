import type { GameStatus as Status } from "@/lib/types/game";
import { cn } from "@/lib/utils";

interface GameStatusProps {
  status: Status | "loading" | "error";
  roundId: number | null;
  isDemo: boolean;
  networkLabel: string;
}

const LABELS: Record<GameStatusProps["status"], string> = {
  loading: "Loading",
  error: "Connection error",
  idle: "Waiting for first deposit",
  active: "Round live",
  expired: "Time's up",
  settled: "Round settled",
};

export function GameStatus({ status, roundId, isDemo, networkLabel }: GameStatusProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest">
        <span
          aria-hidden="true"
          className={cn(
            "h-2.5 w-2.5 rounded-full",
            status === "active" && "bg-tickr-lime motion-safe:animate-pulse",
            status === "idle" && "bg-white",
            status === "expired" && "bg-orange-300",
            status === "settled" && "bg-tickr-lime",
            status === "error" && "bg-red-300",
            status === "loading" && "bg-white/50",
          )}
        />
        {LABELS[status]}
      </span>
      {roundId !== null && (
        <span className="rounded-full border border-white/30 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest">
          Round {roundId}
        </span>
      )}
      <span className="rounded-full bg-tickr-lime px-3 py-1.5 text-xs font-extrabold uppercase tracking-widest text-tickr-ink">
        {isDemo ? "Demo data" : networkLabel}
      </span>
    </div>
  );
}
