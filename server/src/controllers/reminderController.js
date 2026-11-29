import * as reminderModel from '../models/reminderModel.js';
import { notFound } from '../utils/httpError.js';

export async function list(req, res) {
  const { target_type, target_id } = req.query;
  res.json({
    reminders: await reminderModel.list(req.user.id, {
      targetType: target_type,
      targetId: target_id ? Number(target_id) : undefined,
    }),
  });
}

export async function create(req, res) {
  const reminder = await reminderModel.create(req.user.id, req.body);
  res.status(201).json({ reminder });
}

export async function remove(req, res) {
  if (!(await reminderModel.remove(req.user.id, Number(req.params.id)))) throw notFound('Reminder');
  res.json({ ok: true });
}
