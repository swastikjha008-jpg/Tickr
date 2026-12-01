"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useNow } from "@/hooks/use-countdown";
import type { GameState } from "@/lib/types/game";
import { formatSol, relativeTime, shortAddress } from "@/lib/utils";

interface LastDepositorProps {
  state: GameState | null;
  isDemo: boolean;
}

export function LastDepositor({ state, isDemo }: LastDepositorProps) {
  const now = useNow(1000);
  const [copied, setCopied] = useState(false);

  const settled = state?.status === "settled";
  const hasDeposit = state?.lastDepositor != null && state.lastDepositAt !== null;

  const copy = async () => {
    if (!state?.lastDepositor) return;
    try {
      await navigator.clipboard.writeText(state.lastDepositor);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be unavailable; fail silently */
    }
  };

  return (
    <section
      aria-label={settled ? "Winner" : "Last depositor"}
      className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 backdrop-blur-sm"
    >
      <div className="min-w-0">
        <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.2em] text-white/70">
          {settled ? "Winner" : "Last depositor"}
        </p>
        {hasDeposit && state ? (
          <>
            <p className="mt-0.5 flex items-center gap-2">
              <span className="truncate font-mono text-lg font-bold">
                {shortAddress(state.lastDepositor ?? "")}
              </span>
              {!isDemo && (
                <button
                  type="button"
                  onClick={copy}
                  aria-label={copied ? "Address copied" : "Copy wallet address"}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              )}
            </p>
            <p className="text-xs text-white/70">
              {now !== null && state.lastDepositAt !== null
                ? relativeTime(state.lastDepositAt, now)
                : " "}
              {isDemo ? " · demo wallet, not a real user" : ""}
            </p>
          </>
        ) : (
          <p className="mt-0.5 text-sm font-semibold text-white/80">
            {state ? "No deposits yet" : "Loading…"}
          </p>
        )}
      </div>

      <div className="text-right">
        <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.2em] text-white/70">
          {settled ? "Prize" : "Last deposit"}
        </p>
        <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-tickr-lime">
          {state && hasDeposit
            ? `${formatSol(settled ? state.totalPotLamports : state.lastDepositLamports)} SOL`
            : "-- SOL"}
        </p>
      </div>
    </section>
  );
}
