import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './src/app.js';
import { pool } from './src/db/pool.js';

let server;
let baseUrl;
let cookie = '';

async function api(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api`;

  const email = `aitools_${Date.now()}@test.com`;

  try {
    // 1. Register test user
    const reg = await api('POST', '/auth/register', {
      name: 'AI Tools Tester',
      email,
      password: 'Password123!',
    });
    assert.equal(reg.status, 201);

    // 2. Add AI Tool through Smart Quick Add NLP
    const pTool = await api('POST', '/smart-add/parse', { text: 'Add Antigravity' });
    assert.equal(pTool.status, 200);
    assert.equal(pTool.data.parsed.type, 'ai_tool');
    assert.equal(pTool.data.parsed.toolName, 'Antigravity');

    const cTool = await api('POST', '/smart-add/confirm', pTool.data.parsed);
    assert.equal(cTool.status, 201);
    assert.equal(cTool.data.type, 'ai_tool');
    const toolId = cTool.data.item.id;

    // 3. Paste quota message
    const pasteMsg = `duuumy01@gmail.com\nYour plan's baseline quota will refresh on 12/6/2026, 1:42:20 PM.`;
    const pQuota = await api('POST', '/smart-add/parse', { text: pasteMsg });
    assert.equal(pQuota.status, 200);
    assert.equal(pQuota.data.parsed.type, 'quota_refresh');
    assert.equal(pQuota.data.parsed.email, 'duuumy01@gmail.com');
    assert.equal(pQuota.data.parsed.toolName, 'Antigravity');

    const cQuota = await api('POST', '/smart-add/confirm', pQuota.data.parsed);
    assert.equal(cQuota.status, 201);
    assert.equal(cQuota.data.account.email, 'duuumy01@gmail.com');

    // 4. Verify AI Tools list and telemetry
    const tList = await api('GET', '/ai-tools');
    assert.equal(tList.status, 200);
    assert.equal(tList.data.tools.length, 1);
    assert.equal(tList.data.tools[0].name, 'Antigravity');

    const telemetry = await api('GET', '/ai-tools/telemetry');
    assert.equal(telemetry.status, 200);
    assert.equal(telemetry.data.telemetry.totalTools, 1);
    assert.equal(telemetry.data.telemetry.totalAccounts, 1);

    // 5. Test Goal with date range (12 to 17 December)
    const pGoal = await api('POST', '/smart-add/parse', { text: 'Prepare for SDE exam from 12 to 17 December' });
    assert.equal(pGoal.status, 200);
    assert.equal(pGoal.data.parsed.type, 'goal');
    assert.equal(pGoal.data.parsed.hasRange, true);
    assert.equal(pGoal.data.parsed.startDate, '2026-12-12');
    assert.equal(pGoal.data.parsed.endDate, '2026-12-17');

    const cGoal = await api('POST', '/smart-add/confirm', pGoal.data.parsed);
    assert.equal(cGoal.status, 201);
    assert.equal(cGoal.data.type, 'goal');
    assert.equal(cGoal.data.item.start_date.substring(0, 10), '2026-12-12');

    // 6. Test Goal Bulk Deletion & Delete All
    const gList = await api('GET', '/goals');
    assert.equal(gList.status, 200);
    assert.equal(gList.data.goals.length, 1);

    const delAll = await api('DELETE', '/goals/all');
    assert.equal(delAll.status, 200);
    assert.equal(delAll.data.count, 1);

    const gListAfter = await api('GET', '/goals');
    assert.equal(gListAfter.data.goals.length, 0);

    console.log('✓ ALL AI TOOLS, QUOTA REFRESH & GOAL RANGE E2E TESTS PASSED!');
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
