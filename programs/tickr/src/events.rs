use anchor_lang::prelude::*;

#[event]
pub struct GameInitialized {
    pub authority: Pubkey,
    pub version: u8,
    pub timestamp: i64,
}

#[event]
pub struct RoundCreated {
    pub round_id: u64,
    pub round_address: Pubkey,
    pub vault_address: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct DepositReceived {
    pub round_id: u64,
    pub depositor: Pubkey,
    pub amount_lamports: u64,
    pub total_pot_lamports: u64,
    pub expires_at: i64,
    pub timestamp: i64,
    pub total_deposits: u64,
}

#[event]
pub struct RoundSettled {
    pub round_id: u64,
    pub winner: Pubkey,
    pub payout_lamports: u64,
    pub settled_at: i64,
}
