// freighter.test.js  –  Unit tests for Freighter wallet helpers
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as FreighterApi from '@stellar/freighter-api'

// We test the logic in freighter.js directly
// These tests run without needing a real browser or Freighter extension

describe('Freighter connection logic', () => {

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Test 1: detect installed ──────────────────────────────────────────────
  it('detects Freighter as installed when isConnected returns true', async () => {
    FreighterApi.isConnected.mockResolvedValue({ isConnected: true })
    const { checkFreighterInstalled } = await import('../lib/freighter.js')
    const result = await checkFreighterInstalled()
    expect(result).toBe(true)
  })

  // ── Test 2: detect NOT installed ─────────────────────────────────────────
  it('detects Freighter as NOT installed when isConnected returns false', async () => {
    FreighterApi.isConnected.mockResolvedValue({ isConnected: false })
    const { checkFreighterInstalled } = await import('../lib/freighter.js')
    const result = await checkFreighterInstalled()
    expect(result).toBe(false)
  })

  // ── Test 3: throws NOT_INSTALLED when extension is absent ─────────────────
  it('throws NOT_INSTALLED error when Freighter is not present', async () => {
    FreighterApi.isConnected.mockResolvedValue({ isConnected: false })
    const { connectFreighter } = await import('../lib/freighter.js')

    await expect(connectFreighter()).rejects.toMatchObject({
      type: 'NOT_INSTALLED',
    })
  })

  // ── Test 4: throws WRONG_NETWORK when on mainnet ──────────────────────────
  it('throws WRONG_NETWORK when Freighter is on mainnet', async () => {
    FreighterApi.isConnected.mockResolvedValue({ isConnected: true })
    FreighterApi.isAllowed.mockResolvedValue({ isAllowed: true })
    FreighterApi.getAddress.mockResolvedValue({ address: 'GABC123TEST' })
    FreighterApi.getNetwork.mockResolvedValue({ network: 'PUBLIC' })

    const { connectFreighter } = await import('../lib/freighter.js')
    await expect(connectFreighter()).rejects.toMatchObject({
      type: 'WRONG_NETWORK',
    })
  })

  // ── Test 5: returns address on success ────────────────────────────────────
  it('returns the public key on successful connection', async () => {
    FreighterApi.isConnected.mockResolvedValue({ isConnected: true })
    FreighterApi.isAllowed.mockResolvedValue({ isAllowed: true })
    FreighterApi.getAddress.mockResolvedValue({ address: 'GABC1234TESTADDRESS' })
    FreighterApi.getNetwork.mockResolvedValue({ network: 'TESTNET' })

    const { connectFreighter } = await import('../lib/freighter.js')
    const address = await connectFreighter()
    expect(address).toBe('GABC1234TESTADDRESS')
  })

  // ── Test 6: throws ACCESS_DENIED when user rejects ────────────────────────
  it('throws ACCESS_DENIED when user rejects connection', async () => {
    FreighterApi.isConnected.mockResolvedValue({ isConnected: true })
    FreighterApi.isAllowed.mockResolvedValue({ isAllowed: false })
    FreighterApi.requestAccess.mockResolvedValue({ error: 'User denied access' })

    const { connectFreighter } = await import('../lib/freighter.js')
    await expect(connectFreighter()).rejects.toMatchObject({
      type: 'ACCESS_DENIED',
    })
  })
})