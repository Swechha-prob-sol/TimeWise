import { query } from '../db/pool.js';
import { addDays, localDay } from '../utils/time.js';

// Recompute the productivity record for one local calendar day from the tasks due on that day.
export async function refreshDay(userId, timezone, day) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS planned,
            COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
            COUNT(*) FILTER (WHERE status <> 'completed' AND due_at < now())::int AS overdue
       FROM tasks
      WHERE user_id = $1 AND (due_at AT TIME ZONE $2)::date = $3::date`,
    [userId, timezone, day],
  );
  const { planned, completed, overdue } = rows[0];
  const pending = planned - completed - overdue;
  const pct = planned === 0 ? 0 : Math.round((completed / planned) * 100);
  await query(
    `INSERT INTO productivity_records (user_id, day, planned, completed, pending, overdue, completion_pct)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (user_id, day) DO UPDATE
       SET planned = EXCLUDED.planned, completed = EXCLUDED.completed, pending = EXCLUDED.pending,
           overdue = EXCLUDED.overdue, completion_pct = EXCLUDED.completion_pct`,
    [userId, day, planned, completed, pending, overdue, pct],
  );
  return { day, planned, completed, pending, overdue, completion_pct: pct };
}

// Call after any task mutation with the instants affected (old and new due dates).
export async function refreshForInstants(user, instants) {
  const days = new Set([localDay(new Date(), user.timezone)]);
  for (const i of instants) if (i) days.add(localDay(new Date(i), user.timezone));
  for (const d of days) await refreshDay(user.id, user.timezone, d);
}

const isSuccess = (r) => r.planned > 0 && r.completed === r.planned;

// A day only counts toward a streak if it had planned tasks and every one was completed.
// Today does not break the streak while it is still in progress.
export async function getStreaks(user) {
  const today = localDay(new Date(), user.timezone);
  await query(`UPDATE productivity_records SET finalized = TRUE WHERE user_id = $1 AND day < $2::date`, [user.id, today]);
  const { rows } = await query(
    `SELECT day, planned, completed FROM productivity_records WHERE user_id = $1 ORDER BY day ASC`,
    [user.id],
  );
  const ok = new Set(rows.filter(isSuccess).map((r) => r.day));

  let longest = 0;
  let run = 0;
  let prev = null;
  for (const day of [...ok].sort()) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }

  let cursor = ok.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (ok.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, longest };
}

export async function getRecentDays(user, days = 7) {
  const today = localDay(new Date(), user.timezone);
  const from = addDays(today, -(days - 1));
  const { rows } = await query(
    `SELECT day, planned, completed, pending, overdue, completion_pct
       FROM productivity_records WHERE user_id = $1 AND day >= $2::date AND day <= $3::date ORDER BY day`,
    [user.id, from, today],
  );
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(from, i);
    return byDay.get(day) ?? { day, planned: 0, completed: 0, pending: 0, overdue: 0, completion_pct: 0 };
  });
}
