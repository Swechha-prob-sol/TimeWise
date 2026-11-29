import { query, withTransaction } from '../db/pool.js';

export async function recalculateGoalProgress(userId, goalId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE completed)::int AS done
       FROM milestones
      WHERE user_id = $1 AND goal_id = $2`,
    [userId, goalId],
  );
  const { total, done } = rows[0] || { total: 0, done: 0 };
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  // If goal has auto_progress enabled, update it
  await query(
    `UPDATE goals
        SET progress = $3::smallint,
            status = CASE WHEN $3::int = 100 THEN 'completed' ELSE status END,
            completed_at = CASE WHEN $3::int = 100 THEN COALESCE(completed_at, now()) ELSE NULL END,
            updated_at = now()
      WHERE id = $2 AND user_id = $1 AND auto_progress = TRUE`,
    [userId, goalId, pct],
  );
}

export async function listByGoal(userId, goalId) {
  return (
    await query(
      `SELECT m.*, g.title AS goal_title
         FROM milestones m
         JOIN goals g ON g.id = m.goal_id
        WHERE m.user_id = $1 AND m.goal_id = $2
        ORDER BY m.position ASC, m.deadline_at ASC`,
      [userId, goalId],
    )
  ).rows;
}

export async function listAll(userId) {
  return (
    await query(
      `SELECT m.*, g.title AS goal_title, c.color AS category_color, c.name AS category_name
         FROM milestones m
         JOIN goals g ON g.id = m.goal_id
         LEFT JOIN categories c ON c.id = g.category_id
        WHERE m.user_id = $1
        ORDER BY m.deadline_at ASC`,
      [userId],
    )
  ).rows;
}

export async function get(userId, id) {
  return (
    await query(
      `SELECT m.*, g.title AS goal_title
         FROM milestones m
         JOIN goals g ON g.id = m.goal_id
        WHERE m.user_id = $1 AND m.id = $2`,
      [userId, id],
    )
  ).rows[0];
}

export async function create(userId, d) {
  const { rows } = await query(
    `INSERT INTO milestones (user_id, goal_id, title, description, deadline_at, position)
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 0))
     RETURNING id, goal_id`,
    [userId, d.goal_id, d.title, d.description ?? '', d.deadline_at, d.position ?? 0],
  );
  await recalculateGoalProgress(userId, rows[0].goal_id);
  return get(userId, rows[0].id);
}

export async function update(userId, id, d) {
  const sets = [];
  const params = [id, userId];
  const updatable = ['title', 'description', 'deadline_at', 'position', 'completed'];

  for (const k of updatable) {
    if (d[k] !== undefined) {
      params.push(d[k]);
      sets.push(`${k} = $${params.length}`);
    }
  }

  if (d.completed === true) {
    sets.push(`completed_at = COALESCE(completed_at, now())`);
  } else if (d.completed === false) {
    sets.push(`completed_at = NULL`);
  }

  if (!sets.length) return get(userId, id);

  const res = await query(
    `UPDATE milestones SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id, goal_id`,
    params,
  );
  if (!res.rowCount) return undefined;

  await recalculateGoalProgress(userId, res.rows[0].goal_id);
  return get(userId, id);
}

export async function remove(userId, id) {
  const found = await get(userId, id);
  if (!found) return false;

  await query(`DELETE FROM milestones WHERE id = $1 AND user_id = $2`, [id, userId]);
  await recalculateGoalProgress(userId, found.goal_id);
  return true;
}
