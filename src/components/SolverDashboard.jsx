import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import {
  ADDRESSES,
  REGISTRY_ABI,
  SETTLEMENT_ABI,
  ERC20_ABI,
  STATUS,
  STATUS_COLOR
} from '../contracts.js'

/**
 * SolverDashboard Component
 * Solvers can:
 * 1. Register with stake
 * 2. See intents they have claimed
 * 3. Settle claimed intents to earn fees
 */
function SolverDashboard({ signer, account }) {

  const [profile,    setProfile]    = useState(null)
  const [claimed,    setClaimed]    = useState([])
  const [loading,    setLoading]    = useState(true)
  const [settling,   setSettling]   = useState(null)
  const [registering, setRegistering] = useState(false)
  const [error,      setError]      = useState(null)
  const [success,    setSuccess]    = useState(null)
  const [amountOut,  setAmountOut]  = useState({})

  useEffect(() => {
    loadProfile()
  }, [account])

  const loadProfile = async () => {
    try {
      const registry   = new ethers.Contract(ADDRESSES.registry,   REGISTRY_ABI,   signer)
      const settlement = new ethers.Contract(ADDRESSES.settlement, SETTLEMENT_ABI, signer)

      // Load solver profile
      const _profile = await registry.getSolverProfile(account)
      setProfile(_profile)

      // Load all intents claimed by this solver
      const count = await registry.intentCount()
      const total = Number(count)
      const claimedIntents = []

      for (let i = 1; i <= total; i++) {
        const winner = await settlement.auctionWinner(i)
        if (winner.toLowerCase() === account.toLowerCase()) {
          const intent = await registry.getIntent(i)
          const fee    = await settlement.getCurrentFeeBps(i)
          claimedIntents.push({ ...intent, currentFee: Number(fee) })
        }
      }

      setClaimed(claimedIntents)

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const registerSolver = async () => {
    setRegistering(true)
    setError(null)
    setSuccess(null)

    try {
      const registry = new ethers.Contract(
        ADDRESSES.registry,
        REGISTRY_ABI,
        signer
      )

      const stake = ethers.parseEther("0.01")
      const tx = await registry.registerSolver({ value: stake })
      await tx.wait()

      setSuccess("Registered as solver with 0.01 ETH stake!")
      loadProfile()

    } catch (err) {
      setError(err.reason || err.message)
    } finally {
      setRegistering(false)
    }
  }

  const settleIntent = async (intentId) => {
    setSettling(intentId)
    setError(null)
    setSuccess(null)

    try {
      const settlement = new ethers.Contract(
        ADDRESSES.settlement,
        SETTLEMENT_ABI,
        signer
      )

      const tokenOutContract = new ethers.Contract(
        ADDRESSES.tokenOut,
        ERC20_ABI,
        signer
      )

      const amount = ethers.parseEther(amountOut[intentId] || "0")

      // Approve Settlement to move solver's tokenOut
      console.log("Approving tokenOut...")
      const approveTx = await tokenOutContract.approve(
        ADDRESSES.settlement,
        amount
      )
      await approveTx.wait()

      // Settle the intent
      console.log("Settling intent...")
      const tx = await settlement.settleIntent(intentId, amount)
      await tx.wait()

      setSuccess(`Intent #${intentId} settled successfully! Fee earned.`)
      loadProfile()

    } catch (err) {
      setError(err.reason || err.message)
    } finally {
      setSettling(null)
    }
  }

  const formatAmount = (wei) => parseFloat(ethers.formatEther(wei)).toFixed(2)
  const formatAddress = (addr) => `${addr.slice(0, 6)}...${addr.slice(-4)}`
  const formatExpiry = (expiry) => {
    const now = Math.floor(Date.now() / 1000)
    const remaining = Number(expiry) - now
    if (remaining <= 0) return 'Expired'
    if (remaining < 60) return `${remaining}s`
    return `${Math.floor(remaining / 60)}m ${remaining % 60}s`
  }

  if (loading) return <div className="loading">Loading solver dashboard...</div>

  return (
    <div>

      {/* Solver Profile Card */}
      <div className="card">
        <h2>Solver Profile</h2>

        {error   && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        {profile && profile.registered ? (
          <>
            <div className="stat-grid">
              <div className="stat-box">
                <div className="stat-value">{profile.fulfilled.toString()}</div>
                <div className="stat-label">Fulfilled</div>
              </div>
              <div className="stat-box">
                <div className="stat-value" style={{ color: '#ef4444' }}>
                  {profile.failed.toString()}
                </div>
                <div className="stat-label">Failed</div>
              </div>
              <div className="stat-box">
                <div className="stat-value" style={{ color: '#22c55e' }}>
                  {formatAmount(profile.stake)} ETH
                </div>
                <div className="stat-label">Stake</div>
              </div>
            </div>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              ✅ Registered solver — you can claim and settle intents
            </p>
          </>
        ) : (
          <>
            <p style={{
              color: '#64748b',
              fontSize: '13px',
              marginBottom: '16px'
            }}>
              You are not registered as a solver yet.
              Stake 0.01 ETH to start fulfilling intents and earning fees.
            </p>
            <p style={{
              color: '#f59e0b',
              fontSize: '13px',
              marginBottom: '16px'
            }}>
              ⚠️ Your stake is slashed if you claim an intent but fail to settle it.
            </p>
            <button
              className="btn-primary"
              onClick={registerSolver}
              disabled={registering}
            >
              {registering ? "Registering..." : "Register as Solver (0.01 ETH)"}
            </button>
          </>
        )}
      </div>

      {/* Claimed Intents */}
      {profile && profile.registered && (
        <div>
          <div className="card">
            <div className="row">
              <h2>Claimed Intents</h2>
              <button className="btn-small" onClick={loadProfile}>
                Refresh
              </button>
            </div>
            <p style={{ color: '#64748b', fontSize: '13px', marginTop: '8px' }}>
              Intents you have claimed. Settle them before expiry to earn your fee.
            </p>
          </div>

          {claimed.length === 0 ? (
            <div className="empty-state">
              <p>No claimed intents yet.</p>
              <p style={{ fontSize: '13px', marginTop: '8px' }}>
                Go to Open Intents tab to claim one.
              </p>
            </div>
          ) : (
            claimed.map((intent) => (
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
                    <div className="label">User wants</div>
                    <div className="value">
                      {formatAmount(intent.minAmountOut)} TKB min
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="label">User gives</div>
                    <div className="value">
                      {formatAmount(intent.amountIn)} TKA
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="label">Your fee</div>
                    <div className="value" style={{ color: '#22c55e' }}>
                      {intent.currentFee} bps
                      ({(intent.currentFee / 100).toFixed(2)}%)
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="label">Expires in</div>
                    <div className="value">{formatExpiry(intent.expiry)}</div>
                  </div>
                </div>

                {Number(intent.status) === 0 && (
                  <div>
                    <div className="form-group">
                      <label>Amount you are delivering (TKB)</label>
                      <input
                        type="number"
                        placeholder={`Min: ${formatAmount(intent.minAmountOut)}`}
                        value={amountOut[intent.id.toString()] || ''}
                        onChange={e => setAmountOut({
                          ...amountOut,
                          [intent.id.toString()]: e.target.value
                        })}
                      />
                    </div>
                    <button
                      className="btn-secondary"
                      onClick={() => settleIntent(intent.id.toString())}
                      disabled={
                        settling === intent.id.toString() ||
                        !amountOut[intent.id.toString()]
                      }
                      style={{ width: '100%' }}
                    >
                      {settling === intent.id.toString()
                        ? "Settling..."
                        : "Settle Intent"}
                    </button>
                  </div>
                )}

              </div>
            ))
          )}
        </div>
      )}

    </div>
  )
}

export default SolverDashboard