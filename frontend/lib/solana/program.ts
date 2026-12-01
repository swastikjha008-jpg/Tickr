/**
 * Typed client for the Tickr Anchor program (programs/tickr).
 *
 * Everything here is pure (no network). Layouts mirror the Rust account structs
 * and instruction argument order exactly; discriminators are the standard Anchor
 * sha256("<namespace>:<name>")[..8] values.
 */
import {
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";

export const CONFIG_SEED = "config";
export const ROUND_SEED = "round";
export const VAULT_SEED = "vault";
export const FIRST_ROUND_ID = BigInt(1);

const IX = {
  initializeGame: [44, 62, 102, 247, 126, 208, 130, 215],
  deposit: [242, 35, 198, 137, 82, 225, 242, 182],
  settleRound: [40, 101, 18, 1, 31, 129, 52, 77],
  startNewRound: [180, 48, 50, 160, 186, 163, 79, 185],
} as const;

export const ACCOUNT_DISCRIMINATORS = {
  GameConfig: [45, 146, 146, 33, 170, 69, 96, 133],
  RoundState: [153, 242, 39, 64, 102, 34, 239, 11],
  Vault: [211, 8, 232, 43, 2, 152, 117, 119],
} as const;

export type OnChainRoundStatus = "waiting" | "active" | "settled";

export interface GameConfigAccount {
  version: number;
  authority: PublicKey;
  currentRoundId: bigint;
  bump: number;
}

export interface RoundAccount {
  roundId: bigint;
  totalPotLamports: bigint;
  lastDepositor: PublicKey;
  lastDepositLamports: bigint;
  /** Unix seconds; 0 = unset. */
  firstDepositAt: bigint;
  lastDepositAt: bigint;
  expiresAt: bigint;
  totalDeposits: bigint;
  status: OnChainRoundStatus;
  winner: PublicKey;
  payoutLamports: bigint;
  settledAt: bigint;
  bump: number;
  vaultBump: number;
}

// ---- PDAs -----------------------------------------------------------------

const u64le = (n: bigint): Uint8Array => {
  const out = new Uint8Array(8);
  new DataView(out.buffer).setBigUint64(0, n, true);
  return out;
};

const utf8 = (s: string) => new TextEncoder().encode(s);

export function findConfigPda(programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([utf8(CONFIG_SEED)], programId)[0];
}
export function findRoundPda(programId: PublicKey, roundId: bigint): PublicKey {
  return PublicKey.findProgramAddressSync([utf8(ROUND_SEED), u64le(roundId)], programId)[0];
}
export function findVaultPda(programId: PublicKey, roundId: bigint): PublicKey {
  return PublicKey.findProgramAddressSync([utf8(VAULT_SEED), u64le(roundId)], programId)[0];
}

// ---- Instructions ---------------------------------------------------------

function data(discriminator: readonly number[], ...args: bigint[]): Buffer {
  const buf = Buffer.alloc(8 + args.length * 8);
  buf.set(discriminator, 0);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  args.forEach((a, i) => view.setBigUint64(8 + i * 8, a, true));
  return buf;
}

export function depositIx(args: {
  programId: PublicKey;
  depositor: PublicKey;
  roundId: bigint;
  amountLamports: bigint;
}): TransactionInstruction {
  const { programId, depositor, roundId, amountLamports } = args;
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: depositor, isSigner: true, isWritable: true },
      { pubkey: findConfigPda(programId), isSigner: false, isWritable: false },
      { pubkey: findRoundPda(programId, roundId), isSigner: false, isWritable: true },
      { pubkey: findVaultPda(programId, roundId), isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: data(IX.deposit, amountLamports, roundId),
  });
}

export function settleRoundIx(args: {
  programId: PublicKey;
  feePayer: PublicKey;
  roundId: bigint;
  winner: PublicKey;
}): TransactionInstruction {
  const { programId, feePayer, roundId, winner } = args;
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: feePayer, isSigner: true, isWritable: false },
      { pubkey: findConfigPda(programId), isSigner: false, isWritable: false },
      { pubkey: findRoundPda(programId, roundId), isSigner: false, isWritable: true },
      { pubkey: findVaultPda(programId, roundId), isSigner: false, isWritable: true },
      { pubkey: winner, isSigner: false, isWritable: true },
    ],
    data: data(IX.settleRound, roundId),
  });
}

export function startNewRoundIx(args: {
  programId: PublicKey;
  payer: PublicKey;
  currentRoundId: bigint;
}): TransactionInstruction {
  const { programId, payer, currentRoundId } = args;
  const newRoundId = currentRoundId + BigInt(1);
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: findConfigPda(programId), isSigner: false, isWritable: true },
      { pubkey: findRoundPda(programId, currentRoundId), isSigner: false, isWritable: false },
      { pubkey: findRoundPda(programId, newRoundId), isSigner: false, isWritable: true },
      { pubkey: findVaultPda(programId, newRoundId), isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: data(IX.startNewRound, newRoundId),
  });
}

const BPF_LOADER_UPGRADEABLE = new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111");

/** Only the program's upgrade authority can initialize (see scripts/initialize-game.ts). */
export function initializeGameIx(args: {
  programId: PublicKey;
  authority: PublicKey;
}): TransactionInstruction {
  const { programId, authority } = args;
  const programData = PublicKey.findProgramAddressSync([programId.toBytes()], BPF_LOADER_UPGRADEABLE)[0];
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: authority, isSigner: true, isWritable: true },
      { pubkey: findConfigPda(programId), isSigner: false, isWritable: true },
      { pubkey: findRoundPda(programId, FIRST_ROUND_ID), isSigner: false, isWritable: true },
      { pubkey: findVaultPda(programId, FIRST_ROUND_ID), isSigner: false, isWritable: true },
      { pubkey: programId, isSigner: false, isWritable: false },
      { pubkey: programData, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: data(IX.initializeGame),
  });
}

// ---- Account decoding -----------------------------------------------------

function checkDiscriminator(bytes: Uint8Array, expected: readonly number[], name: string) {
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== expected[i]) throw new Error(`Not a ${name} account`);
  }
}

class Reader {
  private view: DataView;
  private offset = 8; // skip discriminator
  constructor(private bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  u8() {
    return this.view.getUint8(this.offset++);
  }
  u64() {
    const v = this.view.getBigUint64(this.offset, true);
    this.offset += 8;
    return v;
  }
  i64() {
    const v = this.view.getBigInt64(this.offset, true);
    this.offset += 8;
    return v;
  }
  pubkey() {
    const v = new PublicKey(this.bytes.slice(this.offset, this.offset + 32));
    this.offset += 32;
    return v;
  }
}

export const GAME_CONFIG_SIZE = 8 + 1 + 32 + 8 + 1;
export const ROUND_STATE_SIZE = 8 + 8 + 8 + 32 + 8 + 8 + 8 + 8 + 8 + 1 + 32 + 8 + 8 + 1 + 1;

export function decodeGameConfig(bytes: Uint8Array): GameConfigAccount {
  if (bytes.length < GAME_CONFIG_SIZE) throw new Error("GameConfig account is too small");
  checkDiscriminator(bytes, ACCOUNT_DISCRIMINATORS.GameConfig, "GameConfig");
  const r = new Reader(bytes);
  return { version: r.u8(), authority: r.pubkey(), currentRoundId: r.u64(), bump: r.u8() };
}

const STATUS_BY_TAG: OnChainRoundStatus[] = ["waiting", "active", "settled"];

export function decodeRound(bytes: Uint8Array): RoundAccount {
  if (bytes.length < ROUND_STATE_SIZE) throw new Error("RoundState account is too small");
  checkDiscriminator(bytes, ACCOUNT_DISCRIMINATORS.RoundState, "RoundState");
  const r = new Reader(bytes);
  const roundId = r.u64();
  const totalPotLamports = r.u64();
  const lastDepositor = r.pubkey();
  const lastDepositLamports = r.u64();
  const firstDepositAt = r.i64();
  const lastDepositAt = r.i64();
  const expiresAt = r.i64();
  const totalDeposits = r.u64();
  const tag = r.u8();
  const status = STATUS_BY_TAG[tag];
  if (!status) throw new Error(`Unknown round status ${tag}`);
  const winner = r.pubkey();
  const payoutLamports = r.u64();
  const settledAt = r.i64();
  return {
    roundId,
    totalPotLamports,
    lastDepositor,
    lastDepositLamports,
    firstDepositAt,
    lastDepositAt,
    expiresAt,
    totalDeposits,
    status,
    winner,
    payoutLamports,
    settledAt,
    bump: r.u8(),
    vaultBump: r.u8(),
  };
}

/** Unix seconds from the Clock sysvar account data (offset 32). */
export function decodeClockUnixTimestamp(bytes: Uint8Array): bigint {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getBigInt64(32, true);
}
