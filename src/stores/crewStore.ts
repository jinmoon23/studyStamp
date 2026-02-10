import { create } from 'zustand';
import type {
  ChatMessage,
  CrewMember,
  CrewTimer,
  GameState,
  MemberRole,
  RoomMeta,
  RoomPreview,
  TimerPhase,
} from '@/src/types/crew';

interface CrewState {
  // Current room
  roomId: string | null;
  meta: RoomMeta | null;
  members: Record<string, CrewMember>;
  timer: CrewTimer | null;
  chat: ChatMessage[];
  game: GameState | null;

  // My state
  myRole: MemberRole;
  myUid: string | null;

  // Lobby
  publicRooms: RoomPreview[];
  isMatchmaking: boolean;

  // Actions – Room
  setRoom: (roomId: string, meta: RoomMeta) => void;
  clearRoom: () => void;
  setMeta: (meta: RoomMeta) => void;

  // Actions – Members
  setMembers: (members: Record<string, CrewMember>) => void;
  updateMember: (uid: string, updates: Partial<CrewMember>) => void;
  removeMember: (uid: string) => void;

  // Actions – Timer
  setTimer: (timer: CrewTimer) => void;
  updateTimerPhase: (phase: TimerPhase, startedAt: number, duration: number) => void;

  // Actions – Chat
  addChatMessage: (msg: ChatMessage) => void;
  setChatMessages: (msgs: ChatMessage[]) => void;

  // Actions – Game
  setGame: (game: GameState | null) => void;
  setMyRole: (role: MemberRole) => void;

  // Actions – Lobby
  setPublicRooms: (rooms: RoomPreview[]) => void;
  setMatchmaking: (active: boolean) => void;

  // Actions – Identity
  setMyUid: (uid: string) => void;
}

const initialTimer: CrewTimer = {
  phase: 'idle',
  startedAt: 0,
  duration: 0,
  round: 0,
  totalRounds: 4,
};

export const useCrewStore = create<CrewState>()((set) => ({
  roomId: null,
  meta: null,
  members: {},
  timer: null,
  chat: [],
  game: null,
  myRole: null,
  myUid: null,
  publicRooms: [],
  isMatchmaking: false,

  setRoom: (roomId, meta) =>
    set({ roomId, meta, members: {}, timer: initialTimer, chat: [], game: null, myRole: null }),

  clearRoom: () =>
    set({ roomId: null, meta: null, members: {}, timer: null, chat: [], game: null, myRole: null }),

  setMeta: (meta) => set({ meta }),

  setMembers: (members) => set({ members }),

  updateMember: (uid, updates) =>
    set((state) => ({
      members: {
        ...state.members,
        [uid]: state.members[uid] ? { ...state.members[uid], ...updates } : (undefined as any),
      },
    })),

  removeMember: (uid) =>
    set((state) => {
      const { [uid]: _, ...rest } = state.members;
      return { members: rest };
    }),

  setTimer: (timer) => set({ timer }),

  updateTimerPhase: (phase, startedAt, duration) =>
    set((state) => ({
      timer: state.timer
        ? { ...state.timer, phase, startedAt, duration }
        : { phase, startedAt, duration, round: 1, totalRounds: 4 },
    })),

  addChatMessage: (msg) =>
    set((state) => ({
      chat: [...state.chat.slice(-49), msg], // keep last 50
    })),

  setChatMessages: (msgs) => set({ chat: msgs }),

  setGame: (game) => set({ game }),

  setMyRole: (role) => set({ myRole: role }),

  setPublicRooms: (rooms) => set({ publicRooms: rooms }),

  setMatchmaking: (active) => set({ isMatchmaking: active }),

  setMyUid: (uid) => set({ myUid: uid }),
}));
