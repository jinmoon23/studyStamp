import { useWalletStore } from '@/src/stores/walletStore';
import { SEPOLIA_EXPLORER_URL, STUDY_BADGE_SBT_CONTRACT_ADDRESS } from '@/src/utils/constants';
import { STUDY_BADGE_SBT_ABI } from '@/src/config/web3';
import type { BadgeType } from '@/src/types';
import { BADGE_THRESHOLDS, BADGE_LABELS } from '@/src/types';

// ============================================
// SBT (Soulbound Token) Minting Service
// ============================================

const BADGE_TYPE_ENUM: Record<BadgeType, number> = {
  HOURS_100: 0,
  HOURS_500: 1,
  HOURS_1000: 2,
};

export interface MintBadgeResult {
  success: boolean;
  txHash: string | null;
  tokenId: number | null;
  error: string | null;
}

/**
 * Check which badges can be minted based on total study time
 */
export function getEligibleBadges(totalStudySeconds: number): BadgeType[] {
  const eligible: BadgeType[] = [];
  for (const [type, threshold] of Object.entries(BADGE_THRESHOLDS) as [BadgeType, number][]) {
    if (totalStudySeconds >= threshold) {
      eligible.push(type);
    }
  }
  return eligible;
}

/**
 * Mint a Soulbound Badge for a milestone
 */
export async function mintSBTBadge(
  badgeType: BadgeType,
  totalHours: number
): Promise<MintBadgeResult> {
  const { isConnected, address } = useWalletStore.getState();

  if (!isConnected || !address) {
    return {
      success: false,
      txHash: null,
      tokenId: null,
      error: '지갑이 연결되지 않았습니다.',
    };
  }

  if (!STUDY_BADGE_SBT_CONTRACT_ADDRESS) {
    return {
      success: false,
      txHash: null,
      tokenId: null,
      error: 'SBT 컨트랙트가 아직 배포되지 않았습니다.',
    };
  }

  useWalletStore.getState().setTxPending(true);

  try {
    const enumValue = BADGE_TYPE_ENUM[badgeType];

    // TODO: Replace with actual wagmi writeContract call
    // const { hash } = await writeContract({
    //   address: STUDY_BADGE_SBT_CONTRACT_ADDRESS,
    //   abi: STUDY_BADGE_SBT_ABI,
    //   functionName: 'mintBadge',
    //   args: [address as `0x${string}`, enumValue, BigInt(totalHours)],
    // });

    console.log(`[SBT] Minting badge: ${BADGE_LABELS[badgeType]}`);
    console.log(`  Type: ${enumValue}`);
    console.log(`  Total hours: ${totalHours}`);
    console.log(`  To: ${address}`);

    // Simulate tx
    await new Promise((resolve) => setTimeout(resolve, 2500));

    const mockTxHash = `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    const mockTokenId = Math.floor(Math.random() * 1000);

    useWalletStore.getState().setTxResult(mockTxHash, null);

    return {
      success: true,
      txHash: mockTxHash,
      tokenId: mockTokenId,
      error: null,
    };
  } catch (error: any) {
    const errorMsg = error?.message ?? 'SBT 민팅 실패';
    useWalletStore.getState().setTxResult(null, errorMsg);
    console.error('[SBT] Mint error:', error);

    return {
      success: false,
      txHash: null,
      tokenId: null,
      error: errorMsg,
    };
  }
}
