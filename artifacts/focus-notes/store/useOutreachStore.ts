import { create } from 'zustand';
import * as Haptics from 'expo-haptics';
import { OutreachEntry } from '@/lib/types';
import { generateId } from '@/lib/generateId';
import {
  getAllOutreach,
  insertOutreach,
  updateOutreach,
  deleteOutreach,
} from '@/lib/database';

interface OutreachStore {
  entries: OutreachEntry[];
  isLoaded: boolean;
  load: () => Promise<void>;
  addEntry: (person_name: string, category: string, notes?: string, date?: number, company?: string) => Promise<void>;
  logContactToday: (id: string) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
}

export const useOutreachStore = create<OutreachStore>((set) => ({
  entries: [],
  isLoaded: false,

  load: async () => {
    const entries = await getAllOutreach();
    set({ entries, isLoaded: true });
  },

  addEntry: async (person_name, category, notes, date, company) => {
    const entry: OutreachEntry = {
      id: generateId(),
      person_name,
      company: company ?? null,
      category,
      date_contacted: date ?? Date.now(),
      notes: notes ?? null,
      notion_synced: 0,
    };
    await insertOutreach(entry);
    set(s => ({
      entries: [entry, ...s.entries].sort((a, b) => b.date_contacted - a.date_contacted),
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  logContactToday: async (id) => {
    const now = Date.now();
    await updateOutreach(id, { date_contacted: now });
    set(s => ({
      entries: s.entries
        .map(e => e.id === id ? { ...e, date_contacted: now } : e)
        .sort((a, b) => b.date_contacted - a.date_contacted),
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },

  deleteEntry: async (id) => {
    await deleteOutreach(id);
    set(s => ({ entries: s.entries.filter(e => e.id !== id) }));
  },
}));
