import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, REGISTRY_ABI } from '../contracts.js'

/**
 * SettlementHistory Component
 * Public — no wallet connection needed
 * Shows all fulfilled intents from on-chain event logs
 * Anyone can verify every exchange that happened on IntentVault
 */
function SettlementHistory({ signer, provider }) {

  const [settlements, setSettlements] = useState([])
  const [loading,     setLoading]     = useState(true)
  const [totalVol,    setTotalVol]    = useState('0')
  const [totalFees,   setTotalFees]   = useState('0')

  useEffect(() => {
    if (signer || provider) loadHistory()
  }, [signer, provider])

  const loadHistory = async () => {
    try {
      const p = signer || provider
      const registry = new ethers.Contract(
        ADDRESSES.registry,
        REGISTRY_ABI,
        p
      )

      const count = await registry.intentCount()
      const total = Number(count)

      if (total === 0) {
        setLoading(false)
        return
      }

      const fulfilled = []
      let vol  = 0
      let fees = 0

      for (let i = 1; i <= total; i++) {
        const intent = await registry.getIntent(i)
        if (Number(intent.status) === 1) {
          const amountIn  = parseFloat(ethers.formatEther(intent.amountIn))
          const amountOut = parseFloat(ethers.formatEther(intent.minAmountOut))
          const rate      = amountOut / amountIn

          vol  += amountIn
          fees += amountIn * 0.0005 // approx 5 bps avg fee

          fulfilled.push({
            id:         intent.id.toString(),
            user:       intent.user,
            solver:     intent.solver,
            amountIn:   amountIn.toFixed(2),
            amountOut:  amountOut.toFixed(2),
            rate:       rate.toFixed(4),
            time:       Number(intent.createdAt),
          })
        }
      }

      // Newest first
      fulfilled.sort((a, b) => b.time - a.time)
      setSettlements(fulfilled)
      setTotalVol(vol.toFixed(0))
      setTotalFees(fees.toFixed(3))

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const short   = (addr) => `${addr.slice(0,6)}...${addr.slice(-4)}`
  const timeAgo = (ts) => {
    const diff = Math.floor(Date.now()/1000) - ts
    if (diff < 60)   return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`
    if (diff < 86400)return `${Math.floor(diff/3600)}h ago`
    return new Date(ts*1000).toLocaleDateString()
  }

  return (
    <div>
      {/* Header card */}
      <div className="card" style={{marginBottom:'18px'}}>
        <div className="card-head">
          <div className="card-title">Settlement History</div>
          <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
            <span className="badge b-green">{settlements.length} settled</span>
            <button className="fill-btn" onClick={loadHistory}>Refresh</button>
          </div>
        </div>
        <p style={{color:'var(--text3)',fontSize:'13px'}}>
          Every exchange verified on-chain. Public and immutable — no wallet needed to view.
        </p>
      </div>

      {/* Stats row */}
      <div className="metrics" style={{marginBottom:'18px'}}>
        <div className="metric-card">
          <div className="metric-accent ma-teal">↗</div>
          <div className="metric-label">Total Settled</div>
          <div className="metric-val">{settlements.length}</div>
          <div className="metric-sub">intents fulfilled</div>
        </div>
        <div className="metric-card">
          <div className="metric-accent ma-emerald">💱</div>
          <div className="metric-label">Total Volume</div>
          <div className="metric-val">{totalVol}</div>
          <div className="metric-sub">TKA traded</div>
        </div>
        <div className="metric-card">
          <div className="metric-accent ma-violet">⚡</div>
          <div className="metric-label">Avg Rate</div>
          <div className="metric-val">
            {settlements.length > 0
              ? (settlements.reduce((a,b) => a + parseFloat(b.rate), 0) / settlements.length).toFixed(3)
              : '—'
            }
          </div>
          <div className="metric-sub">TKB per TKA</div>
        </div>
        <div className="metric-card">
          <div className="metric-accent ma-amber">🏆</div>
          <div className="metric-label">Est. Solver Fees</div>
          <div className="metric-val">{totalFees}</div>
          <div className="metric-sub">TKA earned</div>
        </div>
      </div>

      {/* History list */}
      <div className="card">
        {loading ? (
          <div className="loading">Loading settlement history...</div>
        ) : settlements.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📋</div>
            <div className="empty-msg">No settlements yet — complete a swap to see history</div>
          </div>
        ) : (
          <>
            {/* Table header */}
            <div style={{
              display:'grid',
              gridTemplateColumns:'60px 1fr 1fr 1fr 1fr 80px',
              gap:'12px',
              padding:'0 16px 10px',
              fontSize:'11px',
              fontWeight:'600',
              textTransform:'uppercase',
              letterSpacing:'.6px',
              color:'var(--text3)',
              borderBottom:'1px solid var(--border)'
            }}>
              <div>#</div>
              <div>Swap</div>
              <div>User</div>
              <div>Solver</div>
              <div>Rate</div>
              <div style={{textAlign:'right'}}>Time</div>
            </div>

            {/* Rows */}
            <div className="history-list">
              {settlements.map((s, idx) => (
                <div key={s.id} className="hist-row" style={{
                  display:'grid',
                  gridTemplateColumns:'60px 1fr 1fr 1fr 1fr 80px',
                  gap:'12px',
                  padding:'12px 16px',
                  alignItems:'center'
                }}>
                  {/* ID */}
                  <div style={{
                    fontSize:'12px',
                    fontFamily:'Space Mono,monospace',
                    color:'var(--text3)'
                  }}>
                    #{s.id}
                  </div>

                  {/* Swap */}
                  <div className="hist-left" style={{gap:'8px'}}>
                    <div className="hist-icon">↗</div>
                    <div>
                      <div className="hist-swap">
                        {s.amountIn} TKA → {s.amountOut} TKB
                      </div>
                      <div className="hist-hash">
                        intent #{s.id}
                      </div>
                    </div>
                  </div>

                  {/* User */}
                  <div style={{
                    fontSize:'12px',
                    fontFamily:'Space Mono,monospace',
                    color:'var(--text2)'
                  }}>
                    {short(s.user)}
                  </div>

                  {/* Solver */}
                  <div style={{
                    fontSize:'12px',
                    fontFamily:'Space Mono,monospace',
                    color:'var(--sky)',
                    fontWeight:'500'
                  }}>
                    {short(s.solver)}
                  </div>

                  {/* Rate */}
                  <div style={{
                    fontSize:'13px',
                    fontWeight:'700',
                    fontFamily:'Space Mono,monospace',
                    color:'var(--emerald)'
                  }}>
                    {s.rate}
                  </div>

                  {/* Time */}
                  <div style={{
                    fontSize:'11px',
                    color:'var(--text3)',
                    textAlign:'right'
                  }}>
                    {timeAgo(s.time)}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default SettlementHistory