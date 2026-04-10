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
        claimedIntents.push({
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
          currentFee:   Number(fee)
        })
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

  const getTestTokens = async () => {
    try {
      const tokenOutContract = new ethers.Contract(
        ADDRESSES.tokenOut,
        ERC20_ABI,
        signer
      )
      const tx = await tokenOutContract.mint(
        account,
        ethers.parseEther("1000")
      )
      await tx.wait()
      setSuccess("Minted 1000 TKB to your account!")
      loadProfile()
    } catch (err) {
      setError(err.reason || err.message)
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
      const msg    = err.reason || err.message || ''
      const data   = err?.data || err?.error?.data || ''
      const errStr = (msg + JSON.stringify(err)).toLowerCase()

      // OutcomeNotMet — 0xeebab927 is the selector
      if (
        data?.toString().includes('eebab927') ||
        msg.includes('OutcomeNotMet') ||
        msg.includes('outcome') ||
        errStr.includes('eebab927')
      ) {
        const intent     = claimed.find(c => c.id.toString() === intentId)
        const minRequired = intent ? formatAmount(intent.minAmountOut) : '?'
        const entered     = amountOut[intentId] || '0'
        setError(
          `⚠ Amount too low — intent requires at least ${minRequired} TKB. ` +
          `You entered ${entered} TKB. Please increase your amount to at least ${minRequired}.`
        )
      } else if (errStr.includes('notregisteredsolver') || data?.toString().includes('NotRegistered')) {
        setError('⚠ Your stake is zero — top up your stake first before settling.')
      } else if (errStr.includes('intentnotclaimedby')) {
        setError('⚠ You did not claim this intent — only the auction winner can settle.')
      } else if (errStr.includes('intentexpired')) {
        setError('⚠ This intent has expired — you can no longer settle it.')
      } else if (errStr.includes('user rejected') || errStr.includes('action_rejected')) {
        setError('Transaction cancelled.')
      } else if (errStr.includes('insufficient allowance')) {
        setError('⚠ Token approval failed — please try again.')
      } else {
        setError(`⚠ Transaction failed — ${msg.slice(0, 100)}`)
      }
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
      {/* Solver Profile */}
      <div className="card" style={{marginBottom:'18px'}}>
        <div className="card-head">
          <div className="card-title">Solver Profile</div>
          <span className="badge b-violet">Live Competition</span>
        </div>

        {error   && <div className="msg-error">{error}</div>}
        {success && <div className="msg-success">{success}</div>}

        {profile && profile.registered ? (
          <>
            <div className="stat-grid">
              <div className="stat-box">
                <div className="stat-value">{profile.fulfilled.toString()}</div>
                <div className="stat-label">Fulfilled</div>
              </div>
              <div className="stat-box">
                <div className="stat-value" style={{color:'#EF4444',WebkitTextFillColor:'#EF4444'}}>
                  {profile.failed.toString()}
                </div>
                <div className="stat-label">Failed</div>
              </div>
              <div className="stat-box">
                <div className="stat-value" style={{
                  color: profile.stake.toString() !== '0' ? 'var(--emerald)' : '#EF4444',
                  WebkitTextFillColor: profile.stake.toString() !== '0' ? 'var(--emerald)' : '#EF4444'
                }}>
                  {formatAmount(profile.stake)} ETH
                </div>
                <div className="stat-label">
                  {profile.stake.toString() === '0' ? 'Stake ⚠ slashed' : 'Stake'}
                </div>
              </div>
            </div>
            {/* Slashed warning + top up button */}
            {profile.stake.toString() === '0' ? (
              <div style={{
                background:'rgba(239,68,68,.06)',
                border:'1px solid rgba(239,68,68,.2)',
                borderRadius:'10px',
                padding:'14px 16px',
                marginBottom:'14px'
              }}>
                <div style={{fontSize:'13px',color:'#DC2626',fontWeight:'600',marginBottom:'6px'}}>
                  ⚠ Your stake was slashed
                </div>
                <div style={{fontSize:'12px',color:'var(--text3)',marginBottom:'12px'}}>
                  You claimed an intent but failed to settle it.
                  Top up your stake (0.01 ETH) to continue solving.
                </div>
                <button
                  className="submit-btn"
                  onClick={registerSolver}
                  disabled={registering}
                  style={{marginTop:'0'}}
                >
                  {registering ? 'Topping up...' : '↑ Top Up Stake (0.01 ETH)'}
                </button>
              </div>
            ) : (
              <p style={{fontSize:'13px',color:'var(--emerald)',marginBottom:'12px'}}>
                ✅ Registered solver — you can claim and settle intents
              </p>
            )}

            <button className="faucet-btn" onClick={getTestTokens}>
              ✦ Get 1000 TKB (test faucet)
            </button>
          </>
        ) : (
          <>
            <p style={{color:'var(--text2)',fontSize:'13px',marginBottom:'10px'}}>
              Stake 0.01 ETH to start fulfilling intents and earning fees.
            </p>
            <p style={{color:'#D97706',fontSize:'13px',marginBottom:'16px'}}>
              ⚠️ Your stake is slashed if you claim but fail to settle.
            </p>
            <button className="submit-btn" onClick={registerSolver} disabled={registering}>
              {registering ? 'Registering...' : '✦ Register as Solver (0.01 ETH)'}
            </button>
          </>
        )}
      </div>

      {/* Claimed Intents */}
      {profile && profile.registered && (
        <div className="card">
          <div className="card-head">
            <div className="card-title">Claimed Intents</div>
            <button className="fill-btn" onClick={loadProfile}>Refresh</button>
          </div>
          <p style={{color:'var(--text3)',fontSize:'13px',marginBottom:'16px'}}>
            Settle before expiry to earn your fee. Late = slashed.
          </p>

          {claimed.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">🎯</div>
              <div className="empty-msg">No claimed intents — go to Open Intents to claim one</div>
            </div>
          ) : (
            <div className="intent-list" style={{maxHeight:'none'}}>
              {claimed.map((intent) => (
                <div key={intent.id.toString()} className={`intent-item${Number(intent.status)===0?' live':''}`}>
                  <div className="intent-top">
                    <div className="intent-pair">
                      {formatAmount(intent.amountIn)} TKA
                      <span className="arr">→</span>
                      {formatAmount(intent.minAmountOut)} TKB min
                    </div>
                    <span className={`badge ${Number(intent.status)===0?'b-teal':Number(intent.status)===1?'b-green':'b-amber'}`}>
                      {Number(intent.status)===0?'Open':Number(intent.status)===1?'Fulfilled':'Expired'}
                    </span>
                  </div>

                  <div className="intent-meta">
                    <span>id <span className="meta-val">#{intent.id.toString()}</span></span>
                    <span>expires <span className="meta-val" style={{
                      color: Number(intent.expiry) < Date.now()/1000 ? '#EF4444' : 'var(--emerald)'
                    }}>{formatExpiry(intent.expiry)}</span></span>
                    <span>your fee <span className="meta-val" style={{color:'var(--sky)'}}>
                      {intent.currentFee} bps ({(intent.currentFee/100).toFixed(2)}%)
                    </span></span>
                  </div>

                  <div className="prog-wrap">
                    <div className="prog-bar" style={{width:`${Math.min(100,intent.currentFee)}%`}}/>
                  </div>

                  {Number(intent.status) === 0 && (
                    profile.stake.toString() === '0' ? (
                      <div style={{
                        fontSize:'12px',
                        color:'#DC2626',
                        padding:'8px 12px',
                        background:'rgba(239,68,68,.06)',
                        borderRadius:'8px',
                        border:'1px solid rgba(239,68,68,.15)'
                      }}>
                        ⚠ Cannot settle — stake slashed. Top up stake above first.
                      </div>
                    ) : (
                      <div className="solver-row">
                        <div className="field" style={{flex:1,margin:0,marginRight:'10px'}}>
                          <input
                            type="number"
                            placeholder={`Min: ${formatAmount(intent.minAmountOut)} TKB`}
                            value={amountOut[intent.id.toString()] || ''}
                            onChange={e => setAmountOut({
                              ...amountOut,
                              [intent.id.toString()]: e.target.value
                            })}
                            style={{margin:0}}
                          />
                        </div>
                        <button
                          className="fill-btn"
                          onClick={() => settleIntent(intent.id.toString())}
                          disabled={settling === intent.id.toString() || !amountOut[intent.id.toString()]}
                          style={{whiteSpace:'nowrap'}}
                        >
                          {settling === intent.id.toString() ? 'Settling...' : 'Settle ↗'}
                        </button>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SolverDashboard