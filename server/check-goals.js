import { pool } from './src/db/pool.js';

async function check() {
  const users = await pool.query('SELECT id, name, email FROM users');
  console.log('Users in DB:', users.rows);

  const goals = await pool.query('SELECT id, user_id, title, deadline_at, start_date, end_date FROM goals');
  console.log('Goals in DB:', goals.rows);

  const tasks = await pool.query('SELECT id, user_id, title, due_at FROM tasks');
  console.log('Tasks in DB:', tasks.rows);

  await pool.end();
}

check().catch((e) => {
  console.error(e);
  process.exit(1);
});
