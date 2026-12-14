# Streaks — Habit Heatmap Tracker

A homemade, single-user habit tracker with a GitHub-contribution-style annual heatmap per habit, inspired by apps like FocusHero.

See [`PRP.md`](./PRP.md) for the full spec: locked scope decisions, assumptions, user stories, and acceptance criteria.

## Use it

Just open `index.html` in any modern browser — no build step, no server, no sign-in, no network calls. Works from a local file or from a static host (e.g. GitHub Pages).

- Click **+ Add habit** to create one (name, emoji icon, color).
- Click any day cell (today or in the past) to log **+15 minutes** for that day. Tap again to add another 15 — up to 1 hour (4 taps), then a 5th tap wraps back to empty. The cell's color gets brighter/more saturated the more you've logged that day.
- 🔥 shows your current consecutive-day streak (any day with ≥15 min logged counts); the pill on the right shows total time logged this year.
- **Export** downloads a full backup as JSON. **Import** restores from that file.
- Archive a habit to hide it without deleting it; restore it any time from "Archived habits" at the bottom.

## Data & privacy

All data is stored in your browser's `localStorage`, under the key `streaksHabitTracker`. Nothing is sent anywhere — there are no network calls in this app at all.

Because it's local-only, clearing your browser's site data (or switching browsers/devices) loses your data unless you've exported a backup first. **Export regularly.**

## Schema

```json
{
  "version": 2,
  "habits": [
    {
      "id": "uuid",
      "name": "Reading",
      "icon": "📚",
      "color": "#f97316",
      "archived": false,
      "sortOrder": 0,
      "logs": { "2026-01-05": 60, "2026-01-06": 15 }
    }
  ]
}
```

`logs` values are minutes (15/30/45/60) rather than a boolean — each tap on a day cell adds 15 minutes, wrapping back to 0 after a 5th tap. `version` is bumped whenever the schema changes; the app auto-migrates a v1 backup (binary done/not-done) by treating any "done" day as a full 60-minute day.

## Design

Bright, playful, light theme (not the original dark GitHub-style look) — rainbow habit palette, gradient accents, rounded "candy" shapes, and a glow effect on a fully-logged (1h) day. Chosen to feel inviting for a kid using it alongside the owner, rather than like a developer tool.

## Tech

Plain HTML, CSS and vanilla JS. No frameworks, no bundler, no dependencies, no CDN scripts — by design (see PRP.md § Constraints).

## Deployment

This repo is deployed via **GitHub Pages**, serving directly from the `master` branch root — no build step needed. Any push to `master` redeploys automatically.
