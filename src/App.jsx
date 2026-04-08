import { useState } from 'react'
import ConnectWallet from './components/ConnectWallet'
import SubmitIntent from './components/SubmitIntent'
import OpenIntents from './components/OpenIntents'
import MyIntents from './components/MyIntents'
import SolverDashboard from './components/SolverDashboard'

function App() {
  const [account, setAccount]     = useState(null)
  const [provider, setProvider]   = useState(null)
  const [signer, setSigner]       = useState(null)
  const [activeTab, setActiveTab] = useState('submit')

  return (
    <div className="app">
      <header>
        <h1>⚡ IntentVault</h1>
        <p>Declare what you want. Solvers compete to deliver it.</p>
        <ConnectWallet
          account={account}
          setAccount={setAccount}
          setProvider={setProvider}
          setSigner={setSigner}
        />
      </header>

      {account && (
        <>
          <nav>
            <button
              className={activeTab === 'submit' ? 'active' : ''}
              onClick={() => setActiveTab('submit')}
            >Submit Intent</button>
            <button
              className={activeTab === 'intents' ? 'active' : ''}
              onClick={() => setActiveTab('intents')}
            >Open Intents</button>
            <button
              className={activeTab === 'mine' ? 'active' : ''}
              onClick={() => setActiveTab('mine')}
            >My Intents</button>
            <button
              className={activeTab === 'solver' ? 'active' : ''}
              onClick={() => setActiveTab('solver')}
            >Solver Dashboard</button>
          </nav>

          <main>
            {activeTab === 'submit' &&
              <SubmitIntent signer={signer} account={account} />}
            {activeTab === 'intents' &&
              <OpenIntents signer={signer} account={account} />}
            {activeTab === 'mine' &&
              <MyIntents signer={signer} account={account} />}
            {activeTab === 'solver' &&
              <SolverDashboard signer={signer} account={account} />}
          </main>
        </>
      )}

      {!account && (
        <div className="hero">
          <h2>Connect your wallet to get started</h2>
          <p>Submit intents, compete as a solver, or track your history</p>
        </div>
      )}
    </div>
  )
}

export default App