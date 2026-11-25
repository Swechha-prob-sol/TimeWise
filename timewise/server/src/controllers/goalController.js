import * as goalModel from '../models/goalModel.js';
import * as categoryModel from '../models/categoryModel.js';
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
  res.json({ goal });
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
