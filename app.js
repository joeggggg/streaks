// Streaks — Habit Heatmap Tracker
// Plain vanilla JS, no build step, no network calls, no dependencies.
// Data lives entirely in localStorage. See PRP.md for the full spec.

const STORAGE_KEY = 'streaksHabitTracker';
const SCHEMA_VERSION = 3; // v3: tap step & daily max are per-habit (tapStep, maxMinutes) instead of global
const DEFAULT_TAP_STEP = 15;
const DEFAULT_MAX_MINUTES = 60;

// Alpha (blended over the light card background) for the heatmap gradient,
// scaled by how much of the habit's own daily max has been logged. This
// replaces a lookup table keyed to the old fixed 15/30/45/60 steps, since
// step size and daily max are now configurable per habit.
function intensityAlpha(minutes, maxMinutes) {
  const ratio = Math.min(1, minutes / maxMinutes);
  return 0.2 + ratio * 0.8;
}

const PALETTE = [
  '#ff6b6b', // coral red
  '#ffa94d', // tangerine
  '#ffd43b', // sunshine yellow
  '#69db7c', // lime green
  '#22d3c7', // turquoise
  '#4da3ff', // sky blue
  '#9775fa', // grape purple
  '#f783ac', // bubblegum pink
];

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// The heatmap's display window auto-rolls forward every year. It is always a
// 13-month strip from Dec 1 of some year through Dec 31 of the next, so it
// never resets and drops the current December on Jan 1 (the original owner
// request). EPOCH_ANCHOR is the very first such window (Dec 2026, when the
// owner started using the app); every Dec 1 after that, the window advances
// to the next Dec-to-Dec strip automatically — no code change needed.
const EPOCH_ANCHOR = new Date(2026, 11, 1); // Tue 1 Dec 2026 — first window's start

function getViewRange(today = new Date()) {
  let startYear = today.getFullYear();
  if (today.getMonth() < 11) startYear -= 1; // before December => still in the prior window
  let start = new Date(startYear, 11, 1);
  if (start < EPOCH_ANCHOR) start = new Date(EPOCH_ANCHOR);
  const end = new Date(start.getFullYear() + 1, 11, 31);
  return { start, end };
}

let state = loadState();

// ---------- State ----------

function emptyState() {
  return { version: SCHEMA_VERSION, habits: [] };
}

// v1 logs were `{ date: true }` (binary done/not-done). v2 logs are
// `{ date: minutes }` (0-60 in 15-min steps, one global step/cap). Treat any
// v1 "done" day as a full 60-minute day so existing streaks/colors carry
// over faithfully.
function migrateFromV1(oldState) {
  const habits = oldState.habits.map(h => {
    const logs = {};
    Object.entries(h.logs || {}).forEach(([date, done]) => {
      if (done) logs[date] = DEFAULT_MAX_MINUTES;
    });
    return { ...h, logs };
  });
  return { version: 2, habits };
}

// v3 makes tap step and daily max configurable per habit instead of one
// global 15-min/60-min pair. Defaulting to those old globals means every
// existing habit (and its logged minutes) keeps behaving exactly as before.
function migrateFromV2(oldState) {
  const habits = oldState.habits.map(h => ({
    tapStep: DEFAULT_TAP_STEP,
    maxMinutes: DEFAULT_MAX_MINUTES,
    ...h,
  }));
  return { version: SCHEMA_VERSION, habits };
}

function coerceState(parsed) {
  if (!parsed || !Array.isArray(parsed.habits)) return null;
  if (parsed.version === 1) return migrateFromV2(migrateFromV1(parsed));
  if (parsed.version === 2) return migrateFromV2(parsed);
  if (parsed.version === SCHEMA_VERSION) return parsed;
  return null;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const coerced = coerceState(JSON.parse(raw));
    return coerced || emptyState();
  } catch (e) {
    console.error('Failed to load state, starting fresh.', e);
    return emptyState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function newId() {
  return (crypto.randomUUID ? crypto.randomUUID() : `h_${Date.now()}_${Math.random().toString(36).slice(2)}`);
}

// ---------- Date helpers ----------

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function isInViewRange(d) {
  const { start, end } = getViewRange();
  return d >= start && d <= end;
}

// Monday-start weeks covering [start, end] inclusive. Pure date arithmetic
// (JS Date handles month/year rollovers and real day-counts, 28-31, itself),
// so this is correct for any range regardless of month lengths or leap years.
// Returns an array of weeks, each an array of 7 Date objects (Mon..Sun).
function buildWeeks(start, end) {
  const isoDow = (start.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const gridStart = new Date(start);
  gridStart.setDate(start.getDate() - isoDow);

  const weeks = [];
  let cursor = new Date(gridStart);
  while (cursor <= end) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}

// ---------- Derived stats ----------

function computeStreak(habit) {
  const today = startOfToday();
  const cursor = new Date(today);
  let count = 0;

  if (habit.logs[dateKey(cursor)]) {
    count = 1;
  }
  cursor.setDate(cursor.getDate() - 1);

  while (habit.logs[dateKey(cursor)]) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

function computeTotalMinutes(habit) {
  return Object.values(habit.logs).reduce((sum, m) => sum + (m || 0), 0);
}

function formatDuration(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function minutesToday(habit) {
  return habit.logs[dateKey(startOfToday())] || 0;
}

function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ---------- Habit mutations ----------

function toggleDay(habitId, dateObj) {
  const habit = state.habits.find(h => h.id === habitId);
  if (!habit) return;

  const today = startOfToday();
  if (dateObj > today) return;
  if (!isInViewRange(dateObj)) return;

  const key = dateKey(dateObj);
  const current = habit.logs[key] || 0;
  const next = current + habit.tapStep;
  if (next > habit.maxMinutes) {
    delete habit.logs[key]; // tap past the daily max wraps back to empty
  } else {
    habit.logs[key] = next;
  }
  saveState();
  renderAll();
}

function archiveHabit(habitId, archived) {
  const habit = state.habits.find(h => h.id === habitId);
  if (!habit) return;
  habit.archived = archived;
  saveState();
  renderAll();
}

function moveHabit(habitId, direction) {
  const visible = state.habits.filter(h => !h.archived).sort((a, b) => a.sortOrder - b.sortOrder);
  const idx = visible.findIndex(h => h.id === habitId);
  const swapWith = idx + direction;
  if (idx < 0 || swapWith < 0 || swapWith >= visible.length) return;

  const a = visible[idx];
  const b = visible[swapWith];
  const tmp = a.sortOrder;
  a.sortOrder = b.sortOrder;
  b.sortOrder = tmp;
  saveState();
  renderAll();
}

function upsertHabitFromForm() {
  const id = document.getElementById('habitId').value;
  const name = document.getElementById('habitName').value.trim();
  const icon = document.getElementById('habitIcon').value.trim() || '✅';
  const color = document.getElementById('habitColor').value || PALETTE[0];
  const actor = document.getElementById('habitActor').value.trim();
  const tapStep = parseInt(document.getElementById('habitStep').value, 10) || DEFAULT_TAP_STEP;
  const maxMinutes = parseInt(document.getElementById('habitMax').value, 10) || DEFAULT_MAX_MINUTES;

  if (!name) return;

  if (id) {
    const habit = state.habits.find(h => h.id === id);
    if (habit) {
      habit.name = name;
      habit.icon = icon;
      habit.color = color;
      habit.actor = actor;
      habit.tapStep = tapStep;
      habit.maxMinutes = maxMinutes;
    }
  } else {
    const maxSort = state.habits.reduce((m, h) => Math.max(m, h.sortOrder), -1);
    state.habits.push({
      id: newId(),
      name,
      icon,
      color,
      actor,
      tapStep,
      maxMinutes,
      archived: false,
      sortOrder: maxSort + 1,
      logs: {},
    });
  }
  saveState();
  renderAll();
}

// ---------- Rendering ----------

function renderAll() {
  const list = document.getElementById('habitList');
  const emptyState_ = document.getElementById('emptyState');
  list.innerHTML = '';

  const visible = state.habits.filter(h => !h.archived).sort((a, b) => a.sortOrder - b.sortOrder);
  const archived = state.habits.filter(h => h.archived);

  emptyState_.hidden = state.habits.length > 0;

  visible.forEach((habit, i) => {
    list.appendChild(renderHabitCard(habit, i === 0, i === visible.length - 1));
  });

  renderArchivedSection(archived);
  const { start: rangeStart, end: rangeEnd } = getViewRange();
  document.getElementById('yearLabel').textContent =
    `${MONTH_LABELS[rangeStart.getMonth()]} ${rangeStart.getFullYear()} – ${MONTH_LABELS[rangeEnd.getMonth()]} ${rangeEnd.getFullYear()}`;
}

function renderArchivedSection(archived) {
  let section = document.getElementById('archivedSection');
  if (section) section.remove();
  if (archived.length === 0) return;

  section = document.createElement('details');
  section.id = 'archivedSection';
  section.className = 'archived-toggle';

  const summary = document.createElement('summary');
  summary.textContent = `Archived habits (${archived.length})`;
  section.appendChild(summary);

  archived.forEach(habit => {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.gap = '8px';
    row.style.margin = '8px 0';

    const label = document.createElement('span');
    label.textContent = habit.actor ? `${habit.actor} — ${habit.icon} ${habit.name}` : `${habit.icon} ${habit.name}`;
    row.appendChild(label);

    const restoreBtn = document.createElement('button');
    restoreBtn.className = 'btn btn-ghost';
    restoreBtn.textContent = 'Restore';
    restoreBtn.addEventListener('click', () => archiveHabit(habit.id, false));
    row.appendChild(restoreBtn);

    section.appendChild(row);
  });

  document.querySelector('.app-footer').insertAdjacentElement('beforebegin', section);
}

function renderHabitCard(habit, isFirst, isLast) {
  const card = document.createElement('section');
  card.className = 'habit-card';
  card.style.setProperty('--habit-color', habit.color);

  const head = document.createElement('div');
  head.className = 'habit-card-head';

  const title = document.createElement('div');
  title.className = 'habit-title';
  const actorTag = habit.actor ? `<span class="actor-tag">${escapeHtml(habit.actor)}</span>` : '';
  title.innerHTML = `${actorTag}<span class="habit-icon">${habit.icon}</span><span>${escapeHtml(habit.name)}</span>`;

  const menu = document.createElement('div');
  menu.className = 'habit-menu';
  menu.appendChild(makeIconBtn('↑', 'Move up', () => moveHabit(habit.id, -1), isFirst));
  menu.appendChild(makeIconBtn('↓', 'Move down', () => moveHabit(habit.id, 1), isLast));
  menu.appendChild(makeIconBtn('✎', 'Edit', () => openHabitDialog(habit)));
  menu.appendChild(makeIconBtn('🗄', 'Archive', () => archiveHabit(habit.id, true)));
  title.appendChild(menu);

  const stats = document.createElement('div');
  stats.className = 'habit-stats';

  const streak = computeStreak(habit);
  const todayMinutes = minutesToday(habit);
  const done = todayMinutes > 0;

  const statusPill = document.createElement('span');
  statusPill.className = `pill ${done ? 'pill-done' : 'pill-today'}`;
  statusPill.textContent = done ? `✓ ${formatDuration(todayMinutes)}` : 'Today';
  statusPill.title = `Tap to add ${formatDuration(habit.tapStep)} (goal ${formatDuration(habit.maxMinutes)}/day)`;
  statusPill.addEventListener('click', () => toggleDay(habit.id, startOfToday()));

  const streakPill = document.createElement('span');
  streakPill.className = 'pill';
  streakPill.textContent = `🔥 ${streak}`;

  const totalPill = document.createElement('span');
  totalPill.className = 'pill';
  totalPill.textContent = formatDuration(computeTotalMinutes(habit));

  const goalPill = document.createElement('span');
  goalPill.className = 'pill pill-goal';
  goalPill.textContent = `Goal ${formatDuration(habit.maxMinutes)}`;

  stats.append(statusPill, streakPill, totalPill, goalPill);

  head.append(title, stats);
  card.appendChild(head);
  card.appendChild(buildHeatmapDom(habit));

  return card;
}

function makeIconBtn(symbol, title, onClick, disabled) {
  const btn = document.createElement('button');
  btn.className = 'icon-btn';
  btn.textContent = symbol;
  btn.title = title;
  btn.type = 'button';
  if (disabled) {
    btn.disabled = true;
    btn.style.opacity = '0.3';
  } else {
    btn.addEventListener('click', onClick);
  }
  return btn;
}

function buildHeatmapDom(habit) {
  const { start: rangeStart, end: rangeEnd } = getViewRange();
  const weeks = buildWeeks(rangeStart, rangeEnd);
  const today = startOfToday();

  const scroll = document.createElement('div');
  scroll.className = 'heatmap-scroll';

  const monthRow = document.createElement('div');
  monthRow.className = 'month-row';
  monthRow.style.marginLeft = '28px';

  const bodyRow = document.createElement('div');
  bodyRow.className = 'heatmap-row';

  const dayLabels = document.createElement('div');
  dayLabels.className = 'day-labels';
  DAY_LABELS.forEach(l => {
    const span = document.createElement('span');
    span.textContent = l;
    dayLabels.appendChild(span);
  });

  const heatmap = document.createElement('div');
  heatmap.className = 'heatmap';

  weeks.forEach(week => {
    const monthStart = week.find(d => d.getDate() === 1 && isInViewRange(d));
    const label = document.createElement('span');
    label.style.width = 'var(--cell-size)';
    label.textContent = monthStart ? MONTH_LABELS[monthStart.getMonth()] : '';
    monthRow.appendChild(label);

    const col = document.createElement('div');
    col.className = 'week-col';

    week.forEach(day => {
      const cell = document.createElement('div');
      cell.className = 'day-cell';

      const outOfRange = !isInViewRange(day);
      const isFuture = day > today;
      const key = dateKey(day);
      const minutes = outOfRange ? 0 : (habit.logs[key] || 0);

      if (outOfRange) {
        cell.style.visibility = 'hidden';
      } else {
        if (minutes > 0) {
          cell.classList.add('filled');
          cell.style.background = hexToRgba(habit.color, intensityAlpha(minutes, habit.maxMinutes));
          if (minutes >= habit.maxMinutes) cell.classList.add('maxed');
        }
        if (isFuture) cell.classList.add('future');
        if (dateKey(day) === dateKey(today)) cell.classList.add('today');
        const who = habit.actor ? `${habit.actor} — ` : '';
        const logged = minutes ? `: ${formatDuration(minutes)}` : ': not logged';
        cell.title = `${who}${habit.name}, ${key}${logged} (goal ${formatDuration(habit.maxMinutes)})`;
        if (!isFuture) {
          cell.addEventListener('click', () => toggleDay(habit.id, day));
        }
      }
      col.appendChild(cell);
    });

    heatmap.appendChild(col);
  });

  bodyRow.append(dayLabels, heatmap);
  scroll.append(monthRow, bodyRow);
  return scroll;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Dialog ----------

const habitDialog = document.getElementById('habitDialog');
const habitForm = document.getElementById('habitForm');

function renderColorSwatches(selected) {
  const container = document.getElementById('colorSwatches');
  container.innerHTML = '';
  PALETTE.forEach(color => {
    const swatch = document.createElement('div');
    swatch.className = 'swatch' + (color === selected ? ' selected' : '');
    swatch.style.background = color;
    swatch.addEventListener('click', () => {
      document.getElementById('habitColor').value = color;
      container.querySelectorAll('.swatch').forEach(s => s.classList.remove('selected'));
      swatch.classList.add('selected');
    });
    container.appendChild(swatch);
  });
}

function openHabitDialog(habit) {
  document.getElementById('habitDialogTitle').textContent = habit ? 'Edit habit' : 'Add habit';
  document.getElementById('habitId').value = habit ? habit.id : '';
  document.getElementById('habitName').value = habit ? habit.name : '';
  document.getElementById('habitIcon').value = habit ? habit.icon : '';
  document.getElementById('habitActor').value = habit ? (habit.actor || '') : '';
  document.getElementById('habitStep').value = habit ? habit.tapStep : DEFAULT_TAP_STEP;
  document.getElementById('habitMax').value = habit ? habit.maxMinutes : DEFAULT_MAX_MINUTES;
  const color = habit ? habit.color : PALETTE[state.habits.length % PALETTE.length];
  document.getElementById('habitColor').value = color;
  renderColorSwatches(color);
  habitDialog.showModal();
}

document.getElementById('addHabitBtn').addEventListener('click', () => openHabitDialog(null));
document.getElementById('cancelHabitBtn').addEventListener('click', () => habitDialog.close());
habitForm.addEventListener('submit', () => upsertHabitFromForm());

// ---------- Export / Import ----------

document.getElementById('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `streaks-backup-${dateKey(startOfToday())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

document.getElementById('importInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const coerced = coerceState(JSON.parse(reader.result));
      if (!coerced) {
        alert('This file does not look like a Streaks backup (unexpected format or version).');
        return;
      }
      state = coerced;
      saveState();
      renderAll();
    } catch (err) {
      alert('Could not read that file as JSON.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

// ---------- Init ----------

renderAll();
