# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a Focus Notes mobile app (Expo) and a shared API server.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: React Native + Expo (SDK 54)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### Focus Notes (`artifacts/focus-notes`)
- **Kind**: Expo mobile app (iOS primary)
- **Preview path**: `/focus-notes/`
- **Description**: A minimalistic dark-themed productivity app for ADHD brains
- **Phase**: Phase 3 — full persistence, Zustand state, Notion sync config

#### Architecture:
- **State**: Zustand stores (`store/useTaskStore`, `store/useOutreachStore`, `store/useSettingsStore`)
- **Persistence**: AsyncStorage (`lib/database.ts`) — JSON-based, works on web + native
- **Types**: Shared types in `lib/types.ts` (Task, BrainDump, OutreachEntry, AppSettings)
- **ID generation**: `lib/generateId.ts` (no uuid dep)
- **Time formatting**: `lib/formatTime.ts`
- **Notion sync**: `lib/notionSync.ts` — raw fetch, configured via settings

#### Screens:
1. **Brain Dump** (`app/(tabs)/index.tsx`) — Real CRUD: capture text → AsyncStorage, long-press → action sheet with "Move to Task" (quadrant picker) or Delete
2. **Matrix** (`app/(tabs)/matrix.tsx`) — Real tasks from store: grid/list toggle, swipe-left = Today, swipe-right = Done, FAB quick-add with quadrant selector, task aging (fresh/aging/faded), "Still relevant?" chip for faded tasks. Grid mode: true full-screen 2×2 flex layout (two `gridRow` flex:1 rows, each cell `flex:1` with internal ScrollView)
3. **People/Outreach** (`app/(tabs)/outreach.tsx`) — Real outreach entries: dynamic calendar, add person with notes+company, CSV export button (download icon beside +), contact card shows company subtitle, detail modal shows company, tap contact → detail sheet with "Log contact today"
4. **Today** (`app/(tabs)/today.tsx`) — Shows is_today=1 tasks from matrix, dynamic date + greeting, 3 slots with "Add from Matrix" tappable empty slots

#### Modals:
- `WrapUpModal` — Shows real today's completed tasks from store
- `SettingsModal` — Real settings persistence (Notion token, DB IDs, aging thresholds), live test connection
- `MonthlyOverviewModal` — Calendar with filter chips, day-tap filtering (still uses task data structure)
- `AddPersonModal` — Accepts `onAdd` callback, saves to outreach store with notes + company field

#### Design tokens: `constants/theme.ts`
- Dark-first palette: bg `#0D0F14`, surface `#151821`, elevated `#1C2130`
- Quadrant colors: Red `#FF5A5F`, Yellow `#FFC857`, Blue `#3A86FF`, Teal `#2EC4B6`
- Accent: `#7B61FF` (purple)

#### Key rules (from build):
- Never use `<SafeAreaView>` inside `<Modal>` — use `useSafeAreaInsets()` hook
- No `gap` in horizontal ScrollView `contentContainerStyle` — use `marginRight` on items
- All store actions are async (AsyncStorage is async)
- Tab bar paddingBottom uses `insets.bottom + 88` on native, `84` on web

### API Server (`artifacts/api-server`)
- **Kind**: Express API
- **Preview path**: `/api`
