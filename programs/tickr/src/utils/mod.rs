//! Pure, side-effect-free game logic. Unit-testable on the host with `cargo test`.
use crate::constants::*;
use crate::errors::TickrError;
use crate::state::RoundStatus;
use anchor_lang::prelude::*;

/// Status as derived from the chain clock. `Expired` is never stored.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum DerivedStatus {
    Waiting,
    Active,
    Expired,
    Settled,
}

pub fn derive_status(status: RoundStatus, expires_at: i64, now: i64) -> DerivedStatus {
    match status {
        RoundStatus::Waiting => DerivedStatus::Waiting,
        RoundStatus::Settled => DerivedStatus::Settled,
        RoundStatus::Active if now >= expires_at => DerivedStatus::Expired,
        RoundStatus::Active => DerivedStatus::Active,
    }
}

pub fn compute_expiry(now: i64) -> Result<i64> {
    now.checked_add(ROUND_DURATION_SECONDS)
        .ok_or_else(|| error!(TickrError::ArithmeticOverflow))
}

pub fn validate_deposit_amount(amount: u64) -> Result<()> {
    require!(amount > 0, TickrError::InvalidDepositAmount);
    require!(
        amount >= MIN_DEPOSIT_LAMPORTS,
        TickrError::DepositBelowMinimum
    );
    Ok(())
}

/// Deposits are only valid while Waiting or Active-and-unexpired.
pub fn validate_deposit_window(status: RoundStatus, expires_at: i64, now: i64) -> Result<()> {
    match derive_status(status, expires_at, now) {
        DerivedStatus::Waiting | DerivedStatus::Active => Ok(()),
        DerivedStatus::Expired => err!(TickrError::RoundExpired),
        DerivedStatus::Settled => err!(TickrError::RoundAlreadySettled),
    }
}

/// Settlement is only valid for an Active round that has reached expiry.
pub fn validate_settlement_window(
    status: RoundStatus,
    expires_at: i64,
    now: i64,
    total_deposits: u64,
) -> Result<()> {
    match status {
        RoundStatus::Settled => return err!(TickrError::RoundAlreadySettled),
        RoundStatus::Waiting => return err!(TickrError::NoDeposits),
        RoundStatus::Active => {}
    }
    require!(total_deposits > 0, TickrError::NoDeposits);
    require!(now >= expires_at, TickrError::RoundNotExpired);
    Ok(())
}

/// Vault must hold the recorded pot on top of its rent reserve.
pub fn ensure_vault_covers(vault_lamports: u64, rent_minimum: u64, pot: u64) -> Result<()> {
    let required = rent_minimum
        .checked_add(pot)
        .ok_or_else(|| error!(TickrError::ArithmeticOverflow))?;
    require!(
        vault_lamports >= required,
        TickrError::InsufficientVaultBalance
    );
    Ok(())
}

#[cfg(test)]
mod tests;
