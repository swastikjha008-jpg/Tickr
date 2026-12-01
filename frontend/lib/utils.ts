import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const LAMPORTS_PER_SOL = BigInt(1_000_000_000);
export const MIN_DEMO_DEPOSIT_LAMPORTS = BigInt(10_000_000); // 0.01 SOL
export const MAX_DEMO_DEPOSIT_LAMPORTS = BigInt(1_000) * LAMPORTS_PER_SOL; // 1000 SOL

/** Format lamports as a SOL string, e.g. 12_500_000_000n -> "12.50". */
export function formatSol(lamports: bigint, maxDecimals = 4): string {
  const negative = lamports < BigInt(0);
  const abs = negative ? -lamports : lamports;
  const whole = abs / LAMPORTS_PER_SOL;
  const frac = (abs % LAMPORTS_PER_SOL).toString().padStart(9, "0");
  let trimmed = frac.replace(/0+$/, "").slice(0, maxDecimals).replace(/0+$/, "");
  trimmed = trimmed.padEnd(2, "0");
  return `${negative ? "-" : ""}${whole.toLocaleString("en-US")}.${trimmed}`;
}

export type DepositValidation =
  | { ok: true; lamports: bigint }
  | { ok: false; message: string };

/** Strictly parse a user-entered SOL amount into lamports. */
export function validateDepositInput(raw: string): DepositValidation {
  const input = raw.trim();
  if (input === "") {
    return { ok: false, message: "Enter an amount of test SOL." };
  }
  const match = /^(\d+)?(?:\.(\d{1,9}))?$/.exec(input);
  if (!match || (match[1] === undefined && match[2] === undefined)) {
    return {
      ok: false,
      message: "Use a plain number with up to 9 decimals, e.g. 0.25.",
    };
  }
  const whole = BigInt(match[1] ?? "0");
  const frac = BigInt((match[2] ?? "").padEnd(9, "0") || "0");
  const lamports = whole * LAMPORTS_PER_SOL + frac;
  if (lamports <= BigInt(0)) {
    return { ok: false, message: "Amount must be greater than zero." };
  }
  if (lamports < MIN_DEMO_DEPOSIT_LAMPORTS) {
    return { ok: false, message: "Minimum demo deposit is 0.01 SOL." };
  }
  if (lamports > MAX_DEMO_DEPOSIT_LAMPORTS) {
    return { ok: false, message: "Maximum demo deposit is 1,000 SOL." };
  }
  return { ok: true, lamports };
}

/** Shorten a wallet address for display; leaves already-short values alone. */
export function shortAddress(address: string): string {
  if (address.includes("...") || address.length <= 11) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

/** Format whole seconds as HH:MM:SS. */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return [hh, mm, ss].map((n) => n.toString().padStart(2, "0")).join(":");
}

export function relativeTime(timestamp: number, now: number): string {
  const diff = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}
