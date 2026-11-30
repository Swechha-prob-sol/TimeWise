import 'dotenv/config';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './src/app.js';
import { query, pool } from './src/db/pool.js';

const app = createApp();
const server = http.createServer(app);

let cookie = '';
async function req(baseUrl, path, { method = 'GET', body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const email = `cal_date_e2e_${Date.now()}@example.com`;
  let userId = null;

  try {
    // 1. Register test user in Asia/Kolkata
    const reg = await req(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Calendar Date E2E',
        email,
        password: 'TestPassword123!',
        timezone: 'Asia/Kolkata',
      },
    });
    assert.equal(reg.status, 201, `Register failed: ${JSON.stringify(reg.data)}`);
    const token = reg.data.token;
    userId = reg.data.user.id;
    console.log('✓ Registered test user', userId);

    // 2. Test case 1: "DBMS lab evaluation from 12 to 17 December 2026"
    const p1 = await req(baseUrl, '/api/smart-add/parse', {
      method: 'POST',
      token,
      body: { text: 'DBMS lab evaluation from 12 to 17 December 2026' },
    });
    assert.equal(p1.status, 200);
    assert.equal(p1.data.parsed.startDate, '2026-12-12');
    assert.equal(p1.data.parsed.endDate, '2026-12-17');

    const c1 = await req(baseUrl, '/api/smart-add/confirm', {
      method: 'POST',
      token,
      body: {
        type: 'goal',
        title: p1.data.parsed.title,
        description: p1.data.parsed.description,
        date: p1.data.parsed.date,
        startDate: p1.data.parsed.startDate,
        endDate: p1.data.parsed.endDate,
        allDay: true,
        priority: 'high',
      },
    });
    assert.equal(c1.status, 201);
    assert.equal(c1.data.item.start_date, '2026-12-12');
    assert.equal(c1.data.item.end_date, '2026-12-17');
    assert.equal(c1.data.item.deadline_at, '2026-12-12T18:29:00.000Z');
    console.log('✓ Test Case 1 (12-17 Dec 2026) saved with exact dates & 12 Dec 23:59 IST countdown deadline');

    // 3. Test case 2: "Niharika test presentation on 8 December 2026"
    const p2 = await req(baseUrl, '/api/smart-add/parse', {
      method: 'POST',
      token,
      body: { text: 'Niharika test presentation on 8 December 2026' },
    });
    assert.equal(p2.status, 200);
    assert.equal(p2.data.parsed.date, '2026-12-08');

    const c2 = await req(baseUrl, '/api/smart-add/confirm', {
      method: 'POST',
      token,
      body: {
        type: 'goal',
        title: p2.data.parsed.title,
        date: p2.data.parsed.date,
        startDate: p2.data.parsed.startDate || null,
        endDate: p2.data.parsed.endDate || p2.data.parsed.date,
        allDay: true,
        priority: 'medium',
      },
    });
    assert.equal(c2.status, 201);
    assert.equal(c2.data.item.start_date, null);
    assert.equal(c2.data.item.end_date, '2026-12-08');
    assert.equal(c2.data.item.deadline_at, '2026-12-08T18:29:00.000Z');
    console.log('✓ Test Case 2 (8 Dec 2026) saved with exact date & 23:59 IST deadline');

    // 4. Test case 3: "Semester prep from 28 November to 2 December 2026"
    const p3 = await req(baseUrl, '/api/smart-add/parse', {
      method: 'POST',
      token,
      body: { text: 'Semester prep from 28 November to 2 December 2026' },
    });
    assert.equal(p3.status, 200);
    assert.equal(p3.data.parsed.startDate, '2026-11-28');
    assert.equal(p3.data.parsed.endDate, '2026-12-02');

    const c3 = await req(baseUrl, '/api/smart-add/confirm', {
      method: 'POST',
      token,
      body: {
        type: 'goal',
        title: p3.data.parsed.title,
        date: p3.data.parsed.date,
        startDate: p3.data.parsed.startDate,
        endDate: p3.data.parsed.endDate,
        allDay: true,
        priority: 'medium',
      },
    });
    assert.equal(c3.status, 201);
    assert.equal(c3.data.item.start_date, '2026-11-28');
    assert.equal(c3.data.item.end_date, '2026-12-02');
    assert.equal(c3.data.item.deadline_at, '2026-11-28T18:29:00.000Z');
    console.log('✓ Test Case 3 (28 Nov - 2 Dec 2026) saved with exact dates & 28 Nov 23:59 IST countdown deadline');

    // 5. Create timed event, task, and milestone
    const ev = await req(baseUrl, '/api/smart-add/confirm', {
      method: 'POST',
      token,
      body: {
        type: 'event',
        title: 'Team Sync',
        date: '2026-12-10',
        startTime: '14:00',
        endTime: '15:00',
        allDay: false,
        priority: 'low',
      },
    });
    assert.equal(ev.status, 201);

    const tk = await req(baseUrl, '/api/smart-add/confirm', {
      method: 'POST',
      token,
      body: {
        type: 'task',
        title: 'Submit slides',
        date: '2026-12-07',
        startTime: '18:00',
        priority: 'high',
      },
    });
    assert.equal(tk.status, 201);

    const ms = await req(baseUrl, '/api/milestones', {
      method: 'POST',
      token,
      body: {
        goal_id: c2.data.item.id,
        title: 'Draft outline',
        deadline_at: '2026-12-06T12:00:00.000Z',
      },
    });
    assert.equal(ms.status, 201);
    console.log('✓ Created timed event, task, and milestone');

    // 6. Fetch Calendar Feed and verify all 6 items
    const feed = await req(baseUrl, '/api/calendar/feed', { token });
    assert.equal(feed.status, 200);
    const items = feed.data.items;
    assert.equal(items.length, 6, `Expected 6 items, got ${items.length}`);

    const g1 = items.find((i) => i.rawId === c1.data.item.id && i.type === 'goal');
    assert.equal(g1.allDay, true);
    assert.equal(g1.start, '2026-12-12');
    assert.equal(g1.end, '2026-12-18'); // exclusive end for FullCalendar (all 6 days 12..17)
    assert.equal(g1.countdownDeadline, '2026-12-12T18:29:00.000Z');

    const g2 = items.find((i) => i.rawId === c2.data.item.id && i.type === 'goal');
    assert.equal(g2.allDay, true);
    assert.equal(g2.start, '2026-12-08');
    assert.equal(g2.end, '2026-12-08');
    assert.equal(g2.countdownDeadline, '2026-12-08T18:29:00.000Z');

    const g3 = items.find((i) => i.rawId === c3.data.item.id && i.type === 'goal');
    assert.equal(g3.allDay, true);
    assert.equal(g3.start, '2026-11-28');
    assert.equal(g3.end, '2026-12-03');
    assert.equal(g3.countdownDeadline, '2026-11-28T18:29:00.000Z');

    assert.ok(items.some((i) => i.type === 'event' && i.allDay === false));
    assert.ok(items.some((i) => i.type === 'task'));
    assert.ok(items.some((i) => i.type === 'milestone'));
    console.log('✓ Calendar feed verified for all goals, ranges, event, task, milestone');

    // 7. Test priority filter on feed
    const highFeed = await req(baseUrl, '/api/calendar/feed?priority=high', { token });
    assert.equal(highFeed.status, 200);
    assert.ok(highFeed.data.items.some((i) => i.rawId === c1.data.item.id && i.type === 'goal'));
    assert.ok(!highFeed.data.items.some((i) => i.rawId === c2.data.item.id && i.type === 'goal'));
    console.log('✓ Calendar feed priority filter verified');

    console.log('\nALL CALENDAR & DATE RANGE E2E TESTS PASSED!');
  } finally {
    if (userId) {
      await query('DELETE FROM users WHERE id = $1', [userId]);
      console.log('✓ Cleaned up temporary test user and records');
    }
    server.close();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
