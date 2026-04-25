// panels.test.jsx  –  Tests for StatsPanel and TxHistory
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StatsPanel, TxHistory } from '../components/Panels.jsx'

describe('StatsPanel', () => {

  it('displays total deposited and tx count', () => {
    render(<StatsPanel stats={{ total_deposited: 5000, tx_count: 12 }} loading={false} />)
    expect(screen.getByText('5,000')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
  })

  it('shows skeleton loaders when loading', () => {
    render(<StatsPanel stats={{ total_deposited: 0, tx_count: 0 }} loading={true} />)
    const skeletons = document.querySelectorAll('.stat-skeleton')
    expect(skeletons.length).toBeGreaterThanOrEqual(2)
  })

  it('shows live refresh indicator', () => {
    render(<StatsPanel stats={{ total_deposited: 0, tx_count: 0 }} loading={false} />)
    expect(screen.getByText(/refreshes every/i)).toBeInTheDocument()
  })
})

describe('TxHistory', () => {

  it('shows empty message when no history', () => {
    render(<TxHistory history={[]} />)
    expect(screen.getByText(/transactions will appear/i)).toBeInTheDocument()
  })

  it('renders deposit history items', () => {
    const history = [{
      action: 'Deposit', amount: 500,
      hash: 'abc123def456', ts: '10:30:00', status: 'SUCCESS',
    }]
    render(<TxHistory history={history} />)
    expect(screen.getByText('+500 pts')).toBeInTheDocument()
    expect(screen.getByText('Deposit')).toBeInTheDocument()
  })

  it('renders withdrawal with minus sign', () => {
    const history = [{
      action: 'Withdrawal', amount: 200,
      hash: 'xyz789', ts: '11:00:00', status: 'SUCCESS',
    }]
    render(<TxHistory history={history} />)
    expect(screen.getByText('−200 pts')).toBeInTheDocument()
  })

  it('renders multiple history items', () => {
    const history = [
      { action: 'Deposit',    amount: 1000, hash: 'hash1', ts: '09:00', status: 'SUCCESS' },
      { action: 'Withdrawal', amount: 300,  hash: 'hash2', ts: '09:05', status: 'SUCCESS' },
      { action: 'Deposit',    amount: 500,  hash: 'hash3', ts: '09:10', status: 'SUCCESS' },
    ]
    render(<TxHistory history={history} />)
    const items = document.querySelectorAll('.history-item')
    expect(items.length).toBe(3)
  })

  it('explorer links point to correct testnet URL', () => {
    const history = [{
      action: 'Deposit', amount: 100,
      hash: 'MYHASH123', ts: '12:00', status: 'SUCCESS',
    }]
    render(<TxHistory history={history} />)
    const link = screen.getByRole('link')
    expect(link.href).toContain('stellar.expert/explorer/testnet/tx/MYHASH123')
  })
})