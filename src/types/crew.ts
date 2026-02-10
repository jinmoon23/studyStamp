// ============================================
// Study Crew Types
// ============================================

// --- Room ---
export type RoomMode = 'classic' | 'impostor';
export type RoomStatus = 'waiting' | 'studying' | 'break' | 'meeting' | 'voting' | 'ended';

export interface RoomMeta {
  hostUid: string;
  mode: RoomMode;
  maxPlayers: number; // 2-6
  status: RoomStatus;
  createdAt: number;
  inviteCode: string;
  roomName: string;
}

// --- Member ---
export type MemberState = 'studying' | 'idle' | 'distracted' | 'disconnected';
export type MemberRole = 'crew' | 'impostor' | null;

export interface CrewMember {
  uid: string;
  displayName: string;
  photoURL: string | null;
  avatarId: string;
  seatIndex: number; // 0-5
  role: MemberRole;
  state: MemberState;
  joinedAt: number;
  online: boolean;
}

// --- Timer ---
export type TimerPhase = 'study' | 'break' | 'idle';

export interface CrewTimer {
  phase: TimerPhase;
  startedAt: number; // server timestamp
  duration: number; // seconds (1500 for study, 300 for break)
  round: number;
  totalRounds: number;
}

// --- Chat ---
export type ChatMessageType = 'message' | 'system' | 'meeting_call';

export interface ChatMessage {
  id: string;
  uid: string;
  displayName: string;
  text: string;
  type: ChatMessageType;
  timestamp: number;
}

// --- Game (Impostor Mode) ---
export type DistractionTaskType = 'swipe' | 'tap' | 'hold';

export interface DistractionTask {
  taskType: DistractionTaskType;
  completed: boolean;
  deadline: number;
}

export interface VoteResult {
  ejected: string | null; // uid or null (skip)
  wasImpostor: boolean;
}

export interface GameState {
  impostorUids: string[];
  meetingCalledBy: string | null;
  votes: Record<string, string>; // voterUid → votedForUid
  voteResult: VoteResult | null;
  distractionTasks: Record<string, DistractionTask>;
}

// --- Full Room Data ---
export interface Room {
  meta: RoomMeta;
  timer: CrewTimer;
  members: Record<string, CrewMember>;
  chat: Record<string, ChatMessage>;
  game: GameState | null;
}

// --- Matchmaking ---
export interface MatchmakingEntry {
  uid: string;
  displayName: string;
  mode: RoomMode;
  joinedAt: number;
}

// --- Room Preview (for lobby list) ---
export interface RoomPreview {
  roomId: string;
  roomName: string;
  hostName: string;
  mode: RoomMode;
  status: RoomStatus;
  memberCount: number;
  maxPlayers: number;
  createdAt: number;
}

// --- Constants ---
export const CREW_CONSTANTS = {
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 6,
  STUDY_DURATION: 25 * 60, // 25 min in seconds
  BREAK_DURATION: 5 * 60,  // 5 min in seconds
  DEFAULT_ROUNDS: 4,
  MEETING_COOLDOWN: 3 * 60 * 1000, // 3 min cooldown in ms
  MATCHMAKING_TIMEOUT: 60 * 1000, // 60s queue timeout
  HEARTBEAT_INTERVAL: 5 * 1000, // 5s
  DISCONNECT_THRESHOLD: 30 * 1000, // 30s
  MAX_CHAT_LOAD: 50,
  GROUP_MULTIPLIER: 1.5, // 1.5x study time for on-chain
  IMPOSTOR_THRESHOLD_SMALL: 1, // 2-4 players → 1 impostor
  IMPOSTOR_THRESHOLD_LARGE: 2, // 5-6 players → 2 impostors
} as const;
