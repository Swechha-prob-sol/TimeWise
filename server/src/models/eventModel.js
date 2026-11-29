import { query } from '../db/pool.js';

const SELECT = `
  SELECT e.*, c.name AS category_name, c.color AS category_color
    FROM calendar_events e
    LEFT JOIN categories c ON c.id = e.category_id`;

export async function list(userId, { from, to, categoryId } = {}) {
  const where = ['e.user_id = $1'];
  const params = [userId];

  if (from) {
    params.push(from);
    where.push(`e.start_at >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    where.push(`e.start_at < $${params.length}`);
  }
  if (categoryId) {
    params.push(categoryId);
    where.push(`e.category_id = $${params.length}`);
  }

  return (await query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY e.start_at ASC`, params)).rows;
}

export async function get(userId, id) {
  return (await query(`${SELECT} WHERE e.user_id = $1 AND e.id = $2`, [userId, id])).rows[0];
}

export async function create(userId, d) {
  const { rows } = await query(
    `INSERT INTO calendar_events (user_id, category_id, title, description, start_at, end_at, all_day, priority)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [
      userId,
      d.category_id ?? null,
      d.title,
      d.description ?? '',
      d.start_at,
      d.end_at ?? null,
      d.all_day ?? false,
      d.priority ?? 'medium',
    ],
  );
  return get(userId, rows[0].id);
}

export async function update(userId, id, d) {
  const sets = [];
  const params = [id, userId];
  const updatable = ['category_id', 'title', 'description', 'start_at', 'end_at', 'all_day', 'priority'];

  for (const k of updatable) {
    if (d[k] !== undefined) {
      params.push(d[k]);
      sets.push(`${k} = $${params.length}`);
    }
  }

  if (!sets.length) return get(userId, id);

  const res = await query(
    `UPDATE calendar_events SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id`,
    params,
  );
  return res.rowCount ? get(userId, id) : undefined;
}

export async function remove(userId, id) {
  return (await query(`DELETE FROM calendar_events WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;
}
