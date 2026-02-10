import { useCallback, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/src/stores/authStore';
import { useCrewStore } from '@/src/stores/crewStore';
import {
  createRoom,
  joinRoom,
  joinRoomByInviteCode,
  leaveRoom,
  getPublicRooms,
  startCrewTimer,
  sendSystemMessage,
} from '@/src/services/crew/roomService';
import {
  subscribeToRoom,
  unsubscribeAll,
} from '@/src/services/crew/realtimeSync';
import {
  joinMatchmakingQueue,
  leaveMatchmakingQueue,
  listenForMatch,
} from '@/src/services/crew/matchmaking';
import type { RoomMode } from '@/src/types/crew';

export function useCrew() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    roomId,
    meta,
    members,
    timer,
    chat,
    game,
    myRole,
    publicRooms,
    isMatchmaking,
    setRoom,
    clearRoom,
    setMyUid,
    setPublicRooms,
  } = useCrewStore();

  const matchListenerRef = useRef<(() => void) | null>(null);

  // Set my UID in crew store when user is available
  useEffect(() => {
    if (user?.uid) {
      setMyUid(user.uid);
    }
  }, [user?.uid]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      matchListenerRef.current?.();
    };
  }, []);

  const uid = user?.uid ?? '';
  const displayName = user?.displayName ?? 'Guest';
  const photoURL = user?.photoURL ?? null;
  const memberCount = Object.keys(members).length;
  const isHost = meta?.hostUid === uid;
  const isInRoom = !!roomId;

  // --- Lobby ---

  const refreshRooms = useCallback(async () => {
    const rooms = await getPublicRooms();
    setPublicRooms(rooms);
  }, [setPublicRooms]);

  // --- Create Room ---

  const handleCreateRoom = useCallback(
    async (roomName: string, mode: RoomMode, maxPlayers?: number) => {
      if (!uid) {
        Alert.alert('로그인 필요', '방을 만들려면 로그인해주세요.');
        return;
      }
      try {
        const newRoomId = await createRoom({
          hostUid: uid,
          hostName: displayName,
          hostPhotoURL: photoURL,
          roomName,
          mode,
          maxPlayers,
        });
        setRoom(newRoomId, {
          hostUid: uid,
          mode,
          maxPlayers: maxPlayers ?? 6,
          status: 'waiting',
          createdAt: Date.now(),
          inviteCode: '',
          roomName,
        });
        subscribeToRoom(newRoomId, uid);
        router.push(`/crew/room/${newRoomId}` as any);
      } catch (err) {
        console.error('[useCrew] createRoom error:', err);
        Alert.alert('오류', '방 생성에 실패했습니다.');
      }
    },
    [uid, displayName, photoURL, router, setRoom]
  );

  // --- Join Room ---

  const handleJoinRoom = useCallback(
    async (targetRoomId: string) => {
      if (!uid) return;
      try {
        const result = await joinRoom({
          roomId: targetRoomId,
          uid,
          displayName,
          photoURL,
        });
        if (!result.success) {
          Alert.alert('참가 실패', result.error ?? '알 수 없는 오류');
          return;
        }
        subscribeToRoom(targetRoomId, uid);
        await sendSystemMessage(targetRoomId, `${displayName}님이 입장했습니다.`);
        router.push(`/crew/room/${targetRoomId}` as any);
      } catch (err) {
        console.error('[useCrew] joinRoom error:', err);
        Alert.alert('오류', '방 참가에 실패했습니다.');
      }
    },
    [uid, displayName, photoURL, router]
  );

  // --- Join by Invite Code ---

  const handleJoinByCode = useCallback(
    async (inviteCode: string) => {
      if (!uid) return;
      try {
        const result = await joinRoomByInviteCode({
          inviteCode: inviteCode.toUpperCase().trim(),
          uid,
          displayName,
          photoURL,
        });
        if (!result.success || !result.roomId) {
          Alert.alert('참가 실패', result.error ?? '알 수 없는 오류');
          return;
        }
        subscribeToRoom(result.roomId, uid);
        await sendSystemMessage(result.roomId, `${displayName}님이 입장했습니다.`);
        router.push(`/crew/room/${result.roomId}` as any);
      } catch (err) {
        console.error('[useCrew] joinByCode error:', err);
        Alert.alert('오류', '초대 코드로 참가할 수 없습니다.');
      }
    },
    [uid, displayName, photoURL, router]
  );

  // --- Leave Room ---

  const handleLeaveRoom = useCallback(async () => {
    if (!roomId || !uid) return;
    try {
      await sendSystemMessage(roomId, `${displayName}님이 퇴장했습니다.`);
      unsubscribeAll();
      await leaveRoom(roomId, uid);
      clearRoom();
      router.back();
    } catch (err) {
      console.error('[useCrew] leaveRoom error:', err);
      clearRoom();
      router.back();
    }
  }, [roomId, uid, displayName, clearRoom, router]);

  // --- Start Timer (host only) ---

  const handleStartTimer = useCallback(async () => {
    if (!roomId || !isHost) return;
    try {
      await startCrewTimer(roomId);
      await sendSystemMessage(roomId, '학습이 시작되었습니다! 집중하세요.');
    } catch (err) {
      console.error('[useCrew] startTimer error:', err);
      Alert.alert('오류', '타이머 시작에 실패했습니다.');
    }
  }, [roomId, isHost]);

  // --- Matchmaking ---

  const handleStartMatchmaking = useCallback(
    async (mode: RoomMode) => {
      if (!uid) return;

      // Listen for match result
      matchListenerRef.current = listenForMatch(uid, (matchedRoomId) => {
        // Auto-join matched room
        handleJoinRoom(matchedRoomId);
      });

      await joinMatchmakingQueue({ uid, displayName, photoURL, mode });
    },
    [uid, displayName, photoURL, handleJoinRoom]
  );

  const handleCancelMatchmaking = useCallback(async () => {
    if (!uid) return;
    matchListenerRef.current?.();
    matchListenerRef.current = null;
    await leaveMatchmakingQueue(uid);
  }, [uid]);

  return {
    // State
    roomId,
    meta,
    members,
    timer,
    chat,
    game,
    myRole,
    publicRooms,
    isMatchmaking,
    isHost,
    isInRoom,
    memberCount,
    uid,

    // Actions
    refreshRooms,
    createRoom: handleCreateRoom,
    joinRoom: handleJoinRoom,
    joinByCode: handleJoinByCode,
    leaveRoom: handleLeaveRoom,
    startTimer: handleStartTimer,
    startMatchmaking: handleStartMatchmaking,
    cancelMatchmaking: handleCancelMatchmaking,
  };
}
