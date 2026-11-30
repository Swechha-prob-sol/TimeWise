import { query } from '../db/pool.js';

export async function listTools(userId) {
  const res = await query(
    `SELECT t.*, 
            COUNT(a.id)::int AS account_count,
            MIN(a.refresh_at) AS next_refresh_at
       FROM ai_tools t
  LEFT JOIN ai_tool_accounts a ON a.tool_id = t.id
      WHERE t.user_id = $1
   GROUP BY t.id
   ORDER BY t.sidebar_order ASC, t.created_at ASC`,
    [userId]
  );
  return res.rows;
}

export async function getTool(userId, id) {
  const res = await query(`SELECT * FROM ai_tools WHERE user_id = $1 AND id = $2`, [userId, id]);
  return res.rows[0];
}

export async function findToolByName(userId, name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
  const res = await query(
    `SELECT * FROM ai_tools WHERE user_id = $1 AND (LOWER(TRIM(name)) = LOWER(TRIM($2)) OR slug = $3) LIMIT 1`,
    [userId, name, slug]
  );
  return res.rows[0];
}

export async function createTool(userId, { name, icon = 'bot', color = '#ec4899', in_sidebar = true, sidebar_order = 0 }) {
  const trimmedName = name.trim();
  const slug = trimmedName.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
  const res = await query(
    `INSERT INTO ai_tools (user_id, name, slug, icon, color, in_sidebar, sidebar_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id, slug) DO UPDATE 
        SET name = EXCLUDED.name,
            updated_at = now()
     RETURNING *`,
    [userId, trimmedName, slug, icon, color, in_sidebar, sidebar_order]
  );
  return res.rows[0];
}

export async function updateTool(userId, id, { name, icon, color, in_sidebar, sidebar_order }) {
  const sets = [];
  const params = [id, userId];
  if (name !== undefined) {
    params.push(name.trim());
    sets.push(`name = $${params.length}`);
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
    params.push(slug);
    sets.push(`slug = $${params.length}`);
  }
  if (icon !== undefined) { params.push(icon); sets.push(`icon = $${params.length}`); }
  if (color !== undefined) { params.push(color); sets.push(`color = $${params.length}`); }
  if (in_sidebar !== undefined) { params.push(in_sidebar); sets.push(`in_sidebar = $${params.length}`); }
  if (sidebar_order !== undefined) { params.push(sidebar_order); sets.push(`sidebar_order = $${params.length}`); }
  if (!sets.length) return getTool(userId, id);
  sets.push('updated_at = now()');
  const res = await query(
    `UPDATE ai_tools SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`,
    params
  );
  return res.rows[0];
}

export async function deleteTool(userId, id) {
  const res = await query(`DELETE FROM ai_tools WHERE id = $1 AND user_id = $2`, [id, userId]);
  return res.rowCount > 0;
}

export async function listAccounts(userId, { toolId } = {}) {
  const where = ['a.user_id = $1'];
  const params = [userId];
  if (toolId) {
    params.push(toolId);
    where.push(`a.tool_id = $${params.length}`);
  }
  const res = await query(
    `SELECT a.*, t.name AS tool_name, t.icon AS tool_icon, t.color AS tool_color
       FROM ai_tool_accounts a
       JOIN ai_tools t ON t.id = a.tool_id
      WHERE ${where.join(' AND ')}
      ORDER BY a.refresh_at ASC NULLS LAST, a.created_at DESC`,
    params
  );
  return res.rows;
}

export async function getAccount(userId, id) {
  const res = await query(
    `SELECT a.*, t.name AS tool_name, t.icon AS tool_icon, t.color AS tool_color
       FROM ai_tool_accounts a
       JOIN ai_tools t ON t.id = a.tool_id
      WHERE a.user_id = $1 AND a.id = $2`,
    [userId, id]
  );
  return res.rows[0];
}

export async function findAccountByEmail(userId, toolId, email) {
  const res = await query(
    `SELECT * FROM ai_tool_accounts 
      WHERE user_id = $1 AND tool_id = $2 AND LOWER(TRIM(email)) = LOWER(TRIM($3)) LIMIT 1`,
    [userId, toolId, email]
  );
  return res.rows[0];
}

export async function createAccount(userId, { tool_id, email, label = '', refresh_at = null, notes = '', status = 'active' }) {
  const res = await query(
    `INSERT INTO ai_tool_accounts (user_id, tool_id, email, label, refresh_at, last_refreshed_at, notes, status)
     VALUES ($1, $2, $3, $4, $5, now(), $6, $7)
     ON CONFLICT (user_id, tool_id, email) DO UPDATE
        SET refresh_at = EXCLUDED.refresh_at,
            last_refreshed_at = now(),
            notes = COALESCE(NULLIF(EXCLUDED.notes, ''), ai_tool_accounts.notes),
            updated_at = now()
     RETURNING *`,
    [userId, tool_id, email.trim(), label, refresh_at, notes, status]
  );
  const account = res.rows[0];
  if (refresh_at) {
    await recordRefreshHistory(userId, account.id, refresh_at, 'Initial account creation');
  }
  return getAccount(userId, account.id);
}

export async function updateAccount(userId, id, { label, email, refresh_at, notes, status }) {
  const current = await getAccount(userId, id);
  if (!current) return null;

  const sets = [];
  const params = [id, userId];
  if (label !== undefined) { params.push(label); sets.push(`label = $${params.length}`); }
  if (email !== undefined) { params.push(email.trim()); sets.push(`email = $${params.length}`); }
  if (refresh_at !== undefined) {
    params.push(refresh_at);
    sets.push(`refresh_at = $${params.length}`);
    sets.push(`last_refreshed_at = now()`);
  }
  if (notes !== undefined) { params.push(notes); sets.push(`notes = $${params.length}`); }
  if (status !== undefined) { params.push(status); sets.push(`status = $${params.length}`); }

  if (!sets.length) return current;
  sets.push('updated_at = now()');
  await query(`UPDATE ai_tool_accounts SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2`, params);

  if (refresh_at && refresh_at !== current.refresh_at) {
    await recordRefreshHistory(userId, id, refresh_at, 'Account update');
  }

  return getAccount(userId, id);
}

export async function deleteAccount(userId, id) {
  const res = await query(`DELETE FROM ai_tool_accounts WHERE id = $1 AND user_id = $2`, [id, userId]);
  return res.rowCount > 0;
}

export async function recordRefreshHistory(userId, accountId, refreshAt, rawSnippet = '') {
  await query(
    `INSERT INTO ai_tool_refresh_history (user_id, account_id, refresh_at, raw_message)
     VALUES ($1, $2, $3, $4)`,
    [userId, accountId, refreshAt, rawSnippet]
  );
}

export async function getTelemetry(userId) {
  const toolsCountRes = await query(`SELECT COUNT(*)::int AS count FROM ai_tools WHERE user_id = $1`, [userId]);
  const accountsRes = await query(
    `SELECT COUNT(*)::int AS total_accounts,
            COUNT(CASE WHEN refresh_at > now() AND refresh_at <= now() + interval '24 hours' THEN 1 END)::int AS refreshing_today,
            COUNT(CASE WHEN refresh_at > now() AND refresh_at <= now() + interval '3 days' THEN 1 END)::int AS refreshing_soon,
            COUNT(CASE WHEN refresh_at <= now() THEN 1 END)::int AS overdue_count
       FROM ai_tool_accounts
      WHERE user_id = $1`,
    [userId]
  );
  const nextRefreshRes = await query(
    `SELECT a.*, t.name AS tool_name, t.icon AS tool_icon, t.color AS tool_color
       FROM ai_tool_accounts a
       JOIN ai_tools t ON t.id = a.tool_id
      WHERE a.user_id = $1 AND a.refresh_at > now()
      ORDER BY a.refresh_at ASC
      LIMIT 1`,
    [userId]
  );

  return {
    totalTools: toolsCountRes.rows[0]?.count || 0,
    totalAccounts: accountsRes.rows[0]?.total_accounts || 0,
    refreshingToday: accountsRes.rows[0]?.refreshing_today || 0,
    refreshingSoon: accountsRes.rows[0]?.refreshing_soon || 0,
    overdueCount: accountsRes.rows[0]?.overdue_count || 0,
    nextAccount: nextRefreshRes.rows[0] || null,
  };
}

export async function getSidebarPreferences(userId) {
  const res = await query(`SELECT * FROM sidebar_preferences WHERE user_id = $1`, [userId]);
  return res.rows[0] || null;
}

export async function upsertSidebarPreferences(userId, { custom_order, hidden_items, custom_labels }) {
  const res = await query(
    `INSERT INTO sidebar_preferences (user_id, custom_order, hidden_items, custom_labels)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE
        SET custom_order = COALESCE(EXCLUDED.custom_order, sidebar_preferences.custom_order),
            hidden_items = COALESCE(EXCLUDED.hidden_items, sidebar_preferences.hidden_items),
            custom_labels = COALESCE(EXCLUDED.custom_labels, sidebar_preferences.custom_labels),
            updated_at = now()
     RETURNING *`,
    [
      userId,
      JSON.stringify(custom_order || []),
      JSON.stringify(hidden_items || []),
      JSON.stringify(custom_labels || {})
    ]
  );
  return res.rows[0];
}
