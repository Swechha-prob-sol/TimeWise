import { query } from '../db/pool.js';

export const list = async (userId, search) => {
  const params = [userId];
  let where = 'user_id = $1';
  if (search) { params.push(`%${search}%`); where += ` AND (title ILIKE $2 OR body ILIKE $2)`; }
  return (await query(`SELECT * FROM notes WHERE ${where} ORDER BY pinned DESC, updated_at DESC`, params)).rows;
};

export const create = async (userId, d) =>
  (
    await query(
      `INSERT INTO notes (user_id, goal_id, title, body, is_reminder, pinned)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [userId, d.goal_id ?? null, d.title ?? '', d.body ?? '', d.is_reminder ?? false, d.pinned ?? false],
    )
  ).rows[0];

export async function update(userId, id, d) {
  const allowed = ['goal_id', 'title', 'body', 'is_reminder', 'pinned'];
  const sets = [];
  const params = [id, userId];
  for (const k of allowed) if (d[k] !== undefined) { params.push(d[k]); sets.push(`${k} = $${params.length}`); }
  if (!sets.length) return (await query(`SELECT * FROM notes WHERE id=$1 AND user_id=$2`, [id, userId])).rows[0];
  sets.push('updated_at = now()');
  return (await query(`UPDATE notes SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`, params)).rows[0];
}

export const remove = async (userId, id) =>
  (await query(`DELETE FROM notes WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;
