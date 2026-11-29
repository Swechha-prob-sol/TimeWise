import { query } from '../db/pool.js';

export const DEFAULT_CATEGORIES = [
  { name: 'Academics', color: '#6366f1' },
  { name: 'Projects', color: '#0ea5e9' },
  { name: 'Coding & DSA', color: '#14b8a6' },
  { name: 'Career & Placements', color: '#f59e0b' },
  { name: 'Personal Goals', color: '#ec4899' },
  { name: 'Health & Fitness', color: '#22c55e' },
  { name: 'Important Events', color: '#ef4444' },
  { name: 'Other', color: '#64748b' },
];

export async function seedDefaults(client, userId) {
  for (const c of DEFAULT_CATEGORIES) {
    await client.query(
      `INSERT INTO categories (user_id, name, color, is_default) VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (user_id, name) DO NOTHING`,
      [userId, c.name, c.color],
    );
  }
}

export const list = async (userId) =>
  (await query(`SELECT * FROM categories WHERE user_id = $1 ORDER BY is_default DESC, id`, [userId])).rows;

export const create = async (userId, { name, color }) =>
  (await query(`INSERT INTO categories (user_id, name, color) VALUES ($1, $2, $3) RETURNING *`, [userId, name, color]))
    .rows[0];

export const update = async (userId, id, { name, color }) =>
  (
    await query(
      `UPDATE categories SET name = COALESCE($3, name), color = COALESCE($4, color)
       WHERE id = $1 AND user_id = $2 RETURNING *`,
      [id, userId, name ?? null, color ?? null],
    )
  ).rows[0];

// Default categories cannot be deleted; goals/tasks using a custom one fall back to NULL.
export const remove = async (userId, id) =>
  (await query(`DELETE FROM categories WHERE id = $1 AND user_id = $2 AND is_default = FALSE RETURNING id`, [id, userId]))
    .rowCount > 0;

export const belongsToUser = async (userId, id) =>
  (await query(`SELECT 1 FROM categories WHERE id = $1 AND user_id = $2`, [id, userId])).rowCount > 0;
