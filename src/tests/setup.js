import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock Freighter API so tests don't need a real browser extension
vi.mock('@stellar/freighter-api', () => ({
  isConnected:      vi.fn().mockResolvedValue({ isConnected: true }),
  isAllowed:        vi.fn().mockResolvedValue({ isAllowed: true }),
  requestAccess:    vi.fn().mockResolvedValue({}),
  getAddress:       vi.fn().mockResolvedValue({ address: 'GABC1234TEST5678ABCDE' }),
  signTransaction:  vi.fn().mockResolvedValue({ signedTxXdr: 'mock_xdr' }),
  getNetwork:       vi.fn().mockResolvedValue({ network: 'TESTNET' }),
}))

// Mock stellar-sdk to avoid network calls in tests
vi.mock('@stellar/stellar-sdk', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    Horizon: {
      Server: vi.fn().mockImplementation(() => ({
        loadAccount: vi.fn().mockResolvedValue({
          balances: [{ asset_type: 'native', balance: '100.0000000' }]
        })
      }))
    },
    rpc: {
      ...actual.rpc,
      Server: vi.fn().mockImplementation(() => ({
        getAccount:          vi.fn().mockResolvedValue({ sequence: '1' }),
        simulateTransaction: vi.fn().mockResolvedValue({
          result: { retval: actual.nativeToScVal(0, { type: 'i128' }) }
        }),
        sendTransaction:     vi.fn().mockResolvedValue({ status: 'PENDING', hash: 'mock_hash_123' }),
        getTransaction:      vi.fn().mockResolvedValue({ status: 'SUCCESS' }),
        assembleTransaction: vi.fn(),
      }))
    },
  }
})