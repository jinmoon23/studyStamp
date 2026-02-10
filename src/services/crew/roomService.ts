import { database } from '@/src/config/firebase';
import type {
    CrewMember,
    CrewTimer,
    Room,
    RoomMeta,
    RoomMode,
    RoomPreview
} from '@/src/types/crew';
import { CREW_CONSTANTS } from '@/src/types/crew';
import {
    get,
    push,
    ref,
    remove,
    set,
    update
} from 'firebase/database';

// ============================================
// Room CRUD Operations
// ============================================

/**
 * Generate a short invite code (6 chars)
 */
function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Create a new study crew room
 */
export async function createRoom(params: {
  hostUid: string;
  hostName: string;
  hostPhotoURL: string | null;
  roomName: string;
  mode: RoomMode;
  maxPlayers?: number;
  totalRounds?: number;
}): Promise<string> {
  const {
    hostUid,
    hostName,
    hostPhotoURL,
    roomName,
    mode,
    maxPlayers = CREW_CONSTANTS.MAX_PLAYERS,
    totalRounds = CREW_CONSTANTS.DEFAULT_ROUNDS,
  } = params;

  const roomRef = push(ref(database, 'rooms'));
  const roomId = roomRef.key!;
  const inviteCode = generateInviteCode();
  const now = Date.now();

  const meta: RoomMeta = {
    hostUid,
    mode,
    maxPlayers,
    status: 'waiting',
    createdAt: now,
    inviteCode,
    roomName,
  };

  const timer: CrewTimer = {
    phase: 'idle',
    startedAt: 0,
    duration: 0,
    round: 0,
    totalRounds,
  };

  const hostMember: CrewMember = {
    uid: hostUid,
    displayName: hostName,
    photoURL: hostPhotoURL,
    avatarId: 'default',
    seatIndex: 0,
    role: null,
    state: 'idle',
    joinedAt: now,
    online: true,
  };

  try {
    await set(roomRef, {
      meta,
      timer,
      members: { [hostUid]: hostMember },
      chat: {},
      game: null,
    });
    console.log('[roomService] Room created:', roomId);
  } catch (err) {
    console.error('[roomService] Failed to write room:', err);
    throw err;
  }

  // Also write to room index for lobby listing
  try {
    await set(ref(database, `roomIndex/${roomId}`), {
      roomName,
      hostName,
      mode,
      status: 'waiting',
      memberCount: 1,
      maxPlayers,
      createdAt: now,
    });
    console.log('[roomService] Room index written:', roomId);
  } catch (err) {
    console.error('[roomService] Failed to write roomIndex:', err);
    throw err;
  }

  return roomId;
}

/**
 * Join an existing room
 */
export async function joinRoom(params: {
  roomId: string;
  uid: string;
  displayName: string;
  photoURL: string | null;
}): Promise<{ success: boolean; error?: string }> {
  const { roomId, uid, displayName, photoURL } = params;

  const roomSnap = await get(ref(database, `rooms/${roomId}`));
  if (!roomSnap.exists()) {
    return { success: false, error: '방을 찾을 수 없습니다.' };
  }

  const room = roomSnap.val() as Room;

  if (room.meta.status !== 'waiting') {
    return { success: false, error: '이미 시작된 방입니다.' };
  }

  const memberCount = room.members ? Object.keys(room.members).length : 0;
  if (memberCount >= room.meta.maxPlayers) {
    return { success: false, error: '방이 가득 찼습니다.' };
  }

  // Already in room?
  if (room.members && room.members[uid]) {
    return { success: true };
  }

  // Find next available seat
  const takenSeats = new Set(
    Object.values(room.members || {}).map((m: any) => m.seatIndex)
  );
  let seatIndex = 0;
  while (takenSeats.has(seatIndex) && seatIndex < 6) seatIndex++;

  const member: CrewMember = {
    uid,
    displayName,
    photoURL,
    avatarId: 'default',
    seatIndex,
    role: null,
    state: 'idle',
    joinedAt: Date.now(),
    online: true,
  };

  await update(ref(database, `rooms/${roomId}/members`), {
    [uid]: member,
  });

  // Update room index member count
  await update(ref(database, `roomIndex/${roomId}`), {
    memberCount: memberCount + 1,
  });

  return { success: true };
}

/**
 * Join room by invite code
 */
export async function joinRoomByInviteCode(params: {
  inviteCode: string;
  uid: string;
  displayName: string;
  photoURL: string | null;
}): Promise<{ success: boolean; roomId?: string; error?: string }> {
  const { inviteCode, uid, displayName, photoURL } = params;

  // Search for room with this invite code
  const roomsSnap = await get(ref(database, 'rooms'));
  if (!roomsSnap.exists()) {
    return { success: false, error: '방을 찾을 수 없습니다.' };
  }

  let targetRoomId: string | null = null;
  roomsSnap.forEach((child) => {
    const room = child.val() as Room;
    if (room.meta.inviteCode === inviteCode) {
      targetRoomId = child.key;
    }
  });

  if (!targetRoomId) {
    return { success: false, error: '유효하지 않은 초대 코드입니다.' };
  }

  const result = await joinRoom({ roomId: targetRoomId, uid, displayName, photoURL });
  return { ...result, roomId: targetRoomId };
}

/**
 * Leave a room
 */
export async function leaveRoom(roomId: string, uid: string): Promise<void> {
  const roomSnap = await get(ref(database, `rooms/${roomId}`));
  if (!roomSnap.exists()) return;

  const room = roomSnap.val() as Room;
  const memberCount = room.members ? Object.keys(room.members).length : 0;

  // Remove member
  await remove(ref(database, `rooms/${roomId}/members/${uid}`));

  if (memberCount <= 1) {
    // Last member leaving → delete room
    await remove(ref(database, `rooms/${roomId}`));
    await remove(ref(database, `roomIndex/${roomId}`));
    return;
  }

  // If host left, transfer to next member
  if (room.meta.hostUid === uid) {
    const remainingUids = Object.keys(room.members || {}).filter((id) => id !== uid);
    if (remainingUids.length > 0) {
      const newHost = remainingUids[0];
      await update(ref(database, `rooms/${roomId}/meta`), {
        hostUid: newHost,
      });
      await update(ref(database, `roomIndex/${roomId}`), {
        hostName: room.members[newHost]?.displayName ?? 'Unknown',
      });
    }
  }

  // Update room index
  await update(ref(database, `roomIndex/${roomId}`), {
    memberCount: memberCount - 1,
  });
}

/**
 * Get public rooms for lobby
 */
export async function getPublicRooms(): Promise<RoomPreview[]> {
  const snap = await get(ref(database, 'roomIndex'));
  if (!snap.exists()) return [];

  const rooms: RoomPreview[] = [];
  snap.forEach((child) => {
    const data = child.val();
    if (data.status === 'waiting') {
      rooms.push({
        roomId: child.key!,
        roomName: data.roomName,
        hostName: data.hostName,
        mode: data.mode,
        status: data.status,
        memberCount: data.memberCount,
        maxPlayers: data.maxPlayers,
        createdAt: data.createdAt,
      });
    }
  });

  // Sort by newest first
  rooms.sort((a, b) => b.createdAt - a.createdAt);
  return rooms;
}

/**
 * Update room status
 */
export async function updateRoomStatus(roomId: string, status: RoomMeta['status']): Promise<void> {
  await update(ref(database, `rooms/${roomId}/meta`), { status });
  await update(ref(database, `roomIndex/${roomId}`), { status });
}

/**
 * Start the shared Pomodoro timer
 */
export async function startCrewTimer(roomId: string): Promise<void> {
  const timerUpdate: CrewTimer = {
    phase: 'study',
    startedAt: Date.now(),
    duration: CREW_CONSTANTS.STUDY_DURATION,
    round: 1,
    totalRounds: CREW_CONSTANTS.DEFAULT_ROUNDS,
  };

  await update(ref(database, `rooms/${roomId}/timer`), timerUpdate);
  await updateRoomStatus(roomId, 'studying');

  // Set all members to studying
  const membersSnap = await get(ref(database, `rooms/${roomId}/members`));
  if (membersSnap.exists()) {
    const updates: Record<string, any> = {};
    membersSnap.forEach((child) => {
      updates[`${child.key}/state`] = 'studying';
    });
    await update(ref(database, `rooms/${roomId}/members`), updates);
  }
}

/**
 * Advance timer to next phase (study → break → study → ...)
 */
export async function advanceTimerPhase(roomId: string): Promise<'study' | 'break' | 'ended'> {
  const timerSnap = await get(ref(database, `rooms/${roomId}/timer`));
  if (!timerSnap.exists()) return 'ended';

  const timer = timerSnap.val() as CrewTimer;

  if (timer.phase === 'study') {
    // Switch to break
    await update(ref(database, `rooms/${roomId}/timer`), {
      phase: 'break',
      startedAt: Date.now(),
      duration: CREW_CONSTANTS.BREAK_DURATION,
    });
    await updateRoomStatus(roomId, 'break');
    return 'break';
  } else if (timer.phase === 'break') {
    if (timer.round >= timer.totalRounds) {
      // All rounds done
      await update(ref(database, `rooms/${roomId}/timer`), { phase: 'idle' });
      await updateRoomStatus(roomId, 'ended');
      return 'ended';
    }
    // Next study round
    await update(ref(database, `rooms/${roomId}/timer`), {
      phase: 'study',
      startedAt: Date.now(),
      duration: CREW_CONSTANTS.STUDY_DURATION,
      round: timer.round + 1,
    });
    await updateRoomStatus(roomId, 'studying');
    return 'study';
  }

  return 'ended';
}

/**
 * Send a system chat message
 */
export async function sendSystemMessage(roomId: string, text: string): Promise<void> {
  const chatRef = push(ref(database, `rooms/${roomId}/chat`));
  await set(chatRef, {
    uid: 'system',
    displayName: 'System',
    text,
    type: 'system',
    timestamp: Date.now(),
  });
}
