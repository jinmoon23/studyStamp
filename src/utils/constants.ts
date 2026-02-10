// App metadata
export const APP_NAME = 'StudyProof';
export const APP_VERSION = '1.0.0';

// Blockchain
export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
export const SEPOLIA_EXPLORER_URL = 'https://sepolia.etherscan.io';

// Contract addresses (to be filled after deployment)
export const STUDY_PROOF_CONTRACT_ADDRESS = '' as `0x${string}`;
export const STUDY_BADGE_SBT_CONTRACT_ADDRESS = '' as `0x${string}`;

// Firebase collections
export const COLLECTIONS = {
  USERS: 'users',
  SESSIONS: 'sessions',
  STUDY_SPOTS: 'studySpots',
  BADGES: 'badges',
} as const;

// AsyncStorage keys
export const STORAGE_KEYS = {
  AUTH_STATE: 'auth-state',
  SESSION_STATE: 'session-state',
  ONBOARDING_COMPLETE: 'onboarding-complete',
  WALLET_CONNECTED: 'wallet-connected',
} as const;

// Location task name
export const BACKGROUND_LOCATION_TASK = 'background-location-task';
export const GEOFENCE_TASK = 'geofence-task';

// Faucet URLs
export const SEPOLIA_FAUCETS = [
  { name: 'Google Cloud Faucet', url: 'https://cloud.google.com/application/web3/faucet/ethereum/sepolia' },
  { name: 'Alchemy Faucet', url: 'https://sepoliafaucet.com' },
  { name: 'Infura Faucet', url: 'https://www.infura.io/faucet/sepolia' },
];
