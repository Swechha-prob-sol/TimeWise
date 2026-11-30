import { pool } from './src/db/pool.js';
import * as calendarController from './src/controllers/calendarController.js';

async function testCalendarFeed() {
  const req = {
    user: { id: 3 },
    query: {}
  };
  let result;
  const res = {
    json: (data) => { result = data; }
  };

  await calendarController.getCalendarFeed(req, res);
  console.log('Total calendar items returned for user 3 (Swechha):', result.items?.length);
  console.log('Items:', JSON.stringify(result.items, null, 2));

  await pool.end();
}

testCalendarFeed().catch((e) => {
  console.error(e);
  process.exit(1);
});
