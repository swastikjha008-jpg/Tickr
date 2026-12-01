import {
  Connection,
  PublicKey,
  SYSVAR_CLOCK_PUBKEY,
  Transaction,
} from "@solana/web3.js";
import type { NetworkConfig } from "@/lib/config/networks";
import {
  decodeClockUnixTimestamp,
  decodeGameConfig,
  decodeRound,
  depositIx,
  findConfigPda,
  findRoundPda,
  settleRoundIx,
  startNewRoundIx,
  type RoundAccount,
} from "@/lib/solana/program";
import { isUserRejection, programErrorFrom } from "@/lib/solana/errors";
import {
  GameServiceError,
  type GameService,
  type GameState,
  type WalletBridge,
} from "@/lib/types/game";

const GENESIS = {
  devnet: "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG",
  testnet: "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY",
  mainnet: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
} as const;

const POLL_MS = 6000;

interface Snapshot {
  state: GameState;
  round: RoundAccount;
  /** chain time minus local time, ms */
  clockOffsetMs: number;
}

/**
 * Wallet-backed implementation of GameService for the Tickr Anchor program.
 *
 * Safety properties:
 *  - Refuses to run if the RPC is Mainnet, or does not match the configured network.
 *  - Transactions are only ever signed by the wallet and submitted through OUR
 *    connection (never the wallet's), so they can only land on the configured cluster.
 *  - Expiry is read from the on-chain round and shifted by the chain clock offset;
 *    the program remains the authority on whether a deposit/settlement is valid.
 */
export function createSolanaGameService(config: NetworkConfig): GameService {
  const listeners = new Set<() => void>();
  let wallet: WalletBridge | null = null;
  let snapshot: Snapshot | null = null;
  let networkCheck: Promise<void> | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const connection = new Connection(config.rpcUrl, "confirmed");
  let programId: PublicKey | null = null;
  try {
    programId = config.programId ? new PublicKey(config.programId) : null;
  } catch {
    programId = null; // malformed id: surfaces as PROGRAM_NOT_CONFIGURED
  }

  const emit = () => listeners.forEach((l) => l());

  const requireProgram = (): PublicKey => {
    if (!programId) {
      throw new GameServiceError(
        "PROGRAM_NOT_CONFIGURED",
        "No program ID is configured. Set NEXT_PUBLIC_SOLANA_PROGRAM_ID to the deployed Tickr program.",
      );
    }
    return programId;
  };

  const assertNetwork = (): Promise<void> => {
    networkCheck ??= (async () => {
      let genesis: string;
      try {
        genesis = await connection.getGenesisHash();
      } catch {
        throw new GameServiceError("CONNECTION", "Could not reach the Solana RPC endpoint.");
      }
      if (genesis === GENESIS.mainnet) {
        throw new GameServiceError(
          "WRONG_NETWORK",
          "This RPC endpoint is Solana Mainnet. Tickr is Devnet-only and will not connect.",
        );
      }
      const expected = config.network === "devnet" ? GENESIS.devnet : config.network === "testnet" ? GENESIS.testnet : null;
      if (expected && genesis !== expected) {
        throw new GameServiceError("WRONG_NETWORK", `The configured RPC is not Solana ${config.label}.`);
      }
    })().catch((e) => {
      networkCheck = null; // allow retry on transient failures
      throw e;
    });
    return networkCheck;
  };

  const load = async (): Promise<Snapshot> => {
    const pid = requireProgram();
    await assertNetwork();
    try {
      const [configInfo, clockInfo] = await connection.getMultipleAccountsInfo(
        [findConfigPda(pid), SYSVAR_CLOCK_PUBKEY],
        "confirmed",
      );
      if (!configInfo) {
        const program = await connection.getAccountInfo(pid, "confirmed");
        throw program
          ? new GameServiceError(
              "NOT_INITIALIZED",
              "The Tickr program is deployed but the game has not been initialized yet.",
            )
          : new GameServiceError(
              "PROGRAM_NOT_DEPLOYED",
              `No program found at the configured ID on ${config.label}.`,
            );
      }
      const game = decodeGameConfig(configInfo.data);
      const roundInfo = await connection.getAccountInfo(findRoundPda(pid, game.currentRoundId), "confirmed");
      if (!roundInfo) throw new GameServiceError("CONNECTION", "Current round account is missing.");
      const round = decodeRound(roundInfo.data);

      const clockOffsetMs = clockInfo
        ? Number(decodeClockUnixTimestamp(clockInfo.data)) * 1000 - Date.now()
        : 0;
      const toLocalMs = (unixSeconds: bigint) => (unixSeconds === BigInt(0) ? null : Number(unixSeconds) * 1000 - clockOffsetMs);

      const expiresAt = toLocalMs(round.expiresAt);
      const hasDepositor = !round.lastDepositor.equals(PublicKey.default);
      let status: GameState["status"] =
        round.status === "waiting" ? "idle" : round.status === "settled" ? "settled" : "active";
      if (status === "active" && expiresAt !== null && expiresAt <= Date.now()) status = "expired";

      const state: GameState = {
        roundId: Number(round.roundId),
        totalPotLamports: round.totalPotLamports,
        lastDepositor: hasDepositor ? round.lastDepositor.toBase58() : null,
        lastDepositLamports: round.lastDepositLamports,
        lastDepositAt: toLocalMs(round.lastDepositAt),
        expiresAt,
        totalDeposits: Number(round.totalDeposits),
        status,
      };
      snapshot = { state, round, clockOffsetMs };
      return snapshot;
    } catch (e) {
      if (e instanceof GameServiceError) throw e;
      throw new GameServiceError("CONNECTION", "Could not read the game from Solana. Check your connection.");
    }
  };

  const requireWallet = () => {
    if (!wallet?.publicKey) {
      throw new GameServiceError("WALLET_REQUIRED", "Connect a wallet to continue.");
    }
    if (!wallet.signTransaction) {
      throw new GameServiceError("WALLET_UNSUPPORTED", "This wallet cannot sign transactions for Tickr.");
    }
    return { publicKey: wallet.publicKey, signTransaction: wallet.signTransaction };
  };

  /** Simulate (for readable program errors), have the wallet sign, send via our RPC, confirm. */
  const execute = async (build: (snap: Snapshot, signer: PublicKey) => Transaction["instructions"][number]): Promise<GameState> => {
    const { publicKey, signTransaction } = requireWallet();
    const snap = await load();
    const latest = await connection.getLatestBlockhash("confirmed");
    const tx = new Transaction({
      feePayer: publicKey,
      blockhash: latest.blockhash,
      lastValidBlockHeight: latest.lastValidBlockHeight,
    }).add(build(snap, publicKey));

    const sim = await connection.simulateTransaction(tx);
    if (sim.value.err) throw programErrorFrom(sim.value);

    let signed: Transaction;
    try {
      signed = await signTransaction(tx);
    } catch (e) {
      if (isUserRejection(e)) {
        throw new GameServiceError("WALLET_REJECTED", "Transaction cancelled in your wallet.");
      }
      throw new GameServiceError("TRANSACTION_FAILED", "Your wallet could not sign the transaction.");
    }

    let signature: string;
    try {
      signature = await connection.sendRawTransaction(signed.serialize(), { preflightCommitment: "confirmed" });
    } catch {
      throw new GameServiceError("TRANSACTION_FAILED", "The network rejected the transaction. Please try again.");
    }

    const confirmation = await connection.confirmTransaction(
      { signature, blockhash: latest.blockhash, lastValidBlockHeight: latest.lastValidBlockHeight },
      "confirmed",
    );
    if (confirmation.value.err) throw programErrorFrom({ err: confirmation.value.err });

    const next = await load();
    emit();
    return next.state;
  };

  return {
    mode: "solana",

    async getState() {
      return (await load()).state;
    },

    deposit(lamports) {
      const pid = requireProgram();
      return execute((snap, signer) =>
        depositIx({ programId: pid, depositor: signer, roundId: snap.round.roundId, amountLamports: lamports }),
      );
    },

    settle() {
      const pid = requireProgram();
      return execute((snap, signer) => {
        if (snap.state.status === "settled") {
          throw new GameServiceError("ROUND_SETTLED", "This round is already settled.");
        }
        return settleRoundIx({ programId: pid, feePayer: signer, roundId: snap.round.roundId, winner: snap.round.lastDepositor });
      });
    },

    startNewRound() {
      const pid = requireProgram();
      return execute((snap, signer) =>
        startNewRoundIx({ programId: pid, payer: signer, currentRoundId: snap.round.roundId }),
      );
    },

    subscribe(listener) {
      listeners.add(listener);
      if (!timer) timer = setInterval(emit, POLL_MS);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    },

    walletAddress() {
      return wallet?.publicKey?.toBase58() ?? null;
    },

    setWallet(next) {
      const prev = wallet?.publicKey?.toBase58() ?? null;
      wallet = next;
      if (prev !== (next?.publicKey?.toBase58() ?? null)) emit();
    },
  };
}
