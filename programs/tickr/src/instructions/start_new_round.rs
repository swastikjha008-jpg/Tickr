use crate::constants::*;
use crate::errors::TickrError;
use crate::events::*;
use crate::instructions::initialize_game::init_waiting_round;
use crate::state::*;
use anchor_lang::prelude::*;

#[derive(Accounts)]
#[instruction(new_round_id: u64)]
pub struct StartNewRound<'info> {
    /// Pays rent for the new round and vault.
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(mut, seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Account<'info, GameConfig>,

    #[account(
        seeds = [ROUND_SEED, config.current_round_id.to_le_bytes().as_ref()],
        bump = previous_round.bump,
        constraint = previous_round.round_id == config.current_round_id @ TickrError::InvalidAccountRelationship
    )]
    pub previous_round: Account<'info, RoundState>,

    #[account(
        init, payer = payer, space = 8 + RoundState::INIT_SPACE,
        seeds = [ROUND_SEED, new_round_id.to_le_bytes().as_ref()], bump
    )]
    pub new_round: Account<'info, RoundState>,

    #[account(
        init, payer = payer, space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, new_round_id.to_le_bytes().as_ref()], bump
    )]
    pub new_vault: Account<'info, Vault>,

    pub system_program: Program<'info, System>,
}

pub fn start_new_round_handler(ctx: Context<StartNewRound>, new_round_id: u64) -> Result<()> {
    require!(
        ctx.accounts.previous_round.status == RoundStatus::Settled,
        TickrError::PreviousRoundNotSettled
    );
    let next = ctx
        .accounts
        .config
        .current_round_id
        .checked_add(1)
        .ok_or(TickrError::ArithmeticOverflow)?;
    require!(new_round_id == next, TickrError::InvalidRound);

    init_waiting_round(
        &mut ctx.accounts.new_round,
        next,
        ctx.bumps.new_round,
        ctx.bumps.new_vault,
    );
    let vault = &mut ctx.accounts.new_vault;
    vault.round_id = next;
    vault.bump = ctx.bumps.new_vault;

    ctx.accounts.config.current_round_id = next;

    emit!(RoundCreated {
        round_id: next,
        round_address: ctx.accounts.new_round.key(),
        vault_address: ctx.accounts.new_vault.key(),
        timestamp: Clock::get()?.unix_timestamp,
    });
    Ok(())
}
