import * as eventModel from '../models/eventModel.js';
import * as goalModel from '../models/goalModel.js';
import * as taskModel from '../models/taskModel.js';
import * as milestoneModel from '../models/milestoneModel.js';
import { query } from '../db/pool.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { refreshForInstants } from '../services/productivityService.js';

export async function listEvents(req, res) {
  const { from, to, category_id } = req.query;
  res.json({
    events: await eventModel.list(req.user.id, {
      from,
      to,
      categoryId: category_id ? Number(category_id) : undefined,
    }),
  });
}

export async function createEvent(req, res) {
  res.status(201).json({ event: await eventModel.create(req.user.id, req.body) });
}

export async function updateEvent(req, res) {
  const event = await eventModel.update(req.user.id, Number(req.params.id), req.body);
  if (!event) throw notFound('Event');
  res.json({ event });
}

export async function removeEvent(req, res) {
  if (!(await eventModel.remove(req.user.id, Number(req.params.id)))) throw notFound('Event');
  res.json({ ok: true });
}

/**
 * Unified calendar feed combining events, goals, tasks, and milestones.
 */
export async function getCalendarFeed(req, res) {
  const { from, to, category_id, priority } = req.query;
  const userId = req.user.id;
  const categoryId = category_id ? Number(category_id) : undefined;

  const [events, goals, tasks, milestones] = await Promise.all([
    eventModel.list(userId, { from, to, categoryId }),
    goalModel.list(userId, { categoryId, priority }),
    taskModel.list(userId, { from, to }),
    milestoneModel.listAll(userId),
  ]);

  const items = [];

  // 1. Calendar Events
  for (const e of events) {
    if (priority && e.priority !== priority) continue;
    items.push({
      id: `event-${e.id}`,
      rawId: e.id,
      type: 'event',
      title: e.title,
      description: e.description,
      start: e.start_at,
      end: e.end_at || e.start_at,
      allDay: e.all_day,
      priority: e.priority,
      categoryName: e.category_name || 'Event',
      categoryColor: e.category_color || '#3b82f6',
      completed: false,
    });
  }

  // 2. Goals (show as spanning date range if start_date exists, or full day on deadline_at)
  for (const g of goals) {
    const isUntimedGoal = !g.deadline_at || g.deadline_at.endsWith('T23:59:00.000Z') || g.deadline_at.endsWith('T23:59:59.000Z') || g.deadline_at.endsWith('T00:00:00.000Z');
    const goalStart = g.start_date ? `${g.start_date}T00:00:00.000Z` : (isUntimedGoal ? `${g.deadline_at.slice(0, 10)}T00:00:00.000Z` : g.deadline_at);
    const goalEnd = g.end_date ? `${g.end_date}T23:59:59.000Z` : g.deadline_at;

    if (from && new Date(goalEnd) < new Date(from)) continue;
    if (to && new Date(goalStart) > new Date(to)) continue;

    items.push({
      id: `goal-${g.id}`,
      rawId: g.id,
      type: 'goal',
      title: `🎯 ${g.title}`,
      description: g.description,
      start: goalStart,
      end: goalEnd,
      allDay: Boolean(g.start_date || isUntimedGoal),
      priority: g.priority,
      categoryName: g.category_name || 'Goal',
      categoryColor: g.category_color || '#fb7185',
      completed: g.status === 'completed',
      progress: g.progress,
      status: g.status,
    });
  }

  // 3. Tasks (due_at)
  for (const t of tasks) {
    if (categoryId && t.category_id !== categoryId) continue;
    if (priority && t.priority !== priority) continue;

    items.push({
      id: `task-${t.id}`,
      rawId: t.id,
      type: 'task',
      title: `✓ ${t.title}`,
      description: t.description,
      start: t.due_at,
      end: t.due_at,
      allDay: false,
      priority: t.priority,
      categoryName: t.category_name || 'Task',
      categoryColor: t.category_color || '#10b981',
      completed: t.status === 'completed',
      status: t.status,
    });
  }

  // 4. Milestones
  for (const m of milestones) {
    if (from && new Date(m.deadline_at) < new Date(from)) continue;
    if (to && new Date(m.deadline_at) > new Date(to)) continue;

    items.push({
      id: `milestone-${m.id}`,
      rawId: m.id,
      goalId: m.goal_id,
      type: 'milestone',
      title: `🚩 ${m.title}`,
      description: m.description,
      start: m.deadline_at,
      end: m.deadline_at,
      allDay: false,
      priority: 'high',
      categoryName: m.category_name || 'Milestone',
      categoryColor: m.category_color || '#f59e0b',
      completed: m.completed,
    });
  }

  res.json({ items });
}

/**
 * Drag and drop rescheduling
 */
export async function reschedule(req, res) {
  const { type, id, start, end } = req.body;
  const userId = req.user.id;
  const rawId = Number(id);

  if (!type || !rawId || !start) {
    throw badRequest('type, id, and start timestamp are required');
  }

  if (type === 'task') {
    const existing = await taskModel.get(userId, rawId);
    if (!existing) throw notFound('Task');
    await taskModel.update(userId, rawId, { due_at: start });
    await refreshForInstants(req.user, [existing.due_at, start]);
  } else if (type === 'goal') {
    const existing = await goalModel.get(userId, rawId);
    if (!existing) throw notFound('Goal');
    await goalModel.update(userId, rawId, { deadline_at: start });
  } else if (type === 'milestone') {
    const existing = await milestoneModel.get(userId, rawId);
    if (!existing) throw notFound('Milestone');
    await milestoneModel.update(userId, rawId, { deadline_at: start });
  } else if (type === 'event') {
    const existing = await eventModel.get(userId, rawId);
    if (!existing) throw notFound('Event');
    await eventModel.update(userId, rawId, { start_at: start, end_at: end || start });
  } else {
    throw badRequest('Invalid entity type for rescheduling');
  }

  res.json({ ok: true, type, id: rawId, start, end });
}
