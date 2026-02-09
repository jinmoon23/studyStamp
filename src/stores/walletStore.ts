import { create } from 'zustand';

interface WalletState {
  // Connection
  isConnected: boolean;
  address: string | null;
  chainId: number | null;

  // Transaction state
  isPendingTx: boolean;
  lastTxHash: string | null;
  txError: string | null;

  // Actions
  setConnected: (address: string, chainId: number) => void;
  setDisconnected: () => void;
  setTxPending: (pending: boolean) => void;
  setTxResult: (hash: string | null, error: string | null) => void;
  clearTxState: () => void;
  reset: () => void;
}

export const useWalletStore = create<WalletState>()((set) => ({
  isConnected: false,
  address: null,
  chainId: null,
  isPendingTx: false,
  lastTxHash: null,
  txError: null,

  setConnected: (address, chainId) =>
    set({ isConnected: true, address, chainId }),

  setDisconnected: () =>
    set({ isConnected: false, address: null, chainId: null }),

  setTxPending: (pending) =>
    set({ isPendingTx: pending, txError: null }),

  setTxResult: (hash, error) =>
    set({ lastTxHash: hash, txError: error, isPendingTx: false }),

  clearTxState: () =>
    set({ isPendingTx: false, lastTxHash: null, txError: null }),

  reset: () =>
    set({
      isConnected: false,
      address: null,
      chainId: null,
      isPendingTx: false,
      lastTxHash: null,
      txError: null,
    }),
}));
