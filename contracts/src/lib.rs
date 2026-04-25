#![no_std]
// ─────────────────────────────────────────────────────────────────────────────
// token_vault  –  Soroban Smart Contract (Orange Belt)
//
// A simple token vault where users can:
//   deposit(user, amount)     → deposit XLM-equivalent points
//   withdraw(user, amount)    → withdraw if balance allows
//   get_balance(user)         → read current balance
//   get_total_deposited()     → global stats
//   get_transaction_count()   → how many deposits/withdrawals happened
//
// All state is persistent. Events emitted on every mutation.
// ─────────────────────────────────────────────────────────────────────────────

use soroban_sdk::{
    contract, contractimpl, contracttype,
    Address, Env, Map, Symbol, symbol_short, log,
};

// ── Storage keys ─────────────────────────────────────────────────────────────
const BALANCES:   Symbol = symbol_short!("BALANCES");
const TOTAL_DEP:  Symbol = symbol_short!("TOTAL_DEP");
const TX_COUNT:   Symbol = symbol_short!("TX_COUNT");

// ── Return types ─────────────────────────────────────────────────────────────
#[contracttype]
#[derive(Clone, Debug)]
pub struct VaultStats {
    pub total_deposited: i128,
    pub tx_count:        u64,
}

#[contract]
pub struct TokenVaultContract;

#[contractimpl]
impl TokenVaultContract {

    // ── deposit ──────────────────────────────────────────────────────────────
    pub fn deposit(env: Env, user: Address, amount: i128) {
        user.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let mut balances: Map<Address, i128> = env
            .storage().persistent()
            .get(&BALANCES)
            .unwrap_or_else(|| Map::new(&env));

        let current: i128 = balances.get(user.clone()).unwrap_or(0);
        balances.set(user.clone(), current + amount);
        env.storage().persistent().set(&BALANCES, &balances);

        // update global stats
        let total: i128 = env.storage().persistent().get(&TOTAL_DEP).unwrap_or(0);
        env.storage().persistent().set(&TOTAL_DEP, &(total + amount));

        let count: u64 = env.storage().persistent().get(&TX_COUNT).unwrap_or(0);
        env.storage().persistent().set(&TX_COUNT, &(count + 1));

        // emit event
        env.events().publish((symbol_short!("deposit"), user.clone()), amount);
        log!(&env, "Deposit: {} deposited {}", user, amount);
    }

    // ── withdraw ─────────────────────────────────────────────────────────────
    pub fn withdraw(env: Env, user: Address, amount: i128) {
        user.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let mut balances: Map<Address, i128> = env
            .storage().persistent()
            .get(&BALANCES)
            .unwrap_or_else(|| Map::new(&env));

        let current: i128 = balances.get(user.clone()).unwrap_or(0);
        if current < amount {
            panic!("insufficient balance");
        }

        balances.set(user.clone(), current - amount);
        env.storage().persistent().set(&BALANCES, &balances);

        let count: u64 = env.storage().persistent().get(&TX_COUNT).unwrap_or(0);
        env.storage().persistent().set(&TX_COUNT, &(count + 1));

        env.events().publish((symbol_short!("withdraw"), user.clone()), amount);
        log!(&env, "Withdraw: {} withdrew {}", user, amount);
    }

    // ── get_balance ──────────────────────────────────────────────────────────
    pub fn get_balance(env: Env, user: Address) -> i128 {
        let balances: Map<Address, i128> = env
            .storage().persistent()
            .get(&BALANCES)
            .unwrap_or_else(|| Map::new(&env));
        balances.get(user).unwrap_or(0)
    }

    // ── get_stats ────────────────────────────────────────────────────────────
    pub fn get_stats(env: Env) -> VaultStats {
        VaultStats {
            total_deposited: env.storage().persistent().get(&TOTAL_DEP).unwrap_or(0),
            tx_count:        env.storage().persistent().get(&TX_COUNT).unwrap_or(0),
        }
    }
}

// ── Tests ─────────────────────────────────────────────────────────────────────
#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, Env, Address};

    #[test]
    fn test_deposit_increases_balance() {
        let env    = Env::default();
        env.mock_all_auths();
        let id     = env.register(TokenVaultContract, ());
        let client = TokenVaultContractClient::new(&env, &id);
        let user   = Address::generate(&env);

        client.deposit(&user, &1000);
        assert_eq!(client.get_balance(&user), 1000);
    }

    #[test]
    fn test_multiple_deposits_accumulate() {
        let env    = Env::default();
        env.mock_all_auths();
        let id     = env.register(TokenVaultContract, ());
        let client = TokenVaultContractClient::new(&env, &id);
        let user   = Address::generate(&env);

        client.deposit(&user, &500);
        client.deposit(&user, &300);
        assert_eq!(client.get_balance(&user), 800);
    }

    #[test]
    fn test_withdraw_reduces_balance() {
        let env    = Env::default();
        env.mock_all_auths();
        let id     = env.register(TokenVaultContract, ());
        let client = TokenVaultContractClient::new(&env, &id);
        let user   = Address::generate(&env);

        client.deposit(&user, &1000);
        client.withdraw(&user, &400);
        assert_eq!(client.get_balance(&user), 600);
    }

    #[test]
    #[should_panic(expected = "insufficient balance")]
    fn test_overdraft_panics() {
        let env    = Env::default();
        env.mock_all_auths();
        let id     = env.register(TokenVaultContract, ());
        let client = TokenVaultContractClient::new(&env, &id);
        let user   = Address::generate(&env);

        client.deposit(&user, &100);
        client.withdraw(&user, &500); // should panic
    }

    #[test]
    fn test_stats_track_correctly() {
        let env    = Env::default();
        env.mock_all_auths();
        let id     = env.register(TokenVaultContract, ());
        let client = TokenVaultContractClient::new(&env, &id);
        let user   = Address::generate(&env);

        client.deposit(&user, &1000);
        client.deposit(&user, &500);
        client.withdraw(&user, &200);

        let stats = client.get_stats();
        assert_eq!(stats.total_deposited, 1500); // only deposits count
        assert_eq!(stats.tx_count, 3);           // 2 deposits + 1 withdraw
    }

    #[test]
    fn test_multiple_users_independent() {
        let env    = Env::default();
        env.mock_all_auths();
        let id     = env.register(TokenVaultContract, ());
        let client = TokenVaultContractClient::new(&env, &id);
        let alice  = Address::generate(&env);
        let bob    = Address::generate(&env);

        client.deposit(&alice, &1000);
        client.deposit(&bob, &500);

        assert_eq!(client.get_balance(&alice), 1000);
        assert_eq!(client.get_balance(&bob), 500);
    }
}