import { useAuthStore } from '@/src/stores/authStore';
import { useWalletStore } from '@/src/stores/walletStore';
import { SEPOLIA_CHAIN_ID, SEPOLIA_RPC_URL } from '@/src/utils/constants';
import * as SecureStore from 'expo-secure-store';

// ============================================
// Embedded Wallet Service
// Auto-generates EOA wallet on Google login
// Private key stored in expo-secure-store
// ethers is lazy-loaded to ensure crypto polyfill is ready
// ============================================

const SECURE_KEY_PREFIX = 'studyproof_pk_';

/**
 * Lazy-load ethers (must be called AFTER crypto polyfill is initialized)
 */
async function getEthers() {
  return await import('ethers');
}

/**
 * Get SecureStore key for a user's private key
 */
function getSecureKey(uid: string): string {
  return `${SECURE_KEY_PREFIX}${uid}`;
}

/**
 * Get Sepolia JSON-RPC provider
 */
export async function getProvider() {
  const { ethers } = await getEthers();
  return new ethers.JsonRpcProvider(SEPOLIA_RPC_URL, {
    name: 'sepolia',
    chainId: SEPOLIA_CHAIN_ID,
  });
}

/**
 * Get the signer (wallet) for the current user
 * Returns null if no wallet exists
 */
export async function getSigner() {
  const { ethers } = await getEthers();
  const uid = useAuthStore.getState().user?.uid;
  if (!uid) return null;

  const privateKey = await SecureStore.getItemAsync(getSecureKey(uid));
  if (!privateKey) return null;

  const provider = await getProvider();
  return new ethers.Wallet(privateKey, provider);
}

/**
 * Initialize wallet for user (create if not exists, restore if exists)
 * Called automatically after Google login
 */
export async function initializeWallet(uid: string): Promise<string> {
  const { ethers } = await getEthers();
  const secureKey = getSecureKey(uid);

  // Check if wallet already exists for this user
  let privateKey = await SecureStore.getItemAsync(secureKey);

  if (privateKey) {
    // Restore existing wallet
    const wallet = new ethers.Wallet(privateKey);
    console.log('[Wallet] Restored existing wallet:', wallet.address);

    useWalletStore.getState().setConnected(wallet.address, SEPOLIA_CHAIN_ID);
    useAuthStore.getState().updateUser({ walletAddress: wallet.address });

    return wallet.address;
  }

  // Generate new wallet
  const wallet = ethers.Wallet.createRandom();
  privateKey = wallet.privateKey;

  // Store private key securely
  await SecureStore.setItemAsync(secureKey, privateKey, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

  console.log('[Wallet] Generated new wallet:', wallet.address);

  useWalletStore.getState().setConnected(wallet.address, SEPOLIA_CHAIN_ID);
  useAuthStore.getState().updateUser({ walletAddress: wallet.address });

  return wallet.address;
}

/**
 * Disconnect wallet (does NOT delete private key)
 */
export function disconnectWallet(): void {
  useWalletStore.getState().setDisconnected();
  useAuthStore.getState().updateUser({ walletAddress: null });
}

/**
 * Delete wallet permanently (irreversible)
 */
export async function deleteWallet(uid: string): Promise<void> {
  await SecureStore.deleteItemAsync(getSecureKey(uid));
  disconnectWallet();
  console.log('[Wallet] Wallet deleted for user:', uid);
}

/**
 * Export private key (for user backup)
 * Only call when user explicitly requests it
 */
export async function exportPrivateKey(uid: string): Promise<string | null> {
  return SecureStore.getItemAsync(getSecureKey(uid));
}

/**
 * Get wallet balance on Sepolia
 */
export async function getWalletBalance(): Promise<string> {
  const signer = await getSigner();
  if (!signer) return '0';

  try {
    const { ethers } = await getEthers();
    const balance = await signer.provider!.getBalance(signer.address);
    return ethers.formatEther(balance);
  } catch (err) {
    console.error('[Wallet] Balance fetch error:', err);
    return '0';
  }
}

/**
 * Get wallet address without connecting provider
 */
export async function getWalletAddress(uid: string): Promise<string | null> {
  const { ethers } = await getEthers();
  const privateKey = await SecureStore.getItemAsync(getSecureKey(uid));
  if (!privateKey) return null;

  const wallet = new ethers.Wallet(privateKey);
  return wallet.address;
}
