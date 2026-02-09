import { SEPOLIA_CHAIN_ID, SEPOLIA_RPC_URL, STUDY_PROOF_CONTRACT_ADDRESS, STUDY_BADGE_SBT_CONTRACT_ADDRESS } from '@/src/utils/constants';

// ============================================
// Web3 / Blockchain Configuration
// Sepolia testnet only for MVP
// ============================================

export const sepoliaChain = {
  id: SEPOLIA_CHAIN_ID,
  name: 'Sepolia',
  nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: [SEPOLIA_RPC_URL] },
  },
  blockExplorers: {
    default: { name: 'Etherscan', url: 'https://sepolia.etherscan.io' },
  },
  testnet: true,
};

// StudyProof contract ABI (minimal - only functions we call)
export const STUDY_PROOF_ABI = [
  {
    type: 'function',
    name: 'recordSession',
    inputs: [
      { name: '_sessionHash', type: 'bytes32' },
      { name: '_duration', type: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'getSessionCount',
    inputs: [{ name: '_user', type: 'address' }],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'totalStudyTime',
    inputs: [{ name: '', type: 'address' }],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'event',
    name: 'StudySessionRecorded',
    inputs: [
      { name: 'user', type: 'address', indexed: true },
      { name: 'sessionHash', type: 'bytes32', indexed: false },
      { name: 'duration', type: 'uint256', indexed: false },
      { name: 'timestamp', type: 'uint256', indexed: false },
    ],
  },
] as const;

// StudyBadgeSBT contract ABI (minimal)
export const STUDY_BADGE_SBT_ABI = [
  {
    type: 'function',
    name: 'mintBadge',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'badgeType', type: 'uint8' },
      { name: 'totalHours', type: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'hasBadge',
    inputs: [
      { name: '', type: 'address' },
      { name: '', type: 'uint8' },
    ],
    outputs: [{ type: 'bool' }],
    stateMutability: 'view',
  },
  {
    type: 'event',
    name: 'BadgeMinted',
    inputs: [
      { name: 'to', type: 'address', indexed: true },
      { name: 'badgeType', type: 'uint8', indexed: false },
      { name: 'tokenId', type: 'uint256', indexed: false },
    ],
  },
] as const;

export const contractAddresses = {
  studyProof: STUDY_PROOF_CONTRACT_ADDRESS,
  studyBadgeSBT: STUDY_BADGE_SBT_CONTRACT_ADDRESS,
};
