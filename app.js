// Streaks — Habit Heatmap Tracker
// Plain vanilla JS, no build step, no network calls, no dependencies.
// Data lives entirely in localStorage. See PRP.md for the full spec.

const STORAGE_KEY = 'streaksHabitTracker';
const SCHEMA_VERSION = 1;

const PALETTE = [
  '#f97316', // orange
  '#22c55e', // green
  '#60a5fa', // blue
  '#eab308', // yellow
  '#2dd4bf', // teal
  '#f472b6', // pink
  '#a78bfa', // purple
  '#f87171', // red
];

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

let state = loadState();

// ---------- State ----------

function emptyState() {
  return { version: SCHEMA_VERSION, habits: [] };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SCHEMA_VERSION || !Array.isArray(parsed.habits)) {
      return emptyState();
    }
    return parsed;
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

function currentYear() {
  return startOfToday().getFullYear();
}

// Monday-start weeks covering Jan 1 – Dec 31 of `year`.
// Returns an array of weeks, each an array of 7 Date objects (Mon..Sun).
function buildWeeks(year) {
  const jan1 = new Date(year, 0, 1);
  const isoDow = (jan1.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const gridStart = new Date(jan1);
  gridStart.setDate(jan1.getDate() - isoDow);

  const dec31 = new Date(year, 11, 31);
  const weeks = [];
  let cursor = new Date(gridStart);
  while (cursor <= dec31) {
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

function computeTotal(habit) {
  return Object.values(habit.logs).filter(Boolean).length;
}

function isDoneToday(habit) {
  return !!habit.logs[dateKey(startOfToday())];
}

// ---------- Habit mutations ----------

function toggleDay(habitId, dateObj) {
  const habit = state.habits.find(h => h.id === habitId);
  if (!habit) return;

  const today = startOfToday();
  if (dateObj > today) return;
  if (dateObj.getFullYear() !== currentYear()) return;

  const key = dateKey(dateObj);
  if (habit.logs[key]) {
    delete habit.logs[key];
  } else {
    habit.logs[key] = true;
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

  if (!name) return;

  if (id) {
    const habit = state.habits.find(h => h.id === id);
    if (habit) {
      habit.name = name;
      habit.icon = icon;
      habit.color = color;
    }
  } else {
    const maxSort = state.habits.reduce((m, h) => Math.max(m, h.sortOrder), -1);
    state.habits.push({
      id: newId(),
      name,
      icon,
      color,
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
  document.getElementById('yearLabel').textContent = String(currentYear());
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
    label.textContent = `${habit.icon} ${habit.name}`;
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
  title.innerHTML = `<span>${habit.icon}</span><span>${escapeHtml(habit.name)}</span>`;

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
  const total = computeTotal(habit);
  const done = isDoneToday(habit);

  const statusPill = document.createElement('span');
  statusPill.className = `pill ${done ? 'pill-done' : 'pill-today'}`;
  statusPill.textContent = done ? '✓ Done' : 'Today';
  if (!done) {
    statusPill.addEventListener('click', () => toggleDay(habit.id, startOfToday()));
  }

  const streakPill = document.createElement('span');
  streakPill.className = 'pill';
  streakPill.textContent = `🔥 ${streak}`;

  const totalPill = document.createElement('span');
  totalPill.className = 'pill';
  totalPill.textContent = `${total} days`;

  stats.append(statusPill, streakPill, totalPill);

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
  const year = currentYear();
  const weeks = buildWeeks(year);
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
    const monthStart = week.find(d => d.getDate() === 1 && d.getFullYear() === year);
    const label = document.createElement('span');
    label.style.width = 'var(--cell-size)';
    label.textContent = monthStart ? MONTH_LABELS[monthStart.getMonth()] : '';
    monthRow.appendChild(label);

    const col = document.createElement('div');
    col.className = 'week-col';

    week.forEach(day => {
      const cell = document.createElement('div');
      cell.className = 'day-cell';

      const outOfYear = day.getFullYear() !== year;
      const isFuture = day > today;
      const key = dateKey(day);
      const isFilled = !outOfYear && !!habit.logs[key];

      if (outOfYear) {
        cell.style.visibility = 'hidden';
      } else {
        if (isFilled) cell.classList.add('filled');
        if (isFuture) cell.classList.add('future');
        if (dateKey(day) === dateKey(today)) cell.classList.add('today');
        cell.title = `${key}${isFilled ? ' — done' : ''}`;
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
      const parsed = JSON.parse(reader.result);
      if (!parsed || parsed.version !== SCHEMA_VERSION || !Array.isArray(parsed.habits)) {
        alert('This file does not look like a Streaks backup (unexpected format or version).');
        return;
      }
      state = parsed;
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
