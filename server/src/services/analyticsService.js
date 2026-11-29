import { query } from '../db/pool.js';
import { getStreaks, refreshDay } from './productivityService.js';
import { addDays, localDay } from '../utils/time.js';

export async function getAnalytics(user) {
  const today = localDay(new Date(), user.timezone);
  await refreshDay(user.id, user.timezone, today);

  const [
    goalsRes,
    tasksRes,
    streaks,
    heatmapRes,
    categoryRes,
    dailyRecordsRes,
  ] = await Promise.all([
    // 1. Goal analytics
    query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
              COUNT(*) FILTER (WHERE status <> 'completed' AND deadline_at < now())::int AS overdue,
              COUNT(*) FILTER (WHERE status <> 'completed' AND deadline_at >= now())::int AS pending,
              COUNT(*) FILTER (WHERE status = 'completed' AND (completed_at <= deadline_at OR completed_at IS NULL))::int AS on_time_completed
         FROM goals
        WHERE user_id = $1`,
      [user.id],
    ),

    // 2. Task analytics
    query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
              COUNT(*) FILTER (WHERE status <> 'completed' AND due_at < now())::int AS overdue,
              COUNT(*) FILTER (WHERE status = 'pending' AND due_at >= now())::int AS pending,
              COUNT(*) FILTER (WHERE status = 'in_progress' AND due_at >= now())::int AS in_progress,
              COUNT(*) FILTER (WHERE status = 'completed' AND (completed_at <= due_at OR completed_at IS NULL))::int AS on_time_completed
         FROM tasks
        WHERE user_id = $1`,
      [user.id],
    ),

    // 3. Streaks
    getStreaks(user),

    // 4. Heatmap data (last 180 days)
    query(
      `SELECT day::text, planned, completed, pending, overdue, completion_pct
         FROM productivity_records
        WHERE user_id = $1 AND day >= ($2::date - INTERVAL '180 days')
        ORDER BY day ASC`,
      [user.id, today],
    ),

    // 5. Category breakdown
    query(
      `SELECT c.id, c.name, c.color,
              COUNT(DISTINCT g.id)::int AS goals_count,
              COUNT(DISTINCT t.id)::int AS tasks_count
         FROM categories c
         LEFT JOIN goals g ON g.category_id = c.id AND g.user_id = $1
         LEFT JOIN tasks t ON t.category_id = c.id AND t.user_id = $1
        WHERE c.user_id = $1
        GROUP BY c.id, c.name, c.color
        ORDER BY (COUNT(DISTINCT g.id) + COUNT(DISTINCT t.id)) DESC`,
      [user.id],
    ),

    // 6. Recent daily records (last 30 days)
    query(
      `SELECT day::text, planned, completed, pending, overdue, completion_pct, finalized
         FROM productivity_records
        WHERE user_id = $1 AND day >= ($2::date - INTERVAL '30 days')
        ORDER BY day DESC`,
      [user.id, today],
    ),
  ]);

  const goals = goalsRes.rows[0];
  const tasks = tasksRes.rows[0];

  const goalOnTimeRate = goals.completed > 0 ? Math.round((goals.on_time_completed / goals.completed) * 100) : 100;
  const taskOnTimeRate = tasks.completed > 0 ? Math.round((tasks.on_time_completed / tasks.completed) * 100) : 100;
  const overallTaskCompletionRate = tasks.total > 0 ? Math.round((tasks.completed / tasks.total) * 100) : 0;

  // Build heatmap map
  const heatmapMap = new Map(heatmapRes.rows.map((r) => [r.day, r]));
  const heatmap = [];
  for (let i = 179; i >= 0; i--) {
    const d = addDays(today, -i);
    const rec = heatmapMap.get(d) || { planned: 0, completed: 0, completion_pct: 0 };
    heatmap.push({
      date: d,
      planned: rec.planned,
      completed: rec.completed,
      count: rec.completed,
      pct: rec.completion_pct,
    });
  }

  // Weekly productivity aggregate (last 8 weeks)
  const weekly = [];
  for (let w = 7; w >= 0; w--) {
    const endOffset = w * 7;
    const startOffset = endOffset + 6;
    const weekStart = addDays(today, -startOffset);
    const weekEnd = addDays(today, -endOffset);

    let planned = 0;
    let completed = 0;
    for (let i = startOffset; i >= endOffset; i--) {
      const d = addDays(today, -i);
      const rec = heatmapMap.get(d);
      if (rec) {
        planned += rec.planned;
        completed += rec.completed;
      }
    }
    const pct = planned > 0 ? Math.round((completed / planned) * 100) : 0;
    weekly.push({
      label: `W-${w === 0 ? 'Current' : w}`,
      start: weekStart,
      end: weekEnd,
      planned,
      completed,
      completion_pct: pct,
    });
  }

  return {
    goals: {
      ...goals,
      on_time_rate: goalOnTimeRate,
    },
    tasks: {
      ...tasks,
      completion_rate: overallTaskCompletionRate,
      on_time_rate: taskOnTimeRate,
    },
    streaks,
    heatmap,
    weekly,
    categories: categoryRes.rows,
    dailyRecords: dailyRecordsRes.rows,
  };
}
