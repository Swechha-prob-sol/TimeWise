import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './src/app.js';
import { pool } from './src/db/pool.js';

async function run() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;

  let cookie = '';
  async function api(method, path, body) {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  const email = `smart.test.${Date.now()}@timewise.local`;
  try {
    // 1. Register user (verify default Asia/Kolkata timezone)
    const reg = await api('POST', '/auth/register', {
      name: 'Smart Tester',
      email,
      password: 'Password123!',
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.timezone, 'Asia/Kolkata');

    // 2. Smart Add Parse
    const parsed1 = await api('POST', '/smart-add/parse', {
      text: '8 December PPT presentation of DBMS Niharika',
    });
    assert.equal(parsed1.status, 200);
    assert.equal(parsed1.data.parsed.date, '2026-12-08');
    assert.equal(parsed1.data.parsed.category_name, 'Academics');

    // 3. Smart Add Confirm (saves to PostgreSQL) - now defaults to goal as requested in PART 1
    const confirm1 = await api('POST', '/smart-add/confirm', parsed1.data.parsed);
    assert.equal(confirm1.status, 201);
    assert.equal(confirm1.data.type, 'goal');

    // 4. Duplicate prevention check
    const confirmDup = await api('POST', '/smart-add/confirm', parsed1.data.parsed);
    assert.equal(confirmDup.status, 200);
    assert.equal(confirmDup.data.duplicate, true);

    // 5. Logout & Re-login -> verify data persists in PostgreSQL
    await api('POST', '/auth/logout');
    cookie = '';
    const login = await api('POST', '/auth/login', { email, password: 'Password123!' });
    assert.equal(login.status, 200);

    const goals = await api('GET', '/goals');
    assert.equal(goals.status, 200);
    assert.equal(goals.data.goals.length, 1);
    assert.match(goals.data.goals[0].title, /PPT presentation of DBMS Niharika/i);

    // 6. Data Export endpoint
    const exp = await api('GET', '/export');
    assert.equal(exp.status, 200);
    assert.equal(exp.data.data.goals.length, 1);
    assert.equal(exp.data.user.email, email);

    console.log('ALL NEW FEATURE E2E TESTS PASSED!');
  } finally {
    await pool.query('DELETE FROM users WHERE email = $1', [email]);
    await pool.end();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
