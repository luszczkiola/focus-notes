# App Flow: Pages and Roles — Focus Notes

---

## Navigation structure

```
Bottom Tab Bar
├── Tab 1: Brain Dump  (home, opens by default)
├── Tab 2: Matrix      (Eisenhower grid + list toggle)
└── Tab 3: Outreach    (relationship tracker)

Overlays / modals (accessible from any tab)
├── Daily Wrap-Up      (tap clock icon in header)
├── Settings           (tap gear icon in header)
└── Task action sheet  (tap any task)
```

---

## Screen 1: Brain Dump (Tab 1 — default home)

**Purpose:** Instant capture. No friction, no categories. The app opens here.

**What the user sees:**
- Full-screen dark background `#0D0F14`
- Large multiline text input (top section, ~40% of screen)
  - Monospace font, placeholder: "What's on your mind?"
  - Background `#1C2130`, radius 12, padding 16
  - Submit button below input (or swipe up to submit)
- Recent brain dumps below (scrollable FlatList)
  - Card per dump: text + timestamp in caption
  - Background `#151821`, radius 14, left border `#252A38`
  - Max 10 shown; "View all" link if more

**Primary actions:**
1. Type anything → tap Submit → saved to SQLite brain_dumps table → input clears
2. Long press a dump → action sheet: "Move to task" / "Archive"
3. "Move to task" → opens quadrant selector → saves as task in chosen quadrant

**"Move to task" flow:**
- Bottom sheet slides up
- Four color buttons: 🔴 🟡 🔵 🟢 (Eisenhower quadrants)
- Tap a color → creates task with that quadrant, archives the dump

**Design notes:**
- No navigation complexity on this screen — just capture
- Monospace font signals "raw mode" — no pressure to write well
- Submission should feel satisfying: subtle haptic + card appears below

---

## Screen 2: Matrix View (Tab 2 — default sub-view)

**Purpose:** See your full task landscape at a glance. Make sense of what matters.

**What the user sees:**
- Header: "Matrix" title + view toggle (Grid | List)
- 2×2 grid, equal quadrants with colored labels:
  - Top-left 🔴: "Urgent + Important"
  - Top-right 🟡: "Not Urgent + Important"
  - Bottom-left 🔵: "Urgent + Not Important"
  - Bottom-right 🟢: "Not Urgent + Not Important"
- Each quadrant: scrollable mini-list of task cards
  - Compact cards: just task text + left color bar (4px)
  - Task count badge on quadrant label
  - Age state reflected in card opacity
- "Unsorted" section below grid (tasks with no quadrant)
- Floating "+" button (bottom right): opens quick-add modal

**Quick-add modal:**
- Text input: "What needs doing?"
- 4 quadrant buttons (colored, labeled)
- Submit → task saved with quadrant
- If AI enabled (Phase 5): quadrant auto-suggested, user can change

**Primary actions:**
1. Tap task card → action sheet:
   - ✅ Complete (with animation)
   - ↗ Move to quadrant (shows quadrant picker)
   - ✏️ Edit text
   - 📦 Archive
2. Tap "+" → quick add modal
3. Tap "Still relevant?" on faded task → Yes/No prompt
4. Toggle to List view (see Screen 2b)

**"What next?" card (Phase 5 only, shown at top of Matrix):**
- Soft accent border, fade-in
- Task text + reason in caption (e.g. "Quickest urgent task")
- Tap → scrolls to and highlights that task in the grid

---

## Screen 2b: List View (tab 2, toggled)

**Purpose:** Linear view for users who want to scan and rapidly check off tasks.

**What the user sees:**
- Full-width task cards, scrollable
- Each card: left color bar (quadrant color) + task text + tap-circle on left
- Sort order: Urgent+Important first, then by quadrant, then Unsorted at bottom
- Age state reflected in opacity

**Primary actions:**
1. Tap the circle → complete task (haptic + fade-out animation, 300ms)
2. Long press card → same action sheet as matrix
3. Toggle back to Grid view

---

## Screen 3: Outreach Tracker (Tab 3)

**Purpose:** Stay connected to people without thinking about it.

**What the user sees:**
- Header: "People" + "+" button
- Scrollable list of outreach entries
  - Card: person name (H3) + category pill + "X days ago" caption
  - Sorted: longest gap since contact at top
  - Tapping shows detail sheet
- Empty state: "Add the people you want to stay in touch with."

**Detail sheet (tap any entry):**
- Person name (editable)
- Category (editable: Friends / Clients / Family / Other)
- Last contacted: date
- Gap: "X days ago"
- Notes field (free text)
- "Log contact today" button → updates `date_contacted` to now, haptic

**Add new entry modal:**
- Name input (required)
- Category picker (4 options)
- Optional notes
- Submit → saves to SQLite

**Design notes:**
- Same card style as tasks for familiarity
- Category pills: small, rounded, neutral colors (not quadrant colors — different context)
- "X days ago" language is gentle — no "overdue" framing

---

## Overlay: Daily Wrap-Up

**Purpose:** Celebrate what you actually did today. No pressure.

**Trigger:** Tap clock icon in any tab header. (Optional: automatic at 8pm in Phase 4.)

**What the user sees:**
- Dark full-screen overlay (or modal sheet)
- Large animated number (count-up): tasks completed today
- Below: list of task names completed today (secondary text, small)
- Caption: "You cleared X things today."
- If zero: "Nothing completed yet today." (no negative framing)
- Single button: "Done" → dismisses
- Small "History" link → shows past wrap-ups as dated list

**Wrap-up history view:**
- Simple list: date → "X tasks cleared"
- Tap date → expands to show task names
- No analytics graphs in MVP (just raw history)

---

## Overlay: Settings

**Access:** Gear icon (top right of any tab header)

**Sections:**

**Notion Integration**
- Integration Token (masked input, save button)
- Tasks Database ID (input)
- Brain Dumps Page ID (input)
- Daily Wrap-Up Page ID (input)
- "Test connection" button → shows "Connected ✓" or error

**Sync status**
- "Last synced: [timestamp]"
- "X items pending sync"
- "Sync now" button (manual trigger)

**Task aging**
- Aging threshold: X days (default 7, slider 3–14)
- Faded threshold: X days (default 14, slider 7–30)

**AI (Phase 5 only)**
- OpenAI API Key (masked input)
- If key present: "Auto-categorization: On"
- "Suggestions: On/Off" toggle

---

## Interaction patterns (consistent across all screens)

| Interaction | Result |
|---|---|
| Tap task card | Opens action sheet |
| Long press task | Opens action sheet |
| Tap complete circle | Completes task with animation |
| Tap "Still relevant?" | Yes/No prompt → keep or archive |
| Swipe left on task card | Quick archive (confirm first) |
| Tap "+" | Opens relevant add modal |
| Tap clock icon | Opens daily wrap-up |
| Tap gear icon | Opens settings |

---

## App state diagram (simplified)

```
[App launch]
     │
     ▼
[SQLite init + hydrate store]
     │
     ├── Run age state updates
     ├── Retry pending Notion syncs (if online)
     │
     ▼
[Brain Dump screen (default)]
     │
     ├── User types → Submit → BrainDump saved
     │                              │
     │                    [Move to Task?]
     │                              │
     │                    [Quadrant selected] → Task created
     │
     ├── Tab 2: Matrix
     │        │
     │        ├── View tasks in grid
     │        ├── Tap task → action sheet
     │        ├── Complete → animate out → archived after 24h
     │        └── Toggle to List view
     │
     ├── Tab 3: Outreach
     │        │
     │        ├── View people list
     │        ├── Tap → detail sheet
     │        └── Log contact → updates date
     │
     ├── Wrap-Up overlay (any time)
     │        │
     │        └── Shows today's completions → Done
     │
     └── Settings overlay
              │
              └── Notion token → sync triggers on next online check
```

---

## Data flow: Brain dump → Notion

```
User types brain dump
       │
       ▼
Saved to SQLite brain_dumps (notion_synced = 0)
       │
       ▼
[App comes online / launch]
       │
       ▼
Find all brain_dumps where notion_synced = 0
       │
       ▼
Append to Notion page (raw text block + timestamp)
       │
       ▼
Set notion_synced = 1
```

---

## Data flow: Task completion → Notion

```
User completes task
       │
       ▼
status = 'completed', completed_at = now
       │
       ▼
[24 hours later]
       │
       ▼
status = 'archived', notion_synced = 0
       │
       ▼
[Next sync opportunity]
       │
       ▼
Push to Notion tasks database (text, quadrant, completed date)
       │
       ▼
notion_synced = 1
```

---

## Roles

| Role | Description |
|---|---|
| Ola (user) | Captures tasks and dumps, completes them, logs outreach, reviews wrap-ups |
| Claude Code | Builds the app according to this spec — one phase at a time |
| Notion API | Receives completed data as archive — never the source of truth |
| SQLite | Source of truth — all reads and writes go here first |
