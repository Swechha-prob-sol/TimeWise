const pad = (n) => String(n).padStart(2, '0');

// Everything is derived from the deadline timestamp and the current instant — never a stored counter.
export function getRemaining(deadline, now = Date.now()) {
  const target = new Date(deadline).getTime();
  const diff = target - now;
  const overdue = diff < 0;
  const abs = Math.abs(diff);
  const totalSeconds = Math.floor(abs / 1000);
  return {
    overdue,
    diffMs: diff,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

// 'normal' | 'approaching' (< 3 days) | 'urgent' (< 24h) | 'overdue' | 'completed'
export function getCountdownState(deadline, now, completed) {
  if (completed) return 'completed';
  const { overdue, diffMs } = getRemaining(deadline, now);
  if (overdue) return 'overdue';
  if (diffMs < 24 * 3600 * 1000) return 'urgent';
  if (diffMs < 3 * 24 * 3600 * 1000) return 'approaching';
  return 'normal';
}

export const two = pad;

export function formatDeadline(deadline, timeZone) {
  return new Date(deadline).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone,
  }).replace(',', '').toUpperCase();
}

export const formatDate = (d, timeZone) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone });

export const formatTime = (d, timeZone) =>
  new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone });

export const greeting = (timeZone) => {
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone }).format(new Date())) % 24;
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

// Convert a datetime-local value ("2026-11-30T23:59") to an ISO instant in the user's timezone.
export function localInputToISO(value, timeZone) {
  if (!value) return null;
  const [datePart, timePart = '00:00'] = value.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // Find the offset of `timeZone` at that instant and correct for it.
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(new Date(guess));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  const asLocal = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(guess - (asLocal - guess)).toISOString();
}

// Inverse: ISO instant -> value for <input type="datetime-local"> in the user's timezone.
export function isoToLocalInput(iso, timeZone) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(iso));
  const g = (t) => p.find((x) => x.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`;
}

export const defaultDeadlineInput = (timeZone, daysAhead = 1, hour = 18) => {
  const base = isoToLocalInput(new Date(Date.now() + daysAhead * 86400000).toISOString(), timeZone);
  return `${base.slice(0, 11)}${pad(hour)}:00`;
};

// Extract a 'YYYY-MM-DD' date-only string without shifting pure dates across timezones.
export function extractDateOnly(val, timeZone) {
  if (!val) return '';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (timeZone) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return new Intl.DateTimeFormat('en-CA', { timeZone }).format(d);
    }
  }
  return s.slice(0, 10);
}

// Add calendar days to a 'YYYY-MM-DD' string using pure UTC calendar math.
export function addDaysToYmd(ymd, days) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// Format a 'YYYY-MM-DD' date-only string without timezone conversion.
export function formatDateOnly(ymd, { includeYear = true } = {}) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

// Format a goal's inclusive date range (e.g. "12 Dec – 17 Dec 2026" or "8 Dec 2026").
export function formatGoalDateRange(goal, timeZone) {
  if (!goal) return null;
  const endYmd = extractDateOnly(goal.end_date, timeZone) || extractDateOnly(goal.deadline_at, timeZone);
  if (!endYmd) return null;
  const startYmd = extractDateOnly(goal.start_date, timeZone);
  if (!startYmd || startYmd === endYmd) {
    return formatDateOnly(endYmd, { includeYear: true });
  }
  const sameYear = startYmd.slice(0, 4) === endYmd.slice(0, 4);
  return `${formatDateOnly(startYmd, { includeYear: !sameYear })} – ${formatDateOnly(endYmd, { includeYear: true })}`;
}

// Detect whether a deadline timestamp represents a Full Day (23:59 / 00:00) in the user's timezone.
export function isFullDayDeadline(deadlineAt, timeZone) {
  if (!deadlineAt) return true;
  const s = String(deadlineAt);
  if (timeZone) {
    const localHm = isoToLocalInput(s, timeZone).slice(11, 16);
    if (localHm === '23:59' || localHm === '00:00') return true;
  }
  return s.includes('23:59:00') || s.includes('23:59:59') || s.includes('00:00:00');
}

// Compute the countdown deadline for a goal:
// - Date-range goals count down to the START date (preserving time, or 23:59 for Full Day)
// - Single-day goals count down to deadline_at
export function getGoalCountdownDeadline(goal, timeZone) {
  if (!goal) return null;
  const startYmd = extractDateOnly(goal.start_date, timeZone);
  const endYmd = extractDateOnly(goal.end_date, timeZone);
  if (startYmd && endYmd && startYmd !== endYmd) {
    if (isFullDayDeadline(goal.deadline_at, timeZone)) {
      return localInputToISO(`${startYmd}T23:59`, timeZone);
    }
    const hm = goal.deadline_at ? isoToLocalInput(goal.deadline_at, timeZone).slice(11, 16) : '23:59';
    return localInputToISO(`${startYmd}T${hm}`, timeZone);
  }
  return goal.deadline_at;
}
