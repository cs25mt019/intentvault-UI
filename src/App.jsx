import { useState, useEffect, useRef } from 'react'
import { ethers } from 'ethers'
import SubmitIntent from './components/SubmitIntent'
import OpenIntents from './components/OpenIntents'
import MyIntents from './components/MyIntents'
import SolverDashboard from './components/SolverDashboard'
import ExchangeRate from './components/ExchangeRate'
import TokenBalances from './components/TokenBalances'
import LandingPage from './components/LandingPage'
import NetworkWarning from './components/NetworkWarning'
import SettlementHistory from './components/SettlementHistory'

function App() {
  const [account,    setAccount]    = useState(null)
  const [provider,   setProvider]   = useState(null)
  const [signer,     setSigner]     = useState(null)
  const [activeTab,  setActiveTab]  = useState('swap')
  const [marketRate, setMarketRate] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const [intentCount, setIntentCount] = useState(47)
  const [settledCount, setSettledCount] = useState(39)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const toastRef = useRef(null)
  const toastTimerRef = useRef(null)

  // Custom cursor
  useEffect(() => {
    const cursor = document.getElementById('cursor')
    const ring   = document.getElementById('cursor-ring')
    if (!cursor || !ring) return

    let cx = window.innerWidth / 2
    let cy = window.innerHeight / 2
    let rx = cx, ry = cy

    const onMove = (e) => { cx = e.clientX; cy = e.clientY; cursor.style.left = cx+'px'; cursor.style.top = cy+'px' }
    document.addEventListener('mousemove', onMove)

    const lerp = () => {
      rx += (cx - rx) * 0.14
      ry += (cy - ry) * 0.14
      ring.style.left = rx+'px'
      ring.style.top  = ry+'px'
      requestAnimationFrame(lerp)
    }
    lerp()

    const onDown = () => document.body.classList.add('clicking')
    const onUp   = () => document.body.classList.remove('clicking')
    document.addEventListener('mousedown', onDown)
    document.addEventListener('mouseup',   onUp)

    return () => { document.removeEventListener('mousemove', onMove) }
  }, [])

  // Hover effect on interactive elements
  useEffect(() => {
    const addHover = () => {
      document.querySelectorAll('button,a,input,select,.intent-item,.solver-card,.hist-row,.metric-card').forEach(el => {
        el.addEventListener('mouseenter', () => document.body.classList.add('hovering'))
        el.addEventListener('mouseleave', () => document.body.classList.remove('hovering'))
      })
    }
    addHover()
    const observer = new MutationObserver(addHover)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  // Click ripple
  useEffect(() => {
    const rc = document.getElementById('ripples')
    if (!rc) return
    const onClick = (e) => {
      const r = document.createElement('div')
      r.className = 'ripple'
      const s = 60 + Math.random() * 80
      r.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${s}px;height:${s}px`
      rc.appendChild(r)
      setTimeout(() => r.remove(), 700)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
 useEffect(() => {
    if (!window.ethereum) return

    const onAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        setAccount(null)
        setProvider(null)
        setSigner(null)
      } else {
        const _provider = new ethers.BrowserProvider(window.ethereum)
        const _signer   = await _provider.getSigner()
        const _account  = await _signer.getAddress()
        setProvider(_provider)
        setSigner(_signer)
        setAccount(_account)
        showToast('Account switched', `Now using ${_account.slice(0,6)}...${_account.slice(-4)}`, 'teal')
      }
    }

    const onChainChanged = (chainId) => {
      const id = parseInt(chainId, 16)
      if (id !== 31337) {
        showToast('Wrong network', 'Please switch to HardHat Local (Chain ID 31337)', 'amber')
      } else {
        showToast('Network OK', 'Connected to HardHat Local', 'teal')
      }
    }

    window.ethereum.on('accountsChanged', onAccountsChanged)
    window.ethereum.on('chainChanged',    onChainChanged)

    return () => {
      window.ethereum.removeListener('accountsChanged', onAccountsChanged)
      window.ethereum.removeListener('chainChanged',    onChainChanged)
    }
  }, [])
  const showToast = (msg, sub, type = 'teal') => {
    const t  = document.getElementById('toast')
    const ic = document.getElementById('toastIcon')
    if (!t) return
    document.getElementById('toastMsg').textContent = msg
    document.getElementById('toastSub').textContent = sub || ''
    ic.className = `toast-icon ti-${type}`
    ic.textContent = type === 'amber' ? '⚠️' : '✓'
    t.classList.add('show')
    clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => t.classList.remove('show'), 3500)
  }

  const connect = async () => {
    setConnecting(true)
    try {
      if (!window.ethereum) { showToast('MetaMask not found', 'Please install MetaMask', 'amber'); return }
      await window.ethereum.request({ method: 'eth_requestAccounts' })
      const _provider = new ethers.BrowserProvider(window.ethereum)
      const _signer   = await _provider.getSigner()
      const _account  = await _signer.getAddress()
      const network = await _provider.getNetwork()
      if (Number(network.chainId) !== 31337) {
        showToast(
          'Wrong network',
          'Please switch MetaMask to HardHat Local (Chain ID 1337)',
          'amber'
        )
      }
      setProvider(_provider)
      setSigner(_signer)
      setAccount(_account)
      showToast('MetaMask Connected', `${_account.slice(0,6)}...${_account.slice(-4)}`, 'teal')    } catch (err) {
      showToast('Connection failed', err.message, 'amber')
    } finally {
      setConnecting(false)
    }
    
  }

  const disconnect = () => {
    setAccount(null); setProvider(null); setSigner(null)
  }

  const short = (addr) => addr ? `${addr.slice(0,6)}...${addr.slice(-4)}` : ''

  const tabs = [
    { id: 'swap',    label: 'Swap' },
    { id: 'intents', label: 'Open Intents' },
    { id: 'mine',    label: 'My Intents' },
    { id: 'solver',  label: 'Solver' },
    { id: 'history', label: 'History' },
  ]

  return (
    <>
      {/* Aurora background */}
      <div className="aurora">
        <div className="aurora-blob ab1"/>
        <div className="aurora-blob ab2"/>
        <div className="aurora-blob ab3"/>
      </div>

      {/* Custom cursor */}
      <div id="cursor"/>
      <div id="cursor-ring"/>

      {/* Ripple container */}
      <div className="ripple-container" id="ripples"/>

      <div className="app">
        {/* Header */}
        <header>
          <div className="logo">
            <div className="logo-icon">
              <svg viewBox="0 0 18 18" style={{width:18,height:18,stroke:'white',fill:'none'}}>
                <path d="M9 2L15 6V12L9 16L3 12V6L9 2Z" strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M9 2V16M3 6L15 12M15 6L3 12" strokeWidth="1" opacity=".5"/>
              </svg>
            </div>
            <div>
              <div className="logo-text">IntentVault</div>
            </div>
          </div>

          <nav className="main-nav">
            {tabs.map(t => (
              <button
                key={t.id}
                className={`nav-item${activeTab === t.id ? ' active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="header-right">
            {account && (
              <div className="network-pill">
                <span className="net-dot"/>
                HardHat Local
              </div>
            )}
            {account && signer && (
              <TokenBalances signer={signer} account={account} />
              
            )}
            {account ? (
              <button className="wallet-btn connected" onClick={disconnect}>
                {short(account)}
              </button>
            ) : (
              <button className="wallet-btn" onClick={connect} disabled={connecting}>
                {connecting ? 'Connecting...' : 'Connect MetaMask'}
              </button>
            )}
          </div>
        </header>

        <main>
          {/* Network warning */}
          {account && provider && (
            <NetworkWarning provider={provider} />
          )}
          {/* Metrics */}
          {account && signer && (
            <div className="metrics">
              <div className="metric-card">
                <div className="metric-accent ma-teal">⚡</div>
                <div className="metric-label">Total Intents</div>
                <div className="metric-val" id="m1">{intentCount}</div>
                <div className="metric-sub">↑ growing</div>
              </div>
              <div className="metric-card">
                <div className="metric-accent ma-violet">🏆</div>
                <div className="metric-label">Active Solvers</div>
                <div className="metric-val" id="m2">4</div>
                <div className="metric-sub">competing</div>
              </div>
              <div className="metric-card">
                <div className="metric-accent ma-emerald">💱</div>
                <div className="metric-label">Market Rate</div>
                <div className="metric-val" id="m3">
                  {marketRate ? marketRate.toFixed(2) : '—'}
                </div>
                <div className="metric-sub">TKA → TKB</div>
              </div>
              <div className="metric-card">
                <div className="metric-accent ma-amber">✦</div>
                <div className="metric-label">Settled</div>
                <div className="metric-val" id="m4">{settledCount}</div>
                <div className="metric-sub">on-chain</div>
              </div>
            </div>
          )}

          {/* Exchange Rate */}
          {account && signer && (
            <ExchangeRate
              signer={signer}
              account={account}
              onRateUpdate={setMarketRate}
            />
          )}

          {/* Tab Panels */}
          {account && signer ? (
            <>
              <div className={`tab-panel${activeTab === 'history' ? ' active' : ''}`}>
                <SettlementHistory signer={signer} provider={provider} />
              </div>
              <div className={`tab-panel${activeTab === 'swap' ? ' active' : ''}`}>
                <div className="grid2">
                  <SubmitIntent
                    signer={signer}
                    account={account}
                    marketRate={marketRate}
                    showToast={showToast}
                    onIntentSubmitted={() => setRefreshTrigger(t => t + 1)}
                  />
                  <OpenIntents
                    signer={signer}
                    account={account}
                    showToast={showToast}
                    refreshTrigger={refreshTrigger}
                  />
                </div>
              </div>
              <div className={`tab-panel${activeTab === 'intents' ? ' active' : ''}`}>
                <OpenIntents signer={signer} account={account} showToast={showToast} />
              </div>
              <div className={`tab-panel${activeTab === 'mine' ? ' active' : ''}`}>
                <MyIntents signer={signer} account={account} showToast={showToast} />
              </div>
              <div className={`tab-panel${activeTab === 'solver' ? ' active' : ''}`}>
                <SolverDashboard signer={signer} account={account} showToast={showToast} />
              </div>
            </>
          ) : (
            <LandingPage onConnect={connect} connecting={connecting} />
          )}
  
        </main>
      </div>

      {/* Toast */}
      <div id="toast">
        <div className="toast-icon" id="toastIcon"/>
        <div>
          <div className="toast-msg" id="toastMsg"/>
          <div className="toast-sub" id="toastSub"/>
        </div>
      </div>
    </>
  )
}

export default App