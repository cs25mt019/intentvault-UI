import { useState, useEffect } from 'react'

function NetworkWarning({ provider }) {
  const [wrongNetwork, setWrongNetwork] = useState(false)

  useEffect(() => {
    const check = async () => {
      const network = await provider.getNetwork()
      setWrongNetwork(Number(network.chainId) !== 31337)
    }
    check()
  }, [provider])

  if (!wrongNetwork) return null

  return (
    <div style={{
      background: 'rgba(245,158,11,.08)',
      border: '1px solid rgba(245,158,11,.3)',
      borderRadius: '10px',
      padding: '12px 16px',
      marginBottom: '16px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      fontSize: '13px',
      color: '#D97706'
    }}>
      <span style={{fontSize:'16px'}}>⚠️</span>
      <span>
        Wrong network detected. Please switch MetaMask to
        <strong> HardHat Local (Chain ID 1337)</strong>
      </span>
    </div>
  )
}

export default NetworkWarning