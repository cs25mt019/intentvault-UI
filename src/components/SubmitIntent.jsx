import { useState } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, REGISTRY_ABI, ERC20_ABI } from '../contracts.js'

/**
 * SubmitIntent Component
 * User declares what they want — not how to get it
 * This is the core UX improvement over traditional DEXs
 */
function SubmitIntent({ signer, account, marketRate, showToast, onIntentSubmitted }) {
  const [tokenIn,       setTokenIn]       = useState(ADDRESSES.tokenIn)
  const [tokenOut,      setTokenOut]      = useState(ADDRESSES.tokenOut)
  const [amountIn,      setAmountIn]      = useState('')
  const [minAmountOut,  setMinAmountOut]  = useState('')
  const [expirySeconds, setExpirySeconds] = useState('300')
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState(null)
  const [success,       setSuccess]       = useState(null)

  const handleAmountInChange = (val) => {
    setAmountIn(val)
    if (marketRate && val) {
      const suggested = (parseFloat(val) * marketRate * 0.99).toFixed(2)
      setMinAmountOut(suggested)
    }
  }
  const getTestTokenA = async () => {
    try {
      const tokenInContract = new ethers.Contract(
        ADDRESSES.tokenIn,
        ERC20_ABI,
        signer
      )
      const tx = await tokenInContract.mint(
        account,
        ethers.parseEther("1000")
      )
      await tx.wait()
      if (showToast) showToast('Minted 1000 TKA ✓', 'Test tokens added to your wallet', 'teal')
    } catch (err) {
      if (showToast) showToast('Mint failed', err.reason || err.message, 'amber')
    }
  }
  const submit = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      // Connect to Registry contract
      const registry = new ethers.Contract(
        ADDRESSES.registry,
        REGISTRY_ABI,
        signer
      )

      // Connect to tokenIn ERC20 contract
      const tokenInContract = new ethers.Contract(
        tokenIn,
        ERC20_ABI,
        signer
      )

      const parsedAmountIn     = ethers.parseEther(amountIn)
      const parsedMinAmountOut = ethers.parseEther(minAmountOut)

      // Step 1: Approve Settlement to spend user's tokenIn
      // User must approve before Registry can move their tokens
      console.log("Approving tokenIn...")
      const approveTx = await tokenInContract.approve(
        ADDRESSES.settlement,
        parsedAmountIn
      )
      await approveTx.wait()
      console.log("Approved!")

      // Step 2: Submit the intent
      // User only specifies WHAT they want — not HOW
      console.log("Submitting intent...")
      const tx = await registry.submitIntent(
        tokenIn,
        tokenOut,
        parsedAmountIn,
        parsedMinAmountOut,
        parseInt(expirySeconds)
      )
      const receipt = await tx.wait()

      // Get intent ID by reading intentCount from contract
      // This is simpler and more reliable than parsing logs
      const intentId = await registry.intentCount()
      const idStr = intentId.toString()
     setSuccess(`Intent #${idStr} submitted successfully!`)
      setAmountIn('')
      setMinAmountOut('')
      if (onIntentSubmitted) onIntentSubmitted()
    } catch (err) {
      const msg    = err.reason || err.message || ''
      const data   = err?.data || err?.error?.data || ''
      const errStr = (msg + JSON.stringify(err)).toLowerCase()

      // ExpiryTooShort — 0x90c0614e
      if (
        data?.toString().includes('90c0614e') ||
        errStr.includes('90c0614e') ||
        errStr.includes('expirytoo') ||
        errStr.includes('expiry')
      ) {
        setError('⚠ Deadline too short — minimum is 60 seconds. Please increase your deadline.')
      } else if (
        errStr.includes('zeroaddress') ||
        data?.toString().includes('ZeroAddress')
      ) {
        setError('⚠ Invalid token address — please check the token addresses.')
      } else if (errStr.includes('insufficient allowance')) {
        setError('⚠ Token approval failed — please try again.')
      } else if (errStr.includes('user rejected') || errStr.includes('action_rejected')) {
        setError('Transaction cancelled.')
      } else if (errStr.includes('insufficient funds')) {
        setError('⚠ Not enough ETH for gas — please add ETH to your wallet.')
      } else {
        setError(`⚠ Transaction failed — ${msg.slice(0, 100)}`)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title">Submit Intent</div>
        <span className="badge b-teal">ERC-7521</span>
      </div>

      {error   && <div className="msg-error">{error}</div>}
      {success && <div className="msg-success">{success}</div>}

      <button className="faucet-btn" onClick={getTestTokenA}>
        ✦ Get 1000 TKA (test faucet)
      </button>

      <div className="field">
        <label>From Token (TKA) <span style={{color:'var(--emerald)',fontSize:'10px'}}>locked</span></label>
        <input
          value={`TKA — ${tokenIn.slice(0,10)}...`}
          readOnly
          style={{
            color:'var(--text3)',
            cursor:'not-allowed',
            background:'var(--surface2)'
          }}
        />
      </div>

      <div className="field">
        <label>To Token (TKB) <span style={{color:'var(--emerald)',fontSize:'10px'}}>locked</span></label>
        <input
          value={`TKB — ${tokenOut.slice(0,10)}...`}
          readOnly
          style={{
            color:'var(--text3)',
            cursor:'not-allowed',
            background:'var(--surface2)'
          }}
        />
      </div>

      <div className="row2">
        <div className="field">
          <label>You Send</label>
          <input
            type="number"
            value={amountIn}
            onChange={e => handleAmountInChange(e.target.value)}
            placeholder="0.0"
          />
        </div>
        <div className="field">
          <label>
            Min. Receive{' '}
            {marketRate
              ? <span style={{color:'var(--sky)',fontWeight:400,fontSize:'10px'}}>
                  suggested: {(parseFloat(amountIn||0) * marketRate * 0.99).toFixed(2)}
                </span>
              : <span style={{color:'var(--text3)',fontWeight:400,fontSize:'10px'}}>
                  no rate yet — enter manually
                </span>
            }
          </label>          <input
            type="number"
            value={minAmountOut}
            onChange={e => setMinAmountOut(e.target.value)}
            placeholder="0.0"
          />
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label>Deadline (seconds)</label>
          <input
            type="number"
            value={expirySeconds}
            onChange={e => setExpirySeconds(e.target.value)}
            placeholder="300"
          />
        </div>
        <div className="field">
          <label>Your intent</label>
          <input
            readOnly
            value={amountIn && minAmountOut ? `${amountIn} TKA → ${minAmountOut} TKB min` : '—'}
            style={{color:'var(--sky)',fontWeight:500}}
          />
        </div>
      </div>

      <button
        className="submit-btn"
        onClick={submit}
        disabled={loading || !amountIn || !minAmountOut}
      >
        {loading ? 'Signing...' : '✦ Sign & Submit Intent'}
      </button>
    </div>
  )
}

export default SubmitIntent