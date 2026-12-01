import {
  GameServiceError,
  type GameService,
  type GameState,
  type GameStatus,
} from "@/lib/types/game";
import { LAMPORTS_PER_SOL } from "@/lib/utils";

export const ROUND_DURATION_MS = 24 * 60 * 60 * 1000;
const STORAGE_KEY = "tickr:demo:v1";
const SCHEMA_VERSION = 1;
const LATENCY_MS = 650;

interface PersistedState {
  v: number;
  roundId: number;
  totalPotLamports: string;
  lastDepositor: string | null;
  lastDepositLamports: string;
  lastDepositAt: number | null;
  expiresAt: number | null;
  totalDeposits: number;
  status: GameStatus;
}

const STATUSES: GameStatus[] = ["idle", "active", "expired", "settled"];

function createSeed(now: number): GameState {
  const lastDepositAt = now - 18_000;
  return {
    roundId: 1,
    totalPotLamports: BigInt(12) * LAMPORTS_PER_SOL + LAMPORTS_PER_SOL / BigInt(2),
    lastDepositor: "7xKp...9wQs",
    lastDepositLamports: LAMPORTS_PER_SOL / BigInt(2),
    lastDepositAt,
    expiresAt: lastDepositAt + ROUND_DURATION_MS,
    totalDeposits: 25,
    status: "active",
  };
}

function serialize(state: GameState): string {
  const payload: PersistedState = {
    v: SCHEMA_VERSION,
    roundId: state.roundId,
    totalPotLamports: state.totalPotLamports.toString(),
    lastDepositor: state.lastDepositor,
    lastDepositLamports: state.lastDepositLamports.toString(),
    lastDepositAt: state.lastDepositAt,
    expiresAt: state.expiresAt,
    totalDeposits: state.totalDeposits,
    status: state.status,
  };
  return JSON.stringify(payload);
}

const isDecimalString = (v: unknown): v is string =>
  typeof v === "string" && /^\d{1,30}$/.test(v);
const isNullableTimestamp = (v: unknown): v is number | null =>
  v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0);

function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const d = data as Record<string, unknown>;
    if (d.v !== SCHEMA_VERSION) return null;
    if (typeof d.roundId !== "number" || !Number.isInteger(d.roundId) || d.roundId < 1) return null;
    if (!isDecimalString(d.totalPotLamports) || !isDecimalString(d.lastDepositLamports)) return null;
    if (!(d.lastDepositor === null || typeof d.lastDepositor === "string")) return null;
    if (!isNullableTimestamp(d.lastDepositAt) || !isNullableTimestamp(d.expiresAt)) return null;
    if (typeof d.totalDeposits !== "number" || !Number.isInteger(d.totalDeposits) || d.totalDeposits < 0) return null;
    if (typeof d.status !== "string" || !STATUSES.includes(d.status as GameStatus)) return null;
    const status = d.status as GameStatus;
    if ((status === "active" || status === "expired") && d.expiresAt === null) return null;
    return {
      roundId: d.roundId,
      totalPotLamports: BigInt(d.totalPotLamports),
      lastDepositor: d.lastDepositor,
      lastDepositLamports: BigInt(d.lastDepositLamports),
      lastDepositAt: d.lastDepositAt,
      expiresAt: d.expiresAt,
      totalDeposits: d.totalDeposits,
      status,
    };
  } catch {
    return null;
  }
}

/** Derive status from the clock so an elapsed round is always seen as expired. */
function withDerivedStatus(state: GameState, now: number): GameState {
  if (state.status === "active" && state.expiresAt !== null && state.expiresAt <= now) {
    return { ...state, status: "expired" };
  }
  return state;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createMockGameService(): GameService {
  let memory: GameState | null = null;
  const listeners = new Set<() => void>();

  const storage = (): Storage | null => {
    try {
      return typeof window === "undefined" ? null : window.localStorage;
    } catch {
      return null;
    }
  };

  const load = (): GameState => {
    const now = Date.now();
    if (memory) return withDerivedStatus(memory, now);
    const stored = deserialize(storage()?.getItem(STORAGE_KEY) ?? null);
    memory = stored ?? createSeed(now);
    if (!stored) persist(memory);
    return withDerivedStatus(memory, now);
  };

  const persist = (state: GameState) => {
    memory = state;
    try {
      storage()?.setItem(STORAGE_KEY, serialize(state));
    } catch {
      /* storage may be full or blocked; the in-memory state still works */
    }
  };

  const emit = () => listeners.forEach((l) => l());

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) {
        memory = deserialize(e.newValue);
        emit();
      }
    });
  }

  return {
    mode: "demo",

    async getState() {
      return load();
    },

    async deposit(lamports) {
      await wait(LATENCY_MS);
      const now = Date.now();
      const current = load();
      if (current.status === "expired") {
        throw new GameServiceError("ROUND_EXPIRED", "This round has ended. Settle it to continue.");
      }
      if (current.status === "settled") {
        throw new GameServiceError("ROUND_SETTLED", "This round is settled. Start a new round to play.");
      }
      const next: GameState = {
        ...current,
        totalPotLamports: current.totalPotLamports + lamports,
        lastDepositor: "You (demo)",
        lastDepositLamports: lamports,
        lastDepositAt: now,
        expiresAt: now + ROUND_DURATION_MS,
        totalDeposits: current.totalDeposits + 1,
        status: "active",
      };
      persist(next);
      emit();
      return next;
    },

    async settle() {
      await wait(LATENCY_MS / 2);
      const current = load();
      if (current.status === "settled") return current;
      if (current.status !== "expired") {
        throw new GameServiceError("ROUND_NOT_EXPIRED", "The round has not expired yet.");
      }
      const next: GameState = { ...current, status: "settled" };
      persist(next);
      emit();
      return next;
    },

    async startNewRound() {
      await wait(LATENCY_MS / 2);
      const current = load();
      if (current.status !== "settled") {
        throw new GameServiceError("INVALID_STATE", "Settle the current round first.");
      }
      const next: GameState = {
        roundId: current.roundId + 1,
        totalPotLamports: BigInt(0),
        lastDepositor: null,
        lastDepositLamports: BigInt(0),
        lastDepositAt: null,
        expiresAt: null,
        totalDeposits: 0,
        status: "idle",
      };
      persist(next);
      emit();
      return next;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    demo: {
      async expireNow() {
        const current = load();
        if (current.status !== "active") return current;
        const next: GameState = { ...current, expiresAt: Date.now() - 1 };
        persist(next);
        emit();
        return withDerivedStatus(next, Date.now());
      },
      async reset() {
        const next = createSeed(Date.now());
        persist(next);
        emit();
        return next;
      },
    },
  };
}
