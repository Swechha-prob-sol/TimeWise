import { query } from '../db/pool.js';

export async function list(userId, { targetType, targetId } = {}) {
  const where = ['user_id = $1'];
  const params = [userId];

  if (targetType) {
    params.push(targetType);
    where.push(`target_type = $${params.length}`);
  }
  if (targetId) {
    params.push(targetId);
    where.push(`target_id = $${params.length}`);
  }

  return (
    await query(
      `SELECT * FROM reminders WHERE ${where.join(' AND ')} ORDER BY remind_at ASC`,
      params,
    )
  ).rows;
}

export async function create(userId, d) {
  const { rows } = await query(
    `INSERT INTO reminders (user_id, target_type, target_id, offset_minutes, remind_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (target_type, target_id, remind_at) DO UPDATE
       SET offset_minutes = EXCLUDED.offset_minutes, status = 'pending'
     RETURNING *`,
    [userId, d.target_type, d.target_id, d.offset_minutes ?? null, d.remind_at],
  );
  return rows[0];
}

export async function remove(userId, id) {
  return (await query(`DELETE FROM reminders WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;
}

export async function removeByTarget(userId, targetType, targetId) {
  return (
    await query(`DELETE FROM reminders WHERE user_id = $1 AND target_type = $2 AND target_id = $3`, [
      userId,
      targetType,
      targetId,
    ])
  ).rowCount;
}
