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
        loaded.push({
        id:           intent.id,
        user:         intent.user,
        tokenIn:      intent.tokenIn,
        tokenOut:     intent.tokenOut,
        amountIn:     intent.amountIn,
        minAmountOut: intent.minAmountOut,
        expiry:       intent.expiry,
        status:       intent.status,
        solver:       intent.solver,
        createdAt:    intent.createdAt,
        auctionWinner: winner
      })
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
        <div className="card-head">
          <div className="card-title">My Intents</div>
          <button className="fill-btn" onClick={loadMyIntents}>Refresh</button>
        </div>
        <p style={{color:'var(--text3)',fontSize:'13px'}}>
          Your full intent history. All stored permanently on-chain.
        </p>
      </div>

      {error   && <div className="msg-error">{error}</div>}
      {success && <div className="msg-success">{success}</div>}

      {intents.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔮</div>
          <div className="empty-msg">No intents yet — submit one from the Swap tab</div>
        </div>
      ) : (
        <div className="intent-list" style={{maxHeight:'none'}}>
          {intents.map((intent) => (
            <div key={intent.id.toString()} className={`intent-item${Number(intent.status)===0?' live':''}`}>
              <div className="intent-top">
                <div className="intent-pair">
                  {formatAmount(intent.amountIn)} TKA
                  <span className="arr">→</span>
                  {formatAmount(intent.minAmountOut)} TKB
                </div>
                <span className={`badge ${
                  Number(intent.status)===0 ? 'b-teal' :
                  Number(intent.status)===1 ? 'b-green' :
                  Number(intent.status)===2 ? 'b-amber' : 'b-violet'
                }`}>
                  {STATUS[Number(intent.status)]}
                </span>
              </div>

              <div className="intent-meta">
                <span>id <span className="meta-val">#{intent.id.toString()}</span></span>
                <span>submitted <span className="meta-val">{formatDate(intent.createdAt)}</span></span>
                <span>deadline <span className="meta-val" style={{
                  color: isExpired(intent.expiry) ? '#EF4444' : 'var(--emerald)'
                }}>{formatExpiry(intent.expiry)}</span></span>
              </div>

              {Number(intent.status) === 1 && (
                <div className="solver-row" style={{marginBottom:'8px'}}>
                  <span className="solver-name">Fulfilled by</span>
                  <span className="solver-rate">{formatAddress(intent.solver)}</span>
                </div>
              )}

              {Number(intent.status) === 0 &&
               intent.auctionWinner !== ethers.ZeroAddress && (
                <div className="solver-row" style={{marginBottom:'8px'}}>
                  <span className="solver-name">Solver working</span>
                  <span className="solver-rate">{formatAddress(intent.auctionWinner)}</span>
                </div>
              )}

              <div className="solver-row">
                <span/>
                <div style={{display:'flex',gap:'8px'}}>
                  {Number(intent.status) === 0 && (
                    <button
                      className="fill-btn"
                      style={{background:'rgba(239,68,68,.08)',borderColor:'rgba(239,68,68,.3)',color:'#DC2626'}}
                      onClick={() => cancelIntent(intent.id.toString())}
                      disabled={cancelling === intent.id.toString()}
                    >
                      {cancelling === intent.id.toString() ? 'Cancelling...' : 'Cancel ✕'}
                    </button>
                  )}
                  {Number(intent.status) === 0 && isExpired(intent.expiry) && (
                    <button
                      className="fill-btn"
                      onClick={() => triggerExpiry(intent.id.toString())}
                      disabled={expiring === intent.id.toString()}
                    >
                      {expiring === intent.id.toString() ? 'Processing...' : 'Trigger Expiry ↗'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default MyIntents