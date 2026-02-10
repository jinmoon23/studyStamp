import { useCrewStore } from '@/src/stores/crewStore';
import { castVote, tallyVotes, checkWinCondition, resumeAfterVoting } from '@/src/services/crew/impostorEngine';
import { updateRoomStatus } from '@/src/services/crew/roomService';
import type { CrewMember } from '@/src/types/crew';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Chip,
  Icon,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';

export default function VotingScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const { members, game, meta, myUid } = useCrewStore();

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const memberList = useMemo(
    () => Object.values(members).filter((m) => m.state !== 'disconnected'),
    [members]
  );

  const totalVoters = memberList.length;
  const currentVoteCount = game?.votes ? Object.keys(game.votes).length : 0;
  const allVotesIn = currentVoteCount >= totalVoters;

  // Check if I already voted
  useEffect(() => {
    if (game?.votes && myUid && game.votes[myUid]) {
      setHasVoted(true);
    }
  }, [game?.votes, myUid]);

  // Auto-tally when all votes are in (host only)
  useEffect(() => {
    if (allVotesIn && !game?.voteResult && meta?.hostUid === myUid && roomId) {
      tallyVotes(roomId).then((result) => {
        if (result) {
          setShowResult(true);
        }
      });
    }
  }, [allVotesIn, game?.voteResult, meta?.hostUid, myUid, roomId]);

  // Show result when it comes in from RTDB
  useEffect(() => {
    if (game?.voteResult) {
      setShowResult(true);
    }
  }, [game?.voteResult]);

  const handleVote = useCallback(async () => {
    if (!roomId || !myUid || !selectedUid) return;
    await castVote(roomId, myUid, selectedUid);
    setHasVoted(true);
  }, [roomId, myUid, selectedUid]);

  const handleSkip = useCallback(async () => {
    if (!roomId || !myUid) return;
    await castVote(roomId, myUid, 'skip');
    setHasVoted(true);
  }, [roomId, myUid]);

  const handleContinue = useCallback(async () => {
    if (!roomId || meta?.hostUid !== myUid) {
      router.back();
      return;
    }

    const winResult = await checkWinCondition(roomId);
    if (winResult === 'continue') {
      await resumeAfterVoting(roomId);
    } else {
      await updateRoomStatus(roomId, 'ended');
    }
    router.back();
  }, [roomId, meta?.hostUid, myUid, router]);

  const callerName = game?.meetingCalledBy
    ? members[game.meetingCalledBy]?.displayName ?? '???'
    : '???';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <Surface style={[styles.header, { backgroundColor: theme.colors.errorContainer }]} elevation={1}>
        <Icon source="alert-decagram" size={28} color={theme.colors.error} />
        <Text variant="titleLarge" style={{ fontWeight: '700', color: theme.colors.onErrorContainer, marginLeft: 8 }}>
          긴급 회의
        </Text>
      </Surface>

      {!showResult ? (
        <>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: 12 }}>
            {callerName}님이 회의를 소집했습니다.{'\n'}임포스터라고 의심되는 사람을 투표하세요.
          </Text>

          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: 12 }}>
            투표 현황: {currentVoteCount}/{totalVoters}
          </Text>

          {/* Member vote list */}
          <View style={styles.voteList}>
            {memberList.map((member) => {
              const isMe = member.uid === myUid;
              const isSelected = selectedUid === member.uid;

              return (
                <Card
                  key={member.uid}
                  style={[
                    styles.voteCard,
                    isSelected && { borderColor: theme.colors.error, borderWidth: 2 },
                  ]}
                  onPress={() => {
                    if (!hasVoted && !isMe) setSelectedUid(member.uid);
                  }}
                  disabled={hasVoted || isMe}
                >
                  <Card.Content style={styles.voteCardContent}>
                    <View style={styles.avatarRow}>
                      {member.photoURL ? (
                        <Avatar.Image size={36} source={{ uri: member.photoURL }} />
                      ) : (
                        <Avatar.Text size={36} label={member.displayName.charAt(0).toUpperCase()} />
                      )}
                      <View style={{ marginLeft: 12, flex: 1 }}>
                        <Text variant="bodyLarge" style={{ fontWeight: '600' }}>
                          {member.displayName}
                          {isMe && ' (나)'}
                        </Text>
                      </View>
                      {isSelected && (
                        <Icon source="check-circle" size={24} color={theme.colors.error} />
                      )}
                      {hasVoted && game?.votes?.[myUid!] === member.uid && (
                        <Chip compact icon="vote">내 투표</Chip>
                      )}
                    </View>
                  </Card.Content>
                </Card>
              );
            })}
          </View>

          {/* Vote actions */}
          {!hasVoted && (
            <View style={styles.voteActions}>
              <Button
                mode="outlined"
                onPress={handleSkip}
                style={{ flex: 1, marginRight: 8 }}
                contentStyle={{ height: 48 }}
              >
                건너뛰기
              </Button>
              <Button
                mode="contained"
                onPress={handleVote}
                disabled={!selectedUid}
                style={{ flex: 1, backgroundColor: theme.colors.error }}
                contentStyle={{ height: 48 }}
              >
                투표하기
              </Button>
            </View>
          )}

          {hasVoted && !allVotesIn && (
            <Surface style={[styles.waitingBanner, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
              <Icon source="clock-outline" size={18} color={theme.colors.onSurfaceVariant} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}>
                다른 멤버의 투표를 기다리는 중...
              </Text>
            </Surface>
          )}
        </>
      ) : (
        <>
          {/* Vote Result */}
          <View style={styles.resultContainer}>
            {game?.voteResult?.ejected ? (
              <>
                <Surface style={[styles.resultCard, {
                  backgroundColor: game.voteResult.wasImpostor
                    ? theme.colors.primaryContainer
                    : theme.colors.errorContainer,
                }]} elevation={2}>
                  <Icon
                    source={game.voteResult.wasImpostor ? 'check-decagram' : 'close-circle'}
                    size={48}
                    color={game.voteResult.wasImpostor ? theme.colors.primary : theme.colors.error}
                  />
                  <Text variant="titleLarge" style={{
                    fontWeight: '700',
                    marginTop: 12,
                    color: game.voteResult.wasImpostor
                      ? theme.colors.onPrimaryContainer
                      : theme.colors.onErrorContainer,
                  }}>
                    {members[game.voteResult.ejected]?.displayName ?? '???'}
                  </Text>
                  <Text variant="titleMedium" style={{
                    fontWeight: '600',
                    marginTop: 4,
                    color: game.voteResult.wasImpostor
                      ? theme.colors.primary
                      : theme.colors.error,
                  }}>
                    {game.voteResult.wasImpostor
                      ? '임포스터였습니다! 🎉'
                      : '크루원이었습니다... 😰'}
                  </Text>
                </Surface>
              </>
            ) : (
              <Surface style={[styles.resultCard, { backgroundColor: theme.colors.surfaceVariant }]} elevation={2}>
                <Icon source="account-question" size={48} color={theme.colors.onSurfaceVariant} />
                <Text variant="titleLarge" style={{ fontWeight: '700', marginTop: 12 }}>
                  아무도 추방되지 않았습니다
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                  동률 또는 건너뛰기 다수
                </Text>
              </Surface>
            )}

            <Button
              mode="contained"
              onPress={handleContinue}
              style={{ marginTop: 24 }}
              contentStyle={{ height: 48 }}
            >
              {meta?.hostUid === myUid ? '계속하기' : '돌아가기'}
            </Button>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
  },
  voteList: {
    marginTop: 16,
    gap: 8,
  },
  voteCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  voteCardContent: {
    paddingVertical: 8,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voteActions: {
    flexDirection: 'row',
    marginTop: 24,
  },
  waitingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
  },
  resultCard: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 24,
    width: '100%',
  },
});
