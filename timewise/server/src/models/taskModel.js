import { query } from '../db/pool.js';

const SELECT = `
  SELECT t.*, c.name AS category_name, c.color AS category_color,
         (t.status <> 'completed' AND t.due_at < now()) AS is_overdue
    FROM tasks t
    LEFT JOIN categories c ON c.id = t.category_id`;

export async function list(userId, { status, from, to } = {}) {
  const where = ['t.user_id = $1'];
  const params = [userId];
  if (status === 'overdue') where.push(`t.status <> 'completed' AND t.due_at < now()`);
  else if (status) { params.push(status); where.push(`t.status = $${params.length}`); }
  if (from) { params.push(from); where.push(`t.due_at >= $${params.length}`); }
  if (to) { params.push(to); where.push(`t.due_at < $${params.length}`); }
  return (await query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY t.due_at ASC`, params)).rows;
}

export const get = async (userId, id) =>
  (await query(`${SELECT} WHERE t.user_id = $1 AND t.id = $2`, [userId, id])).rows[0];

export async function create(userId, d) {
  const { rows } = await query(
    `INSERT INTO tasks (user_id, goal_id, category_id, title, description, notes, due_at, priority, status,
                        recurrence_type, recurrence_interval, recurrence_until)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [userId, d.goal_id ?? null, d.category_id ?? null, d.title, d.description ?? '', d.notes ?? '', d.due_at,
     d.priority ?? 'medium', d.status ?? 'pending', d.recurrence_type ?? 'none', d.recurrence_interval ?? 1,
     d.recurrence_until ?? null],
  );
  return get(userId, rows[0].id);
}

const UPDATABLE = ['goal_id', 'category_id', 'title', 'description', 'notes', 'due_at', 'priority', 'status',
  'recurrence_type', 'recurrence_interval', 'recurrence_until'];

export async function update(userId, id, d) {
  const sets = [];
  const params = [id, userId];
  for (const key of UPDATABLE) {
    if (d[key] !== undefined) { params.push(d[key]); sets.push(`${key} = $${params.length}`); }
  }
  if (d.status === 'completed') sets.push(`completed_at = COALESCE(completed_at, now())`);
  else if (d.status) sets.push(`completed_at = NULL`);
  if (!sets.length) return get(userId, id);
  const res = await query(`UPDATE tasks SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id`, params);
  return res.rowCount ? get(userId, id) : undefined;
}

export const remove = async (userId, id) =>
  (await query(`DELETE FROM tasks WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;

export const markSpawned = (id) => query(`UPDATE tasks SET spawned_next = TRUE WHERE id = $1`, [id]);
