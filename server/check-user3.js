import { pool } from './src/db/pool.js';

async function checkUser() {
  const r = await pool.query('SELECT id, name, email, timezone FROM users WHERE id = 3');
  console.log('User 3 info:', r.rows[0]);

  const g = await pool.query('SELECT * FROM goals WHERE id = 15');
  console.log('Goal 15 info:', g.rows[0]);

  await pool.end();
}

checkUser().catch((e) => {
  console.error(e);
  process.exit(1);
});
