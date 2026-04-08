// Contract addresses from your deployment
// Replace these with your actual deployed addresses
export const ADDRESSES = {
  registry:   "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9",
  settlement: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
  tokenIn:    "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  tokenOut:   "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
}

// IntentRegistry ABI — only functions we need in the UI
export const REGISTRY_ABI = [
  "function submitIntent(address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint256 expirySeconds) returns (uint256)",
  "function registerSolver() payable",
  "function cancelIntent(uint256 intentId)",
  "function expireIntent(uint256 intentId)",
  "function getIntent(uint256 id) view returns (tuple(uint256 id, address user, address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint256 expiry, uint8 status, address solver, uint256 createdAt))",
  "function getUserIntents(address user) view returns (uint256[])",
  "function getSolverProfile(address solver) view returns (tuple(uint256 fulfilled, uint256 failed, uint256 stake, bool registered))",
  "function isIntentOpen(uint256 id) view returns (bool)",
  "function intentCount() view returns (uint256)",
  "event IntentSubmitted(uint256 indexed intentId, address indexed user, address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint256 expiry)",
  "event IntentFulfilled(uint256 indexed intentId, address indexed solver, uint256 amountOut, uint256 timestamp)",
]

// Settlement ABI — only functions we need
export const SETTLEMENT_ABI = [
  "function claimAuction(uint256 intentId)",
  "function settleIntent(uint256 intentId, uint256 amountOut)",
  "function triggerExpiry(uint256 intentId)",
  "function getCurrentFeeBps(uint256 intentId) view returns (uint256)",
  "function auctionWinner(uint256) view returns (address)",
]

// ERC20 ABI — only approve and balanceOf
export const ERC20_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function symbol() view returns (string)",
]

// Intent status labels
export const STATUS = {
  0: "Open",
  1: "Fulfilled",
  2: "Expired",
  3: "Cancelled"
}

// Intent status colors
export const STATUS_COLOR = {
  0: "#22c55e",  // green
  1: "#3b82f6",  // blue
  2: "#ef4444",  // red
  3: "#f59e0b",  // amber
}