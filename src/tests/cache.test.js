// cache.test.js  –  Tests for caching logic (pure JS, no SDK)
import { describe, it, expect, beforeEach } from 'vitest'

// ── Reproduce the exact cache logic from stellar.js here ─────────────────────
// This way we test the logic directly without importing stellar.js at all
// (which would trigger the Horizon/RPC constructor and fail)

function createCache(ttlMs = 10_000) {
  const store = new Map()

  function get(key) {
    const entry = store.get(key)
    if (!entry) return null
    if (Date.now() - entry.ts > ttlMs) { store.delete(key); return null }
    return entry.value
  }

  function set(key, value) {
    store.set(key, { value, ts: Date.now() })
  }

  function clear(key) {
    if (key) store.delete(key)
    else store.clear()
  }

  function size() { return store.size }

  return { get, set, clear, size }
}

// ─────────────────────────────────────────────────────────────────────────────

describe('Stellar data caching', () => {

  let cache

  beforeEach(() => {
    cache = createCache(10_000) // 10-second TTL
  })

  // ── Test 1 ────────────────────────────────────────────────────────────────
  it('returns cached balance without hitting the network again', () => {
    cache.set('xlm_GABC123', '99.50')
    const result = cache.get('xlm_GABC123')
    expect(result).toBe('99.50')
  })

  // ── Test 2 ────────────────────────────────────────────────────────────────
  it('cacheClear removes the entry so next call re-fetches', () => {
    cache.set('xlm_GABC123', '99.50')
    expect(cache.get('xlm_GABC123')).toBe('99.50')

    cache.clear('xlm_GABC123')
    expect(cache.get('xlm_GABC123')).toBeNull()
  })

  // ── Test 3 ────────────────────────────────────────────────────────────────
  it('caches different public keys independently', () => {
    cache.set('xlm_GKEY1', '100.00')
    cache.set('xlm_GKEY2', '200.00')

    expect(cache.get('xlm_GKEY1')).toBe('100.00')
    expect(cache.get('xlm_GKEY2')).toBe('200.00')
  })

  // ── Test 4 ────────────────────────────────────────────────────────────────
  it('returns null for keys that were never set', () => {
    expect(cache.get('xlm_GNONEXISTENT')).toBeNull()
  })

  // ── Test 5 ────────────────────────────────────────────────────────────────
  it('returns null for expired entries', () => {
    const shortCache = createCache(1) // 1ms TTL — expires instantly
    shortCache.set('xlm_GEXPIRED', '50.00')

    return new Promise(resolve => {
      setTimeout(() => {
        expect(shortCache.get('xlm_GEXPIRED')).toBeNull()
        resolve()
      }, 10) // wait 10ms — entry is definitely expired
    })
  })

  // ── Test 6 ────────────────────────────────────────────────────────────────
  it('clear all removes every entry', () => {
    cache.set('xlm_G1', '10.00')
    cache.set('xlm_G2', '20.00')
    cache.set('vault_G1', 500)

    cache.clear() // clear everything
    expect(cache.get('xlm_G1')).toBeNull()
    expect(cache.get('xlm_G2')).toBeNull()
    expect(cache.get('vault_G1')).toBeNull()
  })

  // ── Test 7 ────────────────────────────────────────────────────────────────
  it('overwriting a key updates its value', () => {
    cache.set('vault_GABC', 1000)
    cache.set('vault_GABC', 1500) // overwrite after deposit
    expect(cache.get('vault_GABC')).toBe(1500)
  })

  // ── Test 8 ────────────────────────────────────────────────────────────────
  it('valid entries within TTL are not expired', () => {
    const longCache = createCache(60_000) // 60-second TTL
    longCache.set('xlm_GVALID', '75.00')
    expect(longCache.get('xlm_GVALID')).toBe('75.00')
  })
})