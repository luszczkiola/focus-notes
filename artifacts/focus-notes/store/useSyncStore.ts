import { create } from 'zustand';
import { SyncStatus } from '@/lib/notionSync';

interface SyncStore {
  status: SyncStatus;
  lastSynced: number | null;
  setStatus: (s: SyncStatus) => void;
}

export const useSyncStore = create<SyncStore>(set => ({
  status: 'idle',
  lastSynced: null,
  setStatus: (status) => set(s => ({
    status,
    lastSynced: status === 'synced' ? Date.now() : s.lastSynced,
  })),
}));
