// useVault.js  –  vault state: balance, stats, deposit/withdraw
import { useState, useCallback, useEffect, useRef } from 'react'
import {
  getVaultBalance,
  getVaultStats,
  deposit as doDeposit,
  withdraw as doWithdraw,
  waitForTx,
} from '../lib/stellar.js'
import toast from 'react-hot-toast'

export function useVault(publicKey) {
  const [vaultBalance, setVaultBalance] = useState(null)
  const [stats,        setStats]        = useState({ total_deposited: 0, tx_count: 0 })
  const [loadingBal,   setLoadingBal]   = useState(false)
  const [loadingStats, setLoadingStats] = useState(false)
  const [txState,      setTxState]      = useState(null) // { hash, status, action }
  const [processing,   setProcessing]   = useState(false)

  // Transaction history (in-memory, lost on refresh — upgrade to localStorage)
  const [history, setHistory] = useState([])

  const pollRef = useRef(null)

  // ── Fetch vault balance ───────────────────────────────────────────────────
  const fetchBalance = useCallback(async () => {
    if (!publicKey) return
    setLoadingBal(true)
    try {
      const bal = await getVaultBalance(publicKey)
      setVaultBalance(bal)
    } catch {
      setVaultBalance(0)
    } finally {
      setLoadingBal(false)
    }
  }, [publicKey])

  // ── Fetch global stats ────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setLoadingStats(true)
    try {
      const s = await getVaultStats()
      setStats(s)
    } finally {
      setLoadingStats(false)
    }
  }, [])

  // ── Auto-refresh when publicKey changes ──────────────────────────────────
  useEffect(() => {
    if (!publicKey) { setVaultBalance(null); return }
    fetchBalance()
    fetchStats()
    // Real-time poll every 8 seconds
    pollRef.current = setInterval(() => {
      fetchBalance()
      fetchStats()
    }, 8000)
    return () => clearInterval(pollRef.current)
  }, [publicKey, fetchBalance, fetchStats])

  // ── Generic tx executor ──────────────────────────────────────────────────
  const executeTx = useCallback(async (action, fn, amount) => {
    setProcessing(true)
    setTxState({ hash: null, status: 'SIGNING', action })
    const toastId = toast.loading(`Waiting for Freighter signature…`)

    try {
      const hash = await fn()
      setTxState({ hash, status: 'PENDING', action })
      toast.loading('Confirming on Stellar…', { id: toastId })

      const result = await waitForTx(hash)
      setTxState({ hash, status: result.status, action })

      if (result.status === 'SUCCESS') {
        toast.success(`${action} of ${amount} confirmed! 🎉`, { id: toastId })
        setHistory(h => [{
          action, amount, hash,
          ts: new Date().toLocaleTimeString(),
          status: 'SUCCESS',
        }, ...h.slice(0, 9)])
        await fetchBalance()
        await fetchStats()
      } else {
        toast.error(`Transaction ${result.status.toLowerCase()}`, { id: toastId })
      }
    } catch (err) {
      setTxState(null)
      const msg = err?.message ?? err?.title ?? 'Transaction failed'
      toast.error(msg, { id: toastId })
    } finally {
      setProcessing(false)
    }
  }, [fetchBalance, fetchStats])

  // ── Deposit ───────────────────────────────────────────────────────────────
  const deposit = useCallback(async (amount) => {
    if (!publicKey) { toast.error('Connect Freighter first'); return }
    await executeTx('Deposit', () => doDeposit(publicKey, amount), amount)
  }, [publicKey, executeTx])

  // ── Withdraw ──────────────────────────────────────────────────────────────
  const withdraw = useCallback(async (amount) => {
    if (!publicKey) { toast.error('Connect Freighter first'); return }
    await executeTx('Withdrawal', () => doWithdraw(publicKey, amount), amount)
  }, [publicKey, executeTx])

  return {
    vaultBalance,
    stats,
    loadingBal,
    loadingStats,
    txState,
    processing,
    history,
    deposit,
    withdraw,
    refreshAll: async () => { await fetchBalance(); await fetchStats() },
  }
}