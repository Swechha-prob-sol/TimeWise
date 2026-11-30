import { parseNaturalLanguage } from './src/services/nlpParserService.js';

async function test() {
  const tests = [
    {
      input: 'Complete DBMS preparation by 8 December.',
      verify: (p) => p.type === 'goal' && p.title.toLowerCase().includes('dbms') && p.date?.includes('-12-08'),
      desc: 'Default to Goal on deadline input'
    },
    {
      input: 'Prepare for SDE exam from 12 to 17 December.',
      verify: (p) => p.type === 'goal' && p.hasDateRange && p.startDate?.includes('-12-12') && p.endDate?.includes('-12-17'),
      desc: 'Date range 12 to 17 December'
    },
    {
      input: '12-17 December prepare for exams',
      verify: (p) => p.type === 'goal' && p.hasDateRange && p.startDate?.includes('-12-12') && p.endDate?.includes('-12-17'),
      desc: '12-17 December dash notation'
    },
    {
      input: 'Add Antigravity',
      verify: (p) => p.type === 'ai_tool' && p.toolName === 'Antigravity',
      desc: 'Add Antigravity AI Tool'
    },
    {
      input: 'Add Cursor',
      verify: (p) => p.type === 'ai_tool' && p.toolName === 'Cursor',
      desc: 'Add Cursor AI Tool'
    },
    {
      input: `duuumy01@gmail.com
Your plan's baseline quota will refresh on 12/6/2026, 1:42:20 PM.`,
      verify: (p) => p.type === 'quota_refresh' && p.email === 'duuumy01@gmail.com' && p.toolName === 'Antigravity' && p.date === '2026-12-06',
      desc: 'Pasted Antigravity quota message'
    },
    {
      input: 'account@gmail.com Your quota resets on 15 December 2026 at 10:30 AM in Cursor.',
      verify: (p) => p.type === 'quota_refresh' && p.email === 'account@gmail.com' && p.toolName === 'Cursor' && p.date === '2026-12-15',
      desc: 'Pasted Cursor quota message'
    },
    {
      input: 'Delete all completed goals',
      verify: (p) => p.type === 'command' && p.command === 'delete_completed_goals',
      desc: 'Natural language command'
    }
  ];

  let passed = 0;
  for (const t of tests) {
    const res = await parseNaturalLanguage(t.input);
    if (t.verify(res)) {
      console.log(`✓ PASS: ${t.desc}`);
      passed++;
    } else {
      console.error(`✗ FAIL: ${t.desc}`, res);
    }
  }

  console.log(`Passed ${passed} of ${tests.length} tests.`);
  if (passed !== tests.length) process.exit(1);
}

test();
