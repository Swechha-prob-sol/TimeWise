import * as categoryModel from '../models/categoryModel.js';
import * as taskService from '../services/taskService.js';
import * as taskModel from '../models/taskModel.js';
import * as eventModel from '../models/eventModel.js';
import * as goalModel from '../models/goalModel.js';
import * as noteModel from '../models/noteModel.js';
import * as reminderModel from '../models/reminderModel.js';
import { query } from '../db/pool.js';
import { parseNaturalLanguage, localToUtcIso } from '../services/nlpParserService.js';
import { badRequest } from '../utils/httpError.js';

export async function parseInput(req, res) {
  const { text } = req.body;
  const categories = await categoryModel.list(req.user.id);
  const timeZone = req.user.timezone || 'Asia/Kolkata';

  const parsed = await parseNaturalLanguage(text, {
    timeZone,
    categories,
    now: new Date(),
  });

  res.json({ parsed });
}

export async function confirmSmartAdd(req, res) {
  const {
    type,
    title,
    description = '',
    date,
    startTime,
    endTime,
    allDay = false,
    priority = 'medium',
    category_id = null,
    recurrence_type = 'none',
    recurrence_interval = 1,
    offset_minutes = null,
  } = req.body;

  const timeZone = req.user.timezone || 'Asia/Kolkata';

  if (category_id && !(await categoryModel.belongsToUser(req.user.id, category_id))) {
    throw badRequest('Unknown category');
  }

  if (type === 'event') {
    if (!date) throw badRequest('Date is required for a calendar event.');
    const start_at = localToUtcIso(date, allDay ? '00:00' : (startTime || '09:00'), timeZone);
    const end_at = endTime ? localToUtcIso(date, endTime, timeZone) : null;

    // Duplicate check
    const existing = await query(
      `SELECT id FROM calendar_events WHERE user_id = $1 AND LOWER(title) = LOWER($2) AND start_at = $3 LIMIT 1`,
      [req.user.id, title, start_at]
    );
    if (existing.rowCount > 0) {
      const event = await eventModel.get(req.user.id, existing.rows[0].id);
      return res.json({ type: 'event', item: event, duplicate: true });
    }

    const event = await eventModel.create(req.user.id, {
      title,
      description,
      start_at,
      end_at,
      all_day: Boolean(allDay && !startTime),
      priority,
      category_id,
    });
    return res.status(201).json({ type: 'event', item: event });
  }

  if (type === 'goal') {
    if (!date) throw badRequest('Target deadline date is required for a goal.');
    const deadline_at = localToUtcIso(date, startTime || '23:59', timeZone);

    const existing = await query(
      `SELECT id FROM goals WHERE user_id = $1 AND LOWER(title) = LOWER($2) AND deadline_at = $3 LIMIT 1`,
      [req.user.id, title, deadline_at]
    );
    if (existing.rowCount > 0) {
      const goal = await goalModel.get(req.user.id, existing.rows[0].id);
      return res.json({ type: 'goal', item: goal, duplicate: true });
    }

    const goal = await goalModel.create(req.user.id, {
      title,
      description,
      deadline_at,
      priority,
      category_id,
    });
    return res.status(201).json({ type: 'goal', item: goal });
  }

  if (type === 'reminder' && !date) {
    const note = await noteModel.create(req.user.id, {
      title,
      body: description,
      is_reminder: true,
    });
    return res.status(201).json({ type: 'note', item: note });
  }

  // Default: 'task' (or 'reminder' with a date)
  if (!date) throw badRequest('Due date is required for a task.');
  const due_at = localToUtcIso(date, startTime || '18:00', timeZone);

  const existing = await query(
    `SELECT id FROM tasks WHERE user_id = $1 AND LOWER(title) = LOWER($2) AND due_at = $3 LIMIT 1`,
    [req.user.id, title, due_at]
  );
  if (existing.rowCount > 0) {
    const task = await taskModel.get(req.user.id, existing.rows[0].id);
    return res.json({ type: 'task', item: task, duplicate: true });
  }

  const task = await taskService.createTask(req.user, {
    title,
    description,
    due_at,
    priority,
    category_id,
    recurrence_type,
    recurrence_interval,
  });

  if (type === 'reminder' || offset_minutes) {
    const offset = offset_minutes ?? 60;
    const remindAt = new Date(new Date(due_at).getTime() - offset * 60_000).toISOString();
    await reminderModel.create(req.user.id, {
      target_type: 'task',
      target_id: task.id,
      offset_minutes: offset,
      remind_at: remindAt,
    });
  }

  return res.status(201).json({ type: 'task', item: task });
}
