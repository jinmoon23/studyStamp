import { database } from '@/src/config/firebase';
import {
  ref,
  set,
  get,
  remove,
  onValue,
  off,
} from 'firebase/database';
import { createRoom } from './roomService';
import { useCrewStore } from '@/src/stores/crewStore';
import type { RoomMode, MatchmakingEntry } from '@/src/types/crew';
import { CREW_CONSTANTS } from '@/src/types/crew';

// ============================================
// Matchmaking Service
// Random queue-based matching
// ============================================

let matchmakingListener: (() => void) | null = null;
let matchmakingTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Join the matchmaking queue
 * When enough players are found, auto-creates a room
 */
export async function joinMatchmakingQueue(params: {
  uid: string;
  displayName: string;
  photoURL: string | null;
  mode: RoomMode;
}): Promise<void> {
  const { uid, displayName, photoURL, mode } = params;

  useCrewStore.getState().setMatchmaking(true);

  const entry: MatchmakingEntry = {
    uid,
    displayName,
    mode,
    joinedAt: Date.now(),
  };

  // Write to queue
  await set(ref(database, `matchmaking/queue/${uid}`), entry);

  // Listen for queue changes
  const queueRef = ref(database, 'matchmaking/queue');
  const unsub = onValue(queueRef, async (snap) => {
    if (!snap.exists()) return;

    const entries: (MatchmakingEntry & { key: string })[] = [];
    snap.forEach((child) => {
      const val = child.val() as MatchmakingEntry;
      if (val.mode === mode) {
        entries.push({ ...val, key: child.key! });
      }
    });

    // Need at least 2 players to start
    if (entries.length >= CREW_CONSTANTS.MIN_PLAYERS) {
      // Check if I'm the "first" in queue (lowest joinedAt) → I create the room
      entries.sort((a, b) => a.joinedAt - b.joinedAt);
      if (entries[0].uid === uid) {
        await createMatchedRoom(entries.slice(0, CREW_CONSTANTS.MAX_PLAYERS), mode, photoURL);
      }
    }
  });

  matchmakingListener = () => {
    off(queueRef);
  };

  // Auto-cancel after timeout
  matchmakingTimeout = setTimeout(() => {
    leaveMatchmakingQueue(uid);
  }, CREW_CONSTANTS.MATCHMAKING_TIMEOUT);
}

/**
 * Create room from matched players and clean up queue
 */
async function createMatchedRoom(
  players: (MatchmakingEntry & { key: string })[],
  mode: RoomMode,
  hostPhotoURL: string | null
): Promise<void> {
  const host = players[0];

  // Create room
  const roomId = await createRoom({
    hostUid: host.uid,
    hostName: host.displayName,
    hostPhotoURL: hostPhotoURL,
    roomName: `Study Crew #${Math.floor(Math.random() * 9000) + 1000}`,
    mode,
  });

  // Write matched room ID to each player's queue entry so they know where to go
  for (const player of players) {
    await set(ref(database, `matchmaking/matched/${player.uid}`), {
      roomId,
      matchedAt: Date.now(),
    });
  }

  // Remove all matched players from queue
  for (const player of players) {
    await remove(ref(database, `matchmaking/queue/${player.uid}`));
  }
}

/**
 * Listen for match result (called by non-host players)
 */
export function listenForMatch(
  uid: string,
  onMatched: (roomId: string) => void
): () => void {
  const matchRef = ref(database, `matchmaking/matched/${uid}`);
  const unsub = onValue(matchRef, async (snap) => {
    if (snap.exists()) {
      const { roomId } = snap.val();
      onMatched(roomId);
      // Clean up match entry
      await remove(matchRef);
      leaveMatchmakingQueue(uid);
    }
  });

  return () => off(matchRef);
}

/**
 * Leave matchmaking queue
 */
export async function leaveMatchmakingQueue(uid: string): Promise<void> {
  if (matchmakingListener) {
    matchmakingListener();
    matchmakingListener = null;
  }
  if (matchmakingTimeout) {
    clearTimeout(matchmakingTimeout);
    matchmakingTimeout = null;
  }

  await remove(ref(database, `matchmaking/queue/${uid}`)).catch(() => {});
  await remove(ref(database, `matchmaking/matched/${uid}`)).catch(() => {});
  useCrewStore.getState().setMatchmaking(false);
}
