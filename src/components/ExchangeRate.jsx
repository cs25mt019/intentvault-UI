import { useState, useEffect, useRef } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, REGISTRY_ABI } from '../contracts.js'

/**
 * ExchangeRate Component
 * Derives live market rate from on-chain settlement history
 * Animated price ticker + sparkline chart
 *
 * NOVEL FEATURE:
 * Production systems use Chainlink price feeds (external oracle)
 * Our system derives price from its OWN settlement history
 * The audit trail becomes the price oracle — fully on-chain
 */
function ExchangeRate({ signer, account, onRateUpdate }) {

  const [rate,        setRate]        = useState(null)
  const [history,     setHistory]     = useState([])
  const [loading,     setLoading]     = useState(true)
  const [animated,    setAnimated]    = useState(false)
  const [trend,       setTrend]       = useState(null) // 'up' | 'down' | null
  const [totalVol,    setTotalVol]    = useState('0')
  const [totalTrades, setTotalTrades] = useState(0)
  const prevRate = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (signer) {
      loadRate()
      const interval = setInterval(loadRate, 10000)
      return () => clearInterval(interval)
    }
  }, [signer])

  useEffect(() => {
    if (history.length > 1) drawSparkline()
  }, [history])

  const loadRate = async () => {
    try {
      const registry = new ethers.Contract(
        ADDRESSES.registry,
        REGISTRY_ABI,
        signer
      )

      const count = await registry.intentCount()
      const total = Number(count)

      if (total === 0) {
        setLoading(false)
        return
      }

      // Collect all fulfilled intents
      const fulfilled = []
      for (let i = 1; i <= total; i++) {
        const intent = await registry.getIntent(i)
        if (Number(intent.status) === 1) {
          fulfilled.push({
            amountIn:  parseFloat(ethers.formatEther(intent.amountIn)),
            amountOut: parseFloat(ethers.formatEther(intent.minAmountOut)),
            time:      Number(intent.createdAt)
          })
        }
      }

      if (fulfilled.length === 0) {
        setLoading(false)
        return
      }

      // Calculate rates from last 10 fulfilled intents
      const recent = fulfilled.slice(-10)
      const rates  = recent.map(f => f.amountOut / f.amountIn)
      const avg    = rates.reduce((a, b) => a + b, 0) / rates.length

      // Calculate total volume
      const vol = fulfilled.reduce((a, b) => a + b.amountIn, 0)
      setTotalVol(vol.toFixed(0))
      setTotalTrades(fulfilled.length)

      // Detect trend
      if (prevRate.current !== null) {
        if (avg > prevRate.current) setTrend('up')
        else if (avg < prevRate.current) setTrend('down')
        else setTrend(null)
      }
      prevRate.current = avg

      // Animate on change
      setAnimated(true)
      setTimeout(() => setAnimated(false), 600)

      setRate(avg.toFixed(4))
      setHistory(rates)

      // Tell parent the rate so SubmitIntent can use it
      if (onRateUpdate) onRateUpdate(avg)

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const drawSparkline = () => {
    const canvas = canvasRef.current
    if (!canvas || history.length < 2) return

    const ctx  = canvas.getContext('2d')
    const w    = canvas.width
    const h    = canvas.height
    const min  = Math.min(...history) * 0.999
    const max  = Math.max(...history) * 1.001
    const range = max - min || 0.001

    ctx.clearRect(0, 0, w, h)

    // Draw fill
    ctx.beginPath()
    history.forEach((r, i) => {
      const x = (i / (history.length - 1)) * w
      const y = h - ((r - min) / range) * h
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    })
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()

    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, 'rgba(14,165,233,0.15)')
    grad.addColorStop(1, 'rgba(14,165,233,0)')
    ctx.fillStyle = grad
    ctx.fill()

    

    // Draw line
    ctx.beginPath()
    history.forEach((r, i) => {
      const x = (i / (history.length - 1)) * w
      const y = h - ((r - min) / range) * h
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    })
    ctx.strokeStyle = '#0EA5E9'
    ctx.lineWidth   = 2
    ctx.lineJoin    = 'round'
    ctx.stroke()

    // Draw last point dot
    const lastX = w
    const lastY = h - ((history[history.length - 1] - min) / range) * h
    ctx.beginPath()
    ctx.arc(lastX - 2, lastY, 4, 0, Math.PI * 2)
    ctx.fillStyle   = '#6366f1'
    ctx.shadowColor = '#6366f1'
    ctx.shadowBlur  = 8
    ctx.fill()
    ctx.shadowBlur  = 0
  }

  const trendColor = trend === 'up' ? '#22c55e' : trend === 'down' ? '#ef4444' : '#6366f1'
  const trendIcon  = trend === 'up' ? '▲' : trend === 'down' ? '▼' : '─'

   return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '16px',
      padding: '20px 24px',
      marginBottom: '24px',
      position: 'relative',
      overflow: 'hidden'
    }}>

      {/* Top gradient accent line */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0,
        height: '2px',
        background: 'linear-gradient(90deg,#0EA5E9,#06B6D4,#10B981)'
      }}/>

      {/* Subtle background tint */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'linear-gradient(135deg,rgba(14,165,233,.04),rgba(6,182,212,.03),rgba(16,185,129,.02))',
        pointerEvents: 'none'
      }}/>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '16px',
        position: 'relative'
      }}>
        <div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text3)',
            letterSpacing: '.1em',
            textTransform: 'uppercase',
            marginBottom: '6px',
            fontWeight: '600'
          }}>
            TKA / TKB · Settlement Rate
          </div>

          {loading ? (
            <div style={{color:'var(--text3)',fontSize:'14px'}}>
              Calculating from on-chain history...
            </div>
          ) : rate === null ? (
            <div style={{color:'var(--text3)',fontSize:'14px'}}>
              No settlements yet — rate appears after first trade
            </div>
          ) : (
            <div style={{display:'flex',alignItems:'baseline',gap:'10px'}}>
              <span style={{
                fontSize: '36px',
                fontWeight: '700',
                fontFamily: 'Space Mono, monospace',
                letterSpacing: '-1px',
                background: animated
                  ? (trend==='up' ? 'linear-gradient(135deg,#10B981,#06B6D4)' : trend==='down' ? 'linear-gradient(135deg,#EF4444,#F59E0B)' : 'var(--g1)')
                  : 'var(--g1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                transition: 'all .3s ease'
              }}>
                {rate}
              </span>
              <span style={{
                fontSize: '18px',
                color: trend==='up' ? '#10B981' : trend==='down' ? '#EF4444' : 'var(--text3)',
                fontWeight: '600',
                transition: 'color .3s'
              }}>
                {trendIcon}
              </span>
            </div>
          )}

          {rate && (
            <div style={{
              fontSize: '13px',
              color: 'var(--text2)',
              marginTop: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>1 TKA =</span>
              <span style={{fontWeight:'600',color:'var(--text)'}}>{rate} TKB</span>
              <span style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '20px',
                background: trend==='up'
                  ? 'rgba(16,185,129,.1)'
                  : trend==='down'
                  ? 'rgba(239,68,68,.1)'
                  : 'rgba(14,165,233,.1)',
                color: trend==='up' ? '#059669' : trend==='down' ? '#DC2626' : 'var(--sky)',
                border: `1px solid ${trend==='up' ? 'rgba(16,185,129,.2)' : trend==='down' ? 'rgba(239,68,68,.2)' : 'rgba(14,165,233,.2)'}`,
                fontWeight: '600'
              }}>
                {trend==='up' ? '↑ Rising' : trend==='down' ? '↓ Falling' : '● Stable'}
              </span>
            </div>
          )}
        </div>

        {/* Stats */}
        <div style={{
          display: 'flex',
          gap: '24px',
          alignItems: 'flex-start'
        }}>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:'11px',color:'var(--text3)',marginBottom:'4px',textTransform:'uppercase',letterSpacing:'.5px',fontWeight:'600'}}>
              Volume
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: '700',
              fontFamily: 'Space Mono, monospace',
              color: 'var(--text)'
            }}>
              {totalVol}
            </div>
            <div style={{fontSize:'11px',color:'var(--text3)'}}>TKA total</div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:'11px',color:'var(--text3)',marginBottom:'4px',textTransform:'uppercase',letterSpacing:'.5px',fontWeight:'600'}}>
              Trades
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: '700',
              fontFamily: 'Space Mono, monospace',
              background: 'var(--g1)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              {totalTrades}
            </div>
            <div style={{fontSize:'11px',color:'var(--text3)'}}>settled</div>
          </div>
        </div>
      </div>

      {/* Sparkline */}
      {history.length > 1 && (
        <div style={{position:'relative'}}>
          <canvas
            ref={canvasRef}
            width={600}
            height={50}
            style={{width:'100%',height:'50px',display:'block'}}
          />
          <div style={{
            display:'flex',
            justifyContent:'space-between',
            fontSize:'10px',
            color:'var(--text3)',
            marginTop:'4px',
            fontFamily:'Space Mono,monospace'
          }}>
            <span>oldest trade</span>
            <span>latest trade</span>
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        marginTop: '12px',
        paddingTop: '12px',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '11px',
        color: 'var(--text3)'
      }}>
        <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
          <span style={{
            width: '6px', height: '6px',
            borderRadius: '50%',
            background: '#10B981',
            display: 'inline-block',
            boxShadow: '0 0 4px rgba(16,185,129,.5)'
          }}/>
          Rate derived from on-chain settlement history
        </div>
        <span style={{color:'var(--sky)',fontWeight:'500'}}>
          No external oracle · updates every 10s
        </span>
      </div>
    </div>
  )
}

export default ExchangeRate