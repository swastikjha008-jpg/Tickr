use anchor_lang::prelude::*;

/// Global singleton. PDA seeds: ["config"].
/// The authority has NO power over funds, winners or expiry; it is recorded only
/// for transparency (who bootstrapped the game).
#[account]
#[derive(InitSpace)]
pub struct GameConfig {
    pub version: u8,
    pub authority: Pubkey,
    pub current_round_id: u64,
    pub bump: u8,
}
