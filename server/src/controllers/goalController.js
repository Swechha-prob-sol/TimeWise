import * as goalModel from '../models/goalModel.js';
import * as categoryModel from '../models/categoryModel.js';
import * as milestoneModel from '../models/milestoneModel.js';
import { badRequest, notFound } from '../utils/httpError.js';

async function checkCategory(userId, categoryId) {
  if (categoryId && !(await categoryModel.belongsToUser(userId, categoryId))) throw badRequest('Unknown category');
}

export async function list(req, res) {
  const { status, category_id, priority } = req.query;
  res.json({
    goals: await goalModel.list(req.user.id, {
      status,
      priority,
      categoryId: category_id ? Number(category_id) : undefined,
    }),
  });
}

export async function get(req, res) {
  const goal = await goalModel.get(req.user.id, Number(req.params.id));
  if (!goal) throw notFound('Goal');
  const milestones = await milestoneModel.listByGoal(req.user.id, goal.id);
  res.json({ goal, milestones });
}

export async function create(req, res) {
  await checkCategory(req.user.id, req.body.category_id);
  res.status(201).json({ goal: await goalModel.create(req.user.id, req.body) });
}

export async function update(req, res) {
  await checkCategory(req.user.id, req.body.category_id);
  const goal = await goalModel.update(req.user.id, Number(req.params.id), req.body);
  if (!goal) throw notFound('Goal');
  res.json({ goal });
}

export async function remove(req, res) {
  if (!(await goalModel.remove(req.user.id, Number(req.params.id)))) throw notFound('Goal');
  res.json({ ok: true });
}

export async function bulkRemove(req, res) {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length) {
    throw badRequest('ids must be a non-empty array of numbers');
  }
  const count = await goalModel.bulkRemove(req.user.id, ids.map(Number));
  res.json({ ok: true, count });
}

export async function removeAll(req, res) {
  const { status } = req.query;
  const count = await goalModel.removeAll(req.user.id, { status });
  res.json({ ok: true, count });
}

export async function duplicate(req, res) {
  const goalId = Number(req.params.id);
  const existing = await goalModel.get(req.user.id, goalId);
  if (!existing) throw notFound('Goal');

  const milestones = await milestoneModel.listByGoal(req.user.id, goalId);

  const newGoal = await goalModel.create(req.user.id, {
    category_id: existing.category_id,
    title: `Copy of ${existing.title}`,
    description: existing.description,
    notes: existing.notes,
    start_date: existing.start_date,
    end_date: existing.end_date,
    deadline_at: existing.deadline_at,
    priority: existing.priority,
    progress: 0,
    auto_progress: existing.auto_progress,
    pinned: false,
  });

  for (const m of milestones) {
    await milestoneModel.create(req.user.id, {
      goal_id: newGoal.id,
      title: m.title,
      description: m.description,
      deadline_at: m.deadline_at,
      position: m.position,
    });
  }

  const result = await goalModel.get(req.user.id, newGoal.id);
  res.status(201).json({ goal: result });
}
