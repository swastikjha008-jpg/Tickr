use crate::constants::*;
use crate::errors::TickrError;
use crate::events::*;
use crate::state::*;
use crate::utils::*;
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct SettleRound<'info> {
    /// Anyone may pay the fee and trigger settlement; they cannot redirect the prize.
    pub fee_payer: Signer<'info>,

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

    /// CHECK: intentionally unchecked type (any system-owned wallet may win). Its key is
    /// pinned to `round.last_depositor`, and it only ever RECEIVES lamports.
    #[account(mut, address = round.last_depositor @ TickrError::InvalidWinner)]
    pub winner: UncheckedAccount<'info>,
}

pub fn settle_round_handler(ctx: Context<SettleRound>, expected_round_id: u64) -> Result<()> {
    let round = &mut ctx.accounts.round;
    require!(
        expected_round_id == round.round_id,
        TickrError::InvalidRound
    );

    let now = Clock::get()?.unix_timestamp;
    validate_settlement_window(round.status, round.expires_at, now, round.total_deposits)?;

    // Defence in depth against aliasing (winner can never legitimately be a PDA of ours).
    let winner_key = ctx.accounts.winner.key();
    require!(
        winner_key != ctx.accounts.vault.key()
            && winner_key != round.key()
            && winner_key != ctx.accounts.config.key(),
        TickrError::InvalidAccountAliasing
    );
    require!(winner_key != Pubkey::default(), TickrError::InvalidWinner);

    // Pay the RECORDED pot only; unsolicited vault transfers stay in the vault.
    let pot = round.total_pot_lamports;
    let vault_info = ctx.accounts.vault.to_account_info();
    let winner_info = ctx.accounts.winner.to_account_info();

    let rent_min = Rent::get()?.minimum_balance(vault_info.data_len());
    ensure_vault_covers(vault_info.lamports(), rent_min, pot)?;

    let new_vault = vault_info
        .lamports()
        .checked_sub(pot)
        .ok_or(TickrError::ArithmeticOverflow)?;
    let new_winner = winner_info
        .lamports()
        .checked_add(pot)
        .ok_or(TickrError::ArithmeticOverflow)?;
    // Vault is program-owned, so direct lamport mutation is the correct mechanism.
    **vault_info.try_borrow_mut_lamports()? = new_vault;
    **winner_info.try_borrow_mut_lamports()? = new_winner;

    round.status = RoundStatus::Settled;
    round.winner = winner_key;
    round.payout_lamports = pot;
    round.settled_at = now;

    emit!(RoundSettled {
        round_id: round.round_id,
        winner: winner_key,
        payout_lamports: pot,
        settled_at: now
    });
    Ok(())
}
