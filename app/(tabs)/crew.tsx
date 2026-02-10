import { useCrew } from '@/src/hooks/useCrew';
import type { RoomMode, RoomPreview } from '@/src/types/crew';
import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Keyboard,
    Modal,
    RefreshControl,
    StyleSheet,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import {
    Button,
    Card,
    Chip,
    Divider,
    FAB,
    Icon,
    RadioButton,
    Surface,
    Text,
    TextInput,
    useTheme
} from 'react-native-paper';

const MODE_INFO: Record<RoomMode, { label: string; icon: string; desc: string }> = {
  classic: { label: 'Classic', icon: 'account-group', desc: '함께 집중하는 상호 감시 모드' },
  impostor: { label: 'Impostor', icon: 'incognito', desc: '임포스터를 찾아라! (Among Us 스타일)' },
};

export default function CrewLobbyScreen() {
  const theme = useTheme();
  const {
    publicRooms,
    isMatchmaking,
    refreshRooms,
    createRoom,
    joinRoom,
    joinByCode,
    startMatchmaking,
    cancelMatchmaking,
  } = useCrew();

  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinCodeModal, setShowJoinCodeModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  // Create room form
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomMode, setNewRoomMode] = useState<RoomMode>('classic');
  const [newRoomMax, setNewRoomMax] = useState('4');

  const navigation = useNavigation();
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      refreshRooms();
    });
    return unsubscribe;
  }, [navigation, refreshRooms]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshRooms();
    setRefreshing(false);
  }, [refreshRooms]);

  const handleCreate = useCallback(() => {
    const name = newRoomName.trim();
    if (!name) {
      Alert.alert('입력 오류', '방 이름을 입력해주세요.');
      return;
    }
    const max = Math.min(6, Math.max(2, parseInt(newRoomMax, 10) || 4));
    setShowCreateModal(false);
    createRoom(name, newRoomMode, max);
  }, [newRoomName, newRoomMode, newRoomMax, createRoom]);

  const handleJoinByCode = useCallback(() => {
    const code = inviteCodeInput.trim();
    if (code.length < 4) {
      Alert.alert('입력 오류', '초대 코드를 입력해주세요.');
      return;
    }
    setShowJoinCodeModal(false);
    setInviteCodeInput('');
    joinByCode(code);
  }, [inviteCodeInput, joinByCode]);

  const renderRoomCard = useCallback(({ item }: { item: RoomPreview }) => {
    const modeInfo = MODE_INFO[item.mode];
    return (
      <Card style={styles.roomCard} onPress={() => joinRoom(item.roomId)}>
        <Card.Content>
          <View style={styles.roomHeader}>
            <View style={{ flex: 1 }}>
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>
                {item.roomName}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                {item.hostName}
              </Text>
            </View>
            <Chip compact icon={modeInfo.icon}>
              {modeInfo.label}
            </Chip>
          </View>
          <View style={styles.roomFooter}>
            <View style={styles.memberBadge}>
              <Icon source="account-multiple" size={16} color={theme.colors.onSurfaceVariant} />
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 4 }}>
                {item.memberCount}/{item.maxPlayers}
              </Text>
            </View>
            <Button compact mode="contained" onPress={() => joinRoom(item.roomId)}>
              참가
            </Button>
          </View>
        </Card.Content>
      </Card>
    );
  }, [theme, joinRoom]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Matchmaking Banner */}
      {isMatchmaking && (
        <Surface style={[styles.matchBanner, { backgroundColor: theme.colors.tertiaryContainer }]} elevation={1}>
          <Icon source="loading" size={20} color={theme.colors.onTertiaryContainer} />
          <Text variant="bodyMedium" style={{ color: theme.colors.onTertiaryContainer, flex: 1, marginLeft: 8 }}>
            매칭 중... 상대를 찾고 있습니다
          </Text>
          <Button compact mode="text" onPress={cancelMatchmaking}>
            취소
          </Button>
        </Surface>
      )}

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Button
          mode="contained"
          icon="shuffle-variant"
          onPress={() => startMatchmaking('classic')}
          disabled={isMatchmaking}
          style={styles.quickButton}
          contentStyle={{ height: 48 }}
        >
          빠른 매칭
        </Button>
        <Button
          mode="outlined"
          icon="key-variant"
          onPress={() => setShowJoinCodeModal(true)}
          style={styles.quickButton}
          contentStyle={{ height: 48 }}
        >
          코드 입장
        </Button>
      </View>

      <Divider style={{ marginHorizontal: 16 }} />

      {/* Room List Header */}
      <View style={styles.sectionHeader}>
        <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onBackground }}>
          공개 방 목록
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {publicRooms.length}개 대기 중
        </Text>
      </View>

      {/* Room List */}
      <FlatList
        data={publicRooms}
        keyExtractor={(item) => item.roomId}
        renderItem={renderRoomCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon source="account-group-outline" size={56} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12 }}>
              대기 중인 방이 없습니다
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
              새 방을 만들거나 빠른 매칭을 시도하세요
            </Text>
          </View>
        }
      />

      {/* Create Room FAB */}
      <FAB
        icon="plus"
        label="방 만들기"
        onPress={() => {
          setNewRoomName('');
          setNewRoomMode('classic');
          setNewRoomMax('4');
          setShowCreateModal(true);
        }}
        style={[styles.fab, { backgroundColor: theme.colors.primaryContainer }]}
        color={theme.colors.onPrimaryContainer}
      />

      {/* Create Room Modal */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <Surface style={[styles.modalContent, { backgroundColor: theme.colors.surface }]} elevation={5}>
              <View style={styles.modalHandle} />
              <Text variant="titleLarge" style={{ fontWeight: '700', marginBottom: 16 }}>
                방 만들기
              </Text>

              <TextInput
                label="방 이름"
                value={newRoomName}
                onChangeText={setNewRoomName}
                mode="outlined"
                placeholder="예: 기말고사 스터디"
                style={{ marginBottom: 16 }}
                autoFocus
              />

              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
                모드 선택
              </Text>
              {(['classic', 'impostor'] as RoomMode[]).map((mode) => {
                const info = MODE_INFO[mode];
                const selected = newRoomMode === mode;
                return (
                  <Surface
                    key={mode}
                    style={[
                      styles.modeCard,
                      {
                        backgroundColor: selected ? theme.colors.primaryContainer : theme.colors.surfaceVariant,
                        borderColor: selected ? theme.colors.primary : 'transparent',
                        borderWidth: selected ? 1.5 : 0,
                      },
                    ]}
                    elevation={0}
                  >
                    <RadioButton
                      value={mode}
                      status={selected ? 'checked' : 'unchecked'}
                      onPress={() => setNewRoomMode(mode)}
                    />
                    <View style={{ flex: 1, marginLeft: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Icon source={info.icon} size={18} color={selected ? theme.colors.primary : theme.colors.onSurfaceVariant} />
                        <Text variant="labelLarge" style={{ fontWeight: '700', color: selected ? theme.colors.primary : theme.colors.onSurface }}>
                          {info.label}
                        </Text>
                      </View>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                        {info.desc}
                      </Text>
                    </View>
                  </Surface>
                );
              })}

              <TextInput
                label="최대 인원 (2-6)"
                value={newRoomMax}
                onChangeText={setNewRoomMax}
                mode="outlined"
                keyboardType="number-pad"
                style={{ marginTop: 16, marginBottom: 8 }}
              />

              <View style={styles.modalActions}>
                <Button mode="outlined" onPress={() => setShowCreateModal(false)} style={{ flex: 1, marginRight: 8 }}>
                  취소
                </Button>
                <Button mode="contained" onPress={handleCreate} style={{ flex: 1 }}>
                  만들기
                </Button>
              </View>
            </Surface>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Join by Code Modal */}
      <Modal
        visible={showJoinCodeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowJoinCodeModal(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <Surface style={[styles.modalContent, { backgroundColor: theme.colors.surface }]} elevation={5}>
              <View style={styles.modalHandle} />
              <Text variant="titleLarge" style={{ fontWeight: '700', marginBottom: 8 }}>
                초대 코드 입장
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
                친구에게 받은 6자리 코드를 입력하세요
              </Text>
              <TextInput
                label="초대 코드"
                value={inviteCodeInput}
                onChangeText={(t) => setInviteCodeInput(t.toUpperCase())}
                mode="outlined"
                placeholder="예: ABC123"
                autoCapitalize="characters"
                maxLength={6}
                style={{ marginBottom: 8, letterSpacing: 4, textAlign: 'center', fontSize: 24 }}
                autoFocus
              />
              <View style={styles.modalActions}>
                <Button mode="outlined" onPress={() => setShowJoinCodeModal(false)} style={{ flex: 1, marginRight: 8 }}>
                  취소
                </Button>
                <Button mode="contained" onPress={handleJoinByCode} style={{ flex: 1 }}>
                  참가하기
                </Button>
              </View>
            </Surface>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  matchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  quickButton: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  roomCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  roomHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    borderRadius: 28,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#ccc',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: 24,
  },
});
