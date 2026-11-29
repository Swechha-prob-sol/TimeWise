import * as milestoneModel from '../models/milestoneModel.js';
import { notFound } from '../utils/httpError.js';

export async function listByGoal(req, res) {
  res.json({ milestones: await milestoneModel.listByGoal(req.user.id, Number(req.params.goalId)) });
}

export async function listAll(req, res) {
  res.json({ milestones: await milestoneModel.listAll(req.user.id) });
}

export async function create(req, res) {
  const milestone = await milestoneModel.create(req.user.id, {
    ...req.body,
    goal_id: req.body.goal_id ?? Number(req.params.goalId),
  });
  res.status(201).json({ milestone });
}

export async function update(req, res) {
  const milestone = await milestoneModel.update(req.user.id, Number(req.params.id), req.body);
  if (!milestone) throw notFound('Milestone');
  res.json({ milestone });
}

export async function remove(req, res) {
  if (!(await milestoneModel.remove(req.user.id, Number(req.params.id)))) throw notFound('Milestone');
  res.json({ ok: true });
}
