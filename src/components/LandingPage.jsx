import { useState, useEffect } from 'react'

/**
 * LandingPage Component
 * Shown before wallet connect
 * Explains the full intent flow with animations
 */
function LandingPage({ onConnect, connecting }) {

  const [activeStep, setActiveStep] = useState(0)
  const [visible,    setVisible]    = useState(false)

  const [isTransitioning, setIsTransitioning] = useState(false)

  useEffect(() => {
    setTimeout(() => setVisible(true), 100)
    const interval = setInterval(() => {
      goToNext()
    }, 2500)
    return () => clearInterval(interval)
  }, [])

  const goToNext = () => {
    setActiveStep(s => {
      if (s === steps.length - 1) {
        // Smooth loop: briefly disable transition, jump to 0
        setIsTransitioning(false)
        setTimeout(() => setIsTransitioning(true), 20)
        return 0
      }
      setIsTransitioning(true)
      return s + 1
    })
  }

  const goToPrev = () => {
    setIsTransitioning(true)
    setActiveStep(s => Math.max(0, s - 1))
  }

  const goTo = (i) => {
    setIsTransitioning(true)
    setActiveStep(i)
  }

  const steps = [
    {
      icon: '✦',
      color: 'var(--sky)',
      bg: 'rgba(14,165,233,.08)',
      border: 'rgba(14,165,233,.2)',
      title: 'Declare your intent',
      subtitle: 'User side',
      desc: 'You say "I have 100 TKA, I want at least 95 TKB back within 5 minutes." No routing. No gas estimation. No DEX selection. Just the outcome.',
      tag: 'ERC-7521',
      tagColor: 'b-teal',
      visual: (
        <div style={{
          background:'var(--surface2)',
          border:'1.5px solid rgba(14,165,233,.2)',
          borderRadius:'12px',
          padding:'14px 16px',
          fontFamily:'Space Mono, monospace',
          fontSize:'13px',
          color:'var(--text2)'
        }}>
          <div style={{color:'var(--text3)',fontSize:'11px',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'.6px'}}>Intent Declaration</div>
          <div><span style={{color:'var(--text3)'}}>give:</span> <span style={{color:'var(--text)',fontWeight:700}}>100 TKA</span></div>
          <div style={{margin:'4px 0'}}><span style={{color:'var(--text3)'}}>want min:</span> <span style={{color:'var(--sky)',fontWeight:700}}>95 TKB</span></div>
          <div><span style={{color:'var(--text3)'}}>expires:</span> <span style={{color:'var(--emerald)',fontWeight:700}}>5 minutes</span></div>
        </div>
      )
    },
    {
      icon: '⛓',
      color: 'var(--violet)',
      bg: 'rgba(124,58,237,.08)',
      border: 'rgba(124,58,237,.2)',
      title: 'Stored on-chain forever',
      subtitle: 'IntentRegistry.sol',
      desc: 'Your intent is stored permanently on the blockchain with a unique ID. An immutable audit trail is created. Dutch auction begins — solver fee starts at 1% and decays over 5 minutes.',
      tag: 'On-chain',
      tagColor: 'b-violet',
      visual: (
        <div style={{
          background:'var(--surface2)',
          border:'1.5px solid rgba(124,58,237,.2)',
          borderRadius:'12px',
          padding:'14px 16px',
          fontSize:'12px',
          fontFamily:'Space Mono, monospace'
        }}>
          <div style={{color:'var(--text3)',fontSize:'11px',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'.6px'}}>On-chain Event</div>
          <div style={{color:'var(--violet)'}}>IntentSubmitted(</div>
          <div style={{paddingLeft:'12px',color:'var(--text2)'}}>id: <span style={{color:'var(--text)'}}>3</span>,</div>
          <div style={{paddingLeft:'12px',color:'var(--text2)'}}>user: <span style={{color:'var(--text)'}}>0x7099...</span>,</div>
          <div style={{paddingLeft:'12px',color:'var(--text2)'}}>status: <span style={{color:'var(--emerald)'}}>Open</span></div>
          <div style={{color:'var(--violet)'}}>)</div>
        </div>
      )
    },
    {
      icon: '⚡',
      color: '#F59E0B',
      bg: 'rgba(245,158,11,.08)',
      border: 'rgba(245,158,11,.25)',
      title: 'Solvers compete',
      subtitle: 'Dutch auction',
      desc: 'Registered solvers see the intent and race to claim it. The first solver to act earns the highest fee (1%). Fee decays over time — creating urgency. Solver stakes ETH as collateral.',
      tag: 'Dutch auction',
      tagColor: 'b-amber',
      visual: (
        <div style={{
          background:'var(--surface2)',
          border:'1.5px solid rgba(245,158,11,.2)',
          borderRadius:'12px',
          padding:'14px 16px',
          fontSize:'13px'
        }}>
          <div style={{color:'var(--text3)',fontSize:'11px',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'.6px',fontFamily:'Outfit,sans-serif'}}>Fee Decay</div>
          {[
            {t:'t=0s',  fee:100, w:'100%'},
            {t:'t=60s', fee:81,  w:'81%'},
            {t:'t=150s',fee:52,  w:'52%'},
            {t:'t=300s',fee:5,   w:'5%'},
          ].map(r => (
            <div key={r.t} style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'6px'}}>
              <span style={{width:'44px',fontSize:'11px',color:'var(--text3)',fontFamily:'Space Mono,monospace'}}>{r.t}</span>
              <div style={{flex:1,height:'6px',background:'var(--border)',borderRadius:'4px',overflow:'hidden'}}>
                <div style={{width:r.w,height:'100%',background:'linear-gradient(90deg,#0EA5E9,#06B6D4)',borderRadius:'4px',transition:'width .5s'}}/>
              </div>
              <span style={{width:'52px',fontSize:'11px',fontWeight:700,color:'#F59E0B',fontFamily:'Space Mono,monospace',textAlign:'right'}}>{r.fee} bps</span>
            </div>
          ))}
        </div>
      )
    },
    {
      icon: '✓',
      color: 'var(--emerald)',
      bg: 'rgba(16,185,129,.08)',
      border: 'rgba(16,185,129,.2)',
      title: 'Verified on-chain',
      subtitle: 'Settlement.sol',
      desc: 'The solver delivers tokens to you. The contract checks your actual balance change — not the solver\'s word. Only if you received ≥ 95 TKB does the solver get paid. Trustless.',
      tag: 'Trustless',
      tagColor: 'b-green',
      visual: (
        <div style={{
          background:'var(--surface2)',
          border:'1.5px solid rgba(16,185,129,.2)',
          borderRadius:'12px',
          padding:'14px 16px',
          fontSize:'13px',
          fontFamily:'Outfit,sans-serif'
        }}>
          <div style={{color:'var(--text3)',fontSize:'11px',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'.6px'}}>Outcome Verification</div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:'8px'}}>
            <span style={{color:'var(--text3)'}}>Balance before</span>
            <span style={{fontWeight:600}}>0 TKB</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:'8px'}}>
            <span style={{color:'var(--text3)'}}>Balance after</span>
            <span style={{fontWeight:600,color:'var(--emerald)'}}>97 TKB ✓</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',borderTop:'1px solid var(--border)',paddingTop:'8px'}}>
            <span style={{color:'var(--text3)'}}>Min required</span>
            <span style={{fontWeight:600,color:'var(--sky)'}}>95 TKB → met ✓</span>
          </div>
        </div>
      )
    }
  ]

  const comparisons = [
    { feature:'Intent storage',    us:'On-chain forever',    them:'Off-chain server' },
    { feature:'Dutch auction',     us:'On-chain Solidity',   them:'Off-chain relay' },
    { feature:'Solver slashing',   us:'Automatic on-chain',  them:'Not live / manual' },
    { feature:'Expiry enforcement',us:'Blockchain enforced', them:'Manual cancel' },
    { feature:'Price oracle',      us:'Settlement history',  them:'External (Chainlink)' },
    { feature:'Audit trail',       us:'Complete on-chain',   them:'Partial / private' },
  ]

  return (
    <div style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(20px)',
      transition: 'opacity .6s ease, transform .6s ease'
    }}>

      {/* Hero */}
      <div style={{
        textAlign:'center',
        padding:'60px 0 48px',
        position:'relative'
      }}>

        <h1 style={{
          fontSize:'52px',
          fontWeight:'700',
          letterSpacing:'-2px',
          lineHeight:'1.1',
          marginBottom:'16px',
          background:'linear-gradient(135deg,#0C0E1A 0%,#0EA5E9 50%,#10B981 100%)',
          WebkitBackgroundClip:'text',
          WebkitTextFillColor:'transparent'
        }}>
          Declare what you want.<br/>
          Solvers deliver it.
        </h1>

        <p style={{
          fontSize:'17px',
          color:'var(--text2)',
          maxWidth:'520px',
          margin:'0 auto 12px',
          lineHeight:'1.6'
        }}>
          No routing. No gas estimation. No DEX selection.
          Just tell IntentVault your desired outcome.
        </p>

        <button
          className="wallet-btn"
          onClick={onConnect}
          disabled={connecting}
          style={{
            padding:'14px 36px',
            fontSize:'15px',
            borderRadius:'28px',
            boxShadow:'0 6px 28px rgba(6,182,212,.4)'
          }}
        >
          {connecting ? 'Connecting...' : '⚡ Connect MetaMask to Start'}
        </button>

        <div style={{
          display:'flex',
          justifyContent:'center',
          gap:'32px',
          marginTop:'36px',
          fontSize:'13px',
          color:'var(--text3)'
        }}>
          <span>✓ No signup</span>
          <span>✓ Non-custodial</span>
          <span>✓ On-chain verified</span>
          <span>✓ Open source</span>
        </div>
      </div>

      {/* How It Works */}
      <div style={{marginBottom:'48px'}}>
        <div style={{textAlign:'center',marginBottom:'32px'}}>
          <h2 style={{
            fontSize:'28px',
            fontWeight:'700',
            letterSpacing:'-1px',
            marginBottom:'8px'
          }}>
            How it works
          </h2>
          <p style={{color:'var(--text3)',fontSize:'14px'}}>
            Four steps. Zero trust assumptions.
          </p>
        </div>

        {/* Sliding card */}
        <div style={{position:'relative',overflow:'hidden'}}>
          <div style={{
            display:'flex',
            transition: isTransitioning ? 'transform .55s cubic-bezier(.65,0,.35,1)' : 'none',
            transform:`translateX(-${activeStep * 100}%)`
          }}>
            {steps.map((step, i) => (
              <div key={i} style={{
                minWidth:'100%',
                padding:'0 4px'
              }}>
                <div style={{
                  background: step.bg,
                  border: `1.5px solid ${step.border}`,
                  borderRadius:'20px',
                  padding:'32px',
                  display:'grid',
                  gridTemplateColumns:'1fr 1fr',
                  gap:'32px',
                  alignItems:'center',
                  minHeight:'280px'
                }}>
                  {/* Left — text */}
                  <div>
                    <div style={{
                      width:'52px',
                      height:'52px',
                      borderRadius:'14px',
                      background: step.bg,
                      border: `1.5px solid ${step.border}`,
                      display:'flex',
                      alignItems:'center',
                      justifyContent:'center',
                      fontSize:'24px',
                      marginBottom:'16px'
                    }}>
                      {step.icon}
                    </div>

                    <div style={{
                      fontSize:'11px',
                      fontWeight:'600',
                      color: step.color,
                      textTransform:'uppercase',
                      letterSpacing:'.6px',
                      marginBottom:'8px'
                    }}>
                      {step.subtitle}
                    </div>

                    <div style={{
                      fontSize:'22px',
                      fontWeight:'700',
                      color:'var(--text)',
                      marginBottom:'12px',
                      letterSpacing:'-.5px',
                      lineHeight:'1.2'
                    }}>
                      {step.title}
                    </div>

                    <div style={{
                      fontSize:'14px',
                      color:'var(--text2)',
                      lineHeight:'1.6',
                      marginBottom:'16px'
                    }}>
                      {step.desc}
                    </div>

                    <span className={`badge ${step.tagColor}`}>{step.tag}</span>
                  </div>

                  {/* Right — visual */}
                  <div>
                    {step.visual}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Navigation dots + arrows */}
        <div style={{
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          gap:'16px',
          marginTop:'20px'
        }}>
          <button
            onClick={() => goToPrev()}
           disabled={false}
            style={{
              width:'36px', height:'36px',
              borderRadius:'50%',
              border:'1.5px solid var(--border2)',
              background:'var(--surface)',
              color: activeStep === 0 ? 'var(--text3)' : 'var(--text)',
              cursor: activeStep === 0 ? 'not-allowed' : 'pointer',
              fontSize:'16px',
              display:'flex', alignItems:'center', justifyContent:'center',
              transition:'all .2s',
              opacity: activeStep === 0 ? .4 : 1
            }}
          >←</button>

          <div style={{display:'flex',gap:'8px'}}>
            {steps.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                style={{
                  width: activeStep === i ? '24px' : '8px',
                  height:'8px',
                  borderRadius:'4px',
                  border:'none',
                  background: activeStep === i ? 'var(--sky)' : 'var(--border2)',
                  cursor:'pointer',
                  transition:'all .3s ease',
                  padding:0
                }}
              />
            ))}
          </div>

          <button
            onClick={() => goToNext()}
            disabled={false}
            style={{
              width:'36px', height:'36px',
              borderRadius:'50%',
              border:'1.5px solid var(--border2)',
              background:'var(--surface)',
              color: activeStep === steps.length-1 ? 'var(--text3)' : 'var(--text)',
              cursor: activeStep === steps.length-1 ? 'not-allowed' : 'pointer',
              fontSize:'16px',
              display:'flex', alignItems:'center', justifyContent:'center',
              transition:'all .2s',
              opacity: activeStep === steps.length-1 ? .4 : 1
            }}
          >→</button>
        </div>

        <p style={{
          textAlign:'center',
          fontSize:'12px',
          color:'var(--text3)',
          marginTop:'10px'
        }}>
          {activeStep + 1} / {steps.length} · Auto-advances every 2.5s
        </p>
      </div>

      {/* Comparison Table */}
      <div className="card" style={{marginBottom:'48px'}}>
        <div className="card-head">
          <div className="card-title">Why IntentVault is different</div>
          <span className="badge b-violet">Novel contributions</span>
        </div>

        <div style={{
          display:'grid',
          gridTemplateColumns:'1fr 1fr 1fr',
          gap:'0',
          fontSize:'13px'
        }}>
          {/* Header */}
          <div style={{
            padding:'10px 16px',
            fontWeight:'600',
            fontSize:'11px',
            textTransform:'uppercase',
            letterSpacing:'.6px',
            color:'var(--text3)',
            borderBottom:'1px solid var(--border)'
          }}>Feature</div>
          <div style={{
            padding:'10px 16px',
            fontWeight:'600',
            fontSize:'11px',
            textTransform:'uppercase',
            letterSpacing:'.6px',
            color:'var(--sky)',
            borderBottom:'1px solid var(--border)',
            background:'rgba(14,165,233,.04)'
          }}>IntentVault ✦</div>
          <div style={{
            padding:'10px 16px',
            fontWeight:'600',
            fontSize:'11px',
            textTransform:'uppercase',
            letterSpacing:'.6px',
            color:'var(--text3)',
            borderBottom:'1px solid var(--border)'
          }}>UniswapX / CoW</div>

          {comparisons.map((row, i) => (
            <>
              <div key={`f${i}`} style={{
                padding:'12px 16px',
                borderBottom: i < comparisons.length-1 ? '1px solid var(--border)' : 'none',
                color:'var(--text2)',
                fontWeight:'500'
              }}>{row.feature}</div>
              <div key={`u${i}`} style={{
                padding:'12px 16px',
                borderBottom: i < comparisons.length-1 ? '1px solid var(--border)' : 'none',
                background:'rgba(14,165,233,.04)',
                color:'var(--emerald)',
                fontWeight:'600'
              }}>✓ {row.us}</div>
              <div key={`t${i}`} style={{
                padding:'12px 16px',
                borderBottom: i < comparisons.length-1 ? '1px solid var(--border)' : 'none',
                color:'var(--text3)'
              }}>✗ {row.them}</div>
            </>
          ))}
        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{
        textAlign:'center',
        padding:'40px',
        background:'var(--surface)',
        borderRadius:'20px',
        border:'1px solid var(--border)',
        marginBottom:'48px'
      }}>
        <h3 style={{
          fontSize:'24px',
          fontWeight:'700',
          letterSpacing:'-.5px',
          marginBottom:'8px'
        }}>
          Ready to swap differently?
        </h3>
        <p style={{color:'var(--text3)',fontSize:'14px',marginBottom:'24px'}}>
          Connect your MetaMask wallet and experience intent-based trading.
        </p>
        <button
          className="wallet-btn"
          onClick={onConnect}
          disabled={connecting}
          style={{padding:'12px 32px',fontSize:'14px',borderRadius:'24px'}}
        >
          {connecting ? 'Connecting...' : '⚡ Get Started'}
        </button>
      </div>

    </div>
  )
}

export default LandingPage