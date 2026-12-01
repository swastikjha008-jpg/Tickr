import { GameServiceError } from "@/lib/types/game";

/** Mirrors programs/tickr/src/errors.rs. Anchor custom errors start at 6000, in declaration order. */
export const TICKR_ERRORS: readonly string[] = [
  "Deposit amount must be greater than zero.",
  "Deposit is below the minimum of 0.01 SOL.",
  "The round changed while you were depositing. Please try again.",
  "The round is not in a valid state for this action.",
  "This round has expired and no longer accepts deposits.",
  "The round has not expired yet.",
  "This round has already been settled.",
  "This round has no deposits.",
  "The recipient is not the last depositor.",
  "The vault account is invalid.",
  "The vault does not hold the recorded pot.",
  "Arithmetic overflow.",
  "Signer is not the authorised bootstrap authority.",
  "The previous round has not been settled yet.",
  "Account validation failed.",
  "Unsafe account aliasing detected.",
];

const FIRST_CUSTOM_ERROR = 6000;

interface SimulationLike {
  err: unknown;
  logs?: string[] | null;
}

function customCode(err: unknown): number | null {
  if (typeof err !== "object" || err === null) return null;
  const ie = (err as { InstructionError?: unknown }).InstructionError;
  if (!Array.isArray(ie) || ie.length < 2) return null;
  const detail = ie[1];
  if (typeof detail === "object" && detail !== null && "Custom" in detail) {
    const c = (detail as { Custom: unknown }).Custom;
    return typeof c === "number" ? c : null;
  }
  return null;
}

/** Turn a simulation / confirmation failure into a user-facing GameServiceError. */
export function programErrorFrom(result: SimulationLike): GameServiceError {
  const logs = result.logs ?? [];
  const joined = logs.join("\n");

  if (/insufficient lamports/i.test(joined) || /insufficient funds/i.test(joined)) {
    return new GameServiceError(
      "INSUFFICIENT_FUNDS",
      "Not enough Devnet SOL in your wallet for this deposit plus fees.",
    );
  }

  const code = customCode(result.err);
  if (code !== null && code >= FIRST_CUSTOM_ERROR) {
    const msg = TICKR_ERRORS[code - FIRST_CUSTOM_ERROR];
    if (msg) return new GameServiceError("PROGRAM_ERROR", msg);
  }

  if (typeof result.err === "string") {
    if (result.err === "AccountNotFound") {
      return new GameServiceError(
        "INSUFFICIENT_FUNDS",
        "Your wallet has no Devnet SOL yet. Airdrop some test SOL first.",
      );
    }
    if (result.err === "BlockhashNotFound") {
      return new GameServiceError("TRANSACTION_FAILED", "The network is busy. Please try again.");
    }
  }
  return new GameServiceError("TRANSACTION_FAILED", "The transaction could not be completed on Devnet.");
}

export function isUserRejection(error: unknown): boolean {
  const text = `${(error as { name?: string })?.name ?? ""} ${(error as { message?: string })?.message ?? ""}`;
  return /reject|denied|cancel|declin|User rejected/i.test(text);
}
