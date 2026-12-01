//! Tickr: non-custodial, last-depositor-wins SOL jackpot.
//! Devnet / localnet only. NOT audited. See SECURITY.md.
use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;
pub mod utils;

use instructions::*;

// PLACEHOLDER program id. Generate your own keypair and run `anchor keys sync`.
declare_id!("9KGNiFLZ1n2GWWfFt3cgv2kykQDSeVqnTgGJFyZpH38B");

#[program]
pub mod tickr {
    use super::*;

    pub fn initialize_game(ctx: Context<InitializeGame>) -> Result<()> {
        instructions::initialize_game::initialize_game_handler(ctx)
    }

    pub fn deposit(
        ctx: Context<Deposit>,
        amount_lamports: u64,
        expected_round_id: u64,
    ) -> Result<()> {
        instructions::deposit::deposit_handler(ctx, amount_lamports, expected_round_id)
    }

    pub fn settle_round(ctx: Context<SettleRound>, expected_round_id: u64) -> Result<()> {
        instructions::settle_round::settle_round_handler(ctx, expected_round_id)
    }

    pub fn start_new_round(ctx: Context<StartNewRound>, new_round_id: u64) -> Result<()> {
        instructions::start_new_round::start_new_round_handler(ctx, new_round_id)
    }
}
