import * as chrono from 'chrono-node';

/**
 * Computes the UTC offset in minutes for a given IANA timezone at a given Date.
 * Positive means ahead of UTC (e.g., Asia/Kolkata -> +330).
 */
function getTimezoneOffsetMinutes(timeZone, date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT';
    const match = tzPart.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
    if (!match) return 0;
    const sign = match[1] === '-' ? -1 : 1;
    const hours = parseInt(match[2], 10);
    const mins = parseInt(match[3] || '0', 10);
    return sign * (hours * 60 + mins);
  } catch {
    return 0;
  }
}

/**
 * Formats a Date in the user's timezone into { date: 'YYYY-MM-DD', time: 'HH:MM' }.
 */
function formatInTimezone(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || '00';
  let hour = get('hour');
  if (hour === '24') hour = '00';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${hour}:${get('minute')}`,
  };
}

/**
 * Converts a local date ('YYYY-MM-DD') and time ('HH:MM') in `timeZone` to a UTC ISO string.
 */
export function localToUtcIso(dateStr, timeStr, timeZone) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '09:00').split(':').map(Number);
  // Create a UTC date with the wall-clock components, then subtract the timezone offset
  const approxUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0, 0));
  const offsetMins = getTimezoneOffsetMinutes(timeZone, approxUtc);
  return new Date(approxUtc.getTime() - offsetMins * 60_000).toISOString();
}

const CATEGORY_KEYWORDS = [
  {
    name: 'Academics',
    words: ['exam', 'st1', 'st2', 'test', 'quiz', 'assignment', 'homework', 'ppt', 'presentation', 'dbms', 'os', 'cn', 'lecture', 'class', 'lab', 'viva', 'syllabus', 'revise', 'study', 'semester', 'college', 'university', 'course'],
  },
  {
    name: 'Coding & DSA',
    words: ['dsa', 'leetcode', 'codeforces', 'coding', 'algorithm', 'algorithms', 'java', 'python', 'javascript', 'react', 'node', 'sql', 'git', 'debug', 'refactor', 'competitive', 'cp', 'questions', 'problems'],
  },
  {
    name: 'Projects',
    words: ['project', 'ml', 'ai', 'app', 'website', 'deploy', 'build', 'feature', 'sprint', 'milestone', 'demo', 'prototype', 'timewise', 'backend', 'frontend'],
  },
  {
    name: 'Career & Placements',
    words: ['interview', 'resume', 'cv', 'placement', 'internship', 'job', 'application', 'linkedin', 'recruiter', 'oa', 'assessment', 'portfolio', 'career'],
  },
  {
    name: 'Health & Fitness',
    words: ['gym', 'workout', 'run', 'jog', 'yoga', 'meditation', 'walk', 'exercise', 'doctor', 'dentist', 'health', 'sleep', 'water', 'diet', 'medicine'],
  },
  {
    name: 'Important Events',
    words: ['birthday', 'anniversary', 'wedding', 'ceremony', 'travel', 'flight', 'train', 'trip', 'conference', 'hackathon'],
  },
  {
    name: 'Personal Goals',
    words: ['goal', 'habit', 'book', 'read', 'journal', 'learn', 'save money', 'budget', 'clean', 'organize'],
  },
];

function detectCategory(text, userCategories = []) {
  const lower = text.toLowerCase();
  let matchedName = 'Other';
  for (const group of CATEGORY_KEYWORDS) {
    if (group.words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower))) {
      matchedName = group.name;
      break;
    }
  }

  // Also check if user's own custom category names appear in text
  for (const cat of userCategories) {
    if (lower.includes(cat.name.toLowerCase())) {
      return { category_id: cat.id, category_name: cat.name };
    }
  }

  const found = userCategories.find((c) => c.name.toLowerCase() === matchedName.toLowerCase());
  if (found) return { category_id: found.id, category_name: found.name };

  const fallback = userCategories.find((c) => c.name.toLowerCase() === 'other') || userCategories[0];
  return fallback ? { category_id: fallback.id, category_name: fallback.name } : { category_id: null, category_name: matchedName };
}

function detectPriority(text) {
  const lower = text.toLowerCase();
  if (/\b(critical|urgent|asap|immediately|emergency)\b/.test(lower)) return 'critical';
  if (/\b(exam|st1|st2|final|important|deadline|submit|presentation|viva|interview|high priority)\b/.test(lower)) return 'high';
  if (/\b(low priority|whenever|someday|optional)\b/.test(lower)) return 'low';
  return 'medium';
}

function detectRecurrence(text) {
  const lower = text.toLowerCase();
  if (/\b(every\s*day|daily)\b/.test(lower)) {
    return { recurrence_type: 'daily', recurrence_interval: 1, matched: lower.match(/\b(every\s*day|daily)\b/i)?.[0] };
  }
  const weekdayMatch = text.match(/\bevery\s+((?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)(?:\s*(?:,|and|&)\s*(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?))*)/i);
  if (weekdayMatch) {
    return { recurrence_type: 'weekly', recurrence_interval: 1, matched: weekdayMatch[0], note: `Repeats ${weekdayMatch[0]}` };
  }
  if (/\b(every\s*week|weekly)\b/.test(lower)) {
    return { recurrence_type: 'weekly', recurrence_interval: 1, matched: lower.match(/\b(every\s*week|weekly)\b/i)?.[0] };
  }
  if (/\b(every\s*month|monthly)\b/.test(lower)) {
    return { recurrence_type: 'monthly', recurrence_interval: 1, matched: lower.match(/\b(every\s*month|monthly)\b/i)?.[0] };
  }
  return { recurrence_type: 'none', recurrence_interval: 1, matched: null };
}

function detectDurationMinutes(text) {
  const match = text.match(/\bfor\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i);
  if (!match) return { minutes: null, matched: null };
  const val = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  const minutes = unit.startsWith('h') ? Math.round(val * 60) : Math.round(val);
  return { minutes, matched: match[0] };
}

function detectReminderOffset(text) {
  const match = text.match(/\b(\d+)\s*(days?|hours?|hrs?|minutes?|mins?)\s+before\b/i);
  if (!match) return { offsetMinutes: null, matched: null };
  const val = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  let offsetMinutes = val;
  if (unit.startsWith('h')) offsetMinutes = val * 60;
  else if (unit.startsWith('d')) offsetMinutes = val * 1440;
  return { offsetMinutes, matched: match[0] };
}

function detectType(text, { hasTimeRange, hasStartTime, hasReminderPhrase, isRecurring }) {
  const lower = text.toLowerCase();
  if (hasReminderPhrase || /^\s*remind\s+me\b/i.test(lower)) return 'reminder';
  if (isRecurring) return 'task';
  if (/\b(goal|target|achieve|milestone|this\s+year|this\s+month|long[- ]term)\b/.test(lower)) return 'goal';

  const isActionTask = /^\s*(complete|finish|submit|buy|do|write|read|revise|solve|prepare|fix|clean|send|pay|call)\b/i.test(lower);
  const isEventWord = /\b(exam|st1|st2|test|meeting|presentation|ppt|seminar|workshop|lecture|class|interview|appointment|hackathon|party|ceremony)\b/i.test(lower);

  if (hasTimeRange) return 'event';
  if (isEventWord && !isActionTask) return 'event';
  if (hasStartTime && /\b(with|at)\b/i.test(lower) && !isActionTask) return 'event';
  return 'task';
}

function cleanTitle(rawText, phrasesToRemove) {
  let title = rawText;
  for (const phrase of phrasesToRemove) {
    if (!phrase) continue;
    title = title.replace(phrase, ' ');
  }
  // Remove leading "remind me to", "schedule", "add", "create"
  title = title.replace(/^\s*(?:please\s+)?(?:remind\s+me\s+(?:to)?|schedule|add\s+(?:a|an)?|create\s+(?:a|an)?)\s+/i, '');
  // Remove dangling prepositions at start or end
  title = title.replace(/\s+\b(?:on|at|by|for|from|to|before)\s*$/i, '');
  title = title.replace(/^\s*(?:on|at|by|for|from)\s+/i, '');
  // Collapse whitespace and trim trailing punctuation
  title = title.replace(/\s+/g, ' ').replace(/^[,\-.:;\s]+|[,\-.:;\s]+$/g, '').trim();

  if (!title) return rawText.trim();
  // Capitalize first letter
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/**
 * Rule-based + chrono-node NLP parser.
 */
function parseWithChrono(text, { timeZone = 'Asia/Kolkata', categories = [], now = new Date() }) {
  const offsetMins = getTimezoneOffsetMinutes(timeZone, now);
  const results = chrono.parse(text, { instant: now, timezone: offsetMins }, { forwardDate: true });

  const recurrence = detectRecurrence(text);
  const duration = detectDurationMinutes(text);
  const reminderOffset = detectReminderOffset(text);
  const hasReminderPhrase = /\b(remind\s+me|reminder)\b/i.test(text);

  let date = null;
  let startTime = null;
  let endTime = null;
  let allDay = true;
  const needsClarification = [];
  const phrasesToRemove = [recurrence.matched, duration.matched, reminderOffset.matched];

  if (results.length > 0) {
    for (const r of results) {
      phrasesToRemove.push(r.text);
    }

    // Find the best date result and the best time/range result
    const dateResult = results.find((r) => r.start.isCertain('day') || r.start.isCertain('month') || r.start.isCertain('weekday')) || results[0];
    const timeResult = results.find((r) => r.start.isCertain('hour'));

    const dateObj = dateResult.start.date();
    date = formatInTimezone(dateObj, timeZone).date;

    if (timeResult) {
      const startDateObj = timeResult.start.date();
      const formattedStart = formatInTimezone(startDateObj, timeZone);
      startTime = formattedStart.time;
      allDay = false;
      if (!timeResult.start.isCertain('meridiem')) {
        const hourVal = timeResult.start.get('hour');
        if (hourVal >= 1 && hourVal <= 12) {
          needsClarification.push('meridiem');
        }
      }

      if (timeResult.end && timeResult.end.isCertain('hour')) {
        endTime = formatInTimezone(timeResult.end.date(), timeZone).time;
      } else if (duration.minutes) {
        const endDateObj = new Date(startDateObj.getTime() + duration.minutes * 60_000);
        endTime = formatInTimezone(endDateObj, timeZone).time;
      }
    }
  } else if (recurrence.recurrence_type !== 'none') {
    // For recurring items like "Gym every Monday, Wednesday, Friday at 7 am",
    // chrono might not match "every Monday..." as a single date if "every" precedes it,
    // so check for standalone time or weekday.
    const timeOnly = chrono.parse(text.replace(/\bevery\b/gi, ''), { instant: now, timezone: offsetMins }, { forwardDate: true });
    if (timeOnly.length > 0) {
      const f = timeOnly[0];
      const dObj = f.start.date();
      const fmt = formatInTimezone(dObj, timeZone);
      date = fmt.date;
      if (f.start.isCertain('hour')) {
        startTime = fmt.time;
        allDay = false;
      }
      phrasesToRemove.push(f.text);
    }
  }

  if (!date && !hasReminderPhrase) {
    needsClarification.push('date');
  }

  const type = detectType(text, {
    hasTimeRange: Boolean(startTime && endTime && !duration.minutes),
    hasStartTime: Boolean(startTime),
    hasReminderPhrase,
    isRecurring: recurrence.recurrence_type !== 'none',
  });

  const { category_id, category_name } = detectCategory(text, categories);
  const priority = detectPriority(text);
  const title = cleanTitle(text, phrasesToRemove);

  const notesParts = [];
  if (recurrence.note) notesParts.push(recurrence.note);
  if (duration.minutes) notesParts.push(`Duration: ${duration.minutes} min`);
  if (reminderOffset.offsetMinutes) notesParts.push(`Reminder: ${reminderOffset.matched}`);

  return {
    rawText: text,
    type,
    title,
    description: notesParts.join(' • '),
    date,
    startTime,
    endTime,
    allDay,
    priority,
    category_id,
    category_name,
    recurrence_type: recurrence.recurrence_type,
    recurrence_interval: recurrence.recurrence_interval,
    offset_minutes: reminderOffset.offsetMinutes,
    needsClarification,
    parser: 'chrono-nlp',
  };
}

/**
 * Optional Gemini API enhancement if GEMINI_API_KEY is configured in environment.
 */
async function parseWithGemini(text, { timeZone, categories, now }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const catNames = categories.map((c) => c.name).join(', ');
  const nowLocal = formatInTimezone(now, timeZone);
  const prompt = `You are a structured task & calendar parser for TimeWise.
Current date/time in user's timezone (${timeZone}): ${nowLocal.date} ${nowLocal.time}.
Available categories: ${catNames || 'Academics, Projects, Coding & DSA, Career & Placements, Personal Goals, Health & Fitness, Important Events, Other'}.

Parse this user input into JSON only (no markdown):
Input: "${text.replace(/"/g, '\\"')}"

Return JSON with exact keys:
{
  "type": "task" | "event" | "goal" | "reminder",
  "title": string (clean concise title without date/time words),
  "description": string (any extra context like person name, duration, recurrence note),
  "date": "YYYY-MM-DD" | null (null if not specified; never invent a date),
  "startTime": "HH:MM" (24h) | null,
  "endTime": "HH:MM" (24h) | null,
  "allDay": boolean,
  "priority": "low" | "medium" | "high" | "critical",
  "category_name": string (closest from available categories),
  "recurrence_type": "none" | "daily" | "weekly" | "monthly",
  "offset_minutes": number | null (for "X days/hours before" reminders),
  "needsClarification": string[] (e.g. ["date"] if date missing, ["meridiem"] if AM/PM unclear)
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === String(parsed.category_name || '').toLowerCase()
    );
    return {
      rawText: text,
      type: ['task', 'event', 'goal', 'reminder'].includes(parsed.type) ? parsed.type : 'task',
      title: parsed.title || text.trim(),
      description: parsed.description || '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(parsed.date || '') ? parsed.date : null,
      startTime: /^\d{2}:\d{2}$/.test(parsed.startTime || '') ? parsed.startTime : null,
      endTime: /^\d{2}:\d{2}$/.test(parsed.endTime || '') ? parsed.endTime : null,
      allDay: Boolean(parsed.allDay ?? !parsed.startTime),
      priority: ['low', 'medium', 'high', 'critical'].includes(parsed.priority) ? parsed.priority : 'medium',
      category_id: matchedCat?.id ?? null,
      category_name: matchedCat?.name ?? parsed.category_name ?? 'Other',
      recurrence_type: ['none', 'daily', 'weekly', 'monthly'].includes(parsed.recurrence_type) ? parsed.recurrence_type : 'none',
      recurrence_interval: 1,
      offset_minutes: typeof parsed.offset_minutes === 'number' ? parsed.offset_minutes : null,
      needsClarification: Array.isArray(parsed.needsClarification) ? parsed.needsClarification : [],
      parser: 'gemini',
    };
  } catch {
    return null;
  }
}

export async function parseNaturalLanguage(text, options = {}) {
  const now = options.now || new Date();
  const timeZone = options.timeZone || 'Asia/Kolkata';
  const categories = options.categories || [];

  const geminiResult = await parseWithGemini(text, { timeZone, categories, now });
  if (geminiResult) return geminiResult;

  return parseWithChrono(text, { timeZone, categories, now });
}
