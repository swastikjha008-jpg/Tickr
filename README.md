
<div align="center">

  <img src="frontend/public/brand/icon.svg" alt="Tickr" width="90" />

  <h1>tickr.</h1>

  <h3>Every second counts.</h3>

  <p>One chest. One clock. One winner.</p>

  <img src="https://img.shields.io/badge/SOLANA-DEVNET-0038FF?style=for-the-badge&logo=solana&logoColor=CCFF00" />
  <img src="https://img.shields.io/badge/COUNTDOWN-24_HOURS-CCFF00?style=for-the-badge&labelColor=001A99" />
  <img src="https://img.shields.io/badge/TESTS-27_PASSED-0038FF?style=for-the-badge" />

  <br/><br/>

  [About](#about) • [Features](#features) • [Tech Stack](#tech-stack) • [Screenshots](#screenshots) • [Getting Started](#getting-started)

  <br/>

  <img src="screenshots/01-landing-desktop.png" alt="Tickr Landing Page" width="100%" />

</div>

---

## About

**Tickr** is a decentralized, time-based treasure chest game built on the Solana blockchain.

The concept is simple: players deposit test SOL into a shared on-chain vault, with every successful deposit resetting a rolling 24-hour countdown. When the countdown expires, the final depositor becomes eligible to receive the entire recorded jackpot through an on-chain settlement transaction.

Powered by Rust and the Anchor Framework, Tickr combines persistent blockchain state, wallet-signed transactions and a distinctive neo-brutalist interface.

No centralized database. No traditional backend. No account registration.

> Tickr is currently a Solana Devnet demonstration using test SOL only.

---

## How It Works

| Step | Action | Description |
|:---:|:---|:---|
| `01` | **Connect** | Connect a compatible Solana wallet. |
| `02` | **Deposit** | Deposit a minimum of 0.01 test SOL into the chest. |
| `03` | **Reset** | Every valid deposit resets the countdown to 24 hours. |
| `04` | **Expire** | Once the timer reaches zero, further deposits are rejected. |
| `05` | **Settle** | The last depositor receives the recorded jackpot through a settlement transaction. |
| `06` | **Repeat** | A new round begins with an independent vault. |

<div align="center">

  <img src="screenshots/02-landing-how-it-works.png" width="100%" alt="How Tickr Works" />

</div>

---

## Features

- **Decentralized Vault** — Native test SOL secured inside a Program Derived Address (PDA).
- **Rolling Countdown** — Blockchain-enforced 24-hour expiration mechanism.
- **Wallet Integration** — Support for Phantom, Solflare and compatible Solana wallets.
- **On-chain Transactions** — Deposits and settlements authorized through wallet signatures.
- **Live Jackpot Tracking** — Displays the accumulated pot and latest depositor.
- **Permissionless Settlement** — Anyone can trigger settlement, but only the verified winner receives the jackpot.
- **Multiple Rounds** — Independent game state and vault accounts for each round.
- **Zero Platform Fees** — The entire recorded jackpot goes to the winner, excluding normal network fees.
- **Demo Mode** — Explore the game without requiring a wallet.
- **Responsive Interface** — Custom illustrations, animations and mobile-friendly layouts.

---

## Tech Stack

<div align="center">

### Frontend

![Next.js](https://img.shields.io/badge/Next.js-0038FF?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-CCFF00?style=for-the-badge&logo=react&logoColor=001A99)
![TypeScript](https://img.shields.io/badge/TypeScript-0038FF?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-CCFF00?style=for-the-badge&logo=tailwindcss&logoColor=001A99)
![Motion](https://img.shields.io/badge/Motion-0038FF?style=for-the-badge&logo=framer&logoColor=white)
![Lucide](https://img.shields.io/badge/Lucide-CCFF00?style=for-the-badge&logo=lucide&logoColor=001A99)

### Blockchain & Smart Contract

![Solana](https://img.shields.io/badge/Solana-0038FF?style=for-the-badge&logo=solana&logoColor=CCFF00)
![Rust](https://img.shields.io/badge/Rust-CCFF00?style=for-the-badge&logo=rust&logoColor=001A99)
![Anchor](https://img.shields.io/badge/Anchor_Framework-0038FF?style=for-the-badge)
![Solana Web3.js](https://img.shields.io/badge/Solana_Web3.js-CCFF00?style=for-the-badge&logo=solana&logoColor=001A99)
![Wallet Adapter](https://img.shields.io/badge/Wallet_Adapter-0038FF?style=for-the-badge)
![LiteSVM](https://img.shields.io/badge/LiteSVM-CCFF00?style=for-the-badge)

### Development & Infrastructure

![pnpm](https://img.shields.io/badge/pnpm-0038FF?style=for-the-badge&logo=pnpm&logoColor=CCFF00)
![Cargo](https://img.shields.io/badge/Cargo-CCFF00?style=for-the-badge&logo=rust&logoColor=001A99)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-0038FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel_Ready-CCFF00?style=for-the-badge&logo=vercel&logoColor=001A99)

</div>

---

## Screenshots

### The Chest

<div align="center">

  <img src="screenshots/03-chest-desktop.png" alt="Tickr Chest Interface" width="100%" />

  <sub>Jackpot, countdown, last depositor and deposit interface — demo preview.</sub>

</div>

### Game States

<table>
  <tr>
    <td width="50%" align="center">
      <img src="screenshots/04-chest-deposit-success.png" width="100%" />
      <br/>
      <b>Deposit Confirmed</b>
      <br/>
      <sub>Demo mode</sub>
    </td>
    <td width="50%" align="center">
      <img src="screenshots/05-chest-settled.png" width="100%" />
      <br/>
      <b>Round Settled</b>
      <br/>
      <sub>Demo mode</sub>
    </td>
  </tr>
</table>

### Blockchain Integration

<table>
  <tr>
    <td width="50%" align="center">
      <img src="screenshots/09-localnet-connect-wallet.png" width="100%" />
      <br/>
      <b>Wallet Connectivity</b>
      <br/>
      <sub>Localnet</sub>
    </td>
    <td width="50%" align="center">
      <img src="screenshots/10-localnet-onchain-deposit.png" width="100%" />
      <br/>
      <b>On-chain Deposit</b>
      <br/>
      <sub>Localnet</sub>
    </td>
  </tr>
</table>

### Responsive Design

<div align="center">

  <img src="screenshots/06-landing-tablet.png" width="30%" />
  &nbsp;
  <img src="screenshots/07-landing-mobile.png" width="21%" />
  &nbsp;
  <img src="screenshots/08-chest-mobile.png" width="21%" />

  <br/>

  <sub>Tablet Landing · Mobile Landing · Mobile Chest</sub>

</div>

---

## Smart Contract

The core game logic is implemented in **Rust using the Anchor Framework**.

Tickr utilizes separate configuration, round-state and vault PDAs to enforce game rules directly on the Solana blockchain.

| Instruction | Responsibility |
|:---|:---|
| `initialize_game` | Initialize the game configuration, first round and vault. |
| `deposit` | Validate deposits, increase the jackpot and reset expiration. |
| `settle_round` | Verify expiry and distribute the recorded jackpot to the winner. |
| `start_new_round` | Create a new independent game round. |

All financial calculations use integer-based lamport arithmetic. Account ownership, PDA derivation, signer authorization and expiration are validated on-chain.

### Smart Contract Testing

<div align="center">

  ![Passed](https://img.shields.io/badge/PASSED-27-CCFF00?style=for-the-badge&labelColor=001A99)
  ![Failed](https://img.shields.io/badge/FAILED-0-0038FF?style=for-the-badge)
  ![Framework](https://img.shields.io/badge/FRAMEWORK-LiteSVM-CCFF00?style=for-the-badge&labelColor=001A99)

</div>

Test coverage includes:

- Game initialization and account validation.
- Deposit validation and balance conservation.
- Countdown reset and expiration boundaries.
- Winner verification and jackpot settlement.
- Duplicate settlement prevention.
- Invalid account and vault rejection.
- Arithmetic overflow protection.
- Independent round creation.

The Devnet deployment, initialization and a wallet-signed deposit of 1 test SOL have been successfully demonstrated.

---

## Getting Started

### Prerequisites

- Node.js
- pnpm
- Git
- Rust and Cargo
- Solana CLI
- Anchor CLI `0.31.1`

### Clone the Repository

```bash
git clone https://github.com/swastikjha008-jpg/Tickr.git
cd Tickr
```

### Run the Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:3000` in your browser.

The application supports demo mode without requiring a deployed smart contract.

### Environment Variables

Create a `.env.local` file inside the `frontend` directory.

```env
NEXT_PUBLIC_GAME_MODE=solana
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_SOLANA_PROGRAM_ID=<your-deployed-program-id>
```

Use your deployed and initialized program's public address.

### Build the Smart Contract

Run from the repository root using Linux or WSL.

```bash
cargo build-sbf --tools-version v1.52 -- --locked
```

### Run Tests

```bash
cargo test -p tickr --lib --locked
cargo test -p tickr --test litesvm --locked
```

---

## Deployment

The frontend is configured for deployment on Vercel.

| Configuration | Value |
|:---|:---|
| Framework | Next.js |
| Root Directory | `frontend` |
| Package Manager | pnpm |
| Install Command | `pnpm install` |
| Build Command | `pnpm build` |
| Blockchain | Solana Devnet |

Configure the public environment variables in Vercel before deployment.

The Solana smart contract is deployed independently of the frontend.

---

## Security & Disclaimer

Tickr is an experimental Web3 project intended for educational and development purposes.

- Uses Devnet test SOL only.
- Does not require users' private keys or seed phrases.
- Settlement requires an on-chain transaction.
- Smart contract tests have passed, but no independent security audit has been completed.
- Live Devnet settlement testing remains pending.
- Not intended for Mainnet or real-money use.

For additional security information, see [SECURITY.md](SECURITY.md).

---

<div align="center">

  <img src="frontend/public/brand/icon.svg" width="50" />

  <h2>Every second counts.</h2>

  <p>Built with Rust, Anchor and Solana.</p>

  <img src="https://img.shields.io/badge/BUILT_ON-SOLANA-0038FF?style=for-the-badge&logo=solana&logoColor=CCFF00" />

</div>
