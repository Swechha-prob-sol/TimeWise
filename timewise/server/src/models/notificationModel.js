import { query } from '../db/pool.js';

export const list = async (userId, limit = 20) =>
  (
    await query(
      `SELECT * FROM notifications WHERE user_id = $1 AND dismissed = FALSE ORDER BY created_at DESC LIMIT $2`,
      [userId, limit],
    )
  ).rows;

export const unreadCount = async (userId) =>
  (await query(`SELECT COUNT(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL AND dismissed = FALSE`, [userId]))
    .rows[0].n;

export const markRead = (userId, id) =>
  query(`UPDATE notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND user_id = $2`, [id, userId]);

export const markAllRead = (userId) =>
  query(`UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`, [userId]);

export const dismiss = (userId, id) =>
  query(`UPDATE notifications SET dismissed = TRUE WHERE id = $1 AND user_id = $2`, [id, userId]);

// dedupe_key makes this idempotent: the same event never produces two notifications.
export const createOnce = async (userId, { kind, title, body, targetType, targetId, dedupeKey }) =>
  query(
    `INSERT INTO notifications (user_id, kind, title, body, target_type, target_id, dedupe_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id, dedupe_key) DO NOTHING`,
    [userId, kind, title, body ?? '', targetType ?? null, targetId ?? null, dedupeKey],
  );
