// StatsPanel.jsx  –  global vault stats
export function StatsPanel({ stats, loading }) {
  return (
    <div className="stats-panel">
      <h3 className="panel-title">Vault Stats</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Deposited</span>
          {loading
            ? <div className="stat-skeleton" />
            : <span className="stat-value">{stats.total_deposited.toLocaleString()}</span>
          }
          <span className="stat-unit">pts</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Transactions</span>
          {loading
            ? <div className="stat-skeleton" />
            : <span className="stat-value">{stats.tx_count}</span>
          }
          <span className="stat-unit">total</span>
        </div>
      </div>
      <div className="live-row">
        <span className="live-dot" />
        <span className="live-text">Refreshes every 8s</span>
      </div>
    </div>
  )
}

// TxHistory.jsx  –  last 10 transactions (in-memory)
export function TxHistory({ history }) {
  if (history.length === 0) return (
    <div className="history-panel empty">
      <h3 className="panel-title">Transaction History</h3>
      <p className="empty-msg">Your transactions will appear here</p>
    </div>
  )

  return (
    <div className="history-panel">
      <h3 className="panel-title">Transaction History</h3>
      <div className="history-list">
        {history.map((tx, i) => (
          <div key={i} className={`history-item ${tx.action.toLowerCase()}`}>
            <span className="history-icon">{tx.action === 'Deposit' ? '↓' : '↑'}</span>
            <div className="history-info">
              <span className="history-action">{tx.action}</span>
              <span className="history-time">{tx.ts}</span>
            </div>
            <span className="history-amount">
              {tx.action === 'Deposit' ? '+' : '−'}{tx.amount.toLocaleString()} pts
            </span>
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${tx.hash}`}
              target="_blank" rel="noreferrer"
              className="history-link"
            >↗</a>
          </div>
        ))}
      </div>
    </div>
  )
}