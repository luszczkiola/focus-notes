export type TaskStatus = 'active' | 'completed' | 'archived';
export type TaskQuadrant =
  | 'urgent_important'
  | 'not_urgent_important'
  | 'urgent_not_important'
  | 'not_urgent_not_important'
  | 'unsorted';
export type AgeState = 'fresh' | 'aging' | 'faded';

export interface Task {
  id: string;
  text: string;
  status: TaskStatus;
  quadrant: TaskQuadrant;
  created_at: number;
  completed_at: number | null;
  last_touched_at: number;
  age_state: AgeState;
  is_today: number;
  notion_synced: number;
}

export interface BrainDump {
  id: string;
  text: string;
  created_at: number;
  notion_synced: number;
}

export interface OutreachEntry {
  id: string;
  person_name: string;
  company: string | null;
  category: string;
  date_contacted: number;
  notes: string | null;
  notion_synced: number;
}

export interface DailyWrapUp {
  id: string;
  date: string;
  tasks_completed_count: number;
  task_ids: string;
  notion_synced: number;
}

export interface AppSettings {
  notion_token: string;
  tasks_database_id: string;
  brain_dumps_page_id: string;
  daily_wrapup_page_id: string;
  aging_days: string;
  faded_days: string;
}

export const QUADRANT_LABEL: Record<TaskQuadrant, string> = {
  urgent_important: 'DO',
  not_urgent_important: 'DECIDE',
  urgent_not_important: 'DELEGATE',
  not_urgent_not_important: 'DELETE',
  unsorted: 'UNSORTED',
};

export const QUADRANT_SUBLABEL: Record<TaskQuadrant, string> = {
  urgent_important: 'Urgent & Important',
  not_urgent_important: 'Not Urgent & Important',
  urgent_not_important: 'Urgent & Not Important',
  not_urgent_not_important: 'Not Urgent & Not Important',
  unsorted: '',
};
