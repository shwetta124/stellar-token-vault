// VaultCard.jsx  –  deposit + withdraw panel
import { useState } from 'react'

const PRESETS = [100, 250, 500, 1000]

export default function VaultCard({ vaultBalance, loading, processing, txState, onDeposit, onWithdraw, connected }) {
  const [amount, setAmount] = useState('')
  const [mode,   setMode]   = useState('deposit') // 'deposit' | 'withdraw'

  const parsed  = parseInt(amount, 10)
  const valid   = !isNaN(parsed) && parsed > 0
  const canExec = connected && valid && !processing

  const handleSubmit = () => {
    if (!valid) return
    if (mode === 'deposit')  onDeposit(parsed)
    else                     onWithdraw(parsed)
    setAmount('')
  }

  return (
    <div className="vault-card">
      {/* Balance display */}
      <div className="balance-section">
        <span className="balance-label">Your Vault Balance</span>
        {loading ? (
          <div className="balance-skeleton" />
        ) : (
          <div className="balance-amount">
            {vaultBalance !== null ? vaultBalance.toLocaleString() : '—'}
            <span className="balance-unit">pts</span>
          </div>
        )}
      </div>

      {/* Mode toggle */}
      <div className="mode-toggle">
        <button
          className={`mode-btn ${mode === 'deposit' ? 'active' : ''}`}
          onClick={() => setMode('deposit')}
        >↓ Deposit</button>
        <button
          className={`mode-btn ${mode === 'withdraw' ? 'active' : ''}`}
          onClick={() => setMode('withdraw')}
        >↑ Withdraw</button>
      </div>

      {/* Amount input */}
      <div className="input-group">
        <input
          className="amount-input"
          type="number"
          placeholder="Enter amount…"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          disabled={!connected || processing}
          min="1"
        />
        <div className="preset-row">
          {PRESETS.map(p => (
            <button
              key={p}
              className="preset-btn"
              onClick={() => setAmount(String(p))}
              disabled={!connected || processing}
            >{p}</button>
          ))}
        </div>
      </div>

      {/* Submit button */}
      <button
        className={`btn-action ${mode}`}
        onClick={handleSubmit}
        disabled={!canExec}
      >
        {processing ? (
          <><span className="spinner" /> {txState?.status === 'SIGNING' ? 'Sign in Freighter…' : 'Confirming…'}</>
        ) : (
          mode === 'deposit' ? `Deposit ${valid ? parsed.toLocaleString() : '…'} pts` : `Withdraw ${valid ? parsed.toLocaleString() : '…'} pts`
        )}
      </button>

      {/* Transaction status */}
      {txState && (
        <div className={`tx-status ${txState.status.toLowerCase()}`}>
          {txState.status === 'SIGNING'  && <><span className="spinner" /> Waiting for wallet signature…</>}
          {txState.status === 'PENDING'  && <><span className="spinner" /> Broadcasting to Stellar…</>}
          {txState.status === 'SUCCESS'  && <>✓ {txState.action} confirmed on-chain</>}
          {txState.status === 'FAILED'   && <>✗ Transaction failed</>}
          {txState.status === 'TIMEOUT'  && <>⏱ Timed out — check explorer</>}
          {txState.hash && txState.status !== 'SIGNING' && (
            <a
              className="tx-link"
              href={`https://stellar.expert/explorer/testnet/tx/${txState.hash}`}
              target="_blank" rel="noreferrer"
            >View on Explorer →</a>
          )}
        </div>
      )}

      {!connected && (
        <p className="connect-hint">Connect Freighter above to use the vault</p>
      )}
    </div>
  )
}