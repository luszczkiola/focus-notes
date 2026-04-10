# Design Guidelines — Focus Notes

## Emotional thesis

**Feels like Notion meets Todoist meets Apple Notes at night — structured, human, and quietly on your side.**

Dark. Minimal. Distraction-free. The app gets out of your way.

---

## Visual system

### Typography

Goal: effortless scanning with zero cognitive load.

**Fonts**
- Primary: Inter or SF Pro (system font on iOS preferred — zero bundle cost)
- Monospace (optional): for brain dump input only, signals "raw capture mode"

**Hierarchy**

| Element | Size | Weight | Use |
|---|---|---|---|
| H1 | 28px | Semibold | Screen titles |
| H2 | 22px | Medium | Section headers |
| H3 | 18px | Medium | Task titles |
| Body | 16px | Regular | Default text |
| Caption | 13px | Regular | Dates, metadata, counters |

**Rules**
- Line height: 1.5–1.6×
- Maximum 2 font weights per screen
- Avoid dense paragraphs — one idea per line
- All caps: never (feels like shouting)

---

### Color system (dark-first)

**Base**

| Name | Hex | Use |
|---|---|---|
| Background | `#0D0F14` | App background |
| Surface | `#151821` | Cards, inputs |
| Elevated | `#1C2130` | Modals, popovers |
| Border | `#252A38` | Subtle dividers |
| Text primary | `#F0F2F5` | Main text |
| Text secondary | `#7A8099` | Captions, metadata |
| Text disabled | `#3D4259` | Faded / aged tasks |

**Eisenhower Matrix quadrant colors**

These are cognitive anchors — use them consistently and never for other purposes.

| Quadrant | Color | Hex |
|---|---|---|
| 🔴 Urgent + Important | Red | `#FF5A5F` |
| 🟡 Not Urgent + Important | Yellow | `#FFC857` |
| 🔵 Urgent + Not Important | Blue | `#3A86FF` |
| 🟢 Not Urgent + Not Important | Teal | `#2EC4B6` |

**Accent**
- Primary CTA / active state: `#7B61FF` → `#5A8CFF` (purple-blue gradient)
- Use sparingly — one accent per screen maximum

**Semantic**
- Success: `#4ADE80`
- Warning: `#F59E0B`
- Error: `#EF4444`

**Task aging states**
- Fresh (< 7 days): full opacity, normal text color
- Aging (7–14 days): 60% opacity, text secondary color
- Faded (14+ days): 30% opacity, text disabled color — triggers "Still relevant?" prompt

**Rules**
- Color communicates meaning, never decoration
- Contrast ≥ 4.5:1 for all text
- Backgrounds: always dark, never pure black
- Colors: slightly muted, avoid neon
- Never use quadrant colors outside the matrix context

---

### Spacing & layout

**Grid**
- Base unit: 8px
- Scale: 4 / 8 / 12 / 16 / 24 / 32 / 48

**Cards**
- Padding: 16–20px
- Border radius: 14–18px
- Background: Surface `#151821`
- Subtle border: `#252A38` 1px

**Screens**
- Horizontal padding: 16px (left and right safe zones)
- Max one primary action per screen
- Max 2–3 sections visible without scrolling

**Matrix layout**
- 2×2 grid, equal quadrant sizes
- Labels always visible (top-left corner of each quadrant)
- Task count badge on each quadrant
- Minimum quadrant height: 140px

**Mobile-first rules**
- All primary actions in bottom 60% of screen (thumb zone)
- Minimum tap target: 44×44px
- Bottom nav height: 56px + safe area inset
- Input always at bottom of screen

---

### Motion & interaction

**Tone:** gentle, purposeful, never flashy.

| Duration | Use |
|---|---|
| 150ms | Tap feedback, button states |
| 200ms | Card transitions, appearing elements |
| 250ms | Screen transitions |
| 300ms | Task completion animation |
| 400ms | Task fading (aging visual transition) |

**Easing:** ease-out or soft spring (never linear, never bounce)

**Specific interactions**

- Task complete: fade out + slight downward slide (300ms)
- Brain dump submit: text flies up and becomes a task card (200ms, satisfying)
- AI suggestion appears: soft fade + scale 98% → 100% (200ms)
- Matrix reflow: smooth repositioning, no jumps (250ms)
- Task aging: gradual opacity reduction (not instant — happens over several renders)
- Daily wrap-up reveal: cards slide up one by one with 50ms stagger

**Microinteractions**
- Tap: subtle haptic feedback (light impact)
- Long press: medium haptic (for reveal of task actions)
- Buttons: scale 0.97 → 1.0 on press
- Swipe to complete/archive: spring back if not committed

---

### Voice & tone (copywriting)

**Keywords:** calm, supportive, non-judgmental, minimal, human

**Never say:**
- "You failed"
- "Incomplete tasks"
- "You're behind"
- "Overdue"

**Instead:**
- "Still on your mind?" (aged task prompt)
- "You cleared X things today." (wrap-up)
- "One less thing." (task complete)
- "What's on your mind?" (brain dump prompt)
- "Let's see what's there." (matrix empty state)

**Examples by context**

| Context | Copy |
|---|---|
| Brain dump placeholder | "What's on your mind?" |
| Empty matrix | "Nothing here. Good." |
| Task complete | "One less thing." |
| Daily wrap-up | "You cleared X things today." |
| Aged task prompt | "Still relevant?" |
| Notion sync success | "Saved to Notion." |
| Offline state | "Working offline — will sync later." |
| Error | "Something didn't go through. Try again?" |

---

### Component system

**Everything is a card.** Tasks, brain dumps, outreach entries, suggestions — all use the same card component with consistent interaction patterns.

**Card anatomy**
- Background: Surface `#151821`
- Border: 1px `#252A38`
- Radius: 14px
- Padding: 16px
- Left accent bar (4px wide, quadrant color) for task cards
- Tap → expand or complete
- Long press → action menu (edit / move / archive)

**Icons**
- Line icons only (Lucide React Native recommended)
- Size: 20–24px
- Color: text secondary unless interactive

**Inputs**
- Background: Elevated `#1C2130`
- Border: `#252A38`, 1px
- Focus border: accent color `#7B61FF`
- Placeholder: text disabled `#3D4259`
- Radius: 12px
- Padding: 12px 16px

**Bottom navigation**
- 3 tabs: Brain Dump / Matrix / Outreach
- Active: accent color icon + label
- Inactive: text secondary
- Floating capture button (optional, future): centered, accent gradient

---

### Screen-specific design notes

**Brain dump screen (home)**
- Full-width text input, multiline
- Monospace font (signals raw capture mode)
- Placeholder: "What's on your mind?"
- Submit button at bottom
- No matrix, no categories — just the input and recent dumps below it
- Recent dumps: small cards, gray, dated

**Matrix view**
- 2×2 grid fills most of the screen
- Quadrant labels: small caps, quadrant color
- Tasks inside quadrants: compact cards (just title + left color bar)
- Tap task → quick action sheet (complete / move / edit)
- "Tap to add" inside each quadrant for direct entry

**List view**
- Full-width task cards
- Left color bar = quadrant color
- Tap circle on left → complete (with animation)
- Sort: urgency first by default

**Outreach tracker**
- Same card style as tasks
- "Last contacted: X days ago" in caption style
- Categories shown as small color pills (consistent with quadrant colors or neutral)

**Daily wrap-up**
- Dark, centered, celebratory but quiet
- Number prominently displayed (large, accent color)
- Task names listed below in small text
- Single CTA: "Done" — dismisses

---

## Accessibility

- Contrast ≥ AA+ (4.5:1 minimum) for all text
- Color is never the only signal — always pair with label or icon
- All actions reachable by thumb in natural hold
- Tap targets minimum 44×44px
- Screen reader labels: "Task: [text], [quadrant name]", e.g. "Task: Call dentist, urgent and important"
- Aging state announced: "Task aging — 12 days old"

---

## Quality checklist

Before any screen is considered done:
- [ ] Does it reduce overwhelm instantly?
- [ ] Can a user act in < 3 seconds?
- [ ] Is there always a clear next step?
- [ ] Does it feel supportive, not demanding?
- [ ] Contrast ≥ 4.5:1?
- [ ] Motion ≤ 300ms?
- [ ] No visual clutter — max 2–3 sections visible?
- [ ] Thumb zone respected?
