"use client";

import { useState } from "react";
import { LoaderCircle, RotateCcw, Trophy, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/hooks/use-game-state";

interface RoundActionsProps {
  status: "expired" | "settled";
  isDemo: boolean;
  needsWallet: boolean;
  onConnect: () => void;
  isProcessing: boolean;
  onSettle: () => Promise<ActionResult>;
  onNewRound: () => Promise<ActionResult>;
}

export function RoundActions({
  status,
  isDemo,
  needsWallet,
  onConnect,
  isProcessing,
  onSettle,
  onNewRound,
}: RoundActionsProps) {
  const [error, setError] = useState<string | null>(null);
  const expired = status === "expired";

  const run = async (fn: () => Promise<ActionResult>) => {
    setError(null);
    const result = await fn();
    if (!result.ok) setError(result.message);
  };

  const description = expired
    ? isDemo
      ? "The countdown reached zero. Settle the round to award the simulated pot."
      : "The countdown reached zero. Anyone can settle the round; the pot is paid straight to the last depositor."
    : isDemo
      ? "The simulated pot was awarded. Start a fresh round to play again."
      : "The pot was paid to the winner. Anyone can start the next round (a small rent deposit creates its accounts).";

  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm font-semibold text-white/85">{description}</p>
      <Button
        size="lg"
        className="w-full"
        disabled={isProcessing}
        onClick={() => (needsWallet ? onConnect() : void run(expired ? onSettle : onNewRound))}
      >
        {isProcessing ? (
          <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
        ) : needsWallet ? (
          <Wallet className="h-5 w-5" aria-hidden="true" />
        ) : expired ? (
          <Trophy className="h-5 w-5" aria-hidden="true" />
        ) : (
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
        )}
        {needsWallet ? "Connect wallet" : expired ? "Settle round" : "Start new round"}
      </Button>
      {error && (
        <p role="alert" className="text-center text-sm font-semibold text-orange-200">
          {error}
        </p>
      )}
    </div>
  );
}
