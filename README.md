# ◈ Stellar Token Vault — Orange Belt dApp

A complete Token Vault dApp built on Stellar Testnet using Soroban smart contracts. Users connect via **Freighter wallet**, deposit and withdraw vault points on-chain, and watch real-time stats update with caching and smooth loading states.

---

## 🎥 Demo Video

> [https://www.loom.com/share/f822d70d0eb84d67897627b8eaf3e06b]

---

## 🌐 Live Demo

> [https://stellar-token-vault.vercel.app/]

---

## 📸 Test Output

> [Add screenshot of npm test showing 57 passed]

![Test Output](./test-screenshot.png)

---

## 📋 Contract Details

| Item | Value |
|---|---|
| Network | Stellar Testnet |
| Contract ID | `CAFWG5UACYXCROSA56KB2T3XC2VKO6AH44OG3UQINPWE5VVIQAH2YWOC` |
| Deploy TX Hash | `53241380e6ab4ea4d40c53458a54b3ff8eb8c24430483e0838a10add5e80d899` |
| Deposit TX Hash | `1999457587aaeab36be798d693a04c760462247448e564e30e3c89667f7b7f00` |
| Contract Explorer | [View on Stellar Expert](https://stellar.expert/explorer/testnet/contract/CAFWG5UACYXCROSA56KB2T3XC2VKO6AH44OG3UQINPWE5VVIQAH2YWOC) |
| Deploy TX Explorer | [View on Stellar Expert](https://stellar.expert/explorer/testnet/tx/53241380e6ab4ea4d40c53458a54b3ff8eb8c24430483e0838a10add5e80d899) |
| Deposit TX Explorer | [View on Stellar Expert](https://stellar.expert/explorer/testnet/tx/1999457587aaeab36be798d693a04c760462247448e564e30e3c89667f7b7f00) |

---

## 🏆 Orange Belt Requirements

| Requirement | Status | Detail |
|---|---|---|
| Mini-dApp fully functional | ✅ | Deposit, withdraw, real-time balance + stats |
| Minimum 3 tests passing | ✅ | **57 tests** across 6 test files |
| README complete | ✅ | This document |
| Demo video recorded | ✅ | See link above |
| 3+ meaningful commits | ✅ | See git log |

---

## ✨ Features

- **Freighter-only wallet** — clean focused UX with install detection and network validation
- **Deposit & Withdraw** — full on-chain vault transactions via Soroban smart contract
- **Real-time balance** — auto-refreshes every 8 seconds via Soroban RPC
- **Caching layer** — 10-second TTL prevents redundant network calls
- **Loading skeletons** — every async operation has a proper loading state
- **Transaction status** — SIGNING → PENDING → SUCCESS / FAILED / TIMEOUT
- **Transaction history** — last 10 transactions with Stellar Explorer links
- **Global vault stats** — total deposited and transaction count on-chain
- **57 automated tests** — components, business logic, error classification, cache

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Wallet | Freighter (`@stellar/freighter-api`) |
| Blockchain | Stellar Testnet + Soroban RPC |
| Smart Contract | Rust + soroban-sdk 21.7.6 |
| Testing | Vitest + Testing Library |
| Styling | CSS custom properties |
| Deployment | Vercel |

---

## 🚀 Local Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/stellar-token-vault
cd stellar-token-vault

# 2. Install dependencies
npm install

# 3. Add contract ID
echo "VITE_CONTRACT_ID=CAFWG5UACYXCROSA56KB2T3XC2VKO6AH44OG3UQINPWE5VVIQAH2YWOC" > .env

# 4. Start dev server
npm run dev

# 5. Run tests
npm test
```

---

## 🧪 Tests — 57 Passing

```
Test Files  6 passed (6)
     Tests  57 passed (57)
```

| File | Tests | What it covers |
|---|---|---|
| `logic.test.js` | 18 | Balance math, address formatter, cache TTL, error classifier |
| `cache.test.js` | 8 | Cache store, retrieve, expire, clear behavior |
| `vaultCard.test.jsx` | 10 | VaultCard UI interactions and all states |
| `header.test.jsx` | 7 | Header wallet connection states |
| `panels.test.jsx` | 8 | StatsPanel loading and TxHistory rendering |
| `freighter.test.js` | 6 | Freighter connection and all error cases |

Run tests:

```bash
npm test
```

---

## 📦 Smart Contract

The Soroban contract is written in Rust and deployed on Stellar Testnet.

### Functions

| Function | Description |
|---|---|
| `deposit(user, amount)` | Deposit points into vault, emits event |
| `withdraw(user, amount)` | Withdraw points, panics if insufficient balance |
| `get_balance(user)` | Read vault balance for an address |
| `get_stats()` | Returns total deposited and transaction count |

### Deploy the contract yourself

```bash
# Install Rust
curl https://sh.rustup.rs -sSf | sh
rustup target add wasm32-unknown-unknown

# Install Stellar CLI
cargo install --locked stellar-cli --features opt

# Generate and fund deployer
stellar keys generate --global deployer --network testnet
# Fund at: https://friendbot.stellar.org?addr=YOUR_ADDRESS

# Build
cd contracts
stellar contract build

# Deploy
stellar contract deploy \
  --wasm target/wasm32v1-none/release/token_vault.wasm \
  --source deployer \
  --network testnet

# Test deposit via CLI
stellar contract invoke \
  --id YOUR_CONTRACT_ID \
  --source deployer \
  --network testnet \
  -- deposit \
  --user $(stellar keys address deployer) \
  --amount 1000
```

---

## ⚠️ Error Handling

| Error | Cause | User sees |
|---|---|---|
| `NOT_INSTALLED` | Freighter extension not in browser | Install prompt + freighter.app link |
| `ACCESS_DENIED` | User rejected connection | Retry prompt |
| `WRONG_NETWORK` | Freighter on Mainnet not Testnet | Switch network instructions |
| `INSUFFICIENT_BALANCE` | Vault balance too low to withdraw | Clear message |

---

## 🏗 Project Structure

```
stellar-token-vault/
├── contracts/
│   ├── src/lib.rs          ← Soroban Rust contract
│   └── Cargo.toml
├── src/
│   ├── lib/
│   │   ├── freighter.js    ← Freighter API + error classifier
│   │   └── stellar.js      ← Contract calls + 10s cache layer
│   ├── hooks/
│   │   ├── useFreighter.js ← wallet state
│   │   └── useVault.js     ← deposit/withdraw/balance/stats
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── VaultCard.jsx
│   │   └── Panels.jsx
│   ├── tests/
│   │   ├── setup.js
│   │   ├── logic.test.js
│   │   ├── cache.test.js
│   │   ├── vaultCard.test.jsx
│   │   ├── header.test.jsx
│   │   ├── panels.test.jsx
│   │   └── freighter.test.js
│   ├── styles/global.css
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── vite.config.js
├── package.json
└── README.md
```

---

## 🔗 Resources

- [Stellar Docs](https://developers.stellar.org)
- [Soroban Docs](https://soroban.stellar.org)
- [Freighter Wallet](https://freighter.app)
- [Freighter API Docs](https://docs.freighter.app)
- [Stellar Expert Testnet Explorer](https://stellar.expert/explorer/testnet)
- [Friendbot Faucet](https://friendbot.stellar.org)