// Contract addresses from your deployment
// Replace these with your actual deployed addresses
export const ADDRESSES = {
  registry:   "0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6",
  settlement: "0x8A791620dd6260079BF849Dc5567aDC3F2FdC318",
  tokenIn:    "0x0165878A594ca255338adfa4d48449f69242Eb8F",
  tokenOut:   "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853",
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
  "function mint(address to, uint256 amount)", 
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
