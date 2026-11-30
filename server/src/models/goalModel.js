import { query } from '../db/pool.js';

const SELECT = `
  SELECT g.*, c.name AS category_name, c.color AS category_color,
         (SELECT COUNT(*)::int FROM milestones m WHERE m.goal_id = g.id) AS milestone_total,
         (SELECT COUNT(*)::int FROM milestones m WHERE m.goal_id = g.id AND m.completed) AS milestone_done
    FROM goals g
    LEFT JOIN categories c ON c.id = g.category_id`;

export async function list(userId, { status, categoryId, priority } = {}) {
  const where = ['g.user_id = $1'];
  const params = [userId];
  if (status) { params.push(status); where.push(`g.status = $${params.length}`); }
  if (categoryId) { params.push(categoryId); where.push(`g.category_id = $${params.length}`); }
  if (priority) { params.push(priority); where.push(`g.priority = $${params.length}`); }
  return (await query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY g.pinned DESC, g.deadline_at ASC`, params)).rows;
}

export const get = async (userId, id) =>
  (await query(`${SELECT} WHERE g.user_id = $1 AND g.id = $2`, [userId, id])).rows[0];

export async function create(userId, d) {
  const { rows } = await query(
    `INSERT INTO goals (user_id, category_id, title, description, notes, start_date, end_date, deadline_at,
                        priority, progress, auto_progress, pinned)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [userId, d.category_id ?? null, d.title, d.description ?? '', d.notes ?? '', d.start_date ?? null,
      d.end_date ?? (d.deadline_at ? d.deadline_at.substring(0, 10) : null),
      d.deadline_at, d.priority ?? 'medium', d.progress ?? 0, d.auto_progress ?? true, d.pinned ?? false],
  );
  return get(userId, rows[0].id);
}

const UPDATABLE = ['category_id', 'title', 'description', 'notes', 'start_date', 'end_date', 'deadline_at', 'priority',
  'status', 'progress', 'auto_progress', 'pinned'];

export async function update(userId, id, d) {
  const sets = [];
  const params = [id, userId];
  for (const key of UPDATABLE) {
    if (d[key] !== undefined) { params.push(d[key]); sets.push(`${key} = $${params.length}`); }
  }
  if (d.status === 'completed') { sets.push(`completed_at = COALESCE(completed_at, now())`, `progress = 100`); }
  else if (d.status) { sets.push(`completed_at = NULL`); }
  if (!sets.length) return get(userId, id);
  sets.push('updated_at = now()');
  const res = await query(`UPDATE goals SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id`, params);
  return res.rowCount ? get(userId, id) : undefined;
}

export const remove = async (userId, id) =>
  (await query(`DELETE FROM goals WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;

export async function bulkRemove(userId, ids) {
  if (!ids || !ids.length) return 0;
  const res = await query(`DELETE FROM goals WHERE user_id = $1 AND id = ANY($2::int[])`, [userId, ids]);
  return res.rowCount;
}

export async function removeAll(userId, { status } = {}) {
  if (status) {
    const res = await query(`DELETE FROM goals WHERE user_id = $1 AND status = $2`, [userId, status]);
    return res.rowCount;
  }
  const res = await query(`DELETE FROM goals WHERE user_id = $1`, [userId]);
  return res.rowCount;
}

export const belongsToUser = async (userId, id) =>
  (await query(`SELECT 1 FROM goals WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;
