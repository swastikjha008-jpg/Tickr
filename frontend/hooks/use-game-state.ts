"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getGameService } from "@/lib/services/game-service";
import { GameServiceError, type GameErrorCode, type GameService, type GameState } from "@/lib/types/game";

export type LoadStatus = "loading" | "ready" | "error";
export type ActionResult = { ok: true } | { ok: false; message: string };

const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

export function useGameState() {
  const service: GameService = useMemo(() => getGameService(), []);
  const [state, setState] = useState<GameState | null>(null);
  const [load, setLoad] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<GameErrorCode | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [depositNonce, setDepositNonce] = useState(0);

  const refresh = useCallback(async () => {
    setWalletAddress(service.walletAddress?.() ?? null);
    try {
      setState(await service.getState());
      setLoad("ready");
      setError(null);
      setErrorCode(null);
    } catch (e) {
      setLoad("error");
      setError(messageOf(e));
      setErrorCode(e instanceof GameServiceError ? e.code : null);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
    const unsubscribe = service.subscribe(() => void refresh());
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [service, refresh]);

  // Flip to "expired" exactly when the clock runs out.
  const expiresAt = state?.status === "active" ? state.expiresAt : null;
  useEffect(() => {
    if (expiresAt === null) return;
    const delay = Math.max(0, expiresAt - Date.now()) + 50;
    // setTimeout caps at ~24.8 days; rounds are 24h so this is safe.
    const id = window.setTimeout(() => void refresh(), delay);
    return () => window.clearTimeout(id);
  }, [expiresAt, refresh]);

  const run = useCallback(
    async (fn: () => Promise<GameState>): Promise<ActionResult> => {
      setIsProcessing(true);
      try {
        setState(await fn());
        setError(null);
        return { ok: true };
      } catch (e) {
        return { ok: false, message: messageOf(e) };
      } finally {
        setIsProcessing(false);
      }
    },
    [],
  );

  const deposit = useCallback(
    async (lamports: bigint) => {
      const result = await run(() => service.deposit(lamports));
      if (result.ok) setDepositNonce((n) => n + 1);
      return result;
    },
    [run, service],
  );
  const settle = useCallback(() => run(() => service.settle()), [run, service]);
  const startNewRound = useCallback(() => run(() => service.startNewRound()), [run, service]);

  const demo = service.demo
    ? {
        expireNow: () => run(() => service.demo!.expireNow()),
        reset: () => run(() => service.demo!.reset()),
      }
    : null;

  return {
    mode: service.mode,
    state,
    load,
    error,
    errorCode,
    walletAddress,
    /** On-chain mode and no wallet connected yet. */
    needsWallet: service.mode === "solana" && walletAddress === null,
    isProcessing,
    depositNonce,
    refresh,
    deposit,
    settle,
    startNewRound,
    demo,
  };
}
