use anchor_lang::prelude::*;

#[error_code]
pub enum TickrError {
    #[msg("Deposit amount must be greater than zero")]
    InvalidDepositAmount,
    #[msg("Deposit is below the minimum of 0.01 SOL")]
    DepositBelowMinimum,
    #[msg("Round id does not match the current round")]
    InvalidRound,
    #[msg("Round is not in a valid status for this action")]
    InvalidRoundStatus,
    #[msg("Round has expired and can no longer accept deposits")]
    RoundExpired,
    #[msg("Round has not expired yet")]
    RoundNotExpired,
    #[msg("Round has already been settled")]
    RoundAlreadySettled,
    #[msg("Round has no deposits")]
    NoDeposits,
    #[msg("Recipient is not the last depositor")]
    InvalidWinner,
    #[msg("Vault account is invalid")]
    InvalidVault,
    #[msg("Vault does not hold the recorded pot plus its rent reserve")]
    InsufficientVaultBalance,
    #[msg("Arithmetic overflow")]
    ArithmeticOverflow,
    #[msg("Signer is not the authorised bootstrap authority")]
    InvalidAuthority,
    #[msg("Previous round has not been settled")]
    PreviousRoundNotSettled,
    #[msg("Account relationship validation failed")]
    InvalidAccountRelationship,
    #[msg("Unsafe account aliasing detected")]
    InvalidAccountAliasing,
}
