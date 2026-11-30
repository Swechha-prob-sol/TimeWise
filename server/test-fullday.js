import assert from 'node:assert/strict';
import { parseNaturalLanguage } from './src/services/nlpParserService.js';

async function run() {
  console.log('Testing Full Day timing default logic...');

  // 1. Untimed goal
  const r1 = await parseNaturalLanguage('DBMS presentation on 8 December');
  assert.equal(r1.allDay, true, 'Untimed should be allDay: true');
  assert.equal(r1.timing_type, 'ALL_DAY');
  assert.equal(r1.startTime, null);
  console.log('✓ Untimed goal is Full Day');

  // 2. Untimed date range
  const r2 = await parseNaturalLanguage('Prepare for Java from 12 to 17 December');
  assert.equal(r2.allDay, true);
  assert.equal(r2.timing_type, 'ALL_DAY');
  assert.equal(r2.hasRange, true);
  console.log('✓ Untimed date range is Full Day across dates');

  // 3. Timed event
  const r3 = await parseNaturalLanguage('SDE exam on 12 December from 10:40 AM to 11:40 AM');
  assert.equal(r3.allDay, false);
  assert.equal(r3.startTime, '10:40');
  assert.equal(r3.endTime, '11:40');
  assert.equal(r3.timing_type, 'RANGE');
  console.log('✓ Explicit time range is preserved as timed event');

  // 4. Meeting at specific time
  const r4 = await parseNaturalLanguage('Meeting tomorrow at 3 PM');
  assert.equal(r4.allDay, false);
  assert.equal(r4.startTime, '15:00');
  assert.equal(r4.timing_type, 'SPECIFIC_TIME');
  console.log('✓ Explicit specific time is preserved as timed');

  console.log('ALL FULL DAY TESTS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
