import { query } from '../db/pool.js';

/**
 * Exports all user-owned TimeWise data as a structured JSON backup.
 */
export async function exportUserData(req, res) {
  const userId = req.user.id;

  const [
    userRes,
    categoriesRes,
    goalsRes,
    milestonesRes,
    tasksRes,
    eventsRes,
    remindersRes,
    notesRes,
    productivityRes,
  ] = await Promise.all([
    query(
      'SELECT id, email, name, timezone, theme, sound_enabled, daily_summary_enabled, daily_summary_hour, created_at FROM users WHERE id = $1',
      [userId]
    ),
    query('SELECT * FROM categories WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM goals WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM milestones WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM tasks WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM calendar_events WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM reminders WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM notes WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM productivity_records WHERE user_id = $1 ORDER BY day DESC', [userId]),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    version: '1.0',
    user: userRes.rows[0] || null,
    data: {
      categories: categoriesRes.rows,
      goals: goalsRes.rows,
      milestones: milestonesRes.rows,
      tasks: tasksRes.rows,
      calendar_events: eventsRes.rows,
      reminders: remindersRes.rows,
      notes: notesRes.rows,
      productivity_records: productivityRes.rows,
    },
  };

  res.setHeader('Content-Disposition', `attachment; filename="timewise-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(payload);
}
