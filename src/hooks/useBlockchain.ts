import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useWalletStore } from '@/src/stores/walletStore';
import { useSessionStore } from '@/src/stores/sessionStore';
import { useAuthStore } from '@/src/stores/authStore';
import { recordSessionOnChain, openTxOnExplorer } from '@/src/services/blockchain/contracts';
import { mintSBTBadge, getEligibleBadges } from '@/src/services/blockchain/sbt';
import type { BadgeType, StudySession } from '@/src/types';
import { BADGE_LABELS } from '@/src/types';

/**
 * Blockchain interaction hook
 * Handles on-chain session recording and SBT minting
 */
export function useBlockchain() {
  const { isConnected, address, isPendingTx, lastTxHash } = useWalletStore();
  const { updateSessionInHistory } = useSessionStore();
  const { user } = useAuthStore();
  const [isRecording, setIsRecording] = useState(false);
  const [isMinting, setIsMinting] = useState(false);

  /**
   * Record a validated session hash on-chain
   */
  const recordSession = useCallback(
    async (sessionId: string, sessionHash: string, duration: number) => {
      if (!isConnected) {
        Alert.alert(
          '지갑 연결 필요',
          '블록체인에 기록하려면 먼저 지갑을 연결해야 합니다.',
          [{ text: '확인' }]
        );
        return null;
      }

      setIsRecording(true);
      try {
        const result = await recordSessionOnChain(sessionHash, duration);

        if (result.success && result.txHash) {
          // Update session in history with on-chain record
          updateSessionInHistory(sessionId, {
            onChain: {
              txHash: result.txHash,
              sessionHash,
              recordedAt: Date.now(),
              blockNumber: 0, // Will be updated when tx is confirmed
            },
            status: 'recorded',
          });

          Alert.alert(
            '블록체인 기록 완료',
            `세션이 Sepolia 테스트넷에 기록되었습니다.\n\nTx: ${result.txHash.slice(0, 18)}...`,
            [
              { text: '확인' },
              {
                text: 'Etherscan에서 보기',
                onPress: () => openTxOnExplorer(result.txHash!),
              },
            ]
          );

          return result;
        } else {
          Alert.alert('기록 실패', result.error ?? '알 수 없는 오류');
          return null;
        }
      } catch (error) {
        console.error('[useBlockchain] recordSession error:', error);
        Alert.alert('오류', '블록체인 기록 중 오류가 발생했습니다.');
        return null;
      } finally {
        setIsRecording(false);
      }
    },
    [isConnected, updateSessionInHistory]
  );

  /**
   * Mint an SBT badge for a milestone
   */
  const mintBadge = useCallback(
    async (badgeType: BadgeType) => {
      if (!isConnected) {
        Alert.alert('지갑 연결 필요', '배지를 민팅하려면 지갑을 연결해야 합니다.');
        return null;
      }

      const totalHours = Math.floor((user?.totalStudySeconds ?? 0) / 3600);

      setIsMinting(true);
      try {
        const result = await mintSBTBadge(badgeType, totalHours);

        if (result.success && result.txHash) {
          Alert.alert(
            '배지 민팅 완료! 🎉',
            `${BADGE_LABELS[badgeType]} 배지가 발행되었습니다.\n\n이 Soulbound Token은 전송할 수 없는 영구적인 학습 증명입니다.`,
            [
              { text: '확인' },
              {
                text: 'Etherscan에서 보기',
                onPress: () => openTxOnExplorer(result.txHash!),
              },
            ]
          );
          return result;
        } else {
          Alert.alert('민팅 실패', result.error ?? '알 수 없는 오류');
          return null;
        }
      } catch (error) {
        console.error('[useBlockchain] mintBadge error:', error);
        Alert.alert('오류', 'SBT 민팅 중 오류가 발생했습니다.');
        return null;
      } finally {
        setIsMinting(false);
      }
    },
    [isConnected, user]
  );

  /**
   * Get badges eligible for minting
   */
  const eligibleBadges = getEligibleBadges(user?.totalStudySeconds ?? 0);

  return {
    isConnected,
    address,
    isPendingTx,
    lastTxHash,
    isRecording,
    isMinting,
    eligibleBadges,
    recordSession,
    mintBadge,
    openTxOnExplorer,
  };
}
