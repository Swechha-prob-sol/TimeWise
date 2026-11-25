import * as taskModel from '../models/taskModel.js';
import * as goalModel from '../models/goalModel.js';
import * as categoryModel from '../models/categoryModel.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { refreshForInstants } from './productivityService.js';
import { localDay } from '../utils/time.js';

async function assertRefs(userId, d) {
  if (d.category_id && !(await categoryModel.belongsToUser(userId, d.category_id))) throw badRequest('Unknown category');
  if (d.goal_id && !(await goalModel.belongsToUser(userId, d.goal_id))) throw badRequest('Unknown goal');
}

function nextDue(task) {
  const d = new Date(task.due_at);
  const n = task.recurrence_interval;
  if (task.recurrence_type === 'daily') d.setUTCDate(d.getUTCDate() + n);
  else if (task.recurrence_type === 'weekly') d.setUTCDate(d.getUTCDate() + 7 * n);
  else if (task.recurrence_type === 'custom') d.setUTCDate(d.getUTCDate() + n);
  else if (task.recurrence_type === 'monthly') d.setUTCMonth(d.getUTCMonth() + n);
  return d;
}

// When a recurring task is completed, create the next occurrence exactly once.
async function spawnNextIfRecurring(user, task) {
  if (task.recurrence_type === 'none' || task.spawned_next) return;
  const next = nextDue(task);
  if (task.recurrence_until && localDay(next, user.timezone) > task.recurrence_until) return;
  await taskModel.create(user.id, {
    ...task,
    due_at: next.toISOString(),
    status: 'pending',
  });
  await taskModel.markSpawned(task.id);
}

export async function createTask(user, data) {
  await assertRefs(user.id, data);
  const task = await taskModel.create(user.id, data);
  await refreshForInstants(user, [task.due_at]);
  return task;
}

export async function updateTask(user, id, data) {
  await assertRefs(user.id, data);
  const before = await taskModel.get(user.id, id);
  if (!before) throw notFound('Task');
  const task = await taskModel.update(user.id, id, data);
  if (data.status === 'completed' && before.status !== 'completed') await spawnNextIfRecurring(user, task);
  await refreshForInstants(user, [before.due_at, task.due_at]);
  return task;
}

export async function deleteTask(user, id) {
  const before = await taskModel.get(user.id, id);
  if (!before) throw notFound('Task');
  await taskModel.remove(user.id, id);
  await refreshForInstants(user, [before.due_at]);
}
