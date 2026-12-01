use crate::constants::*;
use crate::errors::TickrError;
use crate::events::*;
use crate::state::*;
use crate::utils::*;
use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub depositor: Signer<'info>,

    #[account(seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Account<'info, GameConfig>,

    #[account(
        mut,
        seeds = [ROUND_SEED, config.current_round_id.to_le_bytes().as_ref()],
        bump = round.bump,
        constraint = round.round_id == config.current_round_id @ TickrError::InvalidAccountRelationship
    )]
    pub round: Account<'info, RoundState>,

    #[account(
        mut,
        seeds = [VAULT_SEED, round.round_id.to_le_bytes().as_ref()],
        bump = vault.bump,
        constraint = vault.round_id == round.round_id @ TickrError::InvalidAccountRelationship,
        constraint = vault.bump == round.vault_bump @ TickrError::InvalidVault
    )]
    pub vault: Account<'info, Vault>,

    pub system_program: Program<'info, System>,
}

pub fn deposit_handler(
    ctx: Context<Deposit>,
    amount_lamports: u64,
    expected_round_id: u64,
) -> Result<()> {
    let round = &mut ctx.accounts.round;
    require!(
        expected_round_id == round.round_id,
        TickrError::InvalidRound
    );
    validate_deposit_amount(amount_lamports)?;

    let now = Clock::get()?.unix_timestamp;
    validate_deposit_window(round.status, round.expires_at, now)?;

    // Compute everything with checked math BEFORE moving funds.
    let new_pot = round
        .total_pot_lamports
        .checked_add(amount_lamports)
        .ok_or(TickrError::ArithmeticOverflow)?;
    let new_total = round
        .total_deposits
        .checked_add(1)
        .ok_or(TickrError::ArithmeticOverflow)?;
    let new_expiry = compute_expiry(now)?;

    transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.depositor.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
            },
        ),
        amount_lamports,
    )?;

    if round.status == RoundStatus::Waiting {
        round.first_deposit_at = now;
    }
    round.total_pot_lamports = new_pot;
    round.last_depositor = ctx.accounts.depositor.key();
    round.last_deposit_lamports = amount_lamports;
    round.last_deposit_at = now;
    round.expires_at = new_expiry;
    round.total_deposits = new_total;
    round.status = RoundStatus::Active;

    emit!(DepositReceived {
        round_id: round.round_id,
        depositor: round.last_depositor,
        amount_lamports,
        total_pot_lamports: new_pot,
        expires_at: new_expiry,
        timestamp: now,
        total_deposits: new_total,
    });
    Ok(())
}
