import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, REGISTRY_ABI, SETTLEMENT_ABI, STATUS, STATUS_COLOR } from '../contracts.js'

/**
 * OpenIntents Component
 * Shows all currently open intents
 * Solvers can see and claim them here
 */
function OpenIntents({ signer, account }) {

  const [intents, setIntents] = useState([])
  const [loading, setLoading] = useState(true)
  const [fees,    setFees]    = useState({})
  const [claiming, setClaiming] = useState(null)
  const [error,   setError]   = useState(null)
  const [success, setSuccess] = useState(null)

  // Load open intents on mount
  useEffect(() => {
    loadIntents()
    // Refresh every 15 seconds
    const interval = setInterval(loadIntents, 15000)
    return () => clearInterval(interval)
  }, [])

  const loadIntents = async () => {
    try {
      const registry = new ethers.Contract(
        ADDRESSES.registry,
        REGISTRY_ABI,
        signer
      )

      const settlement = new ethers.Contract(
        ADDRESSES.settlement,
        SETTLEMENT_ABI,
        signer
      )

      // Get total intent count
      const count = await registry.intentCount()
      const total = Number(count)

      if (total === 0) {
        setIntents([])
        setLoading(false)
        return
      }

      // Load all intents and filter open ones
      const loaded = []
      const loadedFees = {}

      for (let i = 1; i <= total; i++) {
        const intent = await registry.getIntent(i)
        const isOpen = await registry.isIntentOpen(i)

        if (isOpen) {
          loaded.push(intent)
          // Get current Dutch auction fee for this intent
          const fee = await settlement.getCurrentFeeBps(i)
          loadedFees[i] = Number(fee)
        }
      }

      setIntents(loaded)
      setFees(loadedFees)

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const claimAuction = async (intentId) => {
    setClaiming(intentId)
    setError(null)
    setSuccess(null)

    try {
      const settlement = new ethers.Contract(
        ADDRESSES.settlement,
        SETTLEMENT_ABI,
        signer
      )

      const tx = await settlement.claimAuction(intentId)
      await tx.wait()

      setSuccess(`Auction claimed for Intent #${intentId}! Go to Solver Dashboard to settle.`)
      loadIntents()

    } catch (err) {
      setError(err.reason || err.message)
    } finally {
      setClaiming(null)
    }
  }

  const formatAmount = (wei) => {
    return parseFloat(ethers.formatEther(wei)).toFixed(2)
  }

  const formatAddress = (addr) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const formatExpiry = (expiry) => {
    const now = Math.floor(Date.now() / 1000)
    const remaining = Number(expiry) - now
    if (remaining <= 0) return 'Expired'
    if (remaining < 60) return `${remaining}s`
    return `${Math.floor(remaining / 60)}m ${remaining % 60}s`
  }

  const getFeeColor = (bps) => {
    if (bps >= 80) return '#22c55e'
    if (bps >= 40) return '#f59e0b'
    return '#ef4444'
  }

  if (loading) return <div className="loading">Loading open intents...</div>

  return (
    <div>
      <div className="card">
        <div className="row">
          <h2>Open Intents</h2>
          <button className="btn-small" onClick={loadIntents}>
            Refresh
          </button>
        </div>
        <p style={{ color: '#64748b', fontSize: '13px', marginTop: '8px' }}>
          These intents are waiting for a solver. Claim one to fulfill it and earn a fee.
        </p>
      </div>

      {error   && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {intents.length === 0 ? (
        <div className="empty-state">
          <p>No open intents right now.</p>
          <p style={{ fontSize: '13px', marginTop: '8px' }}>
            Submit an intent from the Submit tab to get started.
          </p>
        </div>
      ) : (
        intents.map((intent) => (
          <div key={intent.id.toString()} className="intent-card">

            <div className="intent-card-header">
              <span className="intent-id">Intent #{intent.id.toString()}</span>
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
                <div className="label">From</div>
                <div className="value">{formatAddress(intent.user)}</div>
              </div>
              <div className="detail-item">
                <div className="label">Giving</div>
                <div className="value">{formatAmount(intent.amountIn)} TKA</div>
              </div>
              <div className="detail-item">
                <div className="label">Wants at least</div>
                <div className="value">{formatAmount(intent.minAmountOut)} TKB</div>
              </div>
              <div className="detail-item">
                <div className="label">Expires in</div>
                <div className="value">{formatExpiry(intent.expiry)}</div>
              </div>
            </div>

            {/* Dutch auction fee display */}
            <div className="fee-badge" style={{
              color: getFeeColor(fees[intent.id.toString()] || 0)
            }}>
              ⚡ Current solver fee: {fees[intent.id.toString()] || 0} bps
              ({((fees[intent.id.toString()] || 0) / 100).toFixed(2)}%)
              — fee decays over time
            </div>

            <div className="row">
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Token In: {formatAddress(intent.tokenIn)}<br />
                Token Out: {formatAddress(intent.tokenOut)}
              </div>
              {intent.user.toLowerCase() !== account.toLowerCase() && (
                <button
                  className="btn-secondary"
                  onClick={() => claimAuction(intent.id.toString())}
                  disabled={claiming === intent.id.toString()}
                >
                  {claiming === intent.id.toString()
                    ? "Claiming..."
                    : "Claim Auction"}
                </button>
              )}
            </div>

          </div>
        ))
      )}
    </div>
  )
}

export default OpenIntents