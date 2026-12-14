# Streaks — Habit Heatmap Tracker

A homemade habit tracker with a GitHub-contribution-style heatmap per habit, inspired by apps like FocusHero. Built for local-only, single-device storage, but shareable across family members on one screen (each habit can optionally be tagged with who's tracking it).

See [`PRP.md`](./PRP.md) for the full spec: locked scope decisions, assumptions, user stories, and acceptance criteria.

## Use it

Just open `index.html` in any modern browser — no build step, no server, no sign-in, no network calls. Works from a local file or from a static host (e.g. GitHub Pages).

- Click **+ Add habit** to create one: name, emoji icon, color, optionally **who's tracking it** (e.g. "Dad" — shown as a small tag next to the habit name, handy on a shared family board), and two per-habit tracking settings:
  - **Minutes per tap**: 15 / 30 / 60 min added each time you tap a day cell.
  - **Daily goal**: 1h–10h, the cap a day's tapping cycles back to 0 after. Good for a quick habit (keep the 15-min/1h default) or a long one like Sleep (e.g. 30-min taps, 7h goal).
- Click any day cell (today or in the past) to log one tap's worth of minutes for that day. Keep tapping to add more, up to the habit's daily goal, then the next tap wraps back to empty. The cell's color gets brighter/more saturated the closer you are to that habit's own goal — shown as the **Goal** pill on the card.
- 🔥 shows your current consecutive-day streak (any day with time logged counts); the pill on the right shows total time logged in the tracked window.
- The heatmap shows a rolling **13-month Dec-to-Dec window** (not "this calendar year"), currently **Dec 2026 – Dec 2027**. It auto-rolls forward every Dec 1st (next: Dec 2027 – Dec 2028, then Dec 2028 – Dec 2029, and so on) — no manual update needed. See `PRP.md` § Deviations for why.
- **Export** downloads a full backup as JSON. **Import** restores from that file.
- Archive a habit to hide it without deleting it; restore it any time from "Archived habits" at the bottom.

## Data & privacy

All data is stored in your browser's `localStorage`, under the key `streaksHabitTracker`. Nothing is sent anywhere — there are no network calls in this app at all.

Because it's local-only, clearing your browser's site data (or switching browsers/devices) loses your data unless you've exported a backup first. **Export regularly.**

## Schema

```json
{
  "version": 3,
  "habits": [
    {
      "id": "uuid",
      "name": "Sleep",
      "icon": "😴",
      "color": "#4da3ff",
      "actor": "Dad",
      "tapStep": 30,
      "maxMinutes": 420,
      "archived": false,
      "sortOrder": 0,
      "logs": { "2026-12-05": 420, "2026-12-06": 210 }
    }
  ]
}
```

`logs` values are minutes logged that day, in multiples of the habit's `tapStep`, up to its `maxMinutes` — each tap adds `tapStep` minutes, wrapping back to 0 once a tap would exceed `maxMinutes`. `tapStep` and `maxMinutes` are per habit (15/30/60 min steps; 1h–10h goals), defaulting to 15/60 for any habit from an older backup. `actor` is optional free text (blank if omitted). `version` is bumped whenever the schema changes; the app auto-migrates older backups: v1 (binary done/not-done) → v2 (global 15-min-step minutes) → v3 (per-habit step/goal), with no data loss.

## Design

Bright, playful, light theme (not the original dark GitHub-style look) — rainbow habit palette, gradient accents, rounded "candy" shapes, and a glow effect on a fully-logged (1h) day. Chosen to feel inviting for a kid using it alongside the owner, rather than like a developer tool.

## Tech

Plain HTML, CSS and vanilla JS. No frameworks, no bundler, no dependencies, no CDN scripts — by design (see PRP.md § Constraints).

## Deployment

This repo is deployed via **GitHub Pages**, serving directly from the `master` branch root — no build step needed. Any push to `master` redeploys automatically.
