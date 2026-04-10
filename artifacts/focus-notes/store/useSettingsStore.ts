import { create } from 'zustand';
import { AppSettings } from '@/lib/types';
import { getAllSettings, setSetting } from '@/lib/database';

interface SettingsStore {
  settings: AppSettings;
  isLoaded: boolean;
  load: () => Promise<void>;
  updateSetting: (key: keyof AppSettings, value: string) => Promise<void>;
  getAgingDays: () => number;
  getFadedDays: () => number;
}

const DEFAULTS: AppSettings = {
  notion_token: '',
  tasks_database_id: '',
  brain_dumps_page_id: '',
  daily_wrapup_page_id: '',
  aging_days: '7',
  faded_days: '14',
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULTS,
  isLoaded: false,

  load: async () => {
    const raw = await getAllSettings();
    set({
      settings: { ...DEFAULTS, ...raw } as AppSettings,
      isLoaded: true,
    });
  },

  updateSetting: async (key, value) => {
    await setSetting(key, value);
    set(s => ({ settings: { ...s.settings, [key]: value } }));
  },

  getAgingDays: () => {
    const val = parseInt(get().settings.aging_days ?? '7', 10);
    return isNaN(val) ? 7 : val;
  },

  getFadedDays: () => {
    const val = parseInt(get().settings.faded_days ?? '14', 10);
    return isNaN(val) ? 14 : val;
  },
}));
