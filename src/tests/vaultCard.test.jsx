// vaultCard.test.jsx  –  Component tests for VaultCard
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import VaultCard from '../components/VaultCard.jsx'

const defaultProps = {
  vaultBalance: 1000,
  loading:      false,
  processing:   false,
  txState:      null,
  onDeposit:    vi.fn(),
  onWithdraw:   vi.fn(),
  connected:    true,
}

describe('VaultCard component', () => {

  // ── Test 1: renders balance correctly ────────────────────────────────────
  it('displays vault balance', () => {
    render(<VaultCard {...defaultProps} />)
    expect(screen.getByText('1,000')).toBeInTheDocument()
  })

  // ── Test 2: shows skeleton when loading ──────────────────────────────────
  it('shows loading skeleton when loading=true', () => {
    render(<VaultCard {...defaultProps} loading={true} />)
    const skeleton = document.querySelector('.balance-skeleton')
    expect(skeleton).toBeTruthy()
  })

  // ── Test 3: deposit button calls onDeposit ────────────────────────────────
  it('calls onDeposit with correct amount', () => {
    const onDeposit = vi.fn()
    render(<VaultCard {...defaultProps} onDeposit={onDeposit} />)

    const input = screen.getByPlaceholderText('Enter amount…')
    fireEvent.change(input, { target: { value: '500' } })

    // Use the action button specifically (has class btn-action)
    const btn = document.querySelector('.btn-action')
    fireEvent.click(btn)

    expect(onDeposit).toHaveBeenCalledWith(500)
  })

  // ── Test 4: withdraw button calls onWithdraw ──────────────────────────────
  it('calls onWithdraw when in withdraw mode', () => {
    const onWithdraw = vi.fn()
    render(<VaultCard {...defaultProps} onWithdraw={onWithdraw} />)

    // Switch to withdraw mode
    fireEvent.click(screen.getByRole('button', { name: /withdraw/i }))

    const input = screen.getByPlaceholderText('Enter amount…')
    fireEvent.change(input, { target: { value: '250' } })

    // Click the action button (now shows Withdraw)
    const btn = screen.getAllByRole('button').find(b => b.classList.contains('btn-action'))
    fireEvent.click(btn)

    expect(onWithdraw).toHaveBeenCalledWith(250)
  })

  // ── Test 5: preset buttons fill the input ────────────────────────────────
  it('preset button sets amount in input', () => {
    render(<VaultCard {...defaultProps} />)
    fireEvent.click(screen.getByRole('button', { name: '250' }))
    const input = screen.getByPlaceholderText('Enter amount…')
    expect(input.value).toBe('250')
  })

  // ── Test 6: action button disabled when not connected ────────────────────
  it('disables submit button when not connected', () => {
    render(<VaultCard {...defaultProps} connected={false} />)
    const btn = screen.getAllByRole('button').find(b => b.classList.contains('btn-action'))
    expect(btn).toBeDisabled()
  })

  // ── Test 7: action button disabled when no amount ────────────────────────
  it('disables submit button when amount is empty', () => {
    render(<VaultCard {...defaultProps} />)
    const btn = screen.getAllByRole('button').find(b => b.classList.contains('btn-action'))
    expect(btn).toBeDisabled()
  })

  // ── Test 8: shows SIGNING status during processing ───────────────────────
  it('shows signing status when processing with SIGNING state', () => {
    render(<VaultCard
      {...defaultProps}
      processing={true}
      txState={{ status: 'SIGNING', action: 'Deposit' }}
    />)
    expect(screen.getByText(/sign in freighter/i)).toBeInTheDocument()
  })

  // ── Test 9: shows SUCCESS tx status ──────────────────────────────────────
  it('shows success status with explorer link', () => {
    render(<VaultCard
      {...defaultProps}
      txState={{ status: 'SUCCESS', action: 'Deposit', hash: 'abc123' }}
    />)
    expect(screen.getByText(/confirmed on-chain/i)).toBeInTheDocument()
    expect(screen.getByText(/view on explorer/i)).toBeInTheDocument()
  })

  // ── Test 10: shows connect hint when not connected ───────────────────────
  it('shows connect hint when wallet not connected', () => {
    render(<VaultCard {...defaultProps} connected={false} />)
    expect(screen.getByText(/connect freighter/i)).toBeInTheDocument()
  })
})