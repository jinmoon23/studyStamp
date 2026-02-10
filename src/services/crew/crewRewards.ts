import { useSessionStore } from '@/src/stores/sessionStore';
import { useAuthStore } from '@/src/stores/authStore';
import type { StudySession } from '@/src/types';
import type { CrewTimer, RoomMeta, GameState } from '@/src/types/crew';
import { CREW_CONSTANTS } from '@/src/types/crew';

// ============================================
// Crew Rewards Service
// Converts crew room time → personal StudySession
// with 1.5x multiplier for on-chain recording
// ============================================

export interface CrewSessionResult {
  session: StudySession;
  rawDuration: number;
  multipliedDuration: number;
  multiplier: number;
  gameResult: StudySession['gameResult'];
}

/**
 * Calculate total study time accumulated in a crew room
 * Only counts 'study' phases, not breaks
 */
export function calculateCrewStudyTime(
  joinedAt: number,
  timer: CrewTimer,
  roomEndedAt: number
): number {
  // For simplicity: rounds completed × study duration
  // If currently in a study phase, add elapsed time of current phase
  const completedStudyRounds = timer.phase === 'break' || timer.phase === 'idle'
    ? timer.round
    : Math.max(0, timer.round - 1);

  let totalSeconds = completedStudyRounds * CREW_CONSTANTS.STUDY_DURATION;

  // Add current study phase elapsed time if still studying
  if (timer.phase === 'study' && timer.startedAt > 0) {
    const elapsed = Math.floor((roomEndedAt - timer.startedAt) / 1000);
    totalSeconds += Math.min(elapsed, timer.duration);
  }

  return totalSeconds;
}

/**
 * Determine game result and bonus multiplier
 */
export function calculateMultiplier(params: {
  mode: RoomMeta['mode'];
  game: GameState | null;
  myUid: string;
}): { multiplier: number; gameResult: StudySession['gameResult'] } {
  const { mode, game, myUid } = params;

  if (mode === 'classic') {
    return {
      multiplier: CREW_CONSTANTS.GROUP_MULTIPLIER, // 1.5x for classic
      gameResult: 'classic',
    };
  }

  // Impostor mode
  if (!game) {
    return { multiplier: CREW_CONSTANTS.GROUP_MULTIPLIER, gameResult: 'classic' };
  }

  const isImpostor = game.impostorUids?.includes(myUid);
  const ejectedUid = game.voteResult?.ejected;
  const wasImpostor = game.voteResult?.wasImpostor ?? false;

  // Determine who won
  // Crew wins if they eject an impostor
  // Impostor wins if they survive or crew ejects a non-impostor
  const crewWon = ejectedUid && wasImpostor;

  if (isImpostor) {
    // Impostors get base multiplier (no bonus) if they lose
    // If they win (survive), they get 1.3x
    return {
      multiplier: crewWon ? 1.0 : 1.3,
      gameResult: crewWon ? 'crew_win' : 'impostor_win',
    };
  } else {
    // Crew members get bonus if they win
    return {
      multiplier: crewWon ? 1.8 : CREW_CONSTANTS.GROUP_MULTIPLIER,
      gameResult: crewWon ? 'crew_win' : 'impostor_win',
    };
  }
}

/**
 * Convert crew room participation into a personal StudySession
 * Called when user leaves the room or room ends
 */
export function createCrewSession(params: {
  roomId: string;
  roomName: string;
  joinedAt: number;
  timer: CrewTimer;
  mode: RoomMeta['mode'];
  game: GameState | null;
  myUid: string;
}): CrewSessionResult | null {
  const { roomId, roomName, joinedAt, timer, mode, game, myUid } = params;
  const now = Date.now();

  const rawDuration = calculateCrewStudyTime(joinedAt, timer, now);

  // Skip if study time is too short (< 1 minute)
  if (rawDuration < 60) {
    return null;
  }

  const { multiplier, gameResult } = calculateMultiplier({ mode, game, myUid });
  const multipliedDuration = Math.floor(rawDuration * multiplier);

  const session: StudySession = {
    id: `crew_${roomId}_${myUid}_${now}`,
    userId: myUid,
    locationId: `crew_room_${roomId}`,
    locationName: `[Crew] ${roomName}`,
    startTime: joinedAt,
    endTime: now,
    duration: multipliedDuration,
    gpsSnapshots: [], // No GPS in crew mode
    status: 'validated',
    validation: {
      isValid: true,
      checks: {
        durationMatch: true,
        gpsConsistency: true, // N/A for crew
        noMockDetected: true,
        noSpeedAnomaly: true,
        minSamplesReached: true,
        accuracyStable: true,
      },
      failReasons: [],
      validatedAt: now,
    },
    onChain: null,
    createdAt: now,
    crewRoomId: roomId,
    multiplier,
    gameResult,
  };

  return {
    session,
    rawDuration,
    multipliedDuration,
    multiplier,
    gameResult,
  };
}

/**
 * Save crew session to session store and update user stats
 */
export function saveCrewSession(result: CrewSessionResult): void {
  const { session } = result;

  // Add to session store
  const sessionStore = useSessionStore.getState();
  sessionStore.setCurrentSession(session);
  sessionStore.endSession();

  // Update user stats
  const authStore = useAuthStore.getState();
  if (authStore.user) {
    const newTotal = (authStore.user.totalStudySeconds ?? 0) + session.duration;
    authStore.updateUser({ totalStudySeconds: newTotal });
  }
}
