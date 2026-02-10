import { database } from '@/src/config/firebase';
import { ref, update, get, set } from 'firebase/database';
import { sendSystemMessage } from './roomService';
import type { GameState, DistractionTask, DistractionTaskType, VoteResult } from '@/src/types/crew';
import { CREW_CONSTANTS } from '@/src/types/crew';

// ============================================
// Impostor Game Engine
// Role assignment, distraction tasks, voting
// ============================================

/**
 * Assign impostor roles randomly
 * 2-4 players → 1 impostor
 * 5-6 players → 2 impostors
 */
export async function assignRoles(roomId: string): Promise<string[]> {
  const membersSnap = await get(ref(database, `rooms/${roomId}/members`));
  if (!membersSnap.exists()) return [];

  const uids: string[] = [];
  membersSnap.forEach((child) => {
    uids.push(child.key!);
  });

  const count = uids.length;
  const impostorCount = count >= 5
    ? CREW_CONSTANTS.IMPOSTOR_THRESHOLD_LARGE
    : CREW_CONSTANTS.IMPOSTOR_THRESHOLD_SMALL;

  // Shuffle and pick impostors
  const shuffled = [...uids].sort(() => Math.random() - 0.5);
  const impostorUids = shuffled.slice(0, impostorCount);

  // Write roles to each member (only their own role is readable via security rules)
  const memberUpdates: Record<string, any> = {};
  for (const uid of uids) {
    const role = impostorUids.includes(uid) ? 'impostor' : 'crew';
    memberUpdates[`${uid}/role`] = role;
  }
  await update(ref(database, `rooms/${roomId}/members`), memberUpdates);

  // Write game state
  const gameState: GameState = {
    impostorUids,
    meetingCalledBy: null,
    votes: {},
    voteResult: null,
    distractionTasks: {},
  };
  await set(ref(database, `rooms/${roomId}/game`), gameState);

  return impostorUids;
}

/**
 * Generate a distraction task for an impostor
 */
export async function generateDistractionTask(
  roomId: string,
  uid: string
): Promise<DistractionTask> {
  const taskTypes: DistractionTaskType[] = ['swipe', 'tap', 'hold'];
  const taskType = taskTypes[Math.floor(Math.random() * taskTypes.length)];

  const task: DistractionTask = {
    taskType,
    completed: false,
    deadline: Date.now() + 30 * 1000, // 30 seconds to complete
  };

  await set(ref(database, `rooms/${roomId}/game/distractionTasks/${uid}`), task);
  return task;
}

/**
 * Mark a distraction task as completed
 */
export async function completeDistractionTask(
  roomId: string,
  uid: string
): Promise<void> {
  await update(ref(database, `rooms/${roomId}/game/distractionTasks/${uid}`), {
    completed: true,
  });
}

/**
 * Call an emergency meeting
 */
export async function callEmergencyMeeting(
  roomId: string,
  callerUid: string,
  callerName: string
): Promise<boolean> {
  // Check cooldown (game-level, not per-user for simplicity)
  const gameSnap = await get(ref(database, `rooms/${roomId}/game`));
  if (!gameSnap.exists()) return false;

  await update(ref(database, `rooms/${roomId}/game`), {
    meetingCalledBy: callerUid,
    votes: {},
    voteResult: null,
  });

  // Pause the room
  await update(ref(database, `rooms/${roomId}/meta`), { status: 'meeting' });

  await sendSystemMessage(roomId, `🚨 ${callerName}님이 긴급회의를 소집했습니다!`);
  return true;
}

/**
 * Cast a vote during emergency meeting
 */
export async function castVote(
  roomId: string,
  voterUid: string,
  votedForUid: string // 'skip' for skip vote
): Promise<void> {
  await set(ref(database, `rooms/${roomId}/game/votes/${voterUid}`), votedForUid);
}

/**
 * Tally votes and determine result
 * Returns null if not all votes are in yet
 */
export async function tallyVotes(roomId: string): Promise<VoteResult | null> {
  const [gameSnap, membersSnap] = await Promise.all([
    get(ref(database, `rooms/${roomId}/game`)),
    get(ref(database, `rooms/${roomId}/members`)),
  ]);

  if (!gameSnap.exists() || !membersSnap.exists()) return null;

  const game = gameSnap.val() as GameState;
  const votes = game.votes || {};

  // Count online members
  const onlineUids: string[] = [];
  membersSnap.forEach((child) => {
    const member = child.val();
    if (member.online && member.state !== 'disconnected') {
      onlineUids.push(child.key!);
    }
  });

  // Check if all online members have voted
  const voteCount = Object.keys(votes).length;
  if (voteCount < onlineUids.length) {
    return null; // Still waiting
  }

  // Count votes per target
  const voteCounts: Record<string, number> = {};
  for (const votedFor of Object.values(votes)) {
    voteCounts[votedFor] = (voteCounts[votedFor] || 0) + 1;
  }

  // Find max votes (excluding 'skip')
  let maxVotes = 0;
  let ejectedUid: string | null = null;
  let tie = false;

  for (const [uid, count] of Object.entries(voteCounts)) {
    if (uid === 'skip') continue;
    if (count > maxVotes) {
      maxVotes = count;
      ejectedUid = uid;
      tie = false;
    } else if (count === maxVotes) {
      tie = true;
    }
  }

  // Skip votes count
  const skipVotes = voteCounts['skip'] || 0;

  // Tie or skip majority → no ejection
  if (tie || skipVotes >= maxVotes) {
    ejectedUid = null;
  }

  // Check if ejected was impostor
  const wasImpostor = ejectedUid ? game.impostorUids.includes(ejectedUid) : false;

  const result: VoteResult = {
    ejected: ejectedUid,
    wasImpostor,
  };

  // Write result
  await update(ref(database, `rooms/${roomId}/game`), {
    voteResult: result,
    meetingCalledBy: null,
  });

  // Update room status back to voting (for reveal animation)
  await update(ref(database, `rooms/${roomId}/meta`), { status: 'voting' });

  // Send result message
  if (ejectedUid) {
    const memberSnap = await get(ref(database, `rooms/${roomId}/members/${ejectedUid}`));
    const name = memberSnap.exists() ? memberSnap.val().displayName : 'Unknown';
    const roleText = wasImpostor ? '임포스터였습니다!' : '크루원이었습니다...';
    await sendSystemMessage(roomId, `${name}님이 추방되었습니다. ${name}님은 ${roleText}`);
  } else {
    await sendSystemMessage(roomId, '아무도 추방되지 않았습니다.');
  }

  return result;
}

/**
 * Resume study after voting
 */
export async function resumeAfterVoting(roomId: string): Promise<void> {
  await update(ref(database, `rooms/${roomId}/meta`), { status: 'studying' });
  await update(ref(database, `rooms/${roomId}/game`), {
    meetingCalledBy: null,
    votes: {},
    voteResult: null,
  });
}

/**
 * Check win condition after a vote
 * - All impostors ejected → Crew wins
 * - Impostors equal or outnumber crew → Impostor wins
 */
export async function checkWinCondition(roomId: string): Promise<'crew_win' | 'impostor_win' | 'continue'> {
  const [gameSnap, membersSnap] = await Promise.all([
    get(ref(database, `rooms/${roomId}/game`)),
    get(ref(database, `rooms/${roomId}/members`)),
  ]);

  if (!gameSnap.exists() || !membersSnap.exists()) return 'continue';

  const game = gameSnap.val() as GameState;

  // Count remaining (non-ejected, online) players by role
  let crewCount = 0;
  let impostorCount = 0;

  membersSnap.forEach((child) => {
    const member = child.val();
    const uid = child.key!;
    if (member.state === 'disconnected') return;
    // Check if ejected via voteResult
    if (game.voteResult?.ejected === uid) return;

    if (game.impostorUids.includes(uid)) {
      impostorCount++;
    } else {
      crewCount++;
    }
  });

  if (impostorCount === 0) {
    await sendSystemMessage(roomId, '🎉 크루원 승리! 모든 임포스터를 찾아냈습니다!');
    return 'crew_win';
  }

  if (impostorCount >= crewCount) {
    await sendSystemMessage(roomId, '😈 임포스터 승리! 임포스터가 크루원을 압도했습니다!');
    return 'impostor_win';
  }

  return 'continue';
}
