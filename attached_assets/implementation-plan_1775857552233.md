# Implementation Plan — Focus Notes

## Rules for Claude Code

- Build one phase at a time. Do not skip ahead.
- Each phase must be working and testable on device before starting the next.
- No Firebase. No backend. No cloud database.
- Storage = SQLite on device (expo-sqlite).
- Notion API = optional sync, added in Phase 2.
- AI layer = Phase 4 only. Do not add AI logic in earlier phases.
- iOS only (Expo + React Native).
- Personal use: no authentication, no accounts, no login screen.

---

## Tech stack

| Layer | Package | Notes |
|---|---|---|
| Framework | `expo` (latest SDK) | Use `npx create-expo-app` |
| Language | TypeScript | Strict mode on |
| Navigation | `expo-router` (file-based) | Tab layout at root |
| Local DB | `expo-sqlite` | Single SQLite file, migrations via drizzle-orm or raw SQL |
| State | `zustand` | Lightweight, no boilerplate |
| Styling | `nativewind` (Tailwind for RN) or StyleSheet | StyleSheet preferred for performance |
| Icons | `lucide-react-native` | Line icons only |
| Haptics | `expo-haptics` | Light impact on tap, medium on complete |
| Voice (Phase 3) | `@react-native-voice/voice` | Native speech-to-text |
| Notion (Phase 2) | `@notionhq/client` or raw fetch | Notion API v1 |
| Animations | `react-native-reanimated` v3 | Required for smooth animations |
| Gestures | `react-native-gesture-handler` | Required by reanimated |

---

## Phase 1 — Foundation + Core UI

**Goal:** App runs on device, you can add and view tasks.

### 1.1 — Project setup
- `npx create-expo-app focus-notes --template blank-typescript`
- Install dependencies: `expo-sqlite`, `zustand`, `react-native-reanimated`, `react-native-gesture-handler`, `lucide-react-native`, `expo-haptics`
- Configure `app.json`: name, bundle ID (`com.ola.focusnotes`), iOS only
- Set up `expo-router` with bottom tab navigation:
  - Tab 1: Brain Dump (home, `index.tsx`)
  - Tab 2: Matrix (`matrix.tsx`)
  - Tab 3: Outreach (`outreach.tsx`)
- Apply global theme: background `#0D0F14`, all text `#F0F2F5`

### 1.2 — SQLite database setup
Create a single `database.ts` file with:

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  status TEXT DEFAULT 'active',        -- active | completed | archived
  quadrant TEXT DEFAULT 'unsorted',    -- urgent_important | not_urgent_important | urgent_not_important | not_urgent_not_important | unsorted
  created_at INTEGER NOT NULL,         -- Unix timestamp
  completed_at INTEGER,
  last_touched_at INTEGER NOT NULL,
  age_state TEXT DEFAULT 'fresh',      -- fresh | aging | faded
  notion_synced INTEGER DEFAULT 0      -- 0 = false, 1 = true
);

CREATE TABLE IF NOT EXISTS brain_dumps (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  notion_synced INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS outreach_entries (
  id TEXT PRIMARY KEY,
  person_name TEXT NOT NULL,
  category TEXT DEFAULT 'Other',       -- Friends | Clients | Family | Other
  date_contacted INTEGER NOT NULL,
  notes TEXT,
  notion_synced INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS daily_wrapups (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,                  -- YYYY-MM-DD
  tasks_completed_count INTEGER DEFAULT 0,
  task_ids TEXT,                       -- JSON array of task IDs
  notion_synced INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

- Export a `db` instance from `database.ts`
- Run migrations on app startup
- Write typed helper functions: `insertTask`, `getTasks`, `updateTask`, `insertBrainDump`, `getBrainDumps`

### 1.3 — Zustand store
Create `store/tasks.ts`:
- State: `tasks: Task[]`, `brainDumps: BrainDump[]`
- Actions: `addTask`, `completeTask`, `archiveTask`, `updateTaskQuadrant`, `addBrainDump`
- Hydrate from SQLite on app load
- All mutations write to SQLite AND update state

### 1.4 — Brain dump screen (Tab 1 — home)
- Full-screen dark layout
- Large multiline `TextInput` at top, placeholder: "What's on your mind?"
- Font: monospace (signals raw mode)
- Submit button (or press Enter): saves to `brain_dumps` table + clears input
- Light haptic on submit
- Below input: scrollable list of recent brain dumps (last 10)
  - Each is a card: text + timestamp caption
  - Card: background `#151821`, radius 14, padding 16
  - Long press on card → action sheet: "Move to task" / "Delete"
- Empty state: "Nothing yet. Just start typing."

### 1.5 — Matrix view (Tab 2)
- 2×2 grid layout, equal quadrants
- Quadrant colors and labels (always visible):
  - 🔴 top-left: "Urgent + Important" `#FF5A5F`
  - 🟡 top-right: "Not Urgent + Important" `#FFC857`
  - 🔵 bottom-left: "Urgent + Not Important" `#3A86FF`
  - 🟢 bottom-right: "Not Urgent + Not Important" `#2EC4B6`
- Tasks displayed inside quadrants as compact cards (text only, left color bar)
- Tap task → bottom sheet with options: Complete / Move to quadrant / Edit / Archive
- "Unsorted" section below the grid for tasks without a quadrant
- Floating "+" button → opens quick add modal:
  - Input field + quadrant selector (4 colored buttons)
  - Submit adds task to selected quadrant

### 1.6 — List view (within Matrix tab)
- Toggle button at top of Matrix tab: "Grid | List"
- List mode: full-width cards, color bar on left, tap circle to complete
- Completion: immediate haptic + fade-out animation (300ms)
- Completed tasks move to bottom, then disappear after 1 second delay
- Sort: unsorted tasks at top, then by quadrant urgency order

---

## Phase 2 — Task aging + Daily wrap-up + Outreach

**Goal:** App feels alive and self-managing. Tracks relationships. Celebrates your wins.

### 2.1 — Task aging logic
- On app launch (and every 6 hours via background check), run `updateAgeStates()`:
  - If `last_touched_at` > 7 days ago: set `age_state = 'aging'`
  - If `last_touched_at` > 14 days ago: set `age_state = 'faded'`
- Visual rendering of age states:
  - `fresh`: full opacity, text `#F0F2F5`
  - `aging`: 60% opacity, text `#7A8099`
  - `faded`: 30% opacity, text `#3D4259`, italic
- Faded tasks show a small chip: "Still relevant?"
  - Tap "Yes" → resets `last_touched_at` to now, sets `age_state = 'fresh'`
  - Tap "No" → archives task (status = 'archived', disappears from view)

### 2.2 — Completed task auto-archive
- When a task is completed: set `completed_at`, `status = 'completed'`
- After 24 hours: run `archiveCompletedTasks()` → set `status = 'archived'`
- Archived tasks are not shown in any active view
- They are still in SQLite (for history + Notion sync)

### 2.3 — Daily wrap-up
- Trigger: button in header of any screen ("Today" or clock icon) OR automatic prompt at 8pm
- Screen shows:
  - Large number: tasks completed today (animated count-up, accent color)
  - Below: list of task names completed today (small, secondary text)
  - Subtext: "You cleared X things today." (or "Nothing completed yet today." if zero — no shame)
  - Single button: "Done" → dismisses
- Save wrap-up record to `daily_wrapups` table on generation
- Accessed again from a small "history" icon → shows past wrap-ups as a simple list

### 2.4 — Outreach tracker (Tab 3)
- Header: "People" with "+" button
- List of outreach entries: name, category pill, "X days ago" caption
- Sorted by: most overdue (longest gap since contact) at top
- Tap entry → detail sheet: name, category, date, notes field, "Log contact today" button
- "Log contact today" → updates `date_contacted` to now, light haptic
- Add new entry modal: name input, category picker (Friends / Clients / Family / Other), optional notes
- Optional nudge threshold per entry (e.g. "remind if > 14 days") — UI only in MVP, no push notifications

---

## Phase 3 — Notion sync + Settings

**Goal:** Everything flows to Notion automatically when online.

### 3.1 — Settings screen
- Accessible via gear icon (top right of any tab)
- Fields:
  - "Notion Integration Token" (masked input, saved to `settings` table)
  - "Tasks Database ID" (Notion database ID)
  - "Brain Dumps Page ID" (Notion page ID)
  - "Daily Wrap-Up Page ID" (Notion page ID)
  - Test connection button → pings Notion API, shows success/error
- All values stored in SQLite `settings` table (not hardcoded)

### 3.2 — Notion API integration

**Completed tasks → Notion database**
- Schema for Notion tasks DB:
  - Name (title): task text
  - Quadrant (select): Urgent+Important / Not Urgent+Important / Urgent+Not Important / Not Urgent+Not Important
  - Completed date (date)
  - Created date (date)
- When a task is archived (after completion): if `notion_synced = 0`, push to Notion, set `notion_synced = 1`
- Batch sync on app launch if items are unsynced

**Brain dumps → Notion page**
- Each brain dump appended to a Notion page as a block:
  - Text: dump content
  - Caption: timestamp
- Format: append-only (never overwrite)

**Daily wrap-up → Notion page**
- Each wrap-up appended as a simple callout block:
  - Date as header
  - "Cleared X tasks: [task 1], [task 2], ..."

**Sync rules**
- Only sync when online (check connectivity first)
- Never block UI for sync — run in background
- If sync fails: keep `notion_synced = 0`, retry next launch
- Show small "Syncing..." / "Synced" / "Offline" badge in header

### 3.3 — Offline handling
- App works 100% without internet
- All writes go to SQLite first, always
- Sync is opportunistic: runs when online, retries silently when it fails
- Status badge (top of screen):
  - Online + synced: subtle green dot
  - Online + pending sync: pulsing dot
  - Offline: subtle gray dot with "Offline" label

---

## Phase 4 — Polish + Voice input

**Goal:** App feels finished and delightful to use daily.

### 4.1 — Voice input
- Add microphone button to brain dump input
- Package: `@react-native-voice/voice`
- Behavior:
  - Press mic → starts listening, live transcription shown in input
  - Pause or tap stop → auto-submits
  - Permission prompt handled gracefully
- Same behavior as text: saves to brain_dumps table

### 4.2 — Animations pass
- Task completion: Reanimated fade + slide down (300ms ease-out)
- Brain dump submit: text scales 98% → 100% and card appears below (200ms)
- Wrap-up reveal: cards stagger in (50ms each, slide up from bottom)
- Screen transitions: native iOS push (expo-router default)
- Task aging transition: opacity changes smoothly over multiple renders (not instant)

### 4.3 — Empty states
- Brain dump: "What's on your mind?"
- Matrix (empty): "Nothing here. Good."
- List (empty): "You're all clear."
- Outreach (empty): "Add the people you want to stay in touch with."
- Wrap-up (zero tasks): "Nothing completed yet today." (no shame copy)

### 4.4 — Error states + edge cases
- Notion token missing: settings prompt in sync badge tap area
- SQLite error: log to console, show generic "Something went wrong. Try again?" toast
- Voice permission denied: graceful fallback to text-only with explanation

### 4.5 — Performance
- All DB queries are async, never on main thread
- FlatList for all lists (not ScrollView with map)
- Memoize task cards with React.memo
- Avoid re-renders: use zustand selectors, not full store subscription

---

## Phase 5 — AI layer (optional, last)

**Build only after Phases 1–4 are solid and used daily.**

### 5.1 — OpenAI setup
- User provides their own OpenAI API key in Settings
- Key stored in SQLite `settings` table (local only, never sent anywhere but OpenAI)
- If no key: all AI features are simply hidden (no upsell, no pressure)

### 5.2 — AI auto-categorization
- When adding a task from brain dump or quick add:
  - If AI enabled: send task text to OpenAI with prompt:
    ```
    Classify this task into exactly one Eisenhower Matrix quadrant:
    - urgent_important
    - not_urgent_important  
    - urgent_not_important
    - not_urgent_not_important

    Task: "[task text]"
    
    Respond with only the quadrant key, nothing else.
    ```
  - On success: auto-assign quadrant, user can override
  - On failure or no key: default to 'unsorted', user assigns manually
- Minimize API calls: only classify on task creation, not on every edit

### 5.3 — "What next?" suggestion card
- Appears at top of Matrix view when tasks exist
- Logic (no AI needed, rule-based first):
  - If urgent_important tasks exist → pick lowest-effort one (shortest text = proxy)
  - Else if not_urgent_important → pick one
  - Else → any task
- With AI enabled: ask OpenAI to pick + give brief reason (1 sentence max)
- Card: accent color border, soft fade-in, reason in caption text
- Tap → highlights that task in matrix

### 5.4 — Notion tidy-up (optional)
- Brain dumps in Notion can be messy raw text
- With AI enabled: add a "Tidy this dump" button on brain dump Notion pages
- Sends raw text to OpenAI, asks for bullet-point summary
- Appends summary as a child block under the raw dump in Notion
- Never overwrites the original

---

## Checkpoint tests (run after each phase)

**Phase 1**
- [ ] App launches on iPhone via Expo Go
- [ ] Can type a brain dump and see it saved (persists after app close)
- [ ] Can add a task to each quadrant
- [ ] Can complete a task (disappears with animation)
- [ ] Can toggle Matrix ↔ List view

**Phase 2**
- [ ] Tasks gray out after simulating 7+ days (test by manually updating `last_touched_at`)
- [ ] "Still relevant?" prompt appears for faded tasks
- [ ] Completed tasks auto-archive after 24h (test with short timeout)
- [ ] Daily wrap-up shows correct count
- [ ] Can add and view outreach entries

**Phase 3**
- [ ] Notion token saved and persists
- [ ] Completed task appears in Notion database after sync
- [ ] Brain dump appears in Notion page after sync
- [ ] App works normally with airplane mode on
- [ ] Sync retry works when connectivity restored

**Phase 4**
- [ ] Voice input captures and submits text
- [ ] All animations play (no jank, no skipped frames)
- [ ] All empty states display correctly
- [ ] No crashes on edge cases (empty input submit, rapid tapping)

**Phase 5**
- [ ] With no API key: no AI UI shown anywhere
- [ ] With API key: tasks auto-categorized on creation
- [ ] AI suggestion card appears and is dismissable
- [ ] API call fails gracefully (falls back to manual)
