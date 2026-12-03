
<div align="center">

# ⏱️ TICKR

### Every second counts.

A non-custodial, time-based SOL jackpot protocol built on Solana.

![Rust](https://img.shields.io/badge/Rust-2021-000000?style=for-the-badge&logo=rust&logoColor=white)
![Solana](https://img.shields.io/badge/Solana-9945FF?style=for-the-badge&logo=solana&logoColor=white)
![Anchor](https://img.shields.io/badge/Anchor-0.31.1-5865F2?style=for-the-badge)
![LiteSVM](https://img.shields.io/badge/LiteSVM-0.6.1-14B8A6?style=for-the-badge)

![Tests](https://img.shields.io/badge/Tests-37_Passed-22C55E?style=flat-square)
![Network](https://img.shields.io/badge/Network-Devnet%20%2F%20Localnet-blue?style=flat-square)
![Security](https://img.shields.io/badge/Security-Unaudited-orange?style=flat-square)
![Version](https://img.shields.io/badge/Version-0.1.0-purple?style=flat-square)

[Overview](#overview) •
[Architecture](#architecture) •
[Instructions](#program-instructions) •
[Setup](#development-setup) •
[Testing](#verification-status)

</div>

---

> [!WARNING]
> Tickr is an experimental Solana program intended exclusively for localnet and devnet testing with test SOL. The program is unaudited and is not production-ready.

## Overview

**Tickr** is an on-chain, last-depositor-wins jackpot protocol powered by Solana's execution environment and the Anchor framework.

The protocol introduces a continuously resetting countdown mechanism where every valid deposit extends the round by 24 hours. Once the countdown expires, the last recorded depositor becomes eligible to receive the entire recorded prize pool.

All game logic, fund accounting, time validation and settlement are handled directly by the on-chain program.

No off-chain winner selection. No randomness. No protocol fees.

## Protocol Mechanics

| Parameter | Specification |
| :--- | :--- |
| Blockchain | Solana |
| Round Duration | 24 Hours |
| Minimum Deposit | 0.01 SOL |
| Minimum Lamports | 10,000,000 |
| Protocol Fee | 0% |
| Winner Selection | Last successfully executed depositor |
| Settlement | Permissionless |
| Fund Storage | Program-owned PDA vaults |
| Time Source | Solana Clock Sysvar |
| Round IDs | Sequential, starting at 1 |

Standard Solana transaction fees and account rent still apply.

### How It Works

1. The program initializes a new round in the `Waiting` state.
2. The first valid deposit activates the 24-hour countdown.
3. Every subsequent valid deposit increases the recorded pot and resets the countdown.
4. Once the deadline is reached, further deposits are rejected.
5. Anyone can submit a settlement transaction.
6. The entire recorded pot is transferred to the last depositor.
7. A new round can be initialized.

The expiry is calculated entirely on-chain:

```rust
expires_at = now + 86_400;
```

---

## Architecture

Tickr separates protocol configuration, round state and fund storage through deterministic Program Derived Addresses (PDAs).

```mermaid
flowchart TD
    A["Depositor Wallet"] -->|Signed Transaction| B["Tickr Program"]

    B --> C{"Validate Deposit"}

    C -->|Invalid| D["Reject Transaction"]
    C -->|Valid| E["Transfer SOL"]

    E --> F["Vault PDA"]
    E --> G["RoundState PDA"]

    G --> H["Update Recorded Pot"]
    G --> I["Update Last Depositor"]
    G --> J["Reset 24h Countdown"]

    J --> K{"Round Expired?"}

    K -->|No| C
    K -->|Yes| L["Await Settlement Transaction"]

    M["Any Signer"] --> L
    L --> N["Validate Winner & Vault"]

    F --> O["Recorded Pot Payout"]
    N --> O

    O --> P["Winner Wallet"]
    O --> Q["Mark Round Settled"]

    Q --> R["Start New Round"]
    R --> S["New Round & Vault PDAs"]

    style B fill:#9945ff,color:#fff
    style F fill:#2563eb,color:#fff
    style G fill:#2563eb,color:#fff
    style P fill:#16a34a,color:#fff
    style D fill:#dc2626,color:#fff
```

### Round Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Active: First valid deposit
    Active --> Active: Deposit / Reset timer
    Active --> Expired: Deadline reached
    Expired --> Settled: Permissionless settlement
    Settled --> [*]
```

`Expired` is a derived state rather than a stored account status. The round remains `Active` in storage until a successful settlement transaction.

Settlement does not execute automatically when the timer expires.

---

## On-Chain Accounts

### Program Derived Addresses

| Account | PDA Seeds | Purpose |
| :--- | :--- | :--- |
| `GameConfig` | `["config"]` | Global protocol configuration |
| `RoundState` | `["round", id_le_u64]` | Individual round state |
| `Vault` | `["vault", id_le_u64]` | Program-owned SOL vault |

Round IDs are encoded as eight-byte little-endian `u64` values.

### GameConfig

Responsible for maintaining global protocol information:

- Program version
- Bootstrap authority
- Current round ID
- PDA bump

### RoundState

Maintains the complete lifecycle of an individual round:

- Round ID
- Total recorded pot
- Last depositor public key
- Last deposit amount
- First and last deposit timestamps
- Expiry timestamp
- Total deposit count
- Round status
- Winner public key
- Payout amount
- Settlement timestamp
- PDA and vault bumps

### Vault

A dedicated program-owned account responsible for holding deposited SOL.

Each round has its own independently derived vault.

```mermaid
flowchart LR
    A["GameConfig PDA"] --> B["Round 1"]
    A -.-> C["Round 2"]
    A -.-> D["Round N"]

    B --> E["Vault 1"]
    C --> F["Vault 2"]
    D --> G["Vault N"]

    style A fill:#9945ff,color:#fff
    style E fill:#2563eb,color:#fff
    style F fill:#2563eb,color:#fff
    style G fill:#2563eb,color:#fff
```

---

## Program Instructions

The program exposes four primary Anchor instructions.

### `initialize_game()`

Initializes the protocol and creates the initial game accounts.

**Access:** Program upgrade authority only.

Responsibilities:

- Initialize the global configuration PDA.
- Create round ID `1`.
- Create the first vault PDA.
- Set the initial round state to `Waiting`.
- Validate the program's upgrade authority.
- Prevent unauthorized initialization.

[View implementation](src/instructions/initialize_game.rs)

### `deposit(amount_lamports, expected_round_id)`

Deposits test SOL into the current round.

**Access:** Any valid depositor signer.

Responsibilities:

- Validate the expected round ID.
- Enforce the minimum deposit amount.
- Validate the round's time window.
- Transfer SOL through a System Program CPI.
- Increase the recorded pot.
- Update the last depositor.
- Reset the expiration timestamp.
- Emit a deposit event.

Deposits at or after an active round's expiry are rejected.

[View implementation](src/instructions/deposit.rs)

### `settle_round(expected_round_id)`

Settles an expired round and distributes the recorded pot.

**Access:** Permissionless.

Required accounts:

```text
fee_payer
config
round
vault
winner
```

Responsibilities:

- Validate the current round.
- Verify the expiration timestamp.
- Validate the winner's public key.
- Verify vault balance and rent requirements.
- Transfer the recorded pot.
- Mark the round as settled.
- Emit the settlement event.

The transaction signer cannot redirect the payout to another wallet.

[View implementation](src/instructions/settle_round.rs)

### `start_new_round(new_round_id)`

Creates the next round after the previous round has been settled.

**Access:** Permissionless.

The new round ID must satisfy:

```rust
new_round_id = current_round_id + 1;
```

The explicit round ID allows Anchor to derive account seeds before instruction execution and reject stale or duplicate round creation attempts.

The caller pays the rent required for the new round and vault accounts.

[View implementation](src/instructions/start_new_round.rs)

---

## On-Chain Events

Tickr emits structured Anchor events for transaction monitoring and future client integrations.

| Event | Description |
| :--- | :--- |
| `GameInitialized` | Global protocol initialization |
| `RoundCreated` | Creation of a new round and vault |
| `DepositReceived` | Successful deposit and countdown update |
| `RoundSettled` | Successful settlement and winner payout |

Events can serve as the foundation for future indexers, analytics dashboards and real-time frontend updates.

[View event definitions](src/events.rs)

---

## Program Structure

```text
programs/tickr/
│
├── Cargo.toml
├── README.md
│
├── src/
│   ├── lib.rs
│   ├── constants.rs
│   ├── errors.rs
│   ├── events.rs
│   │
│   ├── state/
│   │   └── On-chain account definitions
│   │
│   ├── instructions/
│   │   ├── initialize_game.rs
│   │   ├── deposit.rs
│   │   ├── settle_round.rs
│   │   └── start_new_round.rs
│   │
│   └── utils/
│       └── Validation and protocol logic
│
└── tests/
    └── litesvm.rs
```

| Module | Responsibility |
| :--- | :--- |
| `lib.rs` | Anchor program entrypoints |
| `constants.rs` | Protocol parameters and PDA seeds |
| `errors.rs` | Custom program errors |
| `events.rs` | Structured on-chain events |
| `state/` | Account definitions and round states |
| `instructions/` | Instruction handlers and account validation |
| `utils/` | Pure, independently testable protocol logic |
| `tests/` | SBF integration testing |

---

## Technology Stack

<div align="center">

| Technology | Purpose |
| :--- | :--- |
| ![Rust](https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust) | Core program development |
| ![Solana](https://img.shields.io/badge/Solana-9945FF?style=flat-square&logo=solana) | Blockchain execution |
| ![Anchor](https://img.shields.io/badge/Anchor-5865F2?style=flat-square) | Smart contract framework |
| ![LiteSVM](https://img.shields.io/badge/LiteSVM-14B8A6?style=flat-square) | SVM integration testing |
| ![Cargo](https://img.shields.io/badge/Cargo-F74C00?style=flat-square&logo=rust) | Dependency and build management |
| ![Proptest](https://img.shields.io/badge/Proptest-2563EB?style=flat-square) | Property-based testing |
| ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white) | CI workflow configuration |

</div>

## Development Setup

### Prerequisites

| Tool | Version |
| :--- | :--- |
| Rust | Edition 2021 |
| Anchor | 0.31.1 |
| Agave / Solana CLI | 2.2.20 |
| SBF Platform Tools | v1.52 |
| LiteSVM | 0.6.1 |
| Solana SDK | 2.2.1 |

The versions above reflect the reported development and verification environment.

### Clone Repository

Run the following commands from the repository root.

```bash
git clone https://github.com/swastikjha008-jpg/Tickr.git

cd Tickr
```

### Synchronize Program Keys

```bash
anchor keys sync
```

The checked-in program ID is a placeholder and does not represent a verified deployment.

Ensure that `declare_id!`, the development keypair and the selected cluster configuration in `Anchor.toml` match before testing.

### Build Program

Verified SBF build command:

```bash
cargo build-sbf --tools-version v1.52 -- --locked
```

Alternatively, the intended Anchor build command is:

```bash
anchor build
```

The Anchor build and IDL generation path has not yet been verified.

### Run Unit & Property Tests

```bash
cargo test --locked -p tickr --lib
```

### Run LiteSVM Integration Tests

```bash
cargo test --locked -p tickr --test litesvm
```

The integration tests require the compiled SBF binary:

```text
target/deploy/tickr.so
```

### Check Code Formatting

```bash
cargo fmt --check
```

> [!NOTE]
> The committed `Cargo.lock` pins dependencies for compatibility with the Solana toolchain. Use `--locked` to preserve reproducible dependency resolution. Older default SBF platform tools may fail to parse current crate manifests.

---

## Verification Status

The following results were reported from the original authoring sandbox.

### Test Results

| Verification | Status |
| :--- | :--- |
| Locked SBF Build | ✅ Passed |
| Unit & Property Tests | ✅ 10 Passed |
| LiteSVM Integration Tests | ✅ 27 Passed |
| Rust Formatting | ✅ Passed |
| Mutation Testing | ✅ 2/2 Detected |
| Anchor Build / IDL | ⏳ Not Verified |
| Local Validator | ⏳ Not Tested |
| Devnet Deployment | ⏳ Not Performed |
| GitHub Actions Execution | ⏳ Not Verified |
| Clippy Strict Checks | ⏳ Not Run |
| External Security Audit | ❌ Not Audited |

<div align="center">

### 37 Passing Tests

`10 Unit & Property Tests` + `27 SBF Integration Tests`

</div>

### Mutation Testing

Two intentionally introduced defects were detected by the test suite:

- An off-by-one error at the expiration boundary.
- Incorrect payout calculation using the raw vault balance.

LiteSVM executes transactions sequentially. Concurrency tests therefore model execution ordering rather than actual parallel validator contention.

These results are historical sandbox results, not live CI verification or an independent security audit.

---

## Security & Trust Model

The program incorporates several defensive mechanisms:

- Canonical PDA validation.
- Checked arithmetic operations.
- Explicit expiration boundary checks.
- Upgrade-authority-gated initialization.
- Round and vault relationship validation.
- Stale transaction protection.
- Winner address constraints.
- Account aliasing protection.
- Vault rent reserve preservation.
- Recorded-pot-only settlement.
- Duplicate settlement protection.

### Fund Accounting

The settlement amount is determined by:

```rust
round.total_pot_lamports
```

Rather than the vault's raw lamport balance.

This prevents unsolicited transfers from changing the recorded prize pool.

Direct transfers to vault accounts are not valid deposits and have no recovery path under the current implementation.

### Known Limitations

- The program upgrade authority can replace the deployed program code.
- Settlement requires an externally submitted transaction.
- Validator transaction ordering can influence the final depositor.
- On-chain clock timestamps may differ from wall-clock time.
- A single active round introduces writable-account contention.
- Historical round and vault accounts retain their rent reserves.
- Test-network restrictions are an intended usage policy, not an enforced on-chain cluster restriction.
- The protocol has not undergone an independent security audit.

> [!IMPORTANT]
> Passing tests does not establish production safety. Independent security and jurisdiction-specific legal review would be required before considering any real-value deployment.

For additional information, see [SECURITY.md](../../SECURITY.md).

---

## Development Roadmap

- [x] Core Anchor program
- [x] Deterministic PDA architecture
- [x] Deposit and countdown mechanism
- [x] Permissionless settlement
- [x] Sequential round management
- [x] Structured on-chain events
- [x] Unit and property testing
- [x] LiteSVM integration testing
- [x] Targeted mutation testing
- [ ] Verified IDL generation
- [ ] TypeScript SDK / Codama
- [ ] Local validator testing
- [ ] Devnet deployment
- [ ] Wallet integration
- [ ] Frontend integration
- [ ] Deployment automation
- [ ] Independent security audit

---

<div align="center">

## TICKR

**Time is the mechanism. Every second counts.**

Built with Rust, Anchor and Solana.

[![GitHub](https://img.shields.io/badge/Explore_Repository-181717?style=for-the-badge&logo=github)](https://github.com/swastikjha008-jpg/Tickr)

![Experimental](https://img.shields.io/badge/Experimental-Open_Source-9945FF?style=flat-square)

</div>
