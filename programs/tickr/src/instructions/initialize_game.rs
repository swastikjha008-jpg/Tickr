use crate::constants::*;
use crate::errors::TickrError;
use crate::events::*;
use crate::program::Tickr;
use crate::state::*;
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct InitializeGame<'info> {
    /// Bootstrap authority AND payer. Must be the program's upgrade authority, which
    /// prevents anyone else front-running initialization after deployment.
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init, payer = authority, space = 8 + GameConfig::INIT_SPACE,
        seeds = [CONFIG_SEED], bump
    )]
    pub config: Account<'info, GameConfig>,

    #[account(
        init, payer = authority, space = 8 + RoundState::INIT_SPACE,
        seeds = [ROUND_SEED, FIRST_ROUND_ID.to_le_bytes().as_ref()], bump
    )]
    pub round: Account<'info, RoundState>,

    #[account(
        init, payer = authority, space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, FIRST_ROUND_ID.to_le_bytes().as_ref()], bump
    )]
    pub vault: Account<'info, Vault>,

    #[account(constraint = program.programdata_address()? == Some(program_data.key()) @ TickrError::InvalidAuthority)]
    pub program: Program<'info, Tickr>,

    #[account(constraint = program_data.upgrade_authority_address == Some(authority.key()) @ TickrError::InvalidAuthority)]
    pub program_data: Account<'info, ProgramData>,

    pub system_program: Program<'info, System>,
}

pub fn initialize_game_handler(ctx: Context<InitializeGame>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;

    let config = &mut ctx.accounts.config;
    config.version = PROGRAM_VERSION;
    config.authority = ctx.accounts.authority.key();
    config.current_round_id = FIRST_ROUND_ID;
    config.bump = ctx.bumps.config;

    let round = &mut ctx.accounts.round;
    init_waiting_round(round, FIRST_ROUND_ID, ctx.bumps.round, ctx.bumps.vault);

    let vault = &mut ctx.accounts.vault;
    vault.round_id = FIRST_ROUND_ID;
    vault.bump = ctx.bumps.vault;

    emit!(GameInitialized {
        authority: config.authority,
        version: PROGRAM_VERSION,
        timestamp: now
    });
    emit!(RoundCreated {
        round_id: FIRST_ROUND_ID,
        round_address: round.key(),
        vault_address: vault.key(),
        timestamp: now,
    });
    Ok(())
}

/// Shared by initialize_game and start_new_round.
pub fn init_waiting_round(round: &mut RoundState, round_id: u64, bump: u8, vault_bump: u8) {
    round.round_id = round_id;
    round.total_pot_lamports = 0;
    round.last_depositor = Pubkey::default();
    round.last_deposit_lamports = 0;
    round.first_deposit_at = UNSET_TIMESTAMP;
    round.last_deposit_at = UNSET_TIMESTAMP;
    round.expires_at = UNSET_TIMESTAMP;
    round.total_deposits = 0;
    round.status = RoundStatus::Waiting;
    round.winner = Pubkey::default();
    round.payout_lamports = 0;
    round.settled_at = UNSET_TIMESTAMP;
    round.bump = bump;
    round.vault_bump = vault_bump;
}
