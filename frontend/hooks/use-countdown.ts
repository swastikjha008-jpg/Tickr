"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/utils";

export interface Countdown {
  /** null until mounted or when there is no expiry */
  totalSeconds: number | null;
  formatted: string;
  isExpired: boolean;
}

/**
 * Remaining time is always derived from the expiration timestamp, never from
 * a decrementing counter, so throttled / sleeping tabs stay accurate.
 */
export function useCountdown(expiresAt: number | null, maxSeconds = Infinity): Countdown {
  const [totalSeconds, setTotalSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (expiresAt === null) {
      setTotalSeconds(null);
      return;
    }
    const compute = () => Math.min(maxSeconds, Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    setTotalSeconds(compute());
    const tick = () => setTotalSeconds((prev) => {
      const next = compute();
      return prev === next ? prev : next;
    });
    const id = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [expiresAt, maxSeconds]);

  return {
    totalSeconds,
    formatted: totalSeconds === null ? "--:--:--" : formatDuration(totalSeconds),
    isExpired: totalSeconds !== null && totalSeconds <= 0,
  };
}

/** Ticking clock for relative timestamps. */
export function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
