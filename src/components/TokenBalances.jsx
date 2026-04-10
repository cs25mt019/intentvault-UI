import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, ERC20_ABI } from '../contracts.js'

/**
 * TokenBalances Component
 * Shows user's current TKA and TKB balances
 * Updates automatically so you can see tokens moving during swaps
 */
function TokenBalances({ signer, account }) {

  const [balanceA, setBalanceA] = useState('0')
  const [balanceB, setBalanceB] = useState('0')
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    if (signer && account) {
      loadBalances()
      // Refresh every 5 seconds
      const interval = setInterval(loadBalances, 5000)
      return () => clearInterval(interval)
    }
  }, [signer, account])

  const loadBalances = async () => {
    try {
      const tokenA = new ethers.Contract(ADDRESSES.tokenIn,  ERC20_ABI, signer)
      const tokenB = new ethers.Contract(ADDRESSES.tokenOut, ERC20_ABI, signer)

      const [a, b] = await Promise.all([
        tokenA.balanceOf(account),
        tokenB.balanceOf(account)
      ])

      setBalanceA(parseFloat(ethers.formatEther(a)).toFixed(2))
      setBalanceB(parseFloat(ethers.formatEther(b)).toFixed(2))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return null

  return (
    <div style={{
      display: 'flex',
      gap: '8px',
      alignItems: 'center',
      background: 'var(--surface2)',
      border: '1px solid var(--border)',
      borderRadius: '22px',
      padding: '6px 14px',
      fontSize: '13px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '5px'
      }}>
        <div style={{
          width: '18px', height: '18px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg,#0EA5E9,#06B6D4)',
          display: 'flex', alignItems: 'center',
          justifyContent: 'center',
          fontSize: '9px', color: 'white', fontWeight: '700'
        }}>A</div>
        <span style={{fontWeight:'600',color:'var(--text)'}}>{balanceA}</span>
        <span style={{color:'var(--text3)',fontSize:'11px'}}>TKA</span>
      </div>

      <div style={{
        width: '1px', height: '14px',
        background: 'var(--border2)'
      }}/>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '5px'
      }}>
        <div style={{
          width: '18px', height: '18px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg,#10B981,#06B6D4)',
          display: 'flex', alignItems: 'center',
          justifyContent: 'center',
          fontSize: '9px', color: 'white', fontWeight: '700'
        }}>B</div>
        <span style={{fontWeight:'600',color:'var(--text)'}}>{balanceB}</span>
        <span style={{color:'var(--text3)',fontSize:'11px'}}>TKB</span>
      </div>

      <button
        onClick={loadBalances}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text3)',
          cursor: 'pointer',
          fontSize: '13px',
          padding: '0',
          lineHeight: '1',
          marginLeft: '2px'
        }}
        title="Refresh balances"
      >↻</button>
    </div>
  )
}

export default TokenBalances