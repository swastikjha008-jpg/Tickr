use anchor_lang::prelude::*;

/// Per-round escrow. PDA seeds: ["vault", round_id.to_le_bytes()].
/// Owned by this program so settlement can debit lamports directly.
/// Its lamport balance = rent reserve + recorded pot + any unsolicited transfers.
#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub round_id: u64,
    pub bump: u8,
}
