import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as s from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as categories from '../controllers/categoryController.js';
import * as goals from '../controllers/goalController.js';
import * as tasks from '../controllers/taskController.js';
import * as misc from '../controllers/miscController.js';
import * as milestones from '../controllers/milestoneController.js';
import * as calendar from '../controllers/calendarController.js';
import * as reminders from '../controllers/reminderController.js';
import * as exportCtrl from '../controllers/exportController.js';
import * as smartAdd from '../controllers/smartAddController.js';
import * as aiTools from '../controllers/aiToolsController.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

// Auth (rate limited)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false });
router.post('/auth/register', authLimiter, validate(s.registerSchema), h(auth.register));
router.post('/auth/login', authLimiter, validate(s.loginSchema), h(auth.login));
router.post('/auth/logout', h(auth.logout));

// Protected routes
router.use(requireAuth);

router.get('/auth/me', auth.me);
router.patch('/auth/settings', validate(s.settingsSchema), h(auth.updateSettings));
router.post('/auth/password', validate(s.passwordSchema), h(auth.changePassword));

router.get('/dashboard', h(misc.dashboard));
router.get('/analytics', h(misc.analytics));
router.get('/export', h(exportCtrl.exportUserData));

// Smart Quick Add (NLP)
router.post('/smart-add/parse', validate(s.smartAddParseSchema), h(smartAdd.parseInput));
router.post('/smart-add/confirm', validate(s.smartAddConfirmSchema), h(smartAdd.confirmSmartAdd));

// Categories
router.get('/categories', h(categories.list));
router.post('/categories', validate(s.categorySchema), h(categories.create));
router.patch('/categories/:id', validate(s.categoryUpdateSchema), h(categories.update));
router.delete('/categories/:id', h(categories.remove));

// Goals
router.get('/goals', h(goals.list));
router.post('/goals', validate(s.goalCreateSchema), h(goals.create));
router.delete('/goals/bulk', validate(s.goalBulkDeleteSchema), h(goals.bulkRemove));
router.delete('/goals/all', h(goals.removeAll));
router.get('/goals/:id', h(goals.get));
router.patch('/goals/:id', validate(s.goalUpdateSchema), h(goals.update));
router.delete('/goals/:id', h(goals.remove));
router.post('/goals/:id/duplicate', h(goals.duplicate));

// Milestones
router.get('/milestones', h(milestones.listAll));
router.get('/goals/:goalId/milestones', h(milestones.listByGoal));
router.post('/milestones', validate(s.milestoneCreateSchema), h(milestones.create));
router.patch('/milestones/:id', validate(s.milestoneUpdateSchema), h(milestones.update));
router.delete('/milestones/:id', h(milestones.remove));

// Tasks
router.get('/tasks', h(tasks.list));
router.post('/tasks', validate(s.taskCreateSchema), h(tasks.create));
router.get('/tasks/:id', h(tasks.get));
router.patch('/tasks/:id', validate(s.taskUpdateSchema), h(tasks.update));
router.delete('/tasks/:id', h(tasks.remove));

// Calendar & Events
router.get('/calendar/feed', h(calendar.getCalendarFeed));
router.post('/calendar/reschedule', validate(s.rescheduleSchema), h(calendar.reschedule));
router.get('/events', h(calendar.listEvents));
router.post('/events', validate(s.eventCreateSchema), h(calendar.createEvent));
router.patch('/events/:id', validate(s.eventUpdateSchema), h(calendar.updateEvent));
router.delete('/events/:id', h(calendar.removeEvent));

// Reminders
router.get('/reminders', h(reminders.list));
router.post('/reminders', validate(s.reminderSchema), h(reminders.create));
router.delete('/reminders/:id', h(reminders.remove));

// Notes
router.get('/notes', h(misc.listNotes));
router.post('/notes', validate(s.noteCreateSchema), h(misc.createNote));
router.patch('/notes/:id', validate(s.noteUpdateSchema), h(misc.updateNote));
router.delete('/notes/:id', h(misc.deleteNote));

// Notifications
router.get('/notifications', h(misc.listNotifications));
router.post('/notifications/read-all', h(misc.readAllNotifications));
router.post('/notifications/:id/read', h(misc.readNotification));
router.post('/notifications/:id/snooze', h(misc.snoozeNotification));
router.delete('/notifications/:id', h(misc.dismissNotification));

// AI Tools & Accounts Tracker
router.get('/ai-tools', h(aiTools.listTools));
router.post('/ai-tools', validate(s.aiToolCreateSchema), h(aiTools.createTool));
router.get('/ai-tools/telemetry', h(aiTools.getTelemetry));
router.get('/ai-tools/sidebar-preferences', h(aiTools.getSidebarPreferences));
router.put('/ai-tools/sidebar-preferences', validate(s.sidebarPrefSchema), h(aiTools.updateSidebarPreferences));
router.get('/ai-tools/:id', h(aiTools.getTool));
router.patch('/ai-tools/:id', validate(s.aiToolUpdateSchema), h(aiTools.updateTool));
router.delete('/ai-tools/:id', h(aiTools.deleteTool));

router.get('/ai-accounts', h(aiTools.listAccounts));
router.post('/ai-accounts', validate(s.aiAccountCreateSchema), h(aiTools.createAccount));
router.post('/ai-accounts/quota-refresh', validate(s.quotaRefreshUpdateSchema), h(aiTools.updateQuotaRefresh));
router.get('/ai-accounts/:id', h(aiTools.getAccount));
router.patch('/ai-accounts/:id', validate(s.aiAccountUpdateSchema), h(aiTools.updateAccount));
router.delete('/ai-accounts/:id', h(aiTools.deleteAccount));

export default router;
