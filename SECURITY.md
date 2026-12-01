# Tickr security notes

**Status: NOT audited. Devnet / localnet with test SOL only.** Passing tests is not evidence of production safety. An independent external audit and jurisdiction-specific legal review are required before any real-value deployment.

## Trust model
- No admin withdrawal, no winner override, no expiry override exist in the program.
- `GameConfig.authority` is informational only. It must equal the program's **upgrade authority** at `initialize_game`, which prevents post-deploy initialization front-running.
- **The upgrade authority can replace the program code and therefore could steal funds.** Before any serious use it must be a multisig or revoked. This is the largest trust assumption.

## Account validation
| Instruction | Validation |
|---|---|
| initialize_game | upgrade-authority signer, `init` PDAs (re-init impossible), ProgramData linked to this program |
| deposit | signer, canonical config/round/vault PDAs, `round.round_id == config.current_round_id`, `vault.round_id == round.round_id`, vault bump matches round, `expected_round_id` guards stale clients |
| settle_round | permissionless caller; `winner` pinned by `address = round.last_depositor`; vault/round PDAs; aliasing check; vault must hold pot + rent |
| start_new_round | previous round must be Settled; `new_round_id` must equal `current + 1` (checked); `init` prevents duplicates |

Intentionally unchecked account: `settle_round.winner` (`UncheckedAccount`) because any wallet can win; it is only credited, and its key is pinned to `last_depositor`.

## Fund handling
- Payout = recorded `total_pot_lamports`, never raw vault balance. Direct transfers to a vault change nothing and are **permanently locked** in that round's vault (no recovery path by design).
- Rent reserve is verified and preserved at settlement. All arithmetic is checked; release profile has `overflow-checks = true`.
- Vault lamports are debited directly because the vault is program-owned; no non-program account is ever debited.

## Known limitations
- `initialize_game` requires a live upgrade authority. If the program is made immutable (`--final` / authority revoked) BEFORE initialization, the game can never be initialized. Initialize first, then harden the authority.
- Settlement requires someone to send a transaction; nothing runs automatically at expiry.
- Winner is decided by on-chain execution order, not client submission order. Validators/leaders can influence ordering and near-expiry timing. Not first-come-first-served. A last-second deposit can always be front-run by another last-second deposit; this is inherent to the game design.
- Single active round = one hot writable account (contention under load).
- Settled rounds are kept forever (rent cost per round: round + vault accounts).
- Clock sysvar `unix_timestamp` is validator-reported and can drift by several seconds from wall time.
- Frontend network restrictions do not stop an independently deployed copy of the program being invoked on mainnet.
- Deposit validation order: round id, amount, window. Zero amount returns `InvalidDepositAmount` before `DepositBelowMinimum`.

## Verification actually performed
See README "Verification status".
