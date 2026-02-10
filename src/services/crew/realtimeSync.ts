import { database } from '@/src/config/firebase';
import {
  ref,
  onValue,
  onDisconnect,
  off,
  update,
  query,
  limitToLast,
  set,
} from 'firebase/database';
import { useCrewStore } from '@/src/stores/crewStore';
import type {
  RoomMeta,
  CrewMember,
  CrewTimer,
  ChatMessage,
  GameState,
} from '@/src/types/crew';
import { CREW_CONSTANTS } from '@/src/types/crew';

// ============================================
// Realtime Database Subscriptions
// Manages all onValue listeners for a room
// ============================================

type Unsubscribe = () => void;
const activeListeners: Unsubscribe[] = [];

/**
 * Subscribe to all room data streams
 */
export function subscribeToRoom(roomId: string, myUid: string): void {
  // Clean up any existing listeners first
  unsubscribeAll();

  subscribeMeta(roomId);
  subscribeMembers(roomId);
  subscribeTimer(roomId);
  subscribeChat(roomId);
  subscribeGame(roomId);
  setupPresence(roomId, myUid);
}

/**
 * Unsubscribe from all room listeners
 */
export function unsubscribeAll(): void {
  for (const unsub of activeListeners) {
    unsub();
  }
  activeListeners.length = 0;
}

// --- Meta ---
function subscribeMeta(roomId: string): void {
  const metaRef = ref(database, `rooms/${roomId}/meta`);
  const unsub = onValue(metaRef, (snap) => {
    if (snap.exists()) {
      useCrewStore.getState().setMeta(snap.val() as RoomMeta);
    }
  });
  activeListeners.push(() => off(metaRef));
}

// --- Members ---
function subscribeMembers(roomId: string): void {
  const membersRef = ref(database, `rooms/${roomId}/members`);
  const unsub = onValue(membersRef, (snap) => {
    if (snap.exists()) {
      const members: Record<string, CrewMember> = {};
      snap.forEach((child) => {
        members[child.key!] = child.val() as CrewMember;
      });
      useCrewStore.getState().setMembers(members);

      // Update my role if assigned
      const myUid = useCrewStore.getState().myUid;
      if (myUid && members[myUid]) {
        useCrewStore.getState().setMyRole(members[myUid].role);
      }
    } else {
      useCrewStore.getState().setMembers({});
    }
  });
  activeListeners.push(() => off(membersRef));
}

// --- Timer ---
function subscribeTimer(roomId: string): void {
  const timerRef = ref(database, `rooms/${roomId}/timer`);
  const unsub = onValue(timerRef, (snap) => {
    if (snap.exists()) {
      useCrewStore.getState().setTimer(snap.val() as CrewTimer);
    }
  });
  activeListeners.push(() => off(timerRef));
}

// --- Chat (last 50 messages) ---
function subscribeChat(roomId: string): void {
  const chatQuery = query(
    ref(database, `rooms/${roomId}/chat`),
    limitToLast(CREW_CONSTANTS.MAX_CHAT_LOAD)
  );
  const unsub = onValue(chatQuery, (snap) => {
    if (snap.exists()) {
      const messages: ChatMessage[] = [];
      snap.forEach((child) => {
        messages.push({ id: child.key!, ...child.val() } as ChatMessage);
      });
      useCrewStore.getState().setChatMessages(messages);
    } else {
      useCrewStore.getState().setChatMessages([]);
    }
  });
  activeListeners.push(() => off(ref(database, `rooms/${roomId}/chat`)));
}

// --- Game state ---
function subscribeGame(roomId: string): void {
  const gameRef = ref(database, `rooms/${roomId}/game`);
  const unsub = onValue(gameRef, (snap) => {
    if (snap.exists()) {
      useCrewStore.getState().setGame(snap.val() as GameState);
    } else {
      useCrewStore.getState().setGame(null);
    }
  });
  activeListeners.push(() => off(gameRef));
}

// --- Presence ---
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

function setupPresence(roomId: string, myUid: string): void {
  const memberOnlineRef = ref(database, `rooms/${roomId}/members/${myUid}/online`);
  const memberStateRef = ref(database, `rooms/${roomId}/members/${myUid}/state`);

  // Set online
  set(memberOnlineRef, true);

  // On disconnect → mark offline
  onDisconnect(memberOnlineRef).set(false);
  onDisconnect(memberStateRef).set('disconnected');

  // Heartbeat to keep connection alive and update state
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  heartbeatInterval = setInterval(() => {
    update(ref(database, `rooms/${roomId}/members/${myUid}`), {
      online: true,
    });
  }, CREW_CONSTANTS.HEARTBEAT_INTERVAL);

  activeListeners.push(() => {
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
    // Mark offline on manual cleanup
    set(memberOnlineRef, false).catch(() => {});
  });
}

/**
 * Send a chat message
 */
export async function sendChatMessage(
  roomId: string,
  uid: string,
  displayName: string,
  text: string
): Promise<void> {
  const { push: pushRef, set: setRef } = await import('firebase/database');
  const chatRef = pushRef(ref(database, `rooms/${roomId}/chat`));
  await setRef(chatRef, {
    uid,
    displayName,
    text,
    type: 'message',
    timestamp: Date.now(),
  });
}

/**
 * Update my member state (studying, idle, etc.)
 */
export async function updateMyState(
  roomId: string,
  uid: string,
  state: CrewMember['state']
): Promise<void> {
  await update(ref(database, `rooms/${roomId}/members/${uid}`), { state });
}
