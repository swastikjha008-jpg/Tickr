"use client";

import { TriangleAlert } from "lucide-react";
import { Countdown } from "@/components/chest/countdown";
import { DepositForm } from "@/components/chest/deposit-form";
import { DemoTools, GameRules } from "@/components/chest/game-rules";
import { GameStatus } from "@/components/chest/game-status";
import { Jackpot } from "@/components/chest/jackpot";
import { LastDepositor } from "@/components/chest/last-depositor";
import { RoundActions } from "@/components/chest/round-actions";
import { TreasureChest } from "@/components/chest/treasure-chest";
import { Button } from "@/components/ui/button";
import { useConnectWallet } from "@/components/solana/connect-context";
import { useGameState } from "@/hooks/use-game-state";
import { useNetwork } from "@/hooks/use-network";

export function ChestGame() {
  const game = useGameState();
  const { openConnect } = useConnectWallet();
  const { label: networkLabel } = useNetwork();
  const { state, load, error, errorCode, isProcessing, mode, needsWallet } = game;
  const isDemo = mode === "demo";
  const unavailable =
    errorCode === "PROGRAM_NOT_CONFIGURED" ||
    errorCode === "PROGRAM_NOT_DEPLOYED" ||
    errorCode === "NOT_INITIALIZED" ||
    errorCode === "WRONG_NETWORK";

  const status = load === "error" ? "error" : state ? state.status : "loading";
  const chestStatus = state ? state.status : "loading";

  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3 sm:gap-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <GameStatus status={status} roundId={state?.roundId ?? null} isDemo={isDemo} networkLabel={networkLabel} />
        <h1 className="font-display text-[clamp(2.25rem,6vh,3.5rem)] uppercase leading-none text-white [text-shadow:0.04em_0.04em_0_#001A99]">
          The Chest
        </h1>
      </div>

      <TreasureChest status={chestStatus} depositNonce={game.depositNonce} />

      {load === "error" ? (
        <div role="alert" className="rounded-2xl border border-orange-300/60 bg-white/10 p-5 text-center">
          <TriangleAlert className="mx-auto h-6 w-6 text-orange-200" aria-hidden="true" />
          <p className="mt-2 font-extrabold uppercase tracking-wide">
            {unavailable ? "Game unavailable" : "Connection error"}
          </p>
          <p className="mt-1 text-sm text-white/85">{error ?? "Could not load the game state."}</p>
          <Button className="mt-4" variant="outline" size="sm" onClick={() => void game.refresh()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 md:items-start md:gap-4">
            <Jackpot
              lamports={state?.totalPotLamports ?? null}
              isDemo={isDemo}
              networkLabel={networkLabel}
              settled={state?.status === "settled"}
            />
            <Countdown expiresAt={state?.expiresAt ?? null} status={chestStatus} />
          </div>
          <LastDepositor state={state} isDemo={isDemo} />

          {state?.status === "expired" || state?.status === "settled" ? (
            <RoundActions
              status={state.status}
              isDemo={isDemo}
              needsWallet={needsWallet}
              onConnect={openConnect}
              isProcessing={isProcessing}
              onSettle={game.settle}
              onNewRound={game.startNewRound}
            />
          ) : (
            <DepositForm
              isDemo={isDemo}
              networkLabel={networkLabel}
              needsWallet={needsWallet}
              onConnect={openConnect}
              disabled={load !== "ready"}
              isProcessing={isProcessing}
              onDeposit={game.deposit}
            />
          )}

          <p className="text-center text-xs font-semibold text-white/70">
            {isDemo
              ? "Simulation only. No real funds are moved."
              : `${networkLabel} test SOL only. Never use a wallet that holds real funds.`}
          </p>
        </>
      )}

      <div className="flex flex-col gap-3 pb-2">
        <GameRules />
        {game.demo && state && (
          <DemoTools
            disabled={isProcessing}
            onExpire={game.demo.expireNow}
            onReset={game.demo.reset}
          />
        )}
      </div>
    </div>
  );
}
