import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import {
  ADDRESSES,
  REGISTRY_ABI,
  SETTLEMENT_ABI,
  STATUS,
  STATUS_COLOR
} from '../contracts.js'

/**
 * MyIntents Component
 * Shows the connected user's full intent history
 * With ability to cancel open intents or trigger expiry
 */
function MyIntents({ signer, account }) {

  const [intents,    setIntents]    = useState([])
  const [loading,    setLoading]    = useState(true)
  const [cancelling, setCancelling] = useState(null)
  const [expiring,   setExpiring]   = useState(null)
  const [error,      setError]      = useState(null)
  const [success,    setSuccess]    = useState(null)

  useEffect(() => {
    loadMyIntents()
  }, [account])

  const loadMyIntents = async () => {
    try {
      const registry   = new ethers.Contract(ADDRESSES.registry,   REGISTRY_ABI,   signer)
      const settlement = new ethers.Contract(ADDRESSES.settlement, SETTLEMENT_ABI, signer)

      // Get all intent IDs for this user
      const ids = await registry.getUserIntents(account)

      if (ids.length === 0) {
        setIntents([])
        setLoading(false)
        return
      }

      // Load full data for each intent
      const loaded = []
      for (const id of ids) {
        const intent = await registry.getIntent(id)
        const winner = await settlement.auctionWinner(id)
        loaded.push({ ...intent, auctionWinner: winner })
      }

      // Sort by ID descending — newest first
      loaded.sort((a, b) => Number(b.id) - Number(a.id))
      setIntents(loaded)

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const cancelIntent = async (intentId) => {
    setCancelling(intentId)
    setError(null)
    setSuccess(null)

    try {
      const registry = new ethers.Contract(
        ADDRESSES.registry,
        REGISTRY_ABI,
        signer
      )
      const tx = await registry.cancelIntent(intentId)
      await tx.wait()
      setSuccess(`Intent #${intentId} cancelled.`)
      loadMyIntents()

    } catch (err) {
      setError(err.reason || err.message)
    } finally {
      setCancelling(null)
    }
  }

  const triggerExpiry = async (intentId) => {
    setExpiring(intentId)
    setError(null)
    setSuccess(null)

    try {
      const settlement = new ethers.Contract(
        ADDRESSES.settlement,
        SETTLEMENT_ABI,
        signer
      )
      const tx = await settlement.triggerExpiry(intentId)
      await tx.wait()
      setSuccess(`Intent #${intentId} expired. ${
        'Solver slashed if they had claimed it.'
      }`)
      loadMyIntents()

    } catch (err) {
      setError(err.reason || err.message)
    } finally {
      setExpiring(null)
    }
  }

  const formatAmount  = (wei) => parseFloat(ethers.formatEther(wei)).toFixed(2)
  const formatAddress = (addr) => `${addr.slice(0, 6)}...${addr.slice(-4)}`
  const formatDate    = (ts) => new Date(Number(ts) * 1000).toLocaleString()
  const isExpired     = (expiry) => Math.floor(Date.now() / 1000) > Number(expiry)
  const formatExpiry  = (expiry) => {
    const now = Math.floor(Date.now() / 1000)
    const remaining = Number(expiry) - now
    if (remaining <= 0) return 'Expired'
    if (remaining < 60) return `${remaining}s remaining`
    return `${Math.floor(remaining / 60)}m ${remaining % 60}s remaining`
  }

  if (loading) return <div className="loading">Loading your intents...</div>

  return (
    <div>
      <div className="card">
        <div className="row">
          <h2>My Intents</h2>
          <button className="btn-small" onClick={loadMyIntents}>
            Refresh
          </button>
        </div>
        <p style={{ color: '#64748b', fontSize: '13px', marginTop: '8px' }}>
          Your full intent history. All stored permanently on-chain.
        </p>
      </div>

      {error   && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {intents.length === 0 ? (
        <div className="empty-state">
          <p>No intents yet.</p>
          <p style={{ fontSize: '13px', marginTop: '8px' }}>
            Submit your first intent from the Submit tab.
          </p>
        </div>
      ) : (
        intents.map((intent) => (
          <div key={intent.id.toString()} className="intent-card">

            <div className="intent-card-header">
              <span className="intent-id">
                Intent #{intent.id.toString()}
              </span>
              <span
                className="status-badge"
                style={{
                  background: STATUS_COLOR[Number(intent.status)] + '20',
                  color: STATUS_COLOR[Number(intent.status)]
                }}
              >
                {STATUS[Number(intent.status)]}
              </span>
            </div>

            <div className="intent-details">
              <div className="detail-item">
                <div className="label">Giving</div>
                <div className="value">
                  {formatAmount(intent.amountIn)} TKA
                </div>
              </div>
              <div className="detail-item">
                <div className="label">Minimum receiving</div>
                <div className="value">
                  {formatAmount(intent.minAmountOut)} TKB
                </div>
              </div>
              <div className="detail-item">
                <div className="label">Submitted</div>
                <div className="value">
                  {formatDate(intent.createdAt)}
                </div>
              </div>
              <div className="detail-item">
                <div className="label">Deadline</div>
                <div className="value" style={{
                  color: isExpired(intent.expiry) ? '#ef4444' : '#22c55e'
                }}>
                  {formatExpiry(intent.expiry)}
                </div>
              </div>
            </div>

            {/* Show solver info if fulfilled */}
            {Number(intent.status) === 1 && (
              <div style={{
                background: '#0f172a',
                borderRadius: '8px',
                padding: '10px 14px',
                marginBottom: '12px',
                fontSize: '13px'
              }}>
                ✅ Fulfilled by solver:{' '}
                <span style={{ color: '#6366f1' }}>
                  {formatAddress(intent.solver)}
                </span>
              </div>
            )}

            {/* Show auction winner if claimed */}
            {Number(intent.status) === 0 &&
             intent.auctionWinner !== ethers.ZeroAddress && (
              <div style={{
                background: '#0f172a',
                borderRadius: '8px',
                padding: '10px 14px',
                marginBottom: '12px',
                fontSize: '13px',
                color: '#f59e0b'
              }}>
                ⚡ Solver {formatAddress(intent.auctionWinner)} has claimed
                this auction and is working on it...
              </div>
            )}

            {/* Actions */}
            <div className="row">
              {/* Cancel button — only for open intents */}
              {Number(intent.status) === 0 && (
                <button
                  className="btn-danger"
                  onClick={() => cancelIntent(intent.id.toString())}
                  disabled={cancelling === intent.id.toString()}
                >
                  {cancelling === intent.id.toString()
                    ? "Cancelling..."
                    : "Cancel"}
                </button>
              )}

              {/* Trigger expiry — only for open expired intents */}
              {Number(intent.status) === 0 &&
               isExpired(intent.expiry) && (
                <button
                  className="btn-small"
                  onClick={() => triggerExpiry(intent.id.toString())}
                  disabled={expiring === intent.id.toString()}
                >
                  {expiring === intent.id.toString()
                    ? "Triggering..."
                    : "Trigger Expiry"}
                </button>
              )}
            </div>

          </div>
        ))
      )}
    </div>
  )
}

export default MyIntents