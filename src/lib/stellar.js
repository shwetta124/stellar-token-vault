// stellar.js  –  Stellar SDK + Soroban contract helpers
import * as StellarSdk from '@stellar/stellar-sdk'
import { signTx, NETWORK_PASSPHRASE } from './freighter.js'

export const HORIZON_URL    = 'https://horizon-testnet.stellar.org'
export const SOROBAN_RPC    = 'https://soroban-testnet.stellar.org'
export const CONTRACT_ID    = import.meta.env.VITE_CONTRACT_ID || ''

export const horizon = new StellarSdk.Horizon.Server(HORIZON_URL)
export const rpc     = new StellarSdk.rpc.Server(SOROBAN_RPC)

// ── Cache layer  (simple in-memory, 10-second TTL) ────────────────────────────
const cache = new Map()
const CACHE_TTL = 10_000 // 10 seconds

function cacheGet(key) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.ts > CACHE_TTL) { cache.delete(key); return null }
  return entry.value
}
function cacheSet(key, value) {
  cache.set(key, { value, ts: Date.now() })
}
export function cacheClear(key) {
  if (key) cache.delete(key)
  else cache.clear()
}

// ─────────────────────────────────────────────────────────────────────────────
// getBalance  –  XLM balance from Horizon (cached)
// ─────────────────────────────────────────────────────────────────────────────
export async function getXlmBalance(publicKey) {
  const key = `xlm_${publicKey}`
  const cached = cacheGet(key)
  if (cached !== null) return cached

  const account = await horizon.loadAccount(publicKey)
  const xlm = account.balances.find(b => b.asset_type === 'native')
  const bal = xlm ? parseFloat(xlm.balance).toFixed(2) : '0.00'
  cacheSet(key, bal)
  return bal
}

// ─────────────────────────────────────────────────────────────────────────────
// getVaultBalance  –  read vault balance from contract (cached)
// ─────────────────────────────────────────────────────────────────────────────
export async function getVaultBalance(publicKey) {
  const key = `vault_${publicKey}`
  const cached = cacheGet(key)
  if (cached !== null) return cached

  if (!CONTRACT_ID) return 0

  try {
    const contract = new StellarSdk.Contract(CONTRACT_ID)
    const account  = await rpc.getAccount(publicKey)

    const tx = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(
        contract.call('get_balance',
          StellarSdk.nativeToScVal(publicKey, { type: 'address' })
        )
      )
      .setTimeout(30)
      .build()

    const sim = await rpc.simulateTransaction(tx)
    if (StellarSdk.rpc.Api.isSimulationError(sim)) return 0

    const raw = StellarSdk.scValToNative(sim.result?.retval)
    const val = Number(raw ?? 0)
    cacheSet(key, val)
    return val
  } catch {
    return 0
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getVaultStats  –  total deposited + tx count (cached)
// ─────────────────────────────────────────────────────────────────────────────
export async function getVaultStats() {
  const key = 'vault_stats'
  const cached = cacheGet(key)
  if (cached !== null) return cached

  if (!CONTRACT_ID) return { total_deposited: 0, tx_count: 0 }

  try {
    const contract = new StellarSdk.Contract(CONTRACT_ID)
    // Use a known funded account for read-only calls
    const account  = await rpc.getAccount(
      'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN'
    ).catch(() => null)

    if (!account) return { total_deposited: 0, tx_count: 0 }

    const tx = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call('get_stats'))
      .setTimeout(30)
      .build()

    const sim = await rpc.simulateTransaction(tx)
    if (StellarSdk.rpc.Api.isSimulationError(sim)) return { total_deposited: 0, tx_count: 0 }

    const raw = StellarSdk.scValToNative(sim.result?.retval)
    const stats = {
      total_deposited: Number(raw?.total_deposited ?? 0),
      tx_count:        Number(raw?.tx_count ?? 0),
    }
    cacheSet(key, stats)
    return stats
  } catch {
    return { total_deposited: 0, tx_count: 0 }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// buildAndSubmit  –  generic helper: build → simulate → assemble → sign → send
// ─────────────────────────────────────────────────────────────────────────────
async function buildAndSubmit(publicKey, operation) {
  const contract = new StellarSdk.Contract(CONTRACT_ID)
  const account  = await rpc.getAccount(publicKey)

  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(30)
    .build()

  // Simulate
  const sim = await rpc.simulateTransaction(tx)
  if (StellarSdk.rpc.Api.isSimulationError(sim)) {
    const msg = sim.error ?? 'Simulation failed'
    if (msg.includes('insufficient')) throw { type: 'INSUFFICIENT_BALANCE', title: 'Insufficient Balance', message: 'Your vault balance is too low for this withdrawal.' }
    throw new Error(msg)
  }

  // Assemble with resource fees
  const assembled = StellarSdk.rpc.assembleTransaction(tx, sim).build()

  // Sign via Freighter
  const signedXdr = await signTx(assembled.toXDR())

  // Submit
  const result = await rpc.sendTransaction(
    StellarSdk.TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE)
  )

  if (result.status === 'ERROR') {
    throw new Error(`Submit error: ${JSON.stringify(result.errorResult)}`)
  }

  return result.hash
}

// ─────────────────────────────────────────────────────────────────────────────
// deposit  –  deposit amount into vault
// ─────────────────────────────────────────────────────────────────────────────
export async function deposit(publicKey, amount) {
  if (!CONTRACT_ID) throw new Error('Contract not configured. Set VITE_CONTRACT_ID in .env')

  const contract = new StellarSdk.Contract(CONTRACT_ID)
  const hash = await buildAndSubmit(
    publicKey,
    contract.call(
      'deposit',
      StellarSdk.nativeToScVal(publicKey, { type: 'address' }),
      StellarSdk.nativeToScVal(BigInt(amount), { type: 'i128' }),
    )
  )

  // Bust cache so UI refreshes
  cacheClear(`vault_${publicKey}`)
  cacheClear('vault_stats')
  cacheClear(`xlm_${publicKey}`)
  return hash
}

// ─────────────────────────────────────────────────────────────────────────────
// withdraw  –  withdraw amount from vault
// ─────────────────────────────────────────────────────────────────────────────
export async function withdraw(publicKey, amount) {
  if (!CONTRACT_ID) throw new Error('Contract not configured. Set VITE_CONTRACT_ID in .env')

  const contract = new StellarSdk.Contract(CONTRACT_ID)
  const hash = await buildAndSubmit(
    publicKey,
    contract.call(
      'withdraw',
      StellarSdk.nativeToScVal(publicKey, { type: 'address' }),
      StellarSdk.nativeToScVal(BigInt(amount), { type: 'i128' }),
    )
  )

  cacheClear(`vault_${publicKey}`)
  cacheClear('vault_stats')
  return hash
}

// ─────────────────────────────────────────────────────────────────────────────
// waitForTx  –  poll until confirmed or failed
// ─────────────────────────────────────────────────────────────────────────────
export async function waitForTx(hash, maxAttempts = 12) {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, 2500))
    try {
      const res = await rpc.getTransaction(hash)
      if (res.status === 'SUCCESS') return { status: 'SUCCESS', hash }
      if (res.status === 'FAILED')  return { status: 'FAILED',  hash }
    } catch { /* still pending */ }
  }
  return { status: 'TIMEOUT', hash }
}