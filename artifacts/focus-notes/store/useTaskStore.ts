import { create } from 'zustand';
import * as Haptics from 'expo-haptics';
import { Task, BrainDump, TaskQuadrant } from '@/lib/types';
import { generateId } from '@/lib/generateId';
import {
  getAllTasks,
  insertTask,
  updateTask,
  getAllBrainDumps,
  insertBrainDump,
  deleteBrainDump as dbDeleteBrainDump,
  getTodayCompletedTasks,
  archiveOldCompleted,
  updateAgeStates,
  getCompletedAndArchivedTasks,
} from '@/lib/database';

interface TaskStore {
  tasks: Task[];
  brainDumps: BrainDump[];
  todayCompleted: Task[];
  historyTasks: Task[];
  isLoaded: boolean;

  load: () => Promise<void>;
  loadHistory: () => Promise<void>;
  runMaintenance: (agingDays?: number, fadedDays?: number) => Promise<void>;

  addBrainDump: (text: string) => Promise<void>;
  deleteBrainDump: (id: string) => Promise<void>;
  moveToTask: (brainDumpId: string, quadrant: TaskQuadrant) => Promise<void>;

  addTask: (text: string, quadrant: TaskQuadrant) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  archiveTask: (id: string) => Promise<void>;
  updateTaskQuadrant: (id: string, quadrant: TaskQuadrant) => Promise<void>;
  toggleToday: (id: string) => Promise<void>;
  markStillRelevant: (id: string) => Promise<void>;
  refreshTodayCompleted: () => Promise<void>;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  brainDumps: [],
  todayCompleted: [],
  historyTasks: [],
  isLoaded: false,

  load: async () => {
    const [tasks, brainDumps, todayCompleted] = await Promise.all([
      getAllTasks(),
      getAllBrainDumps(),
      getTodayCompletedTasks(),
    ]);
    set({ tasks, brainDumps, todayCompleted, isLoaded: true });
  },

  loadHistory: async () => {
    const historyTasks = await getCompletedAndArchivedTasks();
    set({ historyTasks });
  },

  runMaintenance: async (agingDays = 7, fadedDays = 14) => {
    await archiveOldCompleted();
    await updateAgeStates(agingDays, fadedDays);
    await get().load();
  },

  addBrainDump: async (text) => {
    const dump: BrainDump = {
      id: generateId(),
      text: text.trim(),
      created_at: Date.now(),
      notion_synced: 0,
    };
    await insertBrainDump(dump);
    set(s => ({ brainDumps: [dump, ...s.brainDumps].slice(0, 20) }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  deleteBrainDump: async (id) => {
    await dbDeleteBrainDump(id);
    set(s => ({ brainDumps: s.brainDumps.filter(d => d.id !== id) }));
  },

  moveToTask: async (brainDumpId, quadrant) => {
    const dump = get().brainDumps.find(d => d.id === brainDumpId);
    if (!dump) return;
    const now = Date.now();
    const task: Task = {
      id: generateId(),
      text: dump.text,
      status: 'active',
      quadrant,
      created_at: now,
      completed_at: null,
      last_touched_at: now,
      age_state: 'fresh',
      is_today: 0,
      notion_synced: 0,
    };
    await insertTask(task);
    await dbDeleteBrainDump(brainDumpId);
    set(s => ({
      tasks: [task, ...s.tasks],
      brainDumps: s.brainDumps.filter(d => d.id !== brainDumpId),
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  addTask: async (text, quadrant) => {
    const now = Date.now();
    const task: Task = {
      id: generateId(),
      text: text.trim(),
      status: 'active',
      quadrant,
      created_at: now,
      completed_at: null,
      last_touched_at: now,
      age_state: 'fresh',
      is_today: 0,
      notion_synced: 0,
    };
    await insertTask(task);
    set(s => ({ tasks: [task, ...s.tasks] }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  completeTask: async (id) => {
    const now = Date.now();
    await updateTask(id, { status: 'completed', completed_at: now, last_touched_at: now });
    set(s => ({
      tasks: s.tasks.filter(t => t.id !== id),
    }));
    await get().refreshTodayCompleted();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },

  archiveTask: async (id) => {
    await updateTask(id, { status: 'archived' });
    set(s => ({ tasks: s.tasks.filter(t => t.id !== id) }));
  },

  updateTaskQuadrant: async (id, quadrant) => {
    const now = Date.now();
    await updateTask(id, { quadrant, last_touched_at: now, age_state: 'fresh' });
    set(s => ({
      tasks: s.tasks.map(t =>
        t.id === id ? { ...t, quadrant, last_touched_at: now, age_state: 'fresh' } : t
      ),
    }));
  },

  toggleToday: async (id) => {
    const task = get().tasks.find(t => t.id === id);
    if (!task) return;
    const newVal = task.is_today ? 0 : 1;
    await updateTask(id, { is_today: newVal });
    set(s => ({
      tasks: s.tasks.map(t => t.id === id ? { ...t, is_today: newVal } : t),
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  markStillRelevant: async (id) => {
    const now = Date.now();
    await updateTask(id, { last_touched_at: now, age_state: 'fresh' });
    set(s => ({
      tasks: s.tasks.map(t =>
        t.id === id ? { ...t, last_touched_at: now, age_state: 'fresh' } : t
      ),
    }));
  },

  refreshTodayCompleted: async () => {
    const todayCompleted = await getTodayCompletedTasks();
    set({ todayCompleted });
  },
}));
