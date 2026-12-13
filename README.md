# Streaks — Habit Heatmap Tracker

A homemade, single-user habit tracker with a GitHub-contribution-style annual heatmap per habit, inspired by apps like FocusHero.

See [`PRP.md`](./PRP.md) for the full spec: locked scope decisions, assumptions, user stories, and acceptance criteria.

## Use it

Just open `index.html` in any modern browser — no build step, no server, no sign-in, no network calls. Works from a local file or from a static host (e.g. GitHub Pages).

- Click **+ Add habit** to create one (name, emoji icon, color).
- Click any day cell (today or in the past) to toggle it done/not-done.
- 🔥 shows your current consecutive-day streak; the day count shows total days done this year.
- **Export** downloads a full backup as JSON. **Import** restores from that file.
- Archive a habit to hide it without deleting it; restore it any time from "Archived habits" at the bottom.

## Data & privacy

All data is stored in your browser's `localStorage`, under the key `streaksHabitTracker`. Nothing is sent anywhere — there are no network calls in this app at all.

Because it's local-only, clearing your browser's site data (or switching browsers/devices) loses your data unless you've exported a backup first. **Export regularly.**

## Schema

```json
{
  "version": 1,
  "habits": [
    {
      "id": "uuid",
      "name": "Reading",
      "icon": "📚",
      "color": "#f97316",
      "archived": false,
      "sortOrder": 0,
      "logs": { "2026-01-05": true, "2026-01-06": true }
    }
  ]
}
```

`version` is bumped if the schema ever changes, so a future version can migrate old backups safely.

## Tech

Plain HTML, CSS and vanilla JS. No frameworks, no bundler, no dependencies, no CDN scripts — by design (see PRP.md § Constraints).

## Deployment

This repo is deployed via **GitHub Pages**, serving directly from the `master` branch root — no build step needed. Any push to `master` redeploys automatically.
