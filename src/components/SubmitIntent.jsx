import { useState } from 'react'
import { ethers } from 'ethers'
import { ADDRESSES, REGISTRY_ABI, ERC20_ABI } from '../contracts.js'

/**
 * SubmitIntent Component
 * User declares what they want — not how to get it
 * This is the core UX improvement over traditional DEXs
 */
function SubmitIntent({ signer, account }) {

  const [tokenIn,       setTokenIn]       = useState(ADDRESSES.tokenIn)
  const [tokenOut,      setTokenOut]      = useState(ADDRESSES.tokenOut)
  const [amountIn,      setAmountIn]      = useState('')
  const [minAmountOut,  setMinAmountOut]  = useState('')
  const [expirySeconds, setExpirySeconds] = useState('300')
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState(null)
  const [success,       setSuccess]       = useState(null)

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

      // Get intent ID from event
      const event = receipt.logs.find(
        log => log.fragment?.name === 'IntentSubmitted'
      )
      const intentId = event?.args?.[0]?.toString() || '?'

      setSuccess(`Intent #${intentId} submitted successfully!`)
      setAmountIn('')
      setMinAmountOut('')

    } catch (err) {
      setError(err.reason || err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <h2>Submit Intent</h2>
      <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
        Tell the network what you want. Solvers will compete to get you the best execution.
      </p>

      {error   && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="form-group">
        <label>Token In (giving)</label>
        <input
          value={tokenIn}
          onChange={e => setTokenIn(e.target.value)}
          placeholder="0x... token address"
        />
      </div>

      <div className="form-group">
        <label>Amount In</label>
        <input
          type="number"
          value={amountIn}
          onChange={e => setAmountIn(e.target.value)}
          placeholder="e.g. 100"
        />
      </div>

      <div className="form-group">
        <label>Token Out (wanting)</label>
        <input
          value={tokenOut}
          onChange={e => setTokenOut(e.target.value)}
          placeholder="0x... token address"
        />
      </div>

      <div className="form-group">
        <label>Minimum Amount Out</label>
        <input
          type="number"
          value={minAmountOut}
          onChange={e => setMinAmountOut(e.target.value)}
          placeholder="e.g. 95 (minimum you will accept)"
        />
      </div>

      <div className="form-group">
        <label>Expiry (seconds)</label>
        <input
          type="number"
          value={expirySeconds}
          onChange={e => setExpirySeconds(e.target.value)}
          placeholder="300 = 5 minutes"
        />
      </div>

      <div style={{ 
        background: '#0f172a', 
        borderRadius: '8px', 
        padding: '12px', 
        marginBottom: '16px',
        fontSize: '13px',
        color: '#64748b'
      }}>
        💡 You are declaring: <span style={{ color: '#e2e8f0' }}>
          "Give me at least {minAmountOut || '?'} tokens 
          in exchange for {amountIn || '?'} tokens 
          within {expirySeconds}s"
        </span>
        <br />
        <span style={{ color: '#6366f1' }}>
          Solvers will compete to fulfill this for you.
        </span>
      </div>

      <button
        className="btn-primary"
        onClick={submit}
        disabled={loading || !amountIn || !minAmountOut}
      >
        {loading ? "Submitting..." : "Submit Intent"}
      </button>
    </div>
  )
}

export default SubmitIntent