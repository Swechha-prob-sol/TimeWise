import { query } from '../db/pool.js';

const PUBLIC = `id, email, name, timezone, theme, sound_enabled, daily_summary_enabled, daily_summary_hour`;

export const findByEmail = async (email) =>
  (await query(`SELECT *, ${PUBLIC} FROM users WHERE email = $1`, [email.toLowerCase()])).rows[0];

export const create = async (client, { email, name, passwordHash, timezone }) =>
  (
    await client.query(
      `INSERT INTO users (email, name, password_hash, timezone)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, name, timezone, theme, sound_enabled, daily_summary_enabled,
                 daily_summary_hour, token_version`,
      [email.toLowerCase(), name, passwordHash, timezone],
    )
  ).rows[0];

export async function updateSettings(userId, fields) {
  const allowed = ['name', 'timezone', 'theme', 'sound_enabled', 'daily_summary_enabled', 'daily_summary_hour'];
  const sets = [];
  const values = [];
  for (const key of allowed) {
    if (fields[key] !== undefined) {
      values.push(fields[key]);
      sets.push(`${key} = $${values.length}`);
    }
  }
  if (!sets.length) return (await query(`SELECT ${PUBLIC} FROM users WHERE id = $1`, [userId])).rows[0];
  values.push(userId);
  return (
    await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING ${PUBLIC}`, values)
  ).rows[0];
}

export const setPassword = (userId, passwordHash) =>
  query(`UPDATE users SET password_hash = $1, token_version = token_version + 1 WHERE id = $2`, [
    passwordHash,
    userId,
  ]);

export const bumpTokenVersion = (userId) =>
  query(`UPDATE users SET token_version = token_version + 1 WHERE id = $1`, [userId]);
