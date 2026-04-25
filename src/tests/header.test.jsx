// header.test.jsx  –  Tests for Header component
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Header from '../components/Header.jsx'

describe('Header component', () => {

  // ── Test 1: shows connect button when not connected ───────────────────────
  it('shows Connect Freighter button when no publicKey', () => {
    render(<Header
      publicKey={null} xlmBalance={null}
      connecting={false} installed={true}
      onConnect={vi.fn()} onDisconnect={vi.fn()}
    />)
    expect(screen.getByRole('button', { name: /connect freighter/i })).toBeInTheDocument()
  })

  // ── Test 2: shows wallet pill when connected ──────────────────────────────
  it('shows wallet address pill when connected', () => {
    render(<Header
      publicKey="GABC1234TESTXYZ5678"
      xlmBalance="99.50"
      connecting={false} installed={true}
      onConnect={vi.fn()} onDisconnect={vi.fn()}
    />)
    // Short form: first 4 + last 4
    expect(screen.getByText(/GABC.*5678/)).toBeInTheDocument()
    expect(screen.getByText('99.50 XLM')).toBeInTheDocument()
  })

  // ── Test 3: onConnect called when button clicked ──────────────────────────
  it('calls onConnect when connect button is clicked', () => {
    const onConnect = vi.fn()
    render(<Header
      publicKey={null} xlmBalance={null}
      connecting={false} installed={true}
      onConnect={onConnect} onDisconnect={vi.fn()}
    />)
    fireEvent.click(screen.getByRole('button', { name: /connect freighter/i }))
    expect(onConnect).toHaveBeenCalledTimes(1)
  })

  // ── Test 4: onDisconnect called when disconnect clicked ───────────────────
  it('calls onDisconnect when disconnect is clicked', () => {
    const onDisconnect = vi.fn()
    render(<Header
      publicKey="GABC1234TESTXYZ5678"
      xlmBalance="50.00"
      connecting={false} installed={true}
      onConnect={vi.fn()} onDisconnect={onDisconnect}
    />)
    fireEvent.click(screen.getByRole('button', { name: /disconnect/i }))
    expect(onDisconnect).toHaveBeenCalledTimes(1)
  })

  // ── Test 5: shows spinner when connecting ────────────────────────────────
  it('shows connecting state in button', () => {
    render(<Header
      publicKey={null} xlmBalance={null}
      connecting={true} installed={true}
      onConnect={vi.fn()} onDisconnect={vi.fn()}
    />)
    expect(screen.getByText(/connecting/i)).toBeInTheDocument()
  })

  // ── Test 6: shows install warning when Freighter absent ──────────────────
  it('shows install warning when Freighter not installed', () => {
    render(<Header
      publicKey={null} xlmBalance={null}
      connecting={false} installed={false}
      onConnect={vi.fn()} onDisconnect={vi.fn()}
    />)
    expect(screen.getByRole('button', { name: /install freighter/i })).toBeDisabled()
  })

  // ── Test 7: brand name is always visible ─────────────────────────────────
  it('always shows Token Vault brand name', () => {
    render(<Header
      publicKey={null} xlmBalance={null}
      connecting={false} installed={true}
      onConnect={vi.fn()} onDisconnect={vi.fn()}
    />)
    expect(screen.getByText('Token Vault')).toBeInTheDocument()
  })
})