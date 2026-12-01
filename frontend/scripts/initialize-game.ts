/**
 * One-time bootstrap: creates the config, round 1 and vault 1 accounts.
 * Must be signed by the program's UPGRADE AUTHORITY (enforced on-chain).
 *
 *   pnpm init-game
 *
 * Env (falls back to NEXT_PUBLIC_* from .env.local):
 *   SOLANA_RPC_URL   default https://api.devnet.solana.com
 *   PROGRAM_ID       the deployed Tickr program id
 *   KEYPAIR          path to the upgrade-authority keypair (default ~/.config/solana/id.json)
 */
import { Connection, Keypair, PublicKey, Transaction } from "@solana/web3.js";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { findConfigPda, initializeGameIx } from "../lib/solana/program";

const MAINNET_GENESIS = "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d";

function loadEnvLocal() {
  const file = join(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  loadEnvLocal();
  const rpc = process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";
  const programIdStr = process.env.PROGRAM_ID || process.env.NEXT_PUBLIC_SOLANA_PROGRAM_ID;
  if (!programIdStr) throw new Error("Set PROGRAM_ID (or NEXT_PUBLIC_SOLANA_PROGRAM_ID) to the deployed program id.");
  const programId = new PublicKey(programIdStr);
  const keypairPath = process.env.KEYPAIR || join(homedir(), ".config", "solana", "id.json");
  const authority = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(keypairPath, "utf8"))));

  const connection = new Connection(rpc, "confirmed");
  if ((await connection.getGenesisHash()) === MAINNET_GENESIS) {
    throw new Error("Refusing to run: this RPC is Solana Mainnet. Tickr is Devnet-only.");
  }
  if (!(await connection.getAccountInfo(programId))) {
    throw new Error(`No program found at ${programId.toBase58()} on ${rpc}. Deploy it first.`);
  }
  if (await connection.getAccountInfo(findConfigPda(programId))) {
    console.log("Game is already initialized. Nothing to do.");
    return;
  }

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
  const tx = new Transaction({ feePayer: authority.publicKey, blockhash, lastValidBlockHeight }).add(
    initializeGameIx({ programId, authority: authority.publicKey }),
  );
  tx.sign(authority);
  const signature = await connection.sendRawTransaction(tx.serialize());
  await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
  console.log(`Initialized game on ${rpc}\n  program   ${programId.toBase58()}\n  signature ${signature}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
