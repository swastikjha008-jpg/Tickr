# Tickr — Every second counts.

Non-custodial Solana (Anchor 0.31.1) last-depositor-wins SOL jackpot. **Devnet/localnet test SOL only. Unaudited.**

## Rules
24h countdown starts at the first deposit (min 0.01 SOL). Each valid deposit resets expiry to `now + 86400`. Deposits at/after expiry are rejected. Anyone can settle after expiry; the full recorded pot goes to the last depositor. 0% fee.

## Layout
`programs/tickr/src/{constants,errors,events,state,instructions,utils}` — program. `programs/tickr/tests/litesvm.rs` — integration tests.

## PDAs
`config = ["config"]`, `round = ["round", id_le_u64]`, `vault = ["vault", id_le_u64]`. Round ids start at 1.

## Instructions
- `initialize_game()` — upgrade authority only; creates config, round 1, vault 1.
- `deposit(amount_lamports, expected_round_id)`
- `settle_round(expected_round_id)` — permissionless; accounts: fee_payer, config, round, vault, winner.
- `start_new_round(new_round_id)` — `new_round_id` must be `current + 1`. (Explicit argument because PDA seeds must be known to the account constraints; it also makes concurrent callers deterministic.)

## Setup
```bash
anchor keys sync          # replaces the PLACEHOLDER program id in lib.rs and Anchor.toml
anchor build              # or: cargo build-sbf --tools-version v1.52 -- --locked
cargo test -p tickr --lib             # unit + property tests
cargo test -p tickr --test litesvm    # needs target/deploy/tickr.so
```
Cargo.lock is committed and pins several crates so older Solana toolchains can build; use `--locked`. `cargo build-sbf` with Agave 2.2.20 needs `--tools-version v1.52` (older default tools cannot parse current crates).

## Verification status (honest)
Run in the authoring sandbox (Agave 2.2.20, platform-tools v1.52, anchor-lang 0.31.1):
- SBF build with `--locked`: passes.
- `cargo test --lib`: 10 passed. `cargo test --test litesvm`: **27 passed** against the compiled SBF binary. `cargo fmt --check`: clean.
- Mutation check: two planted bugs (expiry off-by-one, paying raw vault balance) were each caught by the tests.
- LiteSVM runs transactions sequentially, so concurrency tests model execution order only. No local-validator test was run.
- NOT run: `anchor build`/IDL generation, Devnet deployment, the GitHub Actions workflow itself (written, untested on GitHub), clippy `-D warnings` locally.
- Not implemented: TypeScript SDK/Codama, frontend service, wallet integration, deployment scripts, extra docs.
- `declare_id!` is a random placeholder, not a deployed address.
