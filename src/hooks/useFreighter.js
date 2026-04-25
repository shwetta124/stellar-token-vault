// useFreighter.js  –  Freighter wallet state management
import { useState, useCallback, useEffect } from 'react'
import { connectFreighter, checkFreighterInstalled } from '../lib/freighter.js'
import { getXlmBalance } from '../lib/stellar.js'
import toast from 'react-hot-toast'

export function useFreighter() {
  const [publicKey,   setPublicKey]   = useState(null)
  const [xlmBalance,  setXlmBalance]  = useState(null)
  const [connecting,  setConnecting]  = useState(false)
  const [installed,   setInstalled]   = useState(null) // null = checking

  // Check if Freighter is installed on mount
  useEffect(() => {
    checkFreighterInstalled().then(setInstalled)
  }, [])

  const connect = useCallback(async () => {
    setConnecting(true)
    try {
      const address = await connectFreighter()
      setPublicKey(address)

      // Fetch XLM balance
      try {
        const bal = await getXlmBalance(address)
        setXlmBalance(bal)
      } catch {
        setXlmBalance('—')
      }

      toast.success('Freighter connected!')
      return address
    } catch (err) {
      // err is our classified object
      if (err.type === 'NOT_INSTALLED') {
        toast.error('Freighter not installed — get it at freighter.app', { duration: 5000 })
      } else if (err.type === 'WRONG_NETWORK') {
        toast.error(err.message, { duration: 6000 })
      } else {
        toast.error(err.message ?? 'Connection failed')
      }
      throw err
    } finally {
      setConnecting(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    setPublicKey(null)
    setXlmBalance(null)
    toast('Disconnected', { icon: '👋' })
  }, [])

  const refreshBalance = useCallback(async (key) => {
    const addr = key ?? publicKey
    if (!addr) return
    try {
      const bal = await getXlmBalance(addr)
      setXlmBalance(bal)
    } catch { /* silent */ }
  }, [publicKey])

  return {
    publicKey,
    xlmBalance,
    connecting,
    installed,
    connect,
    disconnect,
    refreshBalance,
  }
}