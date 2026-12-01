//! LiteSVM integration tests. Requires the compiled SBF program:
//!   anchor build   (produces target/deploy/tickr.so)
//! Override the location with TICKR_SO=/path/to/tickr.so
use anchor_lang::{AccountDeserialize, InstructionData, ToAccountMetas};
use litesvm::types::TransactionResult;
use litesvm::LiteSVM;
use solana_sdk::{
    account::Account, bpf_loader_upgradeable, clock::Clock, instruction::Instruction,
    pubkey::Pubkey, signature::Keypair, signer::Signer, system_instruction, system_program,
    transaction::Transaction,
};
use tickr::constants::*;
use tickr::state::{RoundState, RoundStatus};

const SOL: u64 = LAMPORTS_PER_SOL;
const T0: i64 = 1_800_000_000;

struct Env {
    svm: LiteSVM,
    authority: Keypair,
    program_id: Pubkey,
}

fn pda_config(p: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[CONFIG_SEED], p).0
}
fn pda_round(p: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(&[ROUND_SEED, &id.to_le_bytes()], p).0
}
fn pda_vault(p: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(&[VAULT_SEED, &id.to_le_bytes()], p).0
}

fn so_path() -> String {
    std::env::var("TICKR_SO").unwrap_or_else(|_| {
        format!(
            "{}/../../target/deploy/tickr.so",
            env!("CARGO_MANIFEST_DIR")
        )
    })
}

/// Installs the program under the upgradeable loader so `initialize_game` can verify
/// the bootstrap authority against ProgramData.upgrade_authority_address.
fn env() -> Env {
    let mut svm = LiteSVM::new();
    let program_id = tickr::ID;
    let authority = Keypair::new();
    svm.airdrop(&authority.pubkey(), 100 * SOL).unwrap();

    let elf = std::fs::read(so_path()).expect("compiled program missing: run `anchor build` first");
    let (pd_addr, _) =
        Pubkey::find_program_address(&[program_id.as_ref()], &bpf_loader_upgradeable::id());
    let mut pd = Vec::new();
    pd.extend_from_slice(&3u32.to_le_bytes()); // UpgradeableLoaderState::ProgramData
    pd.extend_from_slice(&0u64.to_le_bytes()); // deploy slot
    pd.push(1);
    pd.extend_from_slice(authority.pubkey().as_ref());
    pd.extend_from_slice(&elf);
    svm.set_account(
        pd_addr,
        Account {
            lamports: 10 * SOL,
            data: pd,
            owner: bpf_loader_upgradeable::id(),
            executable: false,
            rent_epoch: 0,
        },
    )
    .unwrap();
    let mut prog = Vec::new();
    prog.extend_from_slice(&2u32.to_le_bytes()); // UpgradeableLoaderState::Program
    prog.extend_from_slice(pd_addr.as_ref());
    svm.set_account(
        program_id,
        Account {
            lamports: SOL,
            data: prog,
            owner: bpf_loader_upgradeable::id(),
            executable: true,
            rent_epoch: 0,
        },
    )
    .unwrap();
    svm.warp_to_slot(10);
    set_time(&mut svm, T0);
    Env {
        svm,
        authority,
        program_id,
    }
}

fn set_time(svm: &mut LiteSVM, ts: i64) {
    let mut c: Clock = svm.get_sysvar();
    c.unix_timestamp = ts;
    svm.set_sysvar(&c);
}
fn now(svm: &LiteSVM) -> i64 {
    svm.get_sysvar::<Clock>().unix_timestamp
}

fn send(
    svm: &mut LiteSVM,
    ixs: &[Instruction],
    payer: &Keypair,
    extra: &[&Keypair],
) -> TransactionResult {
    svm.expire_blockhash();
    let mut signers: Vec<&Keypair> = vec![payer];
    signers.extend_from_slice(extra);
    let tx = Transaction::new_signed_with_payer(
        ixs,
        Some(&payer.pubkey()),
        &signers,
        svm.latest_blockhash(),
    );
    svm.send_transaction(tx)
}

fn expect_err(res: TransactionResult, name: &str) {
    let e = res.expect_err("transaction should have failed");
    let logs = e.meta.logs.join("\n");
    assert!(
        logs.contains(name) || format!("{:?}", e.err).contains(name),
        "expected {name}, got {:?}\n{logs}",
        e.err
    );
}

fn funded(svm: &mut LiteSVM, sol: u64) -> Keypair {
    let k = Keypair::new();
    svm.airdrop(&k.pubkey(), sol * SOL).unwrap();
    k
}

fn round_state(svm: &LiteSVM, p: &Pubkey, id: u64) -> RoundState {
    let a = svm.get_account(&pda_round(p, id)).expect("round account");
    RoundState::try_deserialize(&mut &a.data[..]).unwrap()
}
fn balance(svm: &LiteSVM, k: &Pubkey) -> u64 {
    svm.get_account(k).map(|a| a.lamports).unwrap_or(0)
}

fn ix_init(p: &Pubkey, authority: &Pubkey) -> Instruction {
    let (pd, _) = Pubkey::find_program_address(&[p.as_ref()], &bpf_loader_upgradeable::id());
    Instruction {
        program_id: *p,
        accounts: tickr::accounts::InitializeGame {
            authority: *authority,
            config: pda_config(p),
            round: pda_round(p, 1),
            vault: pda_vault(p, 1),
            program: *p,
            program_data: pd,
            system_program: system_program::id(),
        }
        .to_account_metas(None),
        data: tickr::instruction::InitializeGame {}.data(),
    }
}
fn ix_deposit_with(
    p: &Pubkey,
    who: &Pubkey,
    current: u64,
    round: Pubkey,
    vault: Pubkey,
    amount: u64,
    expected: u64,
) -> Instruction {
    let _ = current;
    Instruction {
        program_id: *p,
        accounts: tickr::accounts::Deposit {
            depositor: *who,
            config: pda_config(p),
            round,
            vault,
            system_program: system_program::id(),
        }
        .to_account_metas(None),
        data: tickr::instruction::Deposit {
            amount_lamports: amount,
            expected_round_id: expected,
        }
        .data(),
    }
}
fn ix_deposit(p: &Pubkey, who: &Pubkey, id: u64, amount: u64) -> Instruction {
    ix_deposit_with(p, who, id, pda_round(p, id), pda_vault(p, id), amount, id)
}
fn ix_settle_with(
    p: &Pubkey,
    payer: &Pubkey,
    round: Pubkey,
    vault: Pubkey,
    winner: &Pubkey,
    id: u64,
) -> Instruction {
    Instruction {
        program_id: *p,
        accounts: tickr::accounts::SettleRound {
            fee_payer: *payer,
            config: pda_config(p),
            round,
            vault,
            winner: *winner,
        }
        .to_account_metas(None),
        data: tickr::instruction::SettleRound {
            expected_round_id: id,
        }
        .data(),
    }
}
fn ix_settle(p: &Pubkey, payer: &Pubkey, winner: &Pubkey, id: u64) -> Instruction {
    ix_settle_with(p, payer, pda_round(p, id), pda_vault(p, id), winner, id)
}
fn ix_new_round(p: &Pubkey, payer: &Pubkey, current: u64, new_id: u64) -> Instruction {
    Instruction {
        program_id: *p,
        accounts: tickr::accounts::StartNewRound {
            payer: *payer,
            config: pda_config(p),
            previous_round: pda_round(p, current),
            new_round: pda_round(p, new_id),
            new_vault: pda_vault(p, new_id),
            system_program: system_program::id(),
        }
        .to_account_metas(None),
        data: tickr::instruction::StartNewRound {
            new_round_id: new_id,
        }
        .data(),
    }
}

/// Initialised game + one funded player.
fn started() -> (Env, Keypair) {
    let mut e = env();
    let a = Keypair::from_bytes(&e.authority.to_bytes()).unwrap();
    send(&mut e.svm, &[ix_init(&e.program_id, &a.pubkey())], &a, &[]).unwrap();
    let alice = funded(&mut e.svm, 100);
    (e, alice)
}
fn dep(e: &mut Env, who: &Keypair, id: u64, amount: u64) -> TransactionResult {
    let ix = ix_deposit(&e.program_id, &who.pubkey(), id, amount);
    send(&mut e.svm, &[ix], who, &[])
}
fn settle(e: &mut Env, payer: &Keypair, winner: &Pubkey, id: u64) -> TransactionResult {
    let ix = ix_settle(&e.program_id, &payer.pubkey(), winner, id);
    send(&mut e.svm, &[ix], payer, &[])
}

// ---------- initialisation ----------
#[test]
fn initialize_creates_config_round_and_vault() {
    let (e, _) = started();
    let p = e.program_id;
    assert!(e.svm.get_account(&pda_config(&p)).is_some());
    let r = round_state(&e.svm, &p, 1);
    assert_eq!(r.status, RoundStatus::Waiting);
    assert_eq!(
        (r.total_pot_lamports, r.total_deposits, r.expires_at),
        (0, 0, 0)
    );
    assert!(e.svm.get_account(&pda_vault(&p, 1)).is_some());
}

#[test]
fn duplicate_initialization_rejected() {
    let (mut e, _) = started();
    let a = Keypair::from_bytes(&e.authority.to_bytes()).unwrap();
    let before = round_state(&e.svm, &e.program_id, 1).round_id;
    assert!(send(&mut e.svm, &[ix_init(&e.program_id, &a.pubkey())], &a, &[]).is_err());
    assert_eq!(round_state(&e.svm, &e.program_id, 1).round_id, before);
}

#[test]
fn initialize_by_non_upgrade_authority_rejected() {
    let mut e = env();
    let attacker = funded(&mut e.svm, 10);
    expect_err(
        send(
            &mut e.svm,
            &[ix_init(&e.program_id, &attacker.pubkey())],
            &attacker,
            &[],
        ),
        "InvalidAuthority",
    );
}

// ---------- deposits ----------
#[test]
fn first_deposit_starts_countdown() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    let r = round_state(&e.svm, &e.program_id, 1);
    assert_eq!(r.status, RoundStatus::Active);
    assert_eq!(r.total_pot_lamports, SOL);
    assert_eq!(r.last_depositor, alice.pubkey());
    assert_eq!(r.first_deposit_at, T0);
    assert_eq!(r.expires_at, T0 + ROUND_DURATION_SECONDS);
    assert_eq!(r.total_deposits, 1);
}

#[test]
fn second_depositor_increases_pot_and_resets_expiry() {
    let (mut e, alice) = started();
    let bob = funded(&mut e.svm, 100);
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + 1000);
    dep(&mut e, &bob, 1, 2 * SOL).unwrap();
    let r = round_state(&e.svm, &e.program_id, 1);
    assert_eq!(r.total_pot_lamports, 3 * SOL);
    assert_eq!(r.last_depositor, bob.pubkey());
    assert_eq!(r.first_deposit_at, T0);
    assert_eq!(r.expires_at, T0 + 1000 + ROUND_DURATION_SECONDS);
}

#[test]
fn repeated_deposit_by_same_player() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + 50);
    dep(&mut e, &alice, 1, SOL).unwrap();
    let r = round_state(&e.svm, &e.program_id, 1);
    assert_eq!((r.total_pot_lamports, r.total_deposits), (2 * SOL, 2));
    assert_eq!(r.expires_at, T0 + 50 + ROUND_DURATION_SECONDS);
}

#[test]
fn zero_amount_rejected() {
    let (mut e, alice) = started();
    expect_err(dep(&mut e, &alice, 1, 0), "InvalidDepositAmount");
}

#[test]
fn below_minimum_rejected() {
    let (mut e, alice) = started();
    expect_err(
        dep(&mut e, &alice, 1, MIN_DEPOSIT_LAMPORTS - 1),
        "DepositBelowMinimum",
    );
    dep(&mut e, &alice, 1, MIN_DEPOSIT_LAMPORTS).unwrap();
}

#[test]
fn insufficient_wallet_balance_is_atomic() {
    let (mut e, _) = started();
    let poor = funded(&mut e.svm, 1);
    assert!(dep(&mut e, &poor, 1, 50 * SOL).is_err());
    let r = round_state(&e.svm, &e.program_id, 1);
    assert_eq!((r.total_pot_lamports, r.status), (0, RoundStatus::Waiting));
}

#[test]
fn deposit_one_second_before_expiry_accepted() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    let exp = round_state(&e.svm, &e.program_id, 1).expires_at;
    set_time(&mut e.svm, exp - 1);
    dep(&mut e, &alice, 1, SOL).unwrap();
    assert_eq!(
        round_state(&e.svm, &e.program_id, 1).expires_at,
        exp - 1 + ROUND_DURATION_SECONDS
    );
}

#[test]
fn deposit_exactly_at_expiry_rejected() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    let exp = round_state(&e.svm, &e.program_id, 1).expires_at;
    set_time(&mut e.svm, exp);
    expect_err(dep(&mut e, &alice, 1, SOL), "RoundExpired");
}

#[test]
fn deposit_after_expiry_rejected() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS + 500);
    expect_err(dep(&mut e, &alice, 1, SOL), "RoundExpired");
}

#[test]
fn arithmetic_overflow_rejected() {
    let (mut e, _) = started();
    let big = 10_000_000_000_000_000_000u64; // 1e19; two of these exceed u64::MAX
    let mk = |e: &mut Env| {
        let k = Keypair::new();
        e.svm
            .set_account(
                k.pubkey(),
                Account {
                    lamports: big + SOL,
                    data: vec![],
                    owner: system_program::id(),
                    executable: false,
                    rent_epoch: 0,
                },
            )
            .unwrap();
        k
    };
    let a = mk(&mut e);
    let b = mk(&mut e);
    dep(&mut e, &a, 1, big).unwrap();
    expect_err(dep(&mut e, &b, 1, big), "ArithmeticOverflow");
}

// ---------- settlement ----------
#[test]
fn settle_before_expiry_rejected() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS - 1);
    expect_err(
        settle(&mut e, &alice, &alice.pubkey(), 1),
        "RoundNotExpired",
    );
}

#[test]
fn settle_empty_round_rejected() {
    let (mut e, alice) = started();
    set_time(&mut e.svm, T0 + 10 * ROUND_DURATION_SECONDS);
    expect_err(settle(&mut e, &alice, &Pubkey::default(), 1), "NoDeposits");
}

#[test]
fn settle_at_exact_expiry_pays_winner() {
    let (mut e, alice) = started();
    let bob = funded(&mut e.svm, 100);
    dep(&mut e, &alice, 1, SOL).unwrap();
    dep(&mut e, &bob, 1, 2 * SOL).unwrap();
    let exp = round_state(&e.svm, &e.program_id, 1).expires_at;
    set_time(&mut e.svm, exp);
    let before = balance(&e.svm, &bob.pubkey());
    settle(&mut e, &bob, &bob.pubkey(), 1).unwrap();
    let r = round_state(&e.svm, &e.program_id, 1);
    assert_eq!(r.status, RoundStatus::Settled);
    assert_eq!(
        (r.winner, r.payout_lamports, r.settled_at),
        (bob.pubkey(), 3 * SOL, exp)
    );
    // bob paid only the tx fee as fee payer and received the pot
    assert!(balance(&e.svm, &bob.pubkey()) >= before + 3 * SOL - 10_000);
}

#[test]
fn third_party_settlement_pays_winner_not_caller() {
    let (mut e, alice) = started();
    let caller = funded(&mut e.svm, 1);
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    let (a0, c0) = (
        balance(&e.svm, &alice.pubkey()),
        balance(&e.svm, &caller.pubkey()),
    );
    settle(&mut e, &caller, &alice.pubkey(), 1).unwrap();
    assert_eq!(balance(&e.svm, &alice.pubkey()), a0 + SOL);
    assert!(balance(&e.svm, &caller.pubkey()) <= c0); // caller only paid fees
}

#[test]
fn wrong_winner_account_rejected() {
    let (mut e, alice) = started();
    let mallory = funded(&mut e.svm, 1);
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    expect_err(
        settle(&mut e, &mallory, &mallory.pubkey(), 1),
        "InvalidWinner",
    );
}

#[test]
fn duplicate_settlement_rejected() {
    let (mut e, alice) = started();
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    settle(&mut e, &alice, &alice.pubkey(), 1).unwrap();
    expect_err(
        settle(&mut e, &alice, &alice.pubkey(), 1),
        "RoundAlreadySettled",
    );
}

#[test]
fn concurrent_settlement_pays_at_most_once() {
    let (mut e, alice) = started();
    let p1 = funded(&mut e.svm, 1);
    let p2 = funded(&mut e.svm, 1);
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    let a0 = balance(&e.svm, &alice.pubkey());
    let r1 = settle(&mut e, &p1, &alice.pubkey(), 1);
    let r2 = settle(&mut e, &p2, &alice.pubkey(), 1);
    assert!(r1.is_ok() ^ r2.is_ok());
    assert_eq!(balance(&e.svm, &alice.pubkey()), a0 + SOL);
}

#[test]
fn fake_vault_or_round_rejected() {
    let (mut e, alice) = started();
    let p = e.program_id;
    dep(&mut e, &alice, 1, SOL).unwrap();
    // deposit with attacker-controlled vault
    let fake = Keypair::new();
    let ix = ix_deposit_with(
        &p,
        &alice.pubkey(),
        1,
        pda_round(&p, 1),
        fake.pubkey(),
        SOL,
        1,
    );
    assert!(send(&mut e.svm, &[ix], &alice, &[]).is_err());
    // deposit with fake round
    let ix = ix_deposit_with(
        &p,
        &alice.pubkey(),
        1,
        fake.pubkey(),
        pda_vault(&p, 1),
        SOL,
        1,
    );
    assert!(send(&mut e.svm, &[ix], &alice, &[]).is_err());
    // settle with fake vault
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    let ix = ix_settle_with(
        &p,
        &alice.pubkey(),
        pda_round(&p, 1),
        fake.pubkey(),
        &alice.pubkey(),
        1,
    );
    assert!(send(&mut e.svm, &[ix], &alice, &[]).is_err());
    assert_eq!(round_state(&e.svm, &p, 1).status, RoundStatus::Active);
}

// ---------- vault accounting ----------
#[test]
fn direct_transfer_to_vault_changes_nothing_and_is_not_paid_out() {
    let (mut e, alice) = started();
    let p = e.program_id;
    dep(&mut e, &alice, 1, SOL).unwrap();
    let before = round_state(&e.svm, &p, 1);
    let donor = funded(&mut e.svm, 5);
    let ix = system_instruction::transfer(&donor.pubkey(), &pda_vault(&p, 1), SOL);
    send(&mut e.svm, &[ix], &donor, &[]).unwrap();
    let after = round_state(&e.svm, &p, 1);
    assert_eq!(
        (
            before.total_pot_lamports,
            before.expires_at,
            before.last_depositor
        ),
        (
            after.total_pot_lamports,
            after.expires_at,
            after.last_depositor
        )
    );
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    let rent = e.svm.minimum_balance_for_rent_exemption(8 + 8 + 1);
    let caller = funded(&mut e.svm, 1); // third-party fee payer so alice's balance change is exact
    let a0 = balance(&e.svm, &alice.pubkey());
    settle(&mut e, &caller, &alice.pubkey(), 1).unwrap();
    assert_eq!(balance(&e.svm, &alice.pubkey()), a0 + SOL); // exactly the recorded pot, not the donation
    assert_eq!(balance(&e.svm, &pda_vault(&p, 1)), rent + SOL); // donation stays locked in the vault
}

#[test]
fn settlement_preserves_vault_rent() {
    let (mut e, alice) = started();
    let p = e.program_id;
    let rent = e.svm.minimum_balance_for_rent_exemption(8 + 8 + 1);
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    settle(&mut e, &alice, &alice.pubkey(), 1).unwrap();
    assert_eq!(balance(&e.svm, &pda_vault(&p, 1)), rent);
}

// ---------- round lifecycle ----------
#[test]
fn start_new_round_prematurely_rejected() {
    let (mut e, alice) = started();
    let p = e.program_id;
    expect_err(
        send(
            &mut e.svm,
            &[ix_new_round(&p, &alice.pubkey(), 1, 2)],
            &alice,
            &[],
        ),
        "PreviousRoundNotSettled",
    );
    dep(&mut e, &alice, 1, SOL).unwrap();
    expect_err(
        send(
            &mut e.svm,
            &[ix_new_round(&p, &alice.pubkey(), 1, 2)],
            &alice,
            &[],
        ),
        "PreviousRoundNotSettled",
    );
}

#[test]
fn new_round_after_settlement_is_independent() {
    let (mut e, alice) = started();
    let p = e.program_id;
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    settle(&mut e, &alice, &alice.pubkey(), 1).unwrap();
    let bob = funded(&mut e.svm, 10);
    send(
        &mut e.svm,
        &[ix_new_round(&p, &bob.pubkey(), 1, 2)],
        &bob,
        &[],
    )
    .unwrap();
    let r2 = round_state(&e.svm, &p, 2);
    assert_eq!(
        (r2.status, r2.total_pot_lamports),
        (RoundStatus::Waiting, 0)
    );
    assert_ne!(pda_vault(&p, 1), pda_vault(&p, 2));
    // wrong id / duplicate creation rejected
    assert!(send(
        &mut e.svm,
        &[ix_new_round(&p, &bob.pubkey(), 2, 3)],
        &bob,
        &[]
    )
    .is_err());
}

#[test]
fn deposit_into_previous_round_rejected() {
    let (mut e, alice) = started();
    let p = e.program_id;
    dep(&mut e, &alice, 1, SOL).unwrap();
    set_time(&mut e.svm, T0 + ROUND_DURATION_SECONDS);
    settle(&mut e, &alice, &alice.pubkey(), 1).unwrap();
    send(
        &mut e.svm,
        &[ix_new_round(&p, &alice.pubkey(), 1, 2)],
        &alice,
        &[],
    )
    .unwrap();
    // stale client still targets round 1 (settled): PDA mismatch vs config.current_round_id
    assert!(dep(&mut e, &alice, 1, SOL).is_err());
    // and a deposit into round 2 with expected id 1 fails
    let ix = ix_deposit_with(
        &p,
        &alice.pubkey(),
        2,
        pda_round(&p, 2),
        pda_vault(&p, 2),
        SOL,
        1,
    );
    expect_err(send(&mut e.svm, &[ix], &alice, &[]), "InvalidRound");
    dep(&mut e, &alice, 2, SOL).unwrap();
}

// ---------- ordering ----------
#[test]
fn last_executed_deposit_wins() {
    // LiteSVM executes sequentially, so this models "winner follows execution order",
    // not true parallel validator scheduling.
    let (mut e, alice) = started();
    let bob = funded(&mut e.svm, 100);
    dep(&mut e, &bob, 1, SOL).unwrap();
    dep(&mut e, &alice, 1, SOL).unwrap();
    let r = round_state(&e.svm, &e.program_id, 1);
    assert_eq!(r.last_depositor, alice.pubkey());
    assert_eq!((r.total_pot_lamports, r.total_deposits), (2 * SOL, 2));
    let _ = now(&e.svm);
}
