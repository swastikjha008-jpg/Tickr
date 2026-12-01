use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum RoundStatus {
    Waiting,
    Active,
    Settled,
}

/// PDA seeds: ["round", round_id.to_le_bytes()].
/// Unset sentinels: Pubkey::default() for last_depositor/winner; 0 for numerics/timestamps.
#[account]
#[derive(InitSpace)]
pub struct RoundState {
    pub round_id: u64,
    pub total_pot_lamports: u64,
    pub last_depositor: Pubkey,
    pub last_deposit_lamports: u64,
    pub first_deposit_at: i64,
    pub last_deposit_at: i64,
    pub expires_at: i64,
    pub total_deposits: u64,
    pub status: RoundStatus,
    pub winner: Pubkey,
    pub payout_lamports: u64,
    pub settled_at: i64,
    pub bump: u8,
    pub vault_bump: u8,
}
