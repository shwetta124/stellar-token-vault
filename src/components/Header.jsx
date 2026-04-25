// Header.jsx
export default function Header({ publicKey, xlmBalance, connecting, installed, onConnect, onDisconnect }) {
  const short = publicKey ? publicKey.slice(0,4) + '…' + publicKey.slice(-4) : null

  return (
    <header className="header">
      <div className="brand">
        <div className="brand-icon">◈</div>
        <div>
          <div className="brand-name">Token Vault</div>
          <div className="brand-sub">Stellar Testnet</div>
        </div>
      </div>

      <div className="header-right">
        {publicKey ? (
          <div className="wallet-pill">
            <div className="freighter-dot" />
            <div className="wallet-info">
              <span className="wallet-addr">{short}</span>
              <span className="wallet-xlm">{xlmBalance} XLM</span>
            </div>
            <button className="btn-sm" onClick={onDisconnect}>Disconnect</button>
          </div>
        ) : (
          <button
            className="btn-connect"
            onClick={onConnect}
            disabled={connecting || installed === false}
            title={installed === false ? 'Install Freighter at freighter.app' : ''}
          >
            {connecting ? (
              <><span className="spinner" /> Connecting…</>
            ) : installed === false ? (
              '⚠ Install Freighter'
            ) : (
              <><span className="freighter-logo">F</span> Connect Freighter</>
            )}
          </button>
        )}
      </div>
    </header>
  )
}