import type { GameMode } from "@/lib/types/game";

export type SolanaNetwork = "devnet" | "testnet" | "localnet";

export interface NetworkConfig {
  mode: GameMode;
  network: SolanaNetwork;
  rpcUrl: string;
  /** null until a program is actually deployed. */
  programId: string | null;
  /** True when a mainnet value was supplied and ignored. */
  mainnetBlocked: boolean;
  label: string;
}

const DEFAULT_RPC = "https://api.devnet.solana.com";
const BASE58_PROGRAM_ID = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function parseMode(value: string | undefined): GameMode {
  return value === "solana" ? "solana" : "demo";
}

function parseNetwork(value: string | undefined): {
  network: SolanaNetwork;
  mainnetBlocked: boolean;
} {
  const v = (value ?? "devnet").trim().toLowerCase();
  if (v === "mainnet" || v === "mainnet-beta") {
    return { network: "devnet", mainnetBlocked: true };
  }
  if (v === "testnet" || v === "localnet") {
    return { network: v, mainnetBlocked: false };
  }
  return { network: "devnet", mainnetBlocked: false };
}

function parseRpc(value: string | undefined): string {
  const v = (value ?? "").trim();
  if (!v) return DEFAULT_RPC;
  try {
    const url = new URL(v);
    if (url.protocol === "https:" || url.protocol === "http:") return v;
  } catch {
    /* fall through */
  }
  return DEFAULT_RPC;
}

function parseProgramId(value: string | undefined): string | null {
  const v = (value ?? "").trim();
  return BASE58_PROGRAM_ID.test(v) ? v : null;
}

function build(): NetworkConfig {
  // NEXT_PUBLIC_* values must be referenced literally so Next can inline them.
  const mode = parseMode(process.env.NEXT_PUBLIC_GAME_MODE);
  const { network, mainnetBlocked } = parseNetwork(
    process.env.NEXT_PUBLIC_SOLANA_NETWORK,
  );
  const rpcUrl = parseRpc(process.env.NEXT_PUBLIC_SOLANA_RPC_URL);
  const programId = parseProgramId(process.env.NEXT_PUBLIC_SOLANA_PROGRAM_ID);
  const label =
    mode === "demo"
      ? "Demo"
      : network === "devnet"
        ? "Devnet"
        : network === "testnet"
          ? "Testnet"
          : "Localnet";
  return { mode, network, rpcUrl, programId, mainnetBlocked, label };
}

export const networkConfig: NetworkConfig = build();

export function getNetworkConfig(): NetworkConfig {
  return networkConfig;
}
