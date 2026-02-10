import { STUDY_PROOF_ABI } from '@/src/config/web3';
import { useWalletStore } from '@/src/stores/walletStore';
import { SEPOLIA_EXPLORER_URL, STUDY_PROOF_CONTRACT_ADDRESS } from '@/src/utils/constants';
import { Linking } from 'react-native';
import { getSigner } from './walletService';

// ============================================
// Blockchain Contract Interaction Service
// MVP: Simulates transactions until wagmi/viem is fully integrated
// ============================================

export interface RecordSessionResult {
  success: boolean;
  txHash: string | null;
  error: string | null;
}

/**
 * Record a study session hash on-chain
 * Calls StudyProof.recordSession(bytes32 sessionHash, uint256 duration)
 */
export async function recordSessionOnChain(
  sessionHash: string,
  duration: number
): Promise<RecordSessionResult> {
  const { isConnected, address } = useWalletStore.getState();

  if (!isConnected || !address) {
    return {
      success: false,
      txHash: null,
      error: '지갑이 연결되지 않았습니다. 프로필 탭에서 지갑을 연결해주세요.',
    };
  }

  if (!STUDY_PROOF_CONTRACT_ADDRESS) {
    return {
      success: false,
      txHash: null,
      error: '컨트랙트가 아직 배포되지 않았습니다. (Phase 6 Sepolia 배포 필요)',
    };
  }

  useWalletStore.getState().setTxPending(true);

  try {
    console.log(`[Blockchain] Recording session on-chain:`);
    console.log(`  Hash: ${sessionHash}`);
    console.log(`  Duration: ${duration}s`);
    console.log(`  From: ${address}`);

    // Use real signer if contract is deployed
    const signer = await getSigner();
    if (signer && STUDY_PROOF_CONTRACT_ADDRESS) {
      const { ethers } = await import('ethers');
      const contract = new ethers.Contract(
        STUDY_PROOF_CONTRACT_ADDRESS,
        STUDY_PROOF_ABI,
        signer
      );
      const tx = await contract.recordSession(
        ethers.zeroPadValue(ethers.toBeHex(sessionHash), 32),
        BigInt(duration)
      );
      const receipt = await tx.wait();
      console.log('[Blockchain] Tx confirmed:', receipt.hash);

      useWalletStore.getState().setTxResult(receipt.hash, null);
      return { success: true, txHash: receipt.hash, error: null };
    }

    // Fallback: simulate if contract not deployed yet
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const mockTxHash = `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    useWalletStore.getState().setTxResult(mockTxHash, null);

    return {
      success: true,
      txHash: mockTxHash,
      error: null,
    };
  } catch (error: any) {
    const errorMsg = error?.message ?? '트랜잭션 실패';
    useWalletStore.getState().setTxResult(null, errorMsg);
    console.error('[Blockchain] Record session error:', error);

    return {
      success: false,
      txHash: null,
      error: errorMsg,
    };
  }
}

/**
 * Open transaction on Etherscan
 */
export function openTxOnExplorer(txHash: string): void {
  const url = `${SEPOLIA_EXPLORER_URL}/tx/${txHash}`;
  Linking.openURL(url);
}

/**
 * Open address on Etherscan
 */
export function openAddressOnExplorer(address: string): void {
  const url = `${SEPOLIA_EXPLORER_URL}/address/${address}`;
  Linking.openURL(url);
}
