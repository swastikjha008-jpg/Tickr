use super::*;
use proptest::prelude::*;

#[test]
fn status_derivation() {
    assert_eq!(
        derive_status(RoundStatus::Waiting, 0, 999),
        DerivedStatus::Waiting
    );
    assert_eq!(
        derive_status(RoundStatus::Active, 100, 99),
        DerivedStatus::Active
    );
    assert_eq!(
        derive_status(RoundStatus::Active, 100, 100),
        DerivedStatus::Expired
    );
    assert_eq!(
        derive_status(RoundStatus::Active, 100, 101),
        DerivedStatus::Expired
    );
    assert_eq!(
        derive_status(RoundStatus::Settled, 100, 0),
        DerivedStatus::Settled
    );
}

#[test]
fn expiry_calculation() {
    assert_eq!(compute_expiry(1_000).unwrap(), 87_400);
    assert!(compute_expiry(i64::MAX).is_err());
}

#[test]
fn deposit_amount_rules() {
    assert!(validate_deposit_amount(0).is_err());
    assert!(validate_deposit_amount(MIN_DEPOSIT_LAMPORTS - 1).is_err());
    assert!(validate_deposit_amount(MIN_DEPOSIT_LAMPORTS).is_ok());
    assert!(validate_deposit_amount(u64::MAX).is_ok());
}

#[test]
fn deposit_window_boundaries() {
    let a = RoundStatus::Active;
    assert!(validate_deposit_window(RoundStatus::Waiting, 0, 5).is_ok());
    assert!(validate_deposit_window(a, 100, 99).is_ok()); // one second before
    assert!(validate_deposit_window(a, 100, 100).is_err()); // exactly at expiry
    assert!(validate_deposit_window(a, 100, 101).is_err());
    assert!(validate_deposit_window(RoundStatus::Settled, 100, 0).is_err());
}

#[test]
fn settlement_window_boundaries() {
    let a = RoundStatus::Active;
    assert!(validate_settlement_window(a, 100, 99, 1).is_err());
    assert!(validate_settlement_window(a, 100, 100, 1).is_ok()); // exact expiry
    assert!(validate_settlement_window(a, 100, 100, 0).is_err());
    assert!(validate_settlement_window(RoundStatus::Waiting, 0, 100, 0).is_err());
    assert!(validate_settlement_window(RoundStatus::Settled, 100, 200, 1).is_err());
}

#[test]
fn vault_coverage() {
    assert!(ensure_vault_covers(1_000, 100, 900).is_ok());
    assert!(ensure_vault_covers(999, 100, 900).is_err());
    assert!(ensure_vault_covers(u64::MAX, u64::MAX, 1).is_err()); // overflow handled
}

#[test]
fn constants_sane() {
    assert_eq!(MIN_DEPOSIT_LAMPORTS, LAMPORTS_PER_SOL / 100);
    assert_eq!(ROUND_DURATION_SECONDS, 24 * 60 * 60);
}

#[test]
fn account_sizes() {
    use crate::state::*;
    assert_eq!(GameConfig::INIT_SPACE, 1 + 32 + 8 + 1);
    assert_eq!(Vault::INIT_SPACE, 8 + 1);
    assert_eq!(
        RoundState::INIT_SPACE,
        8 + 8 + 32 + 8 + 8 + 8 + 8 + 8 + 1 + 32 + 8 + 8 + 1 + 1
    );
}

proptest! {
    // Simulates a chronological deposit sequence against the pure model.
    #[test]
    fn deposits_conserve_pot_and_expiry_never_decreases(
        deltas in proptest::collection::vec((1i64..86_000, MIN_DEPOSIT_LAMPORTS..1_000_000_000_000u64), 1..50)
    ) {
        let mut now = 1_000_000i64;
        let mut pot: u64 = 0;
        let mut sum: u64 = 0;
        let mut expiry = 0i64;
        let mut status = RoundStatus::Waiting;
        for (dt, amt) in deltas {
            now += dt;
            prop_assert!(validate_deposit_window(status, expiry, now).is_ok());
            let new_expiry = compute_expiry(now).unwrap();
            prop_assert!(new_expiry >= expiry);
            expiry = new_expiry;
            pot = pot.checked_add(amt).unwrap();
            sum += amt;
            status = RoundStatus::Active;
        }
        prop_assert_eq!(pot, sum);
        prop_assert!(validate_deposit_window(status, expiry, expiry).is_err());
        prop_assert!(validate_deposit_window(status, expiry, expiry + 1).is_err());
        prop_assert!(validate_settlement_window(status, expiry, expiry, 1).is_ok());
    }
}
