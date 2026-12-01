import { getNetworkConfig, type NetworkConfig } from "@/lib/config/networks";
import type { GameService, WalletBridge } from "@/lib/types/game";
import { createMockGameService } from "./mock-game-service";

export { ROUND_DURATION_MS } from "./mock-game-service";

let instance: GameService | null = null;

/**
 * The on-chain service pulls in @solana/web3.js, so it is loaded on first use.
 * Demo mode never downloads it.
 */
function createLazySolanaService(config: NetworkConfig): GameService {
  const listeners = new Set<() => void>();
  let wallet: WalletBridge | null = null;
  let real: GameService | null = null;
  let loading: Promise<GameService> | null = null;

  const emit = () => listeners.forEach((l) => l());

  const ready = (): Promise<GameService> => {
    loading ??= import("./solana-game-service").then(({ createSolanaGameService }) => {
      const svc = createSolanaGameService(config);
      svc.setWallet?.(wallet);
      svc.subscribe(emit);
      real = svc;
      return svc;
    });
    return loading;
  };

  return {
    mode: "solana",
    async getState() {
      return (await ready()).getState();
    },
    async deposit(lamports) {
      return (await ready()).deposit(lamports);
    },
    async settle() {
      return (await ready()).settle();
    },
    async startNewRound() {
      return (await ready()).startNewRound();
    },
    subscribe(listener) {
      listeners.add(listener);
      void ready();
      return () => {
        listeners.delete(listener);
      };
    },
    walletAddress() {
      return wallet?.publicKey?.toBase58() ?? null;
    },
    setWallet(next) {
      wallet = next;
      if (real) real.setWallet?.(next);
      else emit();
    },
  };
}

/** Returns the active game service. Swap the implementation here to change backends. */
export function getGameService(): GameService {
  if (!instance) {
    const config = getNetworkConfig();
    instance = config.mode === "solana" ? createLazySolanaService(config) : createMockGameService();
  }
  return instance;
}
