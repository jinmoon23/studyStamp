import * as Crypto from 'expo-crypto';
import type { StudySession } from '@/src/types';

// ============================================
// Session Hash Generation
// Creates a deterministic hash of session data
// for on-chain recording
// ============================================

/**
 * Generate a keccak256-style hash for a study session
 * Hash = SHA-256(userId + locationId + startTime + endTime + duration)
 *
 * Note: Using SHA-256 via expo-crypto since keccak256 requires
 * viem/ethers. The on-chain contract will store this as bytes32.
 */
export async function generateSessionHash(session: StudySession): Promise<string> {
  const payload = [
    session.userId,
    session.locationId,
    session.startTime.toString(),
    (session.endTime ?? Date.now()).toString(),
    session.duration.toString(),
  ].join('|');

  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    payload
  );

  return `0x${hash}`;
}

/**
 * Generate a shorter display hash for UI
 */
export function truncateHash(hash: string, chars: number = 8): string {
  if (!hash) return '';
  if (hash.startsWith('0x')) {
    return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
  }
  return `${hash.slice(0, chars)}...${hash.slice(-chars)}`;
}
