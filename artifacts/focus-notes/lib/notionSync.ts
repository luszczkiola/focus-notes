import { Task, BrainDump, DailyWrapUp } from './types';
import { QUADRANT_LABEL } from './types';
import {
  updateTask,
  getUnsyncedTasks,
  getUnsyncedBrainDumps,
  updateBrainDumpSynced,
  getUnsyncedWrapUps,
  updateWrapUpSynced,
} from './database';

const NOTION_API = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

function headers(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Notion-Version': NOTION_VERSION,
  };
}

export async function testNotionConnection(token: string): Promise<{ ok: boolean; message: string }> {
  try {
    const resp = await fetch(`${NOTION_API}/users/me`, {
      headers: headers(token),
    });
    if (resp.ok) {
      const data = await resp.json();
      return { ok: true, message: `Connected as ${data.name ?? 'user'}` };
    }
    return { ok: false, message: `Error ${resp.status}: ${resp.statusText}` };
  } catch {
    return { ok: false, message: 'Network error. Check your connection.' };
  }
}

async function syncTaskToNotion(task: Task, dbId: string, token: string): Promise<boolean> {
  try {
    const quadrantLabel =
      task.quadrant === 'unsorted' ? 'Unsorted' : QUADRANT_LABEL[task.quadrant];
    const body = {
      parent: { database_id: dbId },
      properties: {
        Name: { title: [{ text: { content: task.text } }] },
        Quadrant: { select: { name: quadrantLabel } },
        'Completed date': task.completed_at
          ? { date: { start: new Date(task.completed_at).toISOString().split('T')[0] } }
          : { date: null },
        'Created date': {
          date: { start: new Date(task.created_at).toISOString().split('T')[0] },
        },
      },
    };
    const resp = await fetch(`${NOTION_API}/pages`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify(body),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

async function syncBrainDumpToNotion(dump: BrainDump, pageId: string, token: string): Promise<boolean> {
  try {
    const blocks = [
      {
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: [{ type: 'text', text: { content: dump.text } }] },
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [
            {
              type: 'text',
              text: { content: `— ${new Date(dump.created_at).toLocaleString()}` },
              annotations: { color: 'gray', italic: true },
            },
          ],
        },
      },
    ];
    const resp = await fetch(`${NOTION_API}/blocks/${pageId}/children`, {
      method: 'PATCH',
      headers: headers(token),
      body: JSON.stringify({ children: blocks }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

async function syncWrapUpToNotion(wrapup: DailyWrapUp, pageId: string, token: string): Promise<boolean> {
  try {
    const taskList = wrapup.task_ids ? JSON.parse(wrapup.task_ids) : [];
    const content = `${wrapup.date} — ${wrapup.tasks_completed_count} task${wrapup.tasks_completed_count === 1 ? '' : 's'} cleared`;
    const blocks = [
      {
        object: 'block',
        type: 'callout',
        callout: {
          rich_text: [{ type: 'text', text: { content } }],
          icon: { type: 'emoji', emoji: '✅' },
        },
      },
    ];
    const resp = await fetch(`${NOTION_API}/blocks/${pageId}/children`, {
      method: 'PATCH',
      headers: headers(token),
      body: JSON.stringify({ children: blocks }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export interface SyncConfig {
  notion_token: string;
  tasks_database_id?: string;
  brain_dumps_page_id?: string;
  daily_wrapup_page_id?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export async function runBackgroundSync(
  config: SyncConfig,
  onStatus?: (s: SyncStatus) => void
): Promise<void> {
  if (!config.notion_token) return;

  onStatus?.('syncing');

  try {
    if (config.tasks_database_id) {
      const tasks = await getUnsyncedTasks();
      for (const task of tasks) {
        const ok = await syncTaskToNotion(task, config.tasks_database_id, config.notion_token);
        if (ok) await updateTask(task.id, { notion_synced: 1 });
      }
    }

    if (config.brain_dumps_page_id) {
      const dumps = await getUnsyncedBrainDumps();
      for (const dump of dumps) {
        const ok = await syncBrainDumpToNotion(dump, config.brain_dumps_page_id, config.notion_token);
        if (ok) await updateBrainDumpSynced(dump.id, 1);
      }
    }

    if (config.daily_wrapup_page_id) {
      const wrapups = await getUnsyncedWrapUps();
      for (const wrapup of wrapups) {
        const ok = await syncWrapUpToNotion(wrapup, config.daily_wrapup_page_id, config.notion_token);
        if (ok) await updateWrapUpSynced(wrapup.date, 1);
      }
    }

    onStatus?.('synced');
  } catch {
    onStatus?.('error');
  }
}
