//! Protocol constants. Changing any of these changes game rules; they are
//! deliberately compile-time values so an operator can never alter an active round.

pub const ROUND_DURATION_SECONDS: i64 = 86_400;
pub const MIN_DEPOSIT_LAMPORTS: u64 = 10_000_000; // 0.01 SOL
pub const LAMPORTS_PER_SOL: u64 = 1_000_000_000;
pub const PROGRAM_VERSION: u8 = 1;

pub const CONFIG_SEED: &[u8] = b"config";
pub const ROUND_SEED: &[u8] = b"round";
pub const VAULT_SEED: &[u8] = b"vault";

/// Sentinel for unset i64 timestamps (first_deposit_at etc. on a Waiting round).
pub const UNSET_TIMESTAMP: i64 = 0;
pub const FIRST_ROUND_ID: u64 = 1;
