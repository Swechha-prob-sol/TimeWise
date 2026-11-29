import * as noteModel from '../models/noteModel.js';
import * as notificationModel from '../models/notificationModel.js';
import { getDashboard } from '../services/dashboardService.js';
import { getAnalytics } from '../services/analyticsService.js';
import { query } from '../db/pool.js';
import { notFound } from '../utils/httpError.js';

export const dashboard = async (req, res) => res.json(await getDashboard(req.user));

export const analytics = async (req, res) => res.json(await getAnalytics(req.user));

export const listNotes = async (req, res) =>
  res.json({ notes: await noteModel.list(req.user.id, req.query.search) });

export const createNote = async (req, res) =>
  res.status(201).json({ note: await noteModel.create(req.user.id, req.body) });

export async function updateNote(req, res) {
  const note = await noteModel.update(req.user.id, Number(req.params.id), req.body);
  if (!note) throw notFound('Note');
  res.json({ note });
}

export async function deleteNote(req, res) {
  if (!(await noteModel.remove(req.user.id, Number(req.params.id)))) throw notFound('Note');
  res.json({ ok: true });
}

export async function listNotifications(req, res) {
  const [notifications, unread] = await Promise.all([
    notificationModel.list(req.user.id, 50),
    notificationModel.unreadCount(req.user.id),
  ]);
  res.json({ notifications, unread });
}

export async function readNotification(req, res) {
  await notificationModel.markRead(req.user.id, Number(req.params.id));
  res.json({ ok: true });
}

export async function readAllNotifications(req, res) {
  await notificationModel.markAllRead(req.user.id);
  res.json({ ok: true });
}

export async function dismissNotification(req, res) {
  await notificationModel.dismiss(req.user.id, Number(req.params.id));
  res.json({ ok: true });
}

export async function snoozeNotification(req, res) {
  const minutes = Number(req.body.minutes || 15);
  const id = Number(req.params.id);
  await query(
    `UPDATE notifications
        SET snoozed_until = now() + ($1 || ' minutes')::interval,
            dismissed = FALSE
      WHERE id = $2 AND user_id = $3`,
    [minutes, id, req.user.id],
  );
  res.json({ ok: true, snoozed_minutes: minutes });
}
