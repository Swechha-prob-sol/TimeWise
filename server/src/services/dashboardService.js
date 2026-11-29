import { query } from '../db/pool.js';
import { localDay } from '../utils/time.js';
import * as notificationModel from '../models/notificationModel.js';
import { getRecentDays, getStreaks, refreshDay } from './productivityService.js';

export async function getDashboard(user) {
  const today = localDay(new Date(), user.timezone);

  const [counts, todayTasks, upcomingGoals, milestones, streak, week, todayRecord, notifications, unread] =
    await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
                COUNT(*) FILTER (WHERE status <> 'completed' AND deadline_at < now())::int AS overdue,
                COUNT(*) FILTER (WHERE status <> 'completed' AND deadline_at >= now())::int AS pending
           FROM goals WHERE user_id = $1`,
        [user.id],
      ),
      // Tasks due today (local day) plus anything still overdue.
      query(
        `SELECT t.*, c.name AS category_name, c.color AS category_color,
                (t.status <> 'completed' AND t.due_at < now()) AS is_overdue
           FROM tasks t LEFT JOIN categories c ON c.id = t.category_id
          WHERE t.user_id = $1
            AND ((t.due_at AT TIME ZONE $2)::date = $3::date
                 OR (t.status <> 'completed' AND t.due_at < now()))
          ORDER BY (t.status = 'completed'), t.due_at`,
        [user.id, user.timezone, today],
      ),
      query(
        `SELECT g.*, c.name AS category_name, c.color AS category_color,
                (SELECT COUNT(*)::int FROM milestones m WHERE m.goal_id = g.id) AS milestone_total,
                (SELECT COUNT(*)::int FROM milestones m WHERE m.goal_id = g.id AND m.completed) AS milestone_done
           FROM goals g LEFT JOIN categories c ON c.id = g.category_id
          WHERE g.user_id = $1 AND g.status = 'active'
          ORDER BY g.pinned DESC, g.deadline_at ASC LIMIT 6`,
        [user.id],
      ),
      query(
        `SELECT m.*, g.title AS goal_title
           FROM milestones m JOIN goals g ON g.id = m.goal_id
          WHERE m.user_id = $1 AND NOT m.completed AND g.status <> 'completed'
          ORDER BY m.deadline_at ASC LIMIT 5`,
        [user.id],
      ),
      getStreaks(user),
      getRecentDays(user, 7),
      refreshDay(user.id, user.timezone, today),
      notificationModel.list(user.id, 5),
      notificationModel.unreadCount(user.id),
    ]);

  return {
    today,
    goals: counts.rows[0],
    todayTasks: todayTasks.rows,
    upcomingGoals: upcomingGoals.rows,
    milestones: milestones.rows,
    streak,
    week,
    todayProgress: todayRecord,
    notifications,
    unreadNotifications: unread,
  };
}
