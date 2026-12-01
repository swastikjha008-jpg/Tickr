export type GameMode = "demo" | "solana";

export type GameStatus = "idle" | "active" | "expired" | "settled";

export interface GameState {
  roundId: number;
  totalPotLamports: bigint;
  lastDepositor: string | null;
  lastDepositLamports: bigint;
  /** Unix ms of the most recent deposit. */
  lastDepositAt: number | null;
  /** Unix ms at which the round expires. The on-chain program is the source of truth in production. */
  expiresAt: number | null;
  totalDeposits: number;
  status: GameStatus;
}

export type GameErrorCode =
  | "WALLET_REQUIRED"
  | "WALLET_REJECTED"
  | "WALLET_UNSUPPORTED"
  | "PROGRAM_NOT_DEPLOYED"
  | "NOT_INITIALIZED"
  | "WRONG_NETWORK"
  | "INSUFFICIENT_FUNDS"
  | "PROGRAM_ERROR"
  | "TRANSACTION_FAILED"
  | "ROUND_EXPIRED"
  | "ROUND_SETTLED"
  | "ROUND_NOT_EXPIRED"
  | "INVALID_STATE"
  | "PROGRAM_NOT_CONFIGURED"
  | "NOT_IMPLEMENTED"
  | "CONNECTION";

export class GameServiceError extends Error {
  constructor(
    public readonly code: GameErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "GameServiceError";
  }
}

/** Minimal wallet surface the on-chain service needs. Satisfied by @solana/wallet-adapter-react. */
export interface WalletBridge {
  publicKey: import("@solana/web3.js").PublicKey | null;
  signTransaction?: <T extends import("@solana/web3.js").Transaction>(transaction: T) => Promise<T>;
}

/**
 * Replaceable boundary between the UI and the game backend.
 * The demo implementation is local; a future Anchor-backed implementation
 * only needs to satisfy this interface.
 */
export interface GameService {
  readonly mode: GameMode;
  getState(): Promise<GameState>;
  deposit(lamports: bigint): Promise<GameState>;
  settle(): Promise<GameState>;
  startNewRound(): Promise<GameState>;
  subscribe(listener: () => void): () => void;
  /** Address of the connected wallet, when the service is wallet-backed. */
  walletAddress?(): string | null;
  /** Provided by the wallet layer in on-chain mode. */
  setWallet?(wallet: WalletBridge | null): void;
  /** Demo-only helpers. Never present on a blockchain-backed service. */
  demo?: {
    expireNow(): Promise<GameState>;
    reset(): Promise<GameState>;
  };
}
