import MiniGame from '@/src/components/crew/MiniGame';
import { useCrew } from '@/src/hooks/useCrew';
import { createCrewSession, saveCrewSession } from '@/src/services/crew/crewRewards';
import { assignRoles, callEmergencyMeeting, completeDistractionTask, generateDistractionTask } from '@/src/services/crew/impostorEngine';
import { sendChatMessage, subscribeToRoom, unsubscribeAll } from '@/src/services/crew/realtimeSync';
import { advanceTimerPhase, sendSystemMessage } from '@/src/services/crew/roomService';
import type { DistractionTask, MemberState } from '@/src/types/crew';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    TextInput as RNTextInput,
    Share,
    StyleSheet,
    View,
} from 'react-native';
import {
    Avatar,
    Button,
    Chip,
    Icon,
    IconButton,
    Surface,
    Text,
    TextInput,
    useTheme
} from 'react-native-paper';

const STATE_COLORS: Record<MemberState, string> = {
  studying: '#4CAF50',
  idle: '#FFC107',
  distracted: '#FF5722',
  disconnected: '#9E9E9E',
};

const STATE_LABELS: Record<MemberState, string> = {
  studying: '공부 중',
  idle: '대기',
  distracted: '산만',
  disconnected: '연결 끊김',
};

const SEAT_POSITIONS = [
  { top: '12%', left: '15%' },
  { top: '12%', right: '15%' },
  { top: '42%', left: '10%' },
  { top: '42%', right: '10%' },
  { top: '72%', left: '15%' },
  { top: '72%', right: '15%' },
];

export default function RoomScreen() {
  const theme = useTheme();
  const { roomId: paramRoomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const {
    meta,
    members,
    timer,
    chat,
    game,
    myRole,
    isHost,
    uid,
    leaveRoom,
    startTimer,
    memberCount,
  } = useCrew();

  const [chatText, setChatText] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showRoleReveal, setShowRoleReveal] = useState(false);
  const [currentTask, setCurrentTask] = useState<DistractionTask | null>(null);
  const chatInputRef = useRef<RNTextInput>(null);
  const chatListRef = useRef<FlatList>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roleRevealShown = useRef(false);
  const lastMeetingCaller = useRef<string | null>(null);

  // Subscribe to room on mount
  useEffect(() => {
    if (paramRoomId && uid) {
      subscribeToRoom(paramRoomId, uid);
    }
    return () => {
      unsubscribeAll();
    };
  }, [paramRoomId, uid]);

  // Show role reveal when roles are assigned
  useEffect(() => {
    if (myRole && !roleRevealShown.current) {
      roleRevealShown.current = true;
      setShowRoleReveal(true);
      setTimeout(() => setShowRoleReveal(false), 4000);
    }
  }, [myRole]);

  // Navigate to voting when emergency meeting is called
  useEffect(() => {
    if (meta?.status === 'meeting' && game?.meetingCalledBy && game.meetingCalledBy !== lastMeetingCaller.current) {
      lastMeetingCaller.current = game.meetingCalledBy;
      router.push(`/crew/voting/${paramRoomId}` as any);
    }
  }, [meta?.status, game?.meetingCalledBy, paramRoomId, router]);

  // Generate distraction tasks for impostors periodically
  useEffect(() => {
    if (myRole !== 'impostor' || !paramRoomId || !uid || meta?.status !== 'studying') return;

    const scheduleTask = () => {
      const delay = 60000 + Math.random() * 120000; // 1-3 min random interval
      return setTimeout(async () => {
        if (meta?.status === 'studying' && !currentTask) {
          const task = await generateDistractionTask(paramRoomId, uid);
          setCurrentTask(task);
        }
      }, delay);
    };

    const timeout = scheduleTask();
    return () => clearTimeout(timeout);
  }, [myRole, paramRoomId, uid, meta?.status, currentTask]);

  // Handle mini-game completion
  const handleTaskComplete = useCallback(async () => {
    if (!paramRoomId || !uid) return;
    await completeDistractionTask(paramRoomId, uid);
    setCurrentTask(null);
  }, [paramRoomId, uid]);

  const handleTaskExpire = useCallback(() => {
    setCurrentTask(null);
    // Could add penalty here in future
  }, []);

  // Emergency meeting
  const handleCallMeeting = useCallback(async () => {
    if (!paramRoomId || !uid) return;
    const displayName = members[uid]?.displayName ?? 'Unknown';
    Alert.alert('긴급 회의', '긴급 회의를 소집하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '소집',
        onPress: async () => {
          await callEmergencyMeeting(paramRoomId, uid, displayName);
        },
      },
    ]);
  }, [paramRoomId, uid, members]);

  // Start timer with role assignment for impostor mode
  const handleStartGame = useCallback(async () => {
    if (!paramRoomId || !isHost) return;
    if (meta?.mode === 'impostor') {
      await assignRoles(paramRoomId);
      await sendSystemMessage(paramRoomId, '역할이 배정되었습니다! 자신의 역할을 확인하세요.');
    }
    await startTimer();
  }, [paramRoomId, isHost, meta?.mode, startTimer]);

  // Save crew session on leave
  const handleLeaveWithReward = useCallback(async () => {
    if (paramRoomId && uid && timer && meta) {
      const myMember = members[uid];
      if (myMember && timer.round > 0) {
        const result = createCrewSession({
          roomId: paramRoomId,
          roomName: meta.roomName,
          joinedAt: myMember.joinedAt,
          timer,
          mode: meta.mode,
          game,
          myUid: uid,
        });
        if (result) {
          saveCrewSession(result);
          Alert.alert(
            '학습 기록 저장',
            `학습 시간: ${Math.floor(result.rawDuration / 60)}분\n보상 배수: ${result.multiplier}x\n기록 시간: ${Math.floor(result.multipliedDuration / 60)}분`,
          );
        }
      }
    }
    leaveRoom();
  }, [paramRoomId, uid, timer, meta, members, game, leaveRoom]);

  // Timer countdown logic
  useEffect(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (!timer || timer.phase === 'idle' || !timer.startedAt) {
      setCountdown(0);
      return;
    }

    const tick = () => {
      const elapsed = Math.floor((Date.now() - timer.startedAt) / 1000);
      const remaining = Math.max(0, timer.duration - elapsed);
      setCountdown(remaining);

      // Phase complete
      if (remaining <= 0 && isHost && paramRoomId) {
        advanceTimerPhase(paramRoomId).then((next) => {
          if (next === 'break') {
            sendSystemMessage(paramRoomId, '휴식 시간입니다! 5분간 쉬세요.');
          } else if (next === 'study') {
            sendSystemMessage(paramRoomId, `라운드 ${(timer.round || 0) + 1} 시작! 집중하세요.`);
          } else {
            sendSystemMessage(paramRoomId, '모든 라운드가 종료되었습니다. 수고하셨습니다!');
          }
        });
      }
    };

    tick();
    timerIntervalRef.current = setInterval(tick, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timer?.phase, timer?.startedAt, timer?.duration, timer?.round, isHost, paramRoomId]);

  // Format countdown
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Send chat
  const handleSendChat = useCallback(async () => {
    const text = chatText.trim();
    if (!text || !paramRoomId || !uid) return;
    setChatText('');
    const displayName = members[uid]?.displayName ?? 'Unknown';
    await sendChatMessage(paramRoomId, uid, displayName, text);
  }, [chatText, paramRoomId, uid, members]);

  // Share invite
  const handleShareInvite = useCallback(async () => {
    if (!meta?.inviteCode) return;
    try {
      await Share.share({
        message: `Study Crew에 참가하세요! 초대코드: ${meta.inviteCode}\n\nstudyproof://crew/join/${meta.inviteCode}`,
      });
    } catch {}
  }, [meta?.inviteCode]);

  // Leave confirmation
  const handleLeave = useCallback(() => {
    Alert.alert('방 나가기', '정말 방을 나가시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '나가기', style: 'destructive', onPress: handleLeaveWithReward },
    ]);
  }, [handleLeaveWithReward]);

  const memberList = Object.values(members);
  const isWaiting = meta?.status === 'waiting';
  const isStudying = meta?.status === 'studying';
  const isBreak = meta?.status === 'break';
  const isEnded = meta?.status === 'ended';
  const isMeeting = meta?.status === 'meeting' || meta?.status === 'voting';
  const isImpostorMode = meta?.mode === 'impostor';

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Timer Bar */}
      <Surface style={[styles.timerBar, {
        backgroundColor: isStudying
          ? theme.colors.primaryContainer
          : isBreak
          ? theme.colors.tertiaryContainer
          : theme.colors.surfaceVariant,
      }]} elevation={1}>
        <View style={styles.timerBarContent}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon
              source={isStudying ? 'book-open-variant' : isBreak ? 'coffee' : 'clock-outline'}
              size={20}
              color={isStudying ? theme.colors.onPrimaryContainer : isBreak ? theme.colors.onTertiaryContainer : theme.colors.onSurfaceVariant}
            />
            <Text variant="labelLarge" style={{
              fontWeight: '700',
              color: isStudying ? theme.colors.onPrimaryContainer : isBreak ? theme.colors.onTertiaryContainer : theme.colors.onSurfaceVariant,
            }}>
              {isStudying ? '집중 시간' : isBreak ? '휴식 시간' : isWaiting ? '대기 중' : '종료'}
            </Text>
            {timer && timer.round > 0 && (
              <Chip compact>R{timer.round}/{timer.totalRounds}</Chip>
            )}
          </View>
          {(isStudying || isBreak) && (
            <Text variant="headlineMedium" style={{
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
              color: isStudying ? theme.colors.primary : theme.colors.tertiary,
            }}>
              {formatTime(countdown)}
            </Text>
          )}
        </View>
      </Surface>

      {/* Cafe Map Area */}
      <View style={styles.cafeMap}>
        <Surface style={[styles.cafeBackground, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
          {/* Desk grid placeholder */}
          <View style={styles.deskGrid}>
            {Array.from({ length: 6 }).map((_, i) => {
              const member = memberList.find((m) => m.seatIndex === i);
              const pos = SEAT_POSITIONS[i];
              return (
                <View
                  key={i}
                  style={[styles.deskSlot, {
                    position: 'absolute',
                    top: pos.top as any,
                    left: (pos as any).left,
                    right: (pos as any).right,
                  }]}
                >
                  <Surface style={[styles.desk, {
                    backgroundColor: member ? theme.colors.surface : theme.colors.surfaceDisabled ?? '#e0e0e0',
                  }]} elevation={member ? 2 : 0}>
                    {member ? (
                      <View style={styles.avatarSeat}>
                        <View style={styles.avatarContainer}>
                          {member.photoURL ? (
                            <Avatar.Image size={40} source={{ uri: member.photoURL }} />
                          ) : (
                            <Avatar.Text size={40} label={member.displayName.charAt(0).toUpperCase()} />
                          )}
                          <View style={[styles.statusDot, { backgroundColor: STATE_COLORS[member.state] }]} />
                        </View>
                        <Text variant="labelSmall" numberOfLines={1} style={{ marginTop: 4, fontWeight: '600', textAlign: 'center' }}>
                          {member.displayName}
                        </Text>
                        <Text variant="labelSmall" style={{ color: STATE_COLORS[member.state], fontSize: 9 }}>
                          {STATE_LABELS[member.state]}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.emptyDesk}>
                        <Icon source="seat-outline" size={24} color="#bbb" />
                      </View>
                    )}
                  </Surface>
                </View>
              );
            })}
          </View>

          {/* Room info overlay */}
          <View style={styles.roomInfoOverlay}>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {meta?.roomName ?? '...'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon source="account-multiple" size={14} color={theme.colors.onSurfaceVariant} />
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {memberCount}/{meta?.maxPlayers ?? 6}
              </Text>
            </View>
          </View>
        </Surface>
      </View>

      {/* Role Reveal Overlay */}
      {showRoleReveal && myRole && (
        <View style={styles.roleRevealOverlay}>
          <Surface style={[
            styles.roleRevealCard,
            { backgroundColor: myRole === 'impostor' ? '#B71C1C' : theme.colors.primaryContainer },
          ]} elevation={5}>
            <Icon
              source={myRole === 'impostor' ? 'incognito' : 'shield-account'}
              size={64}
              color={myRole === 'impostor' ? '#fff' : theme.colors.primary}
            />
            <Text variant="headlineMedium" style={{
              fontWeight: '700',
              color: myRole === 'impostor' ? '#fff' : theme.colors.onPrimaryContainer,
              marginTop: 16,
            }}>
              {myRole === 'impostor' ? '임포스터' : '크루원'}
            </Text>
            <Text variant="bodyMedium" style={{
              color: myRole === 'impostor' ? '#ffcdd2' : theme.colors.onPrimaryContainer,
              marginTop: 8,
              textAlign: 'center',
            }}>
              {myRole === 'impostor'
                ? '비밀 미션을 수행하세요. 들키지 마세요!'
                : '임포스터를 찾아내세요!'}
            </Text>
          </Surface>
        </View>
      )}

      {/* Mini Game Overlay (Impostor only) */}
      {currentTask && myRole === 'impostor' && (
        <MiniGame
          taskType={currentTask.taskType}
          deadline={currentTask.deadline}
          onComplete={handleTaskComplete}
          onExpire={handleTaskExpire}
        />
      )}

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        {isWaiting && isHost && (
          <Button
            mode="contained"
            icon="play"
            onPress={handleStartGame}
            disabled={memberCount < 2}
            style={{ flex: 1 }}
            contentStyle={{ height: 48 }}
          >
            {memberCount < 2 ? `2명 이상 필요 (${memberCount}/2)` : '학습 시작'}
          </Button>
        )}
        {isWaiting && !isHost && (
          <Surface style={[styles.waitingBanner, { backgroundColor: theme.colors.secondaryContainer }]} elevation={0}>
            <Icon source="clock-outline" size={18} color={theme.colors.onSecondaryContainer} />
            <Text variant="bodyMedium" style={{ color: theme.colors.onSecondaryContainer, marginLeft: 8 }}>
              호스트가 시작하기를 기다리는 중...
            </Text>
          </Surface>
        )}
        {isEnded && (
          <Button mode="contained" icon="exit-run" onPress={handleLeave} style={{ flex: 1 }}>
            방 나가기
          </Button>
        )}
        {(isStudying || isBreak) && isImpostorMode && (
          <Button
            mode="contained-tonal"
            icon="alert-decagram"
            onPress={handleCallMeeting}
            style={{ marginTop: 8 }}
            contentStyle={{ height: 44 }}
            buttonColor={theme.colors.errorContainer}
            textColor={theme.colors.onErrorContainer}
          >
            긴급 회의
          </Button>
        )}
      </View>

      {/* Bottom bar: Invite + Chat toggle + Leave */}
      <View style={styles.bottomBar}>
        <IconButton icon="share-variant" size={22} onPress={handleShareInvite} />
        <View style={{ flex: 1 }} />
        <Button
          mode={showChat ? 'contained-tonal' : 'outlined'}
          icon="chat-outline"
          compact
          onPress={() => setShowChat(!showChat)}
        >
          채팅 {chat.length > 0 ? `(${chat.length})` : ''}
        </Button>
        <View style={{ flex: 1 }} />
        <IconButton icon="exit-run" size={22} iconColor={theme.colors.error} onPress={handleLeave} />
      </View>

      {/* Chat Panel */}
      {showChat && (
        <Surface style={[styles.chatPanel, { backgroundColor: theme.colors.surface }]} elevation={3}>
          <FlatList
            ref={chatListRef}
            data={chat}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isSystem = item.type === 'system';
              const isMe = item.uid === uid;
              return (
                <View style={[styles.chatMsg, isSystem && styles.systemMsg]}>
                  {!isSystem && (
                    <Text variant="labelSmall" style={{ fontWeight: '700', color: isMe ? theme.colors.primary : theme.colors.onSurface }}>
                      {item.displayName}
                    </Text>
                  )}
                  <Text variant="bodySmall" style={{
                    color: isSystem ? theme.colors.onSurfaceVariant : theme.colors.onSurface,
                    fontStyle: isSystem ? 'italic' : 'normal',
                  }}>
                    {item.text}
                  </Text>
                </View>
              );
            }}
            style={styles.chatList}
            contentContainerStyle={{ paddingVertical: 8 }}
            onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: true })}
          />
          <View style={styles.chatInput}>
            <TextInput
              ref={chatInputRef as any}
              mode="outlined"
              placeholder="메시지 입력..."
              value={chatText}
              onChangeText={setChatText}
              style={{ flex: 1, height: 40 }}
              dense
              onSubmitEditing={handleSendChat}
              returnKeyType="send"
            />
            <IconButton icon="send" size={20} onPress={handleSendChat} disabled={!chatText.trim()} />
          </View>
        </Surface>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  timerBar: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    padding: 16,
  },
  timerBarContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cafeMap: {
    flex: 1,
    padding: 16,
  },
  cafeBackground: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  deskGrid: {
    flex: 1,
    position: 'relative',
  },
  deskSlot: {
    width: 100,
    alignItems: 'center',
  },
  desk: {
    width: 96,
    height: 96,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSeat: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  emptyDesk: {
    opacity: 0.4,
  },
  roomInfoOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  waitingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  chatPanel: {
    height: 240,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  chatList: {
    flex: 1,
    paddingHorizontal: 12,
  },
  chatMsg: {
    marginBottom: 6,
  },
  systemMsg: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  chatInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  roleRevealOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  roleRevealCard: {
    alignItems: 'center',
    padding: 40,
    borderRadius: 28,
    width: '80%',
  },
});
