import assert from 'node:assert/strict';
import { parseNaturalLanguage } from './src/services/nlpParserService.js';

const categories = [
  { id: 1, name: 'Academics' },
  { id: 2, name: 'Projects' },
  { id: 3, name: 'Coding & DSA' },
  { id: 4, name: 'Career & Placements' },
  { id: 5, name: 'Personal Goals' },
  { id: 6, name: 'Health & Fitness' },
  { id: 7, name: 'Important Events' },
  { id: 8, name: 'Other' },
];

const now = new Date('2026-11-29T08:00:00.000Z'); // 13:30 IST on 2026-11-29

async function run() {
  const cases = [
    {
      input: '8 December PPT presentation of DBMS Niharika',
      check: (r) => {
        assert.equal(r.date, '2026-12-08');
        assert.equal(r.category_name, 'Academics');
        assert.equal(r.type, 'event');
        assert.match(r.title, /PPT presentation of DBMS Niharika/i);
      },
    },
    {
      input: '28 Nov SDE ST2 exam on 10:40 am to 11:40 am',
      check: (r) => {
        assert.equal(r.type, 'event');
        assert.equal(r.category_name, 'Academics');
        assert.equal(r.startTime, '10:40');
        assert.equal(r.endTime, '11:40');
        assert.match(r.title, /SDE ST2 exam/i);
      },
    },
    {
      input: 'Complete Java assignment tomorrow by 8 pm',
      check: (r) => {
        assert.equal(r.type, 'task');
        assert.equal(r.date, '2026-11-30');
        assert.equal(r.startTime, '20:00');
        assert.equal(r.category_name, 'Academics');
      },
    },
    {
      input: 'Submit ML project on 15 December at 11:59 pm',
      check: (r) => {
        assert.equal(r.type, 'task');
        assert.equal(r.date, '2026-12-15');
        assert.equal(r.startTime, '23:59');
        assert.equal(r.category_name, 'Projects');
      },
    },
    {
      input: 'Gym every Monday, Wednesday, Friday at 7 am',
      check: (r) => {
        assert.equal(r.recurrence_type, 'weekly');
        assert.equal(r.startTime, '07:00');
        assert.equal(r.category_name, 'Health & Fitness');
      },
    },
    {
      input: 'Submit report',
      check: (r) => {
        assert.equal(r.date, null);
        assert.ok(r.needsClarification.includes('date'));
      },
    },
  ];

  for (const c of cases) {
    const parsed = await parseNaturalLanguage(c.input, {
      timeZone: 'Asia/Kolkata',
      categories,
      now,
    });
    c.check(parsed);
    console.log(`PASS: "${c.input}" -> [${parsed.type}] "${parsed.title}" (${parsed.date || 'no-date'} ${parsed.startTime || ''})`);
  }
  console.log('All NLP unit tests passed!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
