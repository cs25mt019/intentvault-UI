import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, REGISTRY_ABI, SETTLEMENT_ABI, STATUS, STATUS_COLOR } from '../contracts.js'

/**
 * OpenIntents Component
 * Shows all currently open intents
 * Solvers can see and claim them here
 */
function OpenIntents({ signer, account, showToast, refreshTrigger }) {
  const [myClaimed, setMyClaimed] = useState({})
  const [intents, setIntents] = useState([])
  const [loading, setLoading] = useState(true)
  const [fees,    setFees]    = useState({})
  const [claiming, setClaiming] = useState(null)
  const [error,   setError]   = useState(null)
  const [success, setSuccess] = useState(null)
  const [isSolver, setIsSolver] = useState(false)
  const [solverStake, setSolverStake] = useState(0n)
  // Load open intents on mount
  useEffect(() => {
    loadIntents()
    const interval = setInterval(loadIntents, 15000)
    return () => clearInterval(interval)
  }, [refreshTrigger])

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

      // Check if current account is a registered solver
      const profile = await registry.getSolverProfile(account)
      setIsSolver(profile.registered)
      setSolverStake(profile.stake)

      // Get total intent count FIRST before using it
      const count = await registry.intentCount()
      const total = Number(count)

      if (total === 0) {
        setIntents([])
        setLoading(false)
        return
      }

      // Track which intents current account has already claimed
      const claimedMap = {}
      for (let i = 1; i <= total; i++) {
        const winner = await settlement.auctionWinner(i)
        if (winner.toLowerCase() === account.toLowerCase()) {
          claimedMap[i] = true
        }
      }
      setMyClaimed(claimedMap)

      // Load all intents and filter open ones
      const loaded = []
      const loadedFees = {}

      for (let i = 1; i <= total; i++) {
        const intent = await registry.getIntent(i)
        const isOpen = await registry.isIntentOpen(i)

        if (isOpen) {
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
          })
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
      const msg = err.reason || err.message || ''

      if (msg.includes('NotRegisteredSolver')) {
        setError('You are not a registered solver — go to Solver Dashboard and stake 0.01 ETH first.')
      } else if (msg.includes('IntentAlreadyClaimed')) {
        setError('Another solver already claimed this intent — try a different one.')
      } else if (msg.includes('Intent not open')) {
        setError('This intent is no longer open — it may have expired or been cancelled.')
      } else if (msg.includes('user rejected') || msg.includes('ACTION_REJECTED')) {
        setError('Transaction cancelled.')
      } else {
        setError(msg.slice(0, 120))
      }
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
    <div className="card">
      <div className="card-head">
        <div className="card-title">Open Intents</div>
        <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
          <span className="badge b-amber">{intents.length} pending</span>
          <button className="fill-btn" onClick={loadIntents}>Refresh</button>
        </div>
      </div>
      <p style={{color:'var(--text3)',fontSize:'13px',marginBottom:'16px'}}>
        Claim an intent to fulfill it and earn a solver fee.
      </p>

      {error   && <div className="msg-error">{error}</div>}
      {success && <div className="msg-success">{success}</div>}

      {intents.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔮</div>
          <div className="empty-msg">No open intents — submit one above</div>
        </div>
      ) : (
        <div className="intent-list">
          {intents.map((intent) => (
            <div key={intent.id.toString()} className="intent-item live">
              <div className="intent-top">
                <div className="intent-pair">
                  {formatAmount(intent.amountIn)} TKA
                  <span className="arr">→</span>
                  {formatAmount(intent.minAmountOut)} TKB min
                </div>
                <span className="badge b-amber">{formatExpiry(intent.expiry)}</span>
              </div>

              <div className="intent-meta">
                <span>id <span className="meta-val">#{intent.id.toString()}</span></span>
                <span>from <span className="meta-val">{formatAddress(intent.user)}</span></span>
              </div>

              <div className="prog-wrap">
                <div className="prog-bar" style={{
                  width: `${Math.min(100, (fees[intent.id.toString()]||5) / 100 * 100)}%`
                }}/>
              </div>

              <div className="solver-row">
                <span className="solver-name">
                  fee: {fees[intent.id.toString()]||0} bps ({((fees[intent.id.toString()]||0)/100).toFixed(2)}%) · decaying
                </span>
                <span className="solver-rate">
                  {formatAmount(intent.amountIn)} TKA
                </span>
                {intent.user.toLowerCase() !== account.toLowerCase() && (
                myClaimed[intent.id.toString()] ? (
                  <span className="badge b-green">
                    Claimed ✓ → Solver Dashboard
                  </span>
                ) : !isSolver ? (
                  <span style={{fontSize:'11px',color:'var(--text3)'}}>
                    Register as solver to fill
                  </span>
                ) : solverStake === 0n ? (
                  <span style={{
                    fontSize:'11px',
                    color:'#DC2626',
                    background:'rgba(239,68,68,.08)',
                    border:'1px solid rgba(239,68,68,.2)',
                    padding:'4px 10px',
                    borderRadius:'20px',
                    fontWeight:'600'
                  }}>
                    ⚠ Stake slashed — top up in Solver Dashboard
                  </span>
                ) : (
                  <button
                    className="fill-btn"
                    onClick={() => claimAuction(intent.id.toString())}
                    disabled={claiming === intent.id.toString()}
                  >
                    {claiming === intent.id.toString() ? 'Claiming...' : 'Fill ↗'}
                  </button>
                )
              )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default OpenIntents