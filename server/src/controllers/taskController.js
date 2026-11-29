import * as taskModel from '../models/taskModel.js';
import * as taskService from '../services/taskService.js';
import { notFound } from '../utils/httpError.js';

export async function list(req, res) {
  const { status, from, to } = req.query;
  res.json({ tasks: await taskModel.list(req.user.id, { status, from, to }) });
}

export async function create(req, res) {
  res.status(201).json({ task: await taskService.createTask(req.user, req.body) });
}

export async function get(req, res) {
  const task = await taskModel.get(req.user.id, Number(req.params.id));
  if (!task) throw notFound('Task');
  res.json({ task });
}

export async function update(req, res) {
  res.json({ task: await taskService.updateTask(req.user, Number(req.params.id), req.body) });
}

export async function remove(req, res) {
  await taskService.deleteTask(req.user, Number(req.params.id));
  res.json({ ok: true });
}
