import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task, BrainDump, OutreachEntry, DailyWrapUp } from './types';

const KEYS = {
  tasks: '@fn/tasks',
  brainDumps: '@fn/brain_dumps',
  outreach: '@fn/outreach',
  settings: '@fn/settings',
  wrapups: '@fn/wrapups',
};

// ── Generic helpers ─────────────────────────────────────────────────────────

async function readJson<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

async function writeJson<T>(key: string, data: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Storage write failed', e);
  }
}

async function readMap(key: string): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

async function writeMap(key: string, data: Record<string, string>): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Storage write failed', e);
  }
}

// ── Tasks ────────────────────────────────────────────────────────────────────

export async function getAllTasks(): Promise<Task[]> {
  const tasks = await readJson<Task>(KEYS.tasks);
  return tasks.filter(t => t.status !== 'archived');
}

export async function insertTask(task: Task): Promise<void> {
  const tasks = await readJson<Task>(KEYS.tasks);
  const idx = tasks.findIndex(t => t.id === task.id);
  if (idx >= 0) tasks[idx] = task;
  else tasks.unshift(task);
  await writeJson(KEYS.tasks, tasks);
}

export async function updateTask(id: string, fields: Partial<Task>): Promise<void> {
  const tasks = await readJson<Task>(KEYS.tasks);
  const idx = tasks.findIndex(t => t.id === id);
  if (idx < 0) return;
  tasks[idx] = { ...tasks[idx], ...fields };
  await writeJson(KEYS.tasks, tasks);
}

export async function archiveOldCompleted(): Promise<void> {
  const cutoff = Date.now() - 86400000;
  const tasks = await readJson<Task>(KEYS.tasks);
  let changed = false;
  for (const t of tasks) {
    if (t.status === 'completed' && t.completed_at && t.completed_at < cutoff) {
      t.status = 'archived';
      changed = true;
    }
  }
  if (changed) await writeJson(KEYS.tasks, tasks);
}

export async function updateAgeStates(agingDays = 7, fadedDays = 14): Promise<void> {
  const now = Date.now();
  const agingCutoff = now - agingDays * 86400000;
  const fadedCutoff = now - fadedDays * 86400000;
  const tasks = await readJson<Task>(KEYS.tasks);
  let changed = false;
  for (const t of tasks) {
    if (t.status !== 'active') continue;
    if (t.last_touched_at < fadedCutoff && t.age_state !== 'faded') {
      t.age_state = 'faded';
      changed = true;
    } else if (t.last_touched_at < agingCutoff && t.age_state === 'fresh') {
      t.age_state = 'aging';
      changed = true;
    }
  }
  if (changed) await writeJson(KEYS.tasks, tasks);
}

export async function getTodayCompletedTasks(): Promise<Task[]> {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const midnight = d.getTime();
  const tasks = await readJson<Task>(KEYS.tasks);
  return tasks.filter(t => t.status === 'completed' && t.completed_at && t.completed_at >= midnight);
}

export async function getUnsyncedTasks(): Promise<Task[]> {
  const tasks = await readJson<Task>(KEYS.tasks);
  return tasks.filter(t => t.status === 'archived' && !t.notion_synced);
}

export async function getCompletedAndArchivedTasks(): Promise<Task[]> {
  const tasks = await readJson<Task>(KEYS.tasks);
  return tasks.filter(t => (t.status === 'completed' || t.status === 'archived') && t.completed_at);
}

// ── Brain dumps ──────────────────────────────────────────────────────────────

export async function getAllBrainDumps(): Promise<BrainDump[]> {
  const dumps = await readJson<BrainDump>(KEYS.brainDumps);
  return dumps.slice(0, 20);
}

export async function insertBrainDump(dump: BrainDump): Promise<void> {
  const dumps = await readJson<BrainDump>(KEYS.brainDumps);
  dumps.unshift(dump);
  await writeJson(KEYS.brainDumps, dumps.slice(0, 50));
}

export async function deleteBrainDump(id: string): Promise<void> {
  const dumps = await readJson<BrainDump>(KEYS.brainDumps);
  await writeJson(KEYS.brainDumps, dumps.filter(d => d.id !== id));
}

export async function getUnsyncedBrainDumps(): Promise<BrainDump[]> {
  const dumps = await readJson<BrainDump>(KEYS.brainDumps);
  return dumps.filter(d => !d.notion_synced);
}

export async function updateBrainDumpSynced(id: string, synced: number): Promise<void> {
  const dumps = await readJson<BrainDump>(KEYS.brainDumps);
  const idx = dumps.findIndex(d => d.id === id);
  if (idx < 0) return;
  dumps[idx] = { ...dumps[idx], notion_synced: synced };
  await writeJson(KEYS.brainDumps, dumps);
}

// ── Outreach ─────────────────────────────────────────────────────────────────

export async function getAllOutreach(): Promise<OutreachEntry[]> {
  return readJson<OutreachEntry>(KEYS.outreach);
}

export async function insertOutreach(entry: OutreachEntry): Promise<void> {
  const entries = await readJson<OutreachEntry>(KEYS.outreach);
  const idx = entries.findIndex(e => e.id === entry.id);
  if (idx >= 0) entries[idx] = entry;
  else entries.unshift(entry);
  await writeJson(KEYS.outreach, entries);
}

export async function updateOutreach(id: string, fields: Partial<OutreachEntry>): Promise<void> {
  const entries = await readJson<OutreachEntry>(KEYS.outreach);
  const idx = entries.findIndex(e => e.id === id);
  if (idx < 0) return;
  entries[idx] = { ...entries[idx], ...fields };
  await writeJson(KEYS.outreach, entries);
}

export async function deleteOutreach(id: string): Promise<void> {
  const entries = await readJson<OutreachEntry>(KEYS.outreach);
  await writeJson(KEYS.outreach, entries.filter(e => e.id !== id));
}

// ── Settings ─────────────────────────────────────────────────────────────────

export async function getAllSettings(): Promise<Record<string, string>> {
  return readMap(KEYS.settings);
}

export async function setSetting(key: string, value: string): Promise<void> {
  const settings = await readMap(KEYS.settings);
  settings[key] = value;
  await writeMap(KEYS.settings, settings);
}

// ── Wrap-ups ─────────────────────────────────────────────────────────────────

export async function saveDailyWrapUp(wrapup: DailyWrapUp): Promise<void> {
  const wrapups = await readJson<DailyWrapUp>(KEYS.wrapups);
  const idx = wrapups.findIndex(w => w.date === wrapup.date);
  if (idx >= 0) wrapups[idx] = wrapup;
  else wrapups.unshift(wrapup);
  await writeJson(KEYS.wrapups, wrapups.slice(0, 90));
}

export async function getDailyWrapUps(): Promise<DailyWrapUp[]> {
  return readJson<DailyWrapUp>(KEYS.wrapups);
}

export async function getUnsyncedWrapUps(): Promise<DailyWrapUp[]> {
  const wrapups = await readJson<DailyWrapUp>(KEYS.wrapups);
  return wrapups.filter(w => !w.notion_synced && w.tasks_completed_count > 0);
}

export async function updateWrapUpSynced(date: string, synced: number): Promise<void> {
  const wrapups = await readJson<DailyWrapUp>(KEYS.wrapups);
  const idx = wrapups.findIndex(w => w.date === date);
  if (idx < 0) return;
  wrapups[idx] = { ...wrapups[idx], notion_synced: synced };
  await writeJson(KEYS.wrapups, wrapups);
}

// ── No-op init (for compatibility) ──────────────────────────────────────────
export function initializeDatabase(): void {}
