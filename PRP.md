# PRP — Homemade Habit Heatmap Tracker

| Field | Value |
|---|---|
| Status | 🟢 v3 live (deployed) — see §Deviations below for post-launch scope changes |
| Last updated | 14-Dec-2026 |
| Owner | You (BA, this repo's owner) |
| Analyst (this doc's author) | Claude Code |
| Default implementer | Antigravity (Gemini) — or any capable agent, per the originating repo's cross-agent PRP protocol (`agent-coworking-setup/docs/prp-protocol.md`) |
| Pickup note | Interview complete (8 scope decisions locked, 3 analyst assumptions flagged). Nothing built yet. Implementer: read §6 "Constraints" before writing code — two decisions there override the literal FocusHero screenshot. |

---

## 1. Requirement

**What**: A single-user, browser-based, local-first habit tracker whose main view is a GitHub-contribution-style annual heatmap per habit — one row-grid per habit, Mon/Wed/Fri day labels, Jan–Dec columns, a streak badge, and a Done/Today status pill — visually modeled on the attached FocusHero screenshot.

**Why**: The user wants a lightweight personal tool to visualize daily consistency across ~5 self-improvement habits (reading, piano, language, drawing, gym), reinforcing streaks the way GitHub's contribution graph reinforces commit consistency. "Homemade" is explicit — this is a personal project, not a product to harden or scale.

**Who**: Single user (the repo owner). No multi-user, no sharing, no accounts.

### Locked scope decisions (from interview, 13-Dec-2026)

| # | Decision | Chosen | Why / effort note |
|---|---|---|---|
| D1 | Platform | Web app, browser-based | Works on any device via a URL/file, no app-store overhead; can be opened on phone browser too. Lowest effort of the platform options. |
| D2 | Data input | Tap Done / Not-done (binary) | Matches the streak-first UX of the reference screenshot; far less build effort than a live timer. |
| D3 | Users & storage | Single-user, local-first (browser storage, no login, no backend) | Simplest, fully private, zero hosting cost. Trade-off accepted: no built-in cross-device sync (mitigated by D9 export/import). |
| D4 | Build location | Dedicated repo (`joeggggg/streaks`, repo root) | Originally scoped for `agent-coworking-setup/habit-heatmap-tracker/`; moved to its own repo at your request — still versioned in git, just standalone. |
| D5 | Habit list | Editable in-app (add/rename/remove/reorder/archive) | A config-file-only approach would need a code edit every time a habit changes — not worth saving the (small) UI effort. |
| D6 | Heatmap time scope | Full calendar year, Jan–Dec, resets each January | Matches the reference screenshot exactly. |
| D7 | Streak logic | Consecutive-day streak only (no weekly targets) | Simplest model; matches the screenshot's single 🔥 counter. Weekly-target partial credit was explicitly declined as added complexity. |
| D8 | Tech stack | Plain HTML/CSS/JS, zero build step, `localStorage` | No npm/build tooling to maintain solo; open `index.html` and it works. Trade-off accepted: no component framework if the project grows later. |

### Analyst assumptions (not asked directly — flagged per protocol, challenge before building if wrong)

| # | Assumption | Rationale | Impact if wrong |
|---|---|---|---|
| A1 | "Total hours" (e.g. "200h 25m") in the screenshot is **replaced by "Total days done"** (a count) | D2 chose binary Done/Not-done, not duration logging — there is no time data to sum. Carrying the "hours" label forward would be decorative and misleading. | Low — cosmetic label change only, easy to revise if the user later wants duration tracking (see §9 Out of Scope / future). |
| A2 | Any **past day's cell is editable** (backfill a missed log), not only "today" | A habit tracker that only allows logging "today" is unusable after a missed day or late entry. The screenshot's "Today" pill is read as the *current-day quick-action*, not a restriction on other cells. | Low-medium — if wrong, remove backfill editing and lock all past cells read-only. |
| A3 | Week grid starts **Monday** (ISO convention), matching the row labels "Mon / Wed / Fri" in the screenshot | Standard outside the US; also matches the reference image's visible row order. | Low — single constant to flip to Sunday-start if the user prefers. |

---

## 2. Goals & Success Metrics

| Goal | Metric | Target |
|---|---|---|
| Reinforce daily consistency | User opens the tracker and logs ≥1 habit | Daily, self-reported (no analytics — single user, local tool) |
| Visual streak motivation at a glance | Time to see "am I on track today" | Single screen, no scrolling needed for 5 habits on a laptop viewport |
| Zero maintenance burden | Setup effort to resume using after a break | Open `index.html` in any browser, data already there (no login, no server to restart) |
| No data loss | Backup exists before any risky browser action (clearing site data, new device) | Export-to-JSON button available and documented in README |

## 3. Scope

### In Scope
- Single static web app (`index.html` + JS + CSS), no backend, no build step
- Up to a reasonable number of habits (design for 5–10; no hard architectural cap)
- Add / rename / reorder / archive habit (D5)
- Per-habit color (user-pickable from a small fixed palette, matching the screenshot's per-habit coloring)
- Per-habit icon/emoji (free-text or small emoji picker, matching 📚🎵🇩🇪🎨💪ы style)
- Annual heatmap grid per habit, Jan–Dec, Monday-start weeks (D6, A3)
- Click any day cell to toggle Done/Not-done, including past days (A2)
- Current streak counter (🔥) per habit (D7)
- "Total days done" counter per habit, replacing "hours" (A1)
- Today's status pill per habit: "Today" (action) → becomes "Done" once logged
- Data persisted to `localStorage`, versioned schema (see §6)
- Export all data to a downloadable JSON file; import/restore from that JSON file
- Responsive layout usable on a phone browser (single column stacks habit cards)

### Out of Scope (v1)
- Multi-user / accounts / login
- Cloud sync or hosted backend
- Duration/timer-based logging (A1's reason — may become a v2 toggle)
- Weekly-target streak logic (D7)
- Notifications / reminders
- Native mobile app
- Analytics, telemetry, or any network calls at all

## 4. User Personas & Jobs to Be Done

| Persona | JTBD |
|---|---|
| Solo self-improver (the repo owner) | "When I sit down each day, I want to tap off the habits I did, so I can see my streak and stay motivated without needing an account or a phone app install." |

## 5. User Stories (Summary)

| ID | Story | Priority |
|---|---|---|
| US-01 | As the user, I can add a new habit with a name, icon and color | Must |
| US-02 | As the user, I can rename, reorder, or archive an existing habit | Must |
| US-03 | As the user, I can click today's cell on a habit's heatmap to mark it done, and click again to undo | Must |
| US-04 | As the user, I can click any past day's cell to backfill or correct a log | Must |
| US-05 | As the user, I can see my current streak (🔥 N) and total days-done count per habit | Must |
| US-06 | As the user, I can see the full Jan–Dec heatmap for each habit, colored per-habit | Must |
| US-07 | As the user, I can export all my data to a JSON file, and re-import it (new device or after clearing browser data) | Must |
| US-08 | As the user, the app works on both a laptop and a phone browser without horizontal scrolling breaking the layout | Should |
| US-09 | As the user, archived habits are hidden from the main view but not deleted, and I can restore them | Could |
| US-10 | As the user, I can toggle light/dark visual theme (screenshot uses dark theme) | Could |

## 6. Solution Overview

```mermaid
flowchart TD
    A[index.html loads] --> B[app.js reads localStorage]
    B --> C{Data exists?}
    C -->|No| D[Seed: empty habit list, show 'add your first habit']
    C -->|Yes| E[Render habit cards in saved order]
    E --> F[Each card: header + streak/total pill + Jan-Dec heatmap grid]
    F --> G[User clicks a day cell]
    G --> H[Toggle done-state for that habit+date in state]
    H --> I[Recompute streak + total for that habit]
    I --> J[Persist whole state to localStorage]
    J --> F
    E --> K[User clicks Export]
    K --> L[Serialize state to JSON, trigger file download]
    E --> M[User clicks Import]
    M --> N[Read JSON file, validate schema version, replace state]
    N --> J
```

Single-page architecture: `index.html` (markup + canvas/grid containers) + `style.css` (dark theme, per-habit CSS custom properties for color) + `app.js` (state, rendering, localStorage, import/export). No framework, no bundler, no network calls.

## 7. Requirements

### Functional
- CRUD on habits (name, icon, color, archived flag, sort order)
- Toggle a day's done-state for a given habit (any date within the current or past calendar year; future dates not toggleable)
- Derive and display: current streak, total days done, per habit
- Render a 7-row × ~53-column heatmap per habit for Jan 1 – Dec 31 of the current year
- Export full app state as a downloadable `.json` file
- Import a previously-exported `.json` file, validated against a schema `version` field before overwriting state

### Non-Functional
- Zero backend, zero network calls — fully offline-capable once loaded
- Zero build step — `index.html` opens directly in any modern browser (file:// or any static host)
- No external dependencies / CDNs (works with no internet connection)
- Data schema includes a `version` field from day one, so future migrations (e.g. adding duration tracking) don't corrupt existing `localStorage` data
- Responsive down to a ~375px-wide phone viewport

## 8. Dependencies & Risks

| Item | Type | Mitigation |
|---|---|---|
| `localStorage` is cleared (browser data wipe, private browsing, new device) | Risk — data loss | Export/import JSON backup (US-07); README tells the user to export periodically |
| No framework — all DOM work is manual | Dependency (none, by design — D8) | Keep `app.js` modular (state module / render module) even without a framework, so it stays maintainable solo |
| User wants duration tracking later (contradicts A1) | Risk — scope creep vs. assumption | Schema is versioned; a v2 migration can add an optional `durationMinutes` field per log entry without breaking v1 data |

## 9. Open Questions

- None blocking v1 build. One item deferred further: weekly-target streak logic (D7) remains out of scope. Duration logging (the other deferred item) was requested by the owner post-launch — see §Deviations.

---

## Deviations (post-launch, owner-directed)

| Date | Change | Supersedes | Why |
|---|---|---|---|
| 13-Dec-2026 | **D2 revised**: each tap on a day cell now adds 15 minutes (cycling 0→15→30→45→60→0) instead of a binary done/not-done toggle. Heatmap cell color intensity now scales with minutes logged (translucent at 15m → full saturation at 60m), replacing the flat single-color fill. | D2 (binary tap), and reverses **A1** (which had replaced "total hours" with "total days done") | Owner explicitly asked for a duration-weighted color gradient, closer to the original FocusHero reference's "total hours" stat and GitHub's own commit-density gradient. This was flagged in §8 Dependencies & Risks as a foreseeable ask; schema was versioned from day one specifically so this change wouldn't corrupt existing data. |

**Resulting schema bump**: `version: 1` → `version: 2`. `logs[date]` changed from `true` to a minutes integer (15/30/45/60). The app auto-migrates any v1 backup on load/import (a "done" day becomes a full 60-minute day). Streak logic (D7) is unchanged — a day counts toward the streak if it has any minutes logged (>0), same truthy check as before.

**Total stat**: now shows total time logged (e.g. "2h 30m") instead of a day count, per owner's choice over "both metrics."

| 13-Dec-2026 | **Theme redesign**: light, bright, "kid-friendly" candy palette (8 vivid hues) replacing the original dark GitHub-style theme. Gradient header/buttons, rounded shapes, glow on fully-logged (1h) cells, tactile hover/tap feedback. | No locked decision explicitly covered visual theme, so this is additive, not a reversal. | Owner's kid (7+) shares use of the board; dark/minimal "dev tool" look wasn't engaging. |
| 14-Dec-2026 | **D3 extended**: added an optional free-text **Actor** field per habit ("who's tracking this?" — e.g. "Dad"), shown as a small tag next to the habit name and included in cell tooltips. | D3 ("Single-user, local-first") — the data model is still single-device/local-storage (no accounts, no sync), but the UI now supports multiple family members sharing one board and labeling whose habit is whose. | Owner clarified the board is shared across family members; without an actor label, whose "Reading" streak is whose is ambiguous. Kept as a simple optional label, not full multi-user accounts/auth — that would be a much larger change or not asked for. |
| 14-Dec-2026 | **D6 replaced**: heatmap now shows a fixed Dec 2026 – Dec 2027 window (13 months, Monday-start, anchored to the real Tue 1-Dec-2026) instead of "current calendar year, resets each January." | D6 ("Full calendar year, Jan–Dec, resets each January") | Owner started using the app a few weeks before year-end; a Jan-reset would have orphaned Dec 2026 entries from view almost immediately. Window was initially a hardcoded constant (`VIEW_START`/`VIEW_END` in `app.js`) — **not yet a general "rolling window" feature**. Superseded same day, see next row. |
| 14-Dec-2026 | **D6 refined — window now auto-rolls**: `VIEW_START`/`VIEW_END` replaced with `getViewRange()`, computed from today's date against a fixed epoch anchor (Tue 1-Dec-2026). The 13-month Dec-to-Dec strip now advances automatically every Dec 1st (Dec'26–Dec'27 → Dec'27–Dec'28 → …) forever, with no future code change needed. | The same-day entry above (removes its "a future session will need to ask the owner for the next window" caveat) | Owner asked to "make it auto-roll forward every year instead" rather than leave a window that would need manual extension once Dec 2027 passes. |
| 14-Dec-2026 | **D2 extended — tap size & daily cap are now per-habit, not global**: added two per-habit settings, **Minutes per tap** (15 / 30 / 60 min) and **Daily goal** (1h–10h, in 1h steps). Each habit cycles `0 → step → 2×step → … → goal → 0` on tap, and its color-gradient intensity scales against its *own* goal instead of a fixed 60-minute ceiling. Existing habits default to 15 min/1h (identical to prior behavior) via schema migration (`version: 2` → `version: 3`). | D2 (the 13-Dec-2026 revision above, which fixed the tap size at 15 min and cap at 60 min globally) | Owner wants habits that need a long daily duration to feel "maxed" realistically — e.g. Sleep (~7h/day) — rather than every habit sharing one 1-hour ceiling. A fixed habit like a 10-minute reading session and a long one like sleep now each get a cycle and gradient scaled to their own realistic range. |

**Resulting schema bump**: `version: 2` → `version: 3`. Each habit gains `tapStep` (minutes added per tap) and `maxMinutes` (the daily goal/cap); both default to the old global values (15, 60) for any habit migrated from v1 or v2, so existing logged minutes and colors are unchanged. The old `MAX_MINUTES_PER_DAY`-keyed `INTENSITY_ALPHA` lookup table is replaced with a ratio-based formula (`alpha = 0.2 + (minutes / habit.maxMinutes) * 0.8`), which reproduces the exact same four alpha values (0.4/0.6/0.8/1.0) for the default 15-min/60-min habit and generalizes to any step/goal combination.

**Verification for the Dec'26–Dec'27 window**: the grid is built from pure `Date` arithmetic (no fixed day-counts), verified via automated check that all 13 months in range (incl. Feb 2027 = 28 days, a non-leap year) produce exactly the right number of calendar days — 396 days total, zero mismatches.

**Verification for the auto-roll logic**: `getViewRange()` tested with explicit future dates (Nov 2027 → unchanged Dec'26–Dec'27; Dec 2027 → rolls to Dec'27–Dec'28; Jan 2028 → stays Dec'27–Dec'28; Dec 2028 → rolls to Dec'28–Dec'29), confirming the window steps forward exactly once per year, precisely on Dec 1st, with no manual intervention.

**Verification for configurable tap step & daily goal**: seeded a v2 backup and confirmed it migrates to v3 with `tapStep: 15, maxMinutes: 60` and its existing logged minutes untouched; created a "Sleep" habit with step=30min/goal=7h and confirmed 14 taps reach exactly 420 minutes (7h), the cell gets the `maxed` glow, the status pill reads "✓ 7h", and a 15th tap wraps back to 0; confirmed the color gradient visibly differs across days logged at low/mid/full ratios of a 7h goal — zero console errors throughout.

**Day-of-week labels**: now show all 7 (Mon–Sun) instead of the GitHub-style sparse Mon/Wed/Fri, for easier reading on a shared family board.

## Deliverables & locations

| Artifact | Path | State |
|---|---|---|
| This PRP | `/home/user/streaks/PRP.md` | ✅ authored |
| App entry point | `/home/user/streaks/index.html` | ✅ built |
| Styles | `/home/user/streaks/style.css` | ✅ built |
| App logic | `/home/user/streaks/app.js` | ✅ built |
| Project README | `/home/user/streaks/README.md` | ✅ written |

## Status

✅ v1 built and smoke-tested (Playwright: add/toggle/backfill, streak + total calc, reload persistence, export download, archive/restore, 375px mobile viewport — zero console errors). Deployed via GitHub Pages from `master` root. All acceptance criteria below verified except the manual "reload a fresh browser profile after import" round-trip, which is a quick manual check for the owner.

## To-do (for the implementer)

1. Scaffold `index.html` with a header, an "+ Add habit" control, and a container for habit cards. No `<script src>` CDN — inline or local `app.js` only.
2. Define the state shape in `app.js`, e.g.:
   ```js
   {
     version: 1,
     habits: [
       { id, name, icon, color, archived: false, sortOrder: 0,
         logs: { "2026-01-05": true, "2026-01-06": true, ... } }
     ]
   }
   ```
3. Implement render: one card per non-archived habit, each with icon/name header, streak + total pills, and the Jan–Dec heatmap grid (Monday-start weeks, per A3).
4. Implement click-to-toggle on any past-or-today cell; block future dates.
5. Implement streak + total-days-done derivation from `logs` (D7, A1).
6. Implement habit CRUD UI (add/rename/reorder/archive) per D5 and US-01/US-02/US-09.
7. Implement Export (download JSON of current state) and Import (file picker, validate `version`, replace state) per US-07.
8. Style per `style.css`: dark theme by default, CSS custom property per habit for its heatmap color, responsive down to ~375px (US-08).
9. Write `README.md`: what this is, how to open it (just open `index.html`), how to back up data (export button), and the schema `version` so a future agent knows what "v1" data looks like.
10. Update this PRP's §Status and tick off each step above as done; log any deviation from A1/A2/A3 or D1–D8 as a new row in a "Deviations" sub-section before building it.

## Constraints / lessons

- **No frameworks, no bundler, no CDN script tags** — D8 is binding. If a future agent is tempted to reach for React/Vite "for maintainability," that re-opens D8 and must be flagged to the owner first, not silently done.
- **No network calls of any kind** — this is a fully offline, fully local tool. Don't add analytics, font CDNs, or "just one" API call.
- **Schema versioning from the start** — even though v1 is simple, ship `version: 1` in the stored object now; it's free today and expensive to retrofit later.
- **A1 is a real scope change from the reference screenshot** — the "total hours" stat becomes "total days done." Don't quietly restore an hours metric without data to back it (there is no duration input in v1).

## Pickup instructions

> Resuming this task: read `PRP.md` (at the root of `joeggggg/streaks`) in full, especially §1 (locked decisions D1–D8 and assumptions A1–A3) and §6 (binding constraints). Nothing is built yet — start at To-do step 1. If any locked decision or assumption looks wrong once you're building, log it under a new "Deviations" heading in this PRP and ask the owner before proceeding — don't silently reinterpret.

## Acceptance criteria

- [x] Opening `index.html` directly in a browser (no server, no build) renders the app with no console errors
- [x] Adding a habit (name + icon + color) creates a new card with an empty Jan–Dec heatmap
- [x] Clicking today's cell adds +15 min, cycling 0→15→30→45→60→0 on repeated taps (superseded binary toggle, see §Deviations); cell color intensity increases with minutes logged
- [x] Clicking a past day's cell (e.g. last week) cycles that day's minutes independently of today
- [x] Clicking a future date's cell does nothing (visibly disabled via `.future` class, no click handler attached)
- [x] Streak counter shows the correct consecutive-day count (verified: today + 1 backfilled day → 🔥2; today not yet marked still counts prior consecutive days, matching the FocusHero reference's "Today" + nonzero streak behavior)
- [x] A v1 (binary) backup migrates cleanly on load/import: a "done" day becomes a full 60-minute day, verified via Playwright with zero console errors
- [x] Reloading the page preserves all habits and logs (localStorage persistence)
- [x] Export produces a valid JSON file (verified filename + download trigger) — manual check still recommended: import that file into a fresh browser profile and confirm identical state
- [x] Archiving a habit hides it from the main view; it is not deleted and can be restored
- [x] Layout remains usable (no horizontal scroll clipping controls) at a 375px-wide viewport

## Review log

- 2026-12-13, Claude Code (self-review during build): all acceptance criteria verified via Playwright smoke test (add habit, toggle today, backfill a past day, streak/total derivation, reload persistence, export download, archive/restore, 375px viewport) — zero console errors across the run. Import round-trip into a separate browser profile not exercised by the automated test; recommend the owner do one manual export→import check.
- 2026-12-13, Claude Code (post-launch revision): implemented the owner's duration-tap request (see §Deviations). Re-verified via Playwright: v1→v2 migration (done day → 60min), 5-tap cycle (15→30→45→60→wrap to 0, streak resets on wrap), color gradient renders distinct shades at 30m vs 60m, total pill shows correct duration format — zero console errors.
- 2026-12-13, Claude Code (theme redesign): reskinned to a bright/playful light theme per owner request (kid co-uses the board). Verified via Playwright screenshots (desktop board, add-habit dialog, 390px mobile) — zero console errors.
- 2026-12-14, Claude Code (audit fixes): implemented owner's 4-item audit — (1) optional Actor field per habit, shown as a tag + in tooltips; (2) heatmap window changed to fixed Dec 2026–Dec 2027 (see §Deviations, D6 replaced); (3) verified month-length correctness across the new window via automated check — 13 months, 396 days, zero mismatches, including Feb 2027's 28 days; (4) day-of-week labels now show all 7 (Mon–Sun). Re-verified via Playwright: actor tag renders and round-trips through edit dialog, tooltip format, footer range label, full 13-month grid screenshot — zero console errors.
- 2026-12-14, Claude Code (auto-roll window): replaced the hardcoded `VIEW_START`/`VIEW_END` constants with `getViewRange()`, computed from the current date against a fixed epoch anchor, so the Dec-to-Dec window now advances automatically every Dec 1st (see §Deviations). Verified via Playwright: current window still resolves to Dec 2026–Dec 2027 (today is 14-Dec-2026), footer label renders correctly, month-length check still passes (396 days, zero mismatches, Feb 2027 = 28 days), and `getViewRange()` tested against future dates confirms it rolls forward exactly once per year, on Dec 1st, with no code change required — zero console errors.
- 2026-12-14, Claude Code (configurable tap step & daily goal): made per-habit tap size (15/30/60 min) and daily goal (1h–10h) editable in the habit dialog, schema bumped v2→v3 with auto-migration, and the color-gradient intensity formula generalized from the old fixed-60min lookup table to a ratio-based calculation (see §Deviations). Re-verified via Playwright: v2 backup migrates cleanly to v3 with defaults applied and existing minutes untouched; a new "Sleep" habit (step=30min, goal=7h) cycles correctly through 14 taps to exactly 420min/"maxed", wraps on the 15th tap, and shows a visibly distinct gradient across low/mid/full-ratio days — zero console errors.
