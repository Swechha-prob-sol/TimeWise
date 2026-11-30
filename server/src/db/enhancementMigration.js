import { pool } from './pool.js';

export async function runEnhancementMigrations() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Ensure goals table has start_date and end_date columns
    await client.query(`
      ALTER TABLE goals ADD COLUMN IF NOT EXISTS start_date DATE;
      ALTER TABLE goals ADD COLUMN IF NOT EXISTS end_date DATE;
    `);

    // 2. AI Tools table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_tools (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        slug TEXT NOT NULL,
        icon TEXT DEFAULT 'bot',
        color TEXT DEFAULT '#ec4899',
        in_sidebar BOOLEAN NOT NULL DEFAULT true,
        sidebar_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (user_id, slug)
      );
      CREATE INDEX IF NOT EXISTS ai_tools_user ON ai_tools(user_id, sidebar_order ASC);
    `);

    // 3. AI Tool Accounts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_tool_accounts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        tool_id INTEGER NOT NULL REFERENCES ai_tools(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        label TEXT DEFAULT '',
        refresh_at TIMESTAMPTZ,
        notes TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'refreshing_soon', 'due')),
        last_refreshed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (user_id, tool_id, email)
      );
      CREATE INDEX IF NOT EXISTS ai_tool_accounts_user_refresh ON ai_tool_accounts(user_id, refresh_at ASC);
    `);

    // 4. AI Tool Refresh History
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_tool_refresh_history (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        account_id INTEGER NOT NULL REFERENCES ai_tool_accounts(id) ON DELETE CASCADE,
        refresh_at TIMESTAMPTZ NOT NULL,
        raw_message TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS ai_tool_refresh_hist ON ai_tool_refresh_history(account_id, created_at DESC);
    `);

    // 5. Sidebar Preferences table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sidebar_preferences (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
        custom_order JSONB NOT NULL DEFAULT '[]'::jsonb,
        hidden_items JSONB NOT NULL DEFAULT '[]'::jsonb,
        custom_labels JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await client.query('COMMIT');
    console.log('Enhancement database migrations completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
}
