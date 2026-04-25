// freighter.js  –  All Freighter wallet interactions
// Using @stellar/freighter-api (official Freighter package)

import {
  isConnected,
  isAllowed,
  requestAccess,
  getAddress,
  signTransaction,
  getNetwork,
} from '@stellar/freighter-api'

export const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015'
export const NETWORK            = 'TESTNET'

// ─────────────────────────────────────────────────────────────────────────────
// checkFreighterInstalled  –  returns true if extension exists in browser
// ─────────────────────────────────────────────────────────────────────────────
export async function checkFreighterInstalled() {
  try {
    const connected = await isConnected()
    return connected?.isConnected === true
  } catch {
    return false
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// connectFreighter  –  request access + return public key
// Throws a classified error object on failure
// ─────────────────────────────────────────────────────────────────────────────
export async function connectFreighter() {
  // 1. Check installed
  const installed = await checkFreighterInstalled()
  if (!installed) {
    throw {
      type:    'NOT_INSTALLED',
      title:   'Freighter Not Found',
      message: 'Install the Freighter extension, then refresh this page.',
      link:    'https://freighter.app',
    }
  }

  // 2. Check already allowed
  const allowed = await isAllowed()

  // 3. Request access if not yet allowed
  if (!allowed?.isAllowed) {
    const result = await requestAccess()
    if (result?.error) {
      throw {
        type:    'ACCESS_DENIED',
        title:   'Access Denied',
        message: 'You rejected the connection request. Click Connect and approve in Freighter.',
      }
    }
  }

  // 4. Get address
  const addrResult = await getAddress()
  if (addrResult?.error || !addrResult?.address) {
    throw {
      type:    'NO_ADDRESS',
      title:   'No Address',
      message: 'Could not read your wallet address. Make sure Freighter is unlocked.',
    }
  }

  // 5. Verify network
  const networkResult = await getNetwork()
  const net = networkResult?.network?.toUpperCase() ?? ''
  if (!net.includes('TEST')) {
    throw {
      type:    'WRONG_NETWORK',
      title:   'Wrong Network',
      message: `Freighter is on ${networkResult?.network ?? 'unknown'}. Switch to Testnet in Freighter Settings → Network.`,
    }
  }

  return addrResult.address
}

// ─────────────────────────────────────────────────────────────────────────────
// signTx  –  sign a transaction XDR string
// ─────────────────────────────────────────────────────────────────────────────
export async function signTx(txXdr) {
  const result = await signTransaction(txXdr, {
    networkPassphrase: NETWORK_PASSPHRASE,
  })

  if (result?.error) {
    // User cancelled
    if (result.error.toLowerCase().includes('cancel') ||
        result.error.toLowerCase().includes('reject') ||
        result.error.toLowerCase().includes('denied')) {
      throw {
        type:    'USER_REJECTED',
        title:   'Transaction Cancelled',
        message: 'You cancelled the transaction in Freighter.',
      }
    }
    throw {
      type:    'SIGN_ERROR',
      title:   'Signing Failed',
      message: result.error,
    }
  }

  return result.signedTxXdr
}