import { useState } from 'react'
import { ethers } from 'ethers'

/**
 * ConnectWallet Component
 * Handles MetaMask connection and displays connected address
 */
function ConnectWallet({ account, setAccount, setProvider, setSigner }) {

  const [connecting, setConnecting] = useState(false)
  const [error, setError]           = useState(null)

  const connect = async () => {
    setConnecting(true)
    setError(null)

    try {
      // Check MetaMask is installed
      if (!window.ethereum) {
        setError("MetaMask not found. Please install it first.")
        return
      }

      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' })

      // Create ethers provider from MetaMask
      const _provider = new ethers.BrowserProvider(window.ethereum)
      const _signer   = await _provider.getSigner()
      const _account  = await _signer.getAddress()

      setProvider(_provider)
      setSigner(_signer)
      setAccount(_account)

    } catch (err) {
      setError(err.message)
    } finally {
      setConnecting(false)
    }
  }

  const disconnect = () => {
    setAccount(null)
    setProvider(null)
    setSigner(null)
  }

  // Format address: 0x1234...5678
  const shortAddress = (addr) =>
    addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : ''

  if (account) {
    return (
      <div className="wallet-connected">
        <span className="dot green"></span>
        <span>{shortAddress(account)}</span>
        <button onClick={disconnect} className="btn-small">
          Disconnect
        </button>
      </div>
    )
  }

  return (
    <div className="wallet-connect">
      {error && <p className="error">{error}</p>}
      <button
        onClick={connect}
        disabled={connecting}
        className="btn-primary"
      >
        {connecting ? "Connecting..." : "Connect MetaMask"}
      </button>
    </div>
  )
}

export default ConnectWallet