// App.jsx
import { Toaster } from 'react-hot-toast'
import Header              from './components/Header.jsx'
import VaultCard           from './components/VaultCard.jsx'
import { StatsPanel, TxHistory } from './components/Panels.jsx'
import { useFreighter }    from './hooks/useFreighter.js'
import { useVault }        from './hooks/useVault.js'
import { CONTRACT_ID }     from './lib/stellar.js'

export default function App() {
  const wallet = useFreighter()
  const vault  = useVault(wallet.publicKey)

  const hasContract = CONTRACT_ID && !CONTRACT_ID.startsWith('undefined')

  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#1c1c1e',
            color:      '#f5f0e8',
            border:     '1px solid #2e2e30',
            fontFamily: "'DM Mono', monospace",
            fontSize:   '13px',
          },
        }}
      />

      {/* Grain overlay */}
      <div className="grain" aria-hidden="true" />

      <div className="app">
        <Header
          publicKey={wallet.publicKey}
          xlmBalance={wallet.xlmBalance}
          connecting={wallet.connecting}
          installed={wallet.installed}
          onConnect={wallet.connect}
          onDisconnect={wallet.disconnect}
        />

        <main className="main">
          {/* Contract warning banner */}
          {!hasContract && (
            <div className="banner-warn">
              ⚠ <code>VITE_CONTRACT_ID</code> not set — deploy the contract first and add it to <code>.env</code>. Balances will show 0.
            </div>
          )}

          <div className="layout">
            <VaultCard
              vaultBalance={vault.vaultBalance}
              loading={vault.loadingBal}
              processing={vault.processing}
              txState={vault.txState}
              onDeposit={vault.deposit}
              onWithdraw={vault.withdraw}
              connected={!!wallet.publicKey}
            />

            <div className="side-col">
              <StatsPanel stats={vault.stats} loading={vault.loadingStats} />
              <TxHistory  history={vault.history} />
            </div>
          </div>
        </main>

        <footer className="footer">
          <span>Stellar Orange Belt · Token Vault dApp · Testnet</span>
          {wallet.publicKey && (
            <a
              href={`https://stellar.expert/explorer/testnet/account/${wallet.publicKey}`}
              target="_blank" rel="noreferrer"
            >View Account ↗</a>
          )}
        </footer>
      </div>
    </>
  )
}