import { z } from 'zod';
import { isValidTimezone } from '../utils/time.js';

const priority = z.enum(['low', 'medium', 'high', 'critical']);
const instant = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Must be a valid date/time')
  .transform((v) => new Date(v).toISOString());
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD');
const id = z.number().int().positive();
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a hex colour like #6366f1');
const timezone = z.string().refine(isValidTimezone, 'Unknown timezone');

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(200),
  password: z.string().min(8, 'At least 8 characters').max(128),
  timezone: timezone.default('Asia/Kolkata'),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  timezone: timezone.optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  sound_enabled: z.boolean().optional(),
  daily_summary_enabled: z.boolean().optional(),
  daily_summary_hour: z.number().int().min(0).max(23).optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(40),
  color: color.default('#6366f1'),
});
export const categoryUpdateSchema = categorySchema.partial();

const goalBase = {
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000),
  notes: z.string().max(10000),
  category_id: id.nullable(),
  start_date: dateOnly.nullable(),
  deadline_at: instant,
  priority,
  progress: z.number().int().min(0).max(100),
  auto_progress: z.boolean(),
  pinned: z.boolean(),
};
export const goalCreateSchema = z.object(goalBase).partial().required({ title: true, deadline_at: true });
export const goalUpdateSchema = z.object({ ...goalBase, status: z.enum(['active', 'paused', 'completed']) }).partial();

const taskBase = {
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000),
  notes: z.string().max(10000),
  goal_id: id.nullable(),
  category_id: id.nullable(),
  due_at: instant,
  priority,
  status: z.enum(['pending', 'in_progress', 'completed']),
  recurrence_type: z.enum(['none', 'daily', 'weekly', 'monthly', 'custom']),
  recurrence_interval: z.number().int().min(1).max(365),
  recurrence_until: dateOnly.nullable(),
};
export const taskCreateSchema = z.object(taskBase).partial().required({ title: true, due_at: true });
export const taskUpdateSchema = z.object(taskBase).partial();

const noteBase = {
  title: z.string().max(200),
  body: z.string().max(20000),
  goal_id: id.nullable(),
  is_reminder: z.boolean(),
  pinned: z.boolean(),
};
export const noteCreateSchema = z.object(noteBase).partial();
export const noteUpdateSchema = z.object(noteBase).partial();

const milestoneBase = {
  goal_id: id,
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(''),
  deadline_at: instant,
  position: z.number().int().default(0),
  completed: z.boolean().default(false),
};
export const milestoneCreateSchema = z.object(milestoneBase).partial().required({ title: true, deadline_at: true });
export const milestoneUpdateSchema = z.object(milestoneBase).partial();

const eventBase = {
  category_id: id.nullable(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(''),
  start_at: instant,
  end_at: instant.nullable(),
  all_day: z.boolean().default(false),
  priority,
};
export const eventCreateSchema = z.object(eventBase).partial().required({ title: true, start_at: true });
export const eventUpdateSchema = z.object(eventBase).partial();

export const reminderSchema = z.object({
  target_type: z.enum(['goal', 'task', 'milestone', 'event']),
  target_id: id,
  offset_minutes: z.number().int().nullable().optional(),
  remind_at: instant,
});

export const rescheduleSchema = z.object({
  type: z.enum(['goal', 'task', 'milestone', 'event']),
  id: id,
  start: instant,
  end: instant.optional(),
});

export const smartAddParseSchema = z.object({
  text: z.string().trim().min(1, 'Please enter a sentence to parse').max(500),
});

export const smartAddConfirmSchema = z.object({
  type: z.enum(['task', 'event', 'goal', 'reminder']),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional().default(''),
  date: dateOnly.nullable().optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  allDay: z.boolean().optional().default(false),
  priority: priority.optional().default('medium'),
  category_id: id.nullable().optional(),
  recurrence_type: z.enum(['none', 'daily', 'weekly', 'monthly', 'custom']).optional().default('none'),
  recurrence_interval: z.number().int().min(1).max(365).optional().default(1),
  offset_minutes: z.number().int().nullable().optional(),
});
