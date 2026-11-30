import * as chrono from 'chrono-node';

/**
 * Computes the UTC offset in minutes for a given IANA timezone at a given Date.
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
  const [hh, mm] = (timeStr || '23:59').split(':').map(Number);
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
  let matchedName = 'Personal Goals';
  for (const group of CATEGORY_KEYWORDS) {
    if (group.words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower))) {
      matchedName = group.name;
      break;
    }
  }

  for (const cat of userCategories) {
    if (lower.includes(cat.name.toLowerCase())) {
      return { category_id: cat.id, category_name: cat.name };
    }
  }

  const found = userCategories.find((c) => c.name.toLowerCase() === matchedName.toLowerCase());
  if (found) return { category_id: found.id, category_name: found.name };

  const fallback = userCategories.find((c) => c.name.toLowerCase() === 'personal goals') || userCategories[0];
  return fallback ? { category_id: fallback.id, category_name: fallback.name } : { category_id: null, category_name: matchedName };
}

function detectPriority(text) {
  const lower = text.toLowerCase();
  if (/\b(critical|urgent|asap|immediately|emergency)\b/.test(lower)) return 'critical';
  if (/\b(exam|st1|st2|final|important|deadline|submit|presentation|viva|interview|high priority)\b/.test(lower)) return 'high';
  if (/\b(low priority|whenever|someday|optional)\b/.test(lower)) return 'low';
  return 'medium';
}

/**
 * Months map for range parser
 */
const MONTHS = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

/**
 * Extracts explicit date range like:
 * - "12-17 December"
 * - "12 to 17 December"
 * - "12th to 17th December"
 * - "12 December to 17 December"
 * - "From 12 December till 17 December"
 * - "between 12 and 17 December"
 */
function extractExplicitDateRange(text, now = new Date()) {
  const currentYear = now.getFullYear();

  // Pattern 1: "between 12 and 17 December (2026)?" or "from 12 to/till 17 December" or "12-17 December"
  const p1 = /(?:(?:between|from)\s+)?(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|-|till|until|through|and)\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:\s+(\d{4}))?/i;
  const m1 = text.match(p1);
  if (m1) {
    const monthName = m1[3].toLowerCase();
    const monthNum = MONTHS[monthName];
    if (monthNum) {
      const d1 = parseInt(m1[1], 10);
      const d2 = parseInt(m1[2], 10);
      let year = m1[4] ? parseInt(m1[4], 10) : currentYear;

      // If month has passed significantly this year and no year given, consider next year
      if (!m1[4] && monthNum < now.getMonth() + 1 && (now.getMonth() + 1 - monthNum > 2)) {
        year = currentYear + 1;
      }

      const startDay = String(Math.min(d1, d2)).padStart(2, '0');
      const endDay = String(Math.max(d1, d2)).padStart(2, '0');
      const mm = String(monthNum).padStart(2, '0');

      return {
        matchedText: m1[0],
        startDate: `${year}-${mm}-${startDay}`,
        endDate: `${year}-${mm}-${endDay}`,
        hasRange: true,
      };
    }
  }

  // Pattern 2: "12 December to 17 December" or "from 28 November till 3 December"
  const p2 = /(?:from\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:\s+(\d{4}))?\s*(?:to|-|till|until|through)\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:\s+(\d{4}))?/i;
  const m2 = text.match(p2);
  if (m2) {
    const mNum1 = MONTHS[m2[2].toLowerCase()];
    const mNum2 = MONTHS[m2[5].toLowerCase()];
    if (mNum1 && mNum2) {
      const d1 = parseInt(m2[1], 10);
      const d2 = parseInt(m2[4], 10);
      const y1 = m2[3] ? parseInt(m2[3], 10) : currentYear;
      const y2 = m2[6] ? parseInt(m2[6], 10) : (mNum2 < mNum1 ? y1 + 1 : y1);

      return {
        matchedText: m2[0],
        startDate: `${y1}-${String(mNum1).padStart(2, '0')}-${String(d1).padStart(2, '0')}`,
        endDate: `${y2}-${String(mNum2).padStart(2, '0')}-${String(d2).padStart(2, '0')}`,
        hasRange: true,
      };
    }
  }

  return null;
}

/**
 * Recognizes Quota Refresh messages pasted from AI coding tools
 */
export function extractQuotaRefresh(text) {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i);
  if (!emailMatch) return null;
  const email = emailMatch[0];

  const lower = text.toLowerCase();
  const isQuota = /\b(quota|refresh|resets?|limit|baseline|plan'?s)\b/i.test(lower);
  if (!isQuota) return null;

  // Identify tool name
  let toolName = null;
  if (/antigravity/i.test(lower)) toolName = 'Antigravity';
  else if (/cursor/i.test(lower)) toolName = 'Cursor';
  else if (/copilot/i.test(lower)) toolName = 'GitHub Copilot';
  else if (/claude/i.test(lower)) toolName = 'Claude';
  else if (/windsurf/i.test(lower)) toolName = 'Windsurf';
  else if (/replit/i.test(lower)) toolName = 'Replit';
  else if (/chatgpt|openai/i.test(lower)) toolName = 'ChatGPT';
  else if (/gemini/i.test(lower)) toolName = 'Gemini';
  else if (/baseline\s+quota|baseline/i.test(lower)) {
    toolName = 'Antigravity';
  }

  // Check for explicit "in <tool>"
  const inToolMatch = text.match(/\bin\s+([A-Za-z0-9_\-\s]+?)(?:[\.\,\n]|$)/i);
  if (inToolMatch && !toolName) {
    const candidate = inToolMatch[1].trim();
    if (candidate.length > 1 && candidate.length < 30) {
      toolName = candidate;
    }
  }

  // Parse date and time from quota message
  let refreshDate = null;
  let refreshTime = null;

  // 1. Numeric format: "12/6/2026, 1:42:20 PM" or "12/6/2026 13:42:20"
  const numericMatch = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (numericMatch) {
    const m = parseInt(numericMatch[1], 10);
    const d = parseInt(numericMatch[2], 10);
    let y = parseInt(numericMatch[3], 10);
    if (y < 100) y += 2000;
    let hh = parseInt(numericMatch[4], 10);
    const mm = String(parseInt(numericMatch[5], 10)).padStart(2, '0');
    const ss = String(numericMatch[6] ? parseInt(numericMatch[6], 10) : 0).padStart(2, '0');
    const meridiem = numericMatch[7]?.toUpperCase();

    if (meridiem === 'PM' && hh < 12) hh += 12;
    if (meridiem === 'AM' && hh === 12) hh = 0;

    refreshDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    refreshTime = `${String(hh).padStart(2, '0')}:${mm}:${ss}`;
  } else {
    // 2. Try chrono-node parsing for natural expressions like "15 December 2026 at 10:30 AM" or "tomorrow at 5 PM"
    const parsed = chrono.parse(text);
    if (parsed.length > 0) {
      const best = parsed.find((p) => p.start.isCertain('hour')) || parsed[0];
      const dObj = best.start.date();
      refreshDate = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
      refreshTime = `${String(dObj.getHours()).padStart(2, '0')}:${String(dObj.getMinutes()).padStart(2, '0')}:00`;
    }
  }

  return {
    isQuotaRefresh: true,
    email,
    toolName,
    refreshDate,
    refreshTime,
    rawText: text,
  };
}

/**
 * Recognizes AI Tool creation commands:
 * e.g. "Add Antigravity", "Add Cursor", "Add Claude", "Add another AI tool called Replit"
 */
export function extractAIToolAdd(text) {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // Guard against regular tasks / goals with "add" like "add milk to cart" or "add project"
  const m = trimmed.match(/^\s*(?:add|create)\s+(?:an?\s+)?(?:ai\s+tool\s+(?:called\s+)?|tool\s+)?([A-Za-z0-9_\-\s.]+?)(?:\s+(?:to\s+sidebar|in\s+sidebar|account))?[\.\s]*$/i);
  if (m) {
    const name = m[1].trim();
    const knownTools = ['antigravity', 'cursor', 'claude', 'windsurf', 'copilot', 'github copilot', 'replit', 'chatgpt', 'openai', 'gemini', 'devin', 'v0'];
    const lowerName = name.toLowerCase();

    // If explicit "ai tool" phrase was in prompt OR it matches a known tool name
    const hasAiExplicit = /\b(ai\s+tool|ai\s+coding)\b/i.test(trimmed);
    const isKnown = knownTools.includes(lowerName);

    if (hasAiExplicit || isKnown) {
      // Capitalize tool name properly
      const cleanName = isKnown
        ? (lowerName === 'github copilot' ? 'GitHub Copilot' : lowerName === 'chatgpt' ? 'ChatGPT' : lowerName.charAt(0).toUpperCase() + lowerName.slice(1))
        : name.charAt(0).toUpperCase() + name.slice(1);

      return {
        isToolAdd: true,
        toolName: cleanName,
      };
    }
  }
  return null;
}

/**
 * Recognizes natural-language commands for goals or accounts
 */
export function extractCommand(text) {
  const lower = text.trim().toLowerCase();

  if (/^(?:delete|remove)\s+(?:all\s+)?completed\s+goals?[\.\s]*$/i.test(lower)) {
    return { isCommand: true, command: 'delete_completed_goals', description: 'Delete all completed goals' };
  }
  if (/^(?:delete|remove)\s+all\s+goals?[\.\s]*$/i.test(lower)) {
    return { isCommand: true, command: 'delete_all_goals', description: 'Delete all goals (requires confirmation)' };
  }
  if (/^show\s+(?:all\s+)?(?:my\s+)?ai\s+accounts?[\.\s]*$/i.test(lower)) {
    return { isCommand: true, command: 'show_ai_accounts', targetUrl: '/ai-tools' };
  }
  if (/^show\s+(?:accounts\s+whose\s+quota\s+refreshes\s+today|accounts\s+refreshing\s+today)[\.\s]*$/i.test(lower)) {
    return { isCommand: true, command: 'show_ai_accounts_today', targetUrl: '/ai-tools?filter=today' };
  }

  const deleteGoalMatch = text.match(/^(?:delete|remove)\s+(?:my\s+)?(.+?)\s+goal[\.\s]*$/i);
  if (deleteGoalMatch) {
    return { isCommand: true, command: 'delete_goal_by_title', targetTitle: deleteGoalMatch[1].trim() };
  }

  return null;
}

function cleanTitle(rawText, phrasesToRemove) {
  let title = rawText;
  for (const phrase of phrasesToRemove) {
    if (!phrase) continue;
    title = title.replace(phrase, ' ');
  }
  title = title.replace(/^\s*(?:please\s+)?(?:remind\s+me\s+(?:to)?|schedule|add\s+(?:a|an)?|create\s+(?:a|an)?)\s+/i, '');
  title = title.replace(/\s+\b(?:on|at|by|for|from|to|before)\s*$/i, '');
  title = title.replace(/^\s*(?:on|at|by|for|from)\s+/i, '');
  title = title.replace(/\s+/g, ' ').replace(/^[,\-.:;\s]+|[,\-.:;\s]+$/g, '').trim();

  if (!title) return rawText.trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/**
 * Core natural language parsing function.
 * PART 1: DEFAULT ITEM TYPE IS GOAL!
 */
export async function parseNaturalLanguage(text, options = {}) {
  const now = options.now || new Date();
  const timeZone = options.timeZone || 'Asia/Kolkata';
  const categories = options.categories || [];
  const trimmed = text.trim();

  // 1. Check if it's an AI tool add command (e.g. "Add Antigravity")
  const toolAdd = extractAIToolAdd(trimmed);
  if (toolAdd) {
    return {
      rawText: trimmed,
      type: 'ai_tool',
      toolName: toolAdd.toolName,
      title: `Add ${toolAdd.toolName} to AI Tools`,
      description: `Create ${toolAdd.toolName} and add it to the sidebar.`,
      needsClarification: [],
      parser: 'timewise-tool-engine',
    };
  }

  // 2. Check if it's a Quota Refresh message
  const quota = extractQuotaRefresh(trimmed);
  if (quota) {
    const needsClarification = [];
    if (!quota.toolName) needsClarification.push('tool');
    if (!quota.refreshDate) needsClarification.push('date');

    const dtIso = quota.refreshDate
      ? localToUtcIso(quota.refreshDate, quota.refreshTime?.slice(0, 5) || '12:00', timeZone)
      : null;

    return {
      rawText: trimmed,
      type: 'quota_refresh',
      email: quota.email,
      toolName: quota.toolName || 'Unknown AI Tool',
      title: `${quota.toolName || 'AI Tool'} Quota Refresh: ${quota.email}`,
      description: `Baseline quota refresh for ${quota.email} on ${quota.refreshDate || 'scheduled date'}.`,
      date: quota.refreshDate,
      startTime: quota.refreshTime?.slice(0, 5) || '12:00',
      refresh_at: dtIso,
      needsClarification,
      parser: 'timewise-quota-engine',
    };
  }

  // 3. Check if it's a direct command
  const cmd = extractCommand(trimmed);
  if (cmd) {
    return {
      rawText: trimmed,
      type: 'command',
      command: cmd.command,
      title: cmd.description || trimmed,
      targetUrl: cmd.targetUrl,
      targetTitle: cmd.targetTitle,
      needsClarification: [],
      parser: 'timewise-command-engine',
    };
  }

  // 4. Check for explicit Date Range (PART 2)
  const range = extractExplicitDateRange(trimmed, now);
  const offsetMins = getTimezoneOffsetMinutes(timeZone, now);
  const chronoResults = chrono.parse(trimmed, { instant: now, timezone: offsetMins }, { forwardDate: true });

  let startDate = range?.startDate || null;
  let endDate = range?.endDate || null;
  let date = endDate || null;
  let startTime = null;
  let endTime = null;
  let allDay = true;
  const needsClarification = [];
  const phrasesToRemove = [];

  if (range) {
    phrasesToRemove.push(range.matchedText);
  }

  if (chronoResults.length > 0) {
    for (const r of chronoResults) {
      phrasesToRemove.push(r.text);
    }

    if (!endDate) {
      const dateResult = chronoResults.find((r) => r.start.isCertain('day') || r.start.isCertain('month') || r.start.isCertain('weekday')) || chronoResults[0];
      const dateObj = dateResult.start.date();
      date = formatInTimezone(dateObj, timeZone).date;
      endDate = date;

      // If chrono parsed a range with end date
      if (dateResult.end && dateResult.end.isCertain('day')) {
        startDate = date;
        endDate = formatInTimezone(dateResult.end.date(), timeZone).date;
        date = endDate;
      }
    }

    const timeResult = chronoResults.find((r) => r.start.isCertain('hour'));
    if (timeResult) {
      const startD = timeResult.start.date();
      startTime = formatInTimezone(startD, timeZone).time;
      allDay = false;
      if (timeResult.end && timeResult.end.isCertain('hour')) {
        endTime = formatInTimezone(timeResult.end.date(), timeZone).time;
      }
    }
  }

  if (!date && !range) {
    needsClarification.push('date');
  }

  // PART 1: DEFAULT IS GOAL!
  // Only override to task/event if explicitly specified by user prefix
  const lower = trimmed.toLowerCase();
  let type = 'goal'; // DEFAULT

  if (/^\s*(?:task|todo):\s*/i.test(lower) || /\b(every\s*day|daily|every\s*week)\b/i.test(lower)) {
    type = 'task';
  } else if (/^\s*(?:event|meeting):\s*/i.test(lower)) {
    type = 'event';
  } else if (/^\s*remind\s+me\b/i.test(lower)) {
    type = 'reminder';
  }

  const { category_id, category_name } = detectCategory(trimmed, categories);
  const priority = detectPriority(trimmed);
  const title = cleanTitle(trimmed, phrasesToRemove);

  // FULL DAY IS DEFAULT TIMING whenever time is not explicitly specified
  const isFullDay = !startTime;

  return {
    rawText: trimmed,
    type,
    title,
    description: range ? `Date range: ${startDate} to ${endDate}` : '',
    startDate: startDate || null,
    endDate: endDate || date || null,
    date: date || endDate || null,
    startTime: startTime || null,
    endTime: endTime || null,
    allDay: isFullDay,
    is_full_day: isFullDay,
    timing_type: isFullDay ? 'ALL_DAY' : (endTime ? 'RANGE' : 'SPECIFIC_TIME'),
    priority,
    category_id,
    category_name,
    hasDateRange: Boolean(startDate && endDate && startDate !== endDate),
    hasRange: Boolean(startDate && endDate && startDate !== endDate),
    needsClarification,
    parser: 'timewise-smart-engine',
  };
}
