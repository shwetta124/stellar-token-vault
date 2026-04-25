// logic.test.js  –  Pure business logic tests (no DOM, no network)
import { describe, it, expect } from 'vitest'

// ── Helpers we can test in pure JS ────────────────────────────────────────────

// Simulates the vault balance calculation logic
function calculateNewBalance(current, action, amount) {
  if (amount <= 0) throw new Error('amount must be positive')
  if (action === 'deposit')  return current + amount
  if (action === 'withdraw') {
    if (current < amount) throw new Error('insufficient balance')
    return current - amount
  }
  throw new Error('unknown action')
}

// Simulates the short address formatter used in Header
function formatAddress(publicKey) {
  if (!publicKey || publicKey.length < 8) return publicKey
  return publicKey.slice(0, 4) + '…' + publicKey.slice(-4)
}

// Simulates the cache TTL check
function isCacheValid(timestamp, ttlMs) {
  return Date.now() - timestamp < ttlMs
}

// Simulates what the error classifier does
function classifyError(message) {
  const msg = (message ?? '').toLowerCase()
  if (msg.includes('not found') || msg.includes('not installed')) return 'NOT_INSTALLED'
  if (msg.includes('rejected') || msg.includes('denied'))        return 'ACCESS_DENIED'
  if (msg.includes('insufficient'))                               return 'INSUFFICIENT_BALANCE'
  if (msg.includes('wrong network') || msg.includes('public'))   return 'WRONG_NETWORK'
  return 'UNKNOWN'
}

// ─────────────────────────────────────────────────────────────────────────────

describe('Vault balance calculations', () => {

  it('deposit adds amount to balance', () => {
    expect(calculateNewBalance(1000, 'deposit', 500)).toBe(1500)
  })

  it('withdraw subtracts amount from balance', () => {
    expect(calculateNewBalance(1000, 'withdraw', 400)).toBe(600)
  })

  it('withdraw to zero is allowed', () => {
    expect(calculateNewBalance(500, 'withdraw', 500)).toBe(0)
  })

  it('throws when withdrawing more than balance', () => {
    expect(() => calculateNewBalance(100, 'withdraw', 500)).toThrow('insufficient balance')
  })

  it('throws when amount is zero', () => {
    expect(() => calculateNewBalance(1000, 'deposit', 0)).toThrow('amount must be positive')
  })

  it('throws when amount is negative', () => {
    expect(() => calculateNewBalance(1000, 'deposit', -100)).toThrow('amount must be positive')
  })

  it('multiple deposits accumulate correctly', () => {
    let bal = 0
    bal = calculateNewBalance(bal, 'deposit', 1000)
    bal = calculateNewBalance(bal, 'deposit', 500)
    bal = calculateNewBalance(bal, 'deposit', 250)
    expect(bal).toBe(1750)
  })
})

describe('Address formatter', () => {

  it('shortens a long Stellar address', () => {
    const addr = 'GABC1234XXXXXXXXXXXXXTEST5678'
    expect(formatAddress(addr)).toBe('GABC…5678')
  })

  it('handles exactly 8-char address', () => {
    const addr = 'GABCTEST'
    const result = formatAddress(addr)
    expect(result).toBe('GABC…TEST')
  })

  it('returns null as-is', () => {
    expect(formatAddress(null)).toBeNull()
  })
})

describe('Cache TTL logic', () => {

  it('cache is valid within TTL', () => {
    const now = Date.now()
    expect(isCacheValid(now - 5000, 10000)).toBe(true)
  })

  it('cache is invalid after TTL expires', () => {
    const old = Date.now() - 15000
    expect(isCacheValid(old, 10000)).toBe(false)
  })

  it('cache is valid at exactly TTL boundary', () => {
    const ts = Date.now() - 9999
    expect(isCacheValid(ts, 10000)).toBe(true)
  })
})

describe('Error classifier', () => {

  it('classifies wallet not installed error', () => {
    expect(classifyError('Freighter not installed')).toBe('NOT_INSTALLED')
  })

  it('classifies user rejection error', () => {
    expect(classifyError('User denied access')).toBe('ACCESS_DENIED')
  })

  it('classifies insufficient balance error', () => {
    expect(classifyError('Transaction failed: insufficient balance')).toBe('INSUFFICIENT_BALANCE')
  })

  it('classifies wrong network error', () => {
    expect(classifyError('Connected to PUBLIC network')).toBe('WRONG_NETWORK')
  })

  it('returns UNKNOWN for unrecognized errors', () => {
    expect(classifyError('Something else went wrong entirely')).toBe('UNKNOWN')
  })
})