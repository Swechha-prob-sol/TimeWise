import { query } from '../db/pool.js';

let intervalHandle = null;

export async function checkAndDispatchReminders() {
  try {
    // 1. Process pending reminders that are due
    const { rows: dueReminders } = await query(
      `SELECT r.*,
              CASE r.target_type
                WHEN 'goal' THEN (SELECT title FROM goals WHERE id = r.target_id)
                WHEN 'task' THEN (SELECT title FROM tasks WHERE id = r.target_id)
                WHEN 'milestone' THEN (SELECT title FROM milestones WHERE id = r.target_id)
                WHEN 'event' THEN (SELECT title FROM calendar_events WHERE id = r.target_id)
              END AS title,
              CASE r.target_type
                WHEN 'goal' THEN (SELECT deadline_at FROM goals WHERE id = r.target_id)
                WHEN 'task' THEN (SELECT due_at FROM tasks WHERE id = r.target_id)
                WHEN 'milestone' THEN (SELECT deadline_at FROM milestones WHERE id = r.target_id)
                WHEN 'event' THEN (SELECT start_at FROM calendar_events WHERE id = r.target_id)
              END AS due_timestamp
         FROM reminders r
        WHERE r.status = 'pending' AND r.remind_at <= now()
        LIMIT 50`,
    );

    for (const rem of dueReminders) {
      if (!rem.title) {
        // Target was deleted; clean up reminder
        await query(`UPDATE reminders SET status = 'dismissed' WHERE id = $1`, [rem.id]);
        continue;
      }

      const dedupeKey = `rem_${rem.id}`;
      const title = `Reminder: ${rem.title}`;
      const body = rem.offset_minutes
        ? `Upcoming in ${rem.offset_minutes} minutes!`
        : `Your ${rem.target_type} deadline is here!`;

      // Insert notification
      await query(
        `INSERT INTO notifications (user_id, kind, title, body, target_type, target_id, dedupe_key)
         VALUES ($1, 'reminder', $2, $3, $4, $5, $6)
         ON CONFLICT (user_id, dedupe_key) DO NOTHING`,
        [rem.user_id, title, body, rem.target_type, rem.target_id, dedupeKey],
      );

      // Mark reminder sent
      await query(`UPDATE reminders SET status = 'sent', sent_at = now() WHERE id = $1`, [rem.id]);
    }

    // 2. Check for overdue goals/tasks and generate overdue notices (once per day per item)
    const { rows: overdueGoals } = await query(
      `SELECT g.id, g.user_id, g.title, g.deadline_at,
              to_char(now(), 'YYYY-MM-DD') AS today_str
         FROM goals g
        WHERE g.status = 'active'
          AND g.deadline_at < now()
          AND g.deadline_at >= now() - INTERVAL '7 days'
        LIMIT 20`,
    );

    for (const g of overdueGoals) {
      const dedupeKey = `overdue_goal_${g.id}_${g.today_str}`;
      await query(
        `INSERT INTO notifications (user_id, kind, title, body, target_type, target_id, dedupe_key)
         VALUES ($1, 'overdue', $2, $3, 'goal', $4, $5)
         ON CONFLICT (user_id, dedupe_key) DO NOTHING`,
        [g.user_id, `Goal Overdue: ${g.title}`, `This goal passed its deadline. Review progress and reschedule if needed.`, g.id, dedupeKey],
      );
    }

    const { rows: overdueTasks } = await query(
      `SELECT t.id, t.user_id, t.title, t.due_at,
              to_char(now(), 'YYYY-MM-DD') AS today_str
         FROM tasks t
        WHERE t.status <> 'completed'
          AND t.due_at < now()
          AND t.due_at >= now() - INTERVAL '3 days'
        LIMIT 20`,
    );

    for (const t of overdueTasks) {
      const dedupeKey = `overdue_task_${t.id}_${t.today_str}`;
      await query(
        `INSERT INTO notifications (user_id, kind, title, body, target_type, target_id, dedupe_key)
         VALUES ($1, 'overdue', $2, $3, 'task', $4, $5)
         ON CONFLICT (user_id, dedupe_key) DO NOTHING`,
        [t.user_id, `Task Overdue: ${t.title}`, `Task was due earlier. Don't let your streak slip!`, t.id, dedupeKey],
      );
    }
  } catch (err) {
    console.error('Error running reminder checks:', err.message);
  }
}

export function startReminderScheduler(intervalMs = 30000) {
  if (intervalHandle) clearInterval(intervalHandle);
  intervalHandle = setInterval(checkAndDispatchReminders, intervalMs);
  // Run once shortly after startup
  setTimeout(checkAndDispatchReminders, 2000);
}

export function stopReminderScheduler() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
