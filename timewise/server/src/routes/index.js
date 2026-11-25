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

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

// Auth (rate limited to slow down password guessing)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false });
router.post('/auth/register', authLimiter, validate(s.registerSchema), h(auth.register));
router.post('/auth/login', authLimiter, validate(s.loginSchema), h(auth.login));
router.post('/auth/logout', h(auth.logout));

// Everything below requires a signed-in user.
router.use(requireAuth);

router.get('/auth/me', auth.me);
router.patch('/auth/settings', validate(s.settingsSchema), h(auth.updateSettings));
router.post('/auth/password', validate(s.passwordSchema), h(auth.changePassword));

router.get('/dashboard', h(misc.dashboard));

router.get('/categories', h(categories.list));
router.post('/categories', validate(s.categorySchema), h(categories.create));
router.patch('/categories/:id', validate(s.categoryUpdateSchema), h(categories.update));
router.delete('/categories/:id', h(categories.remove));

router.get('/goals', h(goals.list));
router.post('/goals', validate(s.goalCreateSchema), h(goals.create));
router.get('/goals/:id', h(goals.get));
router.patch('/goals/:id', validate(s.goalUpdateSchema), h(goals.update));
router.delete('/goals/:id', h(goals.remove));

router.get('/tasks', h(tasks.list));
router.post('/tasks', validate(s.taskCreateSchema), h(tasks.create));
router.get('/tasks/:id', h(tasks.get));
router.patch('/tasks/:id', validate(s.taskUpdateSchema), h(tasks.update));
router.delete('/tasks/:id', h(tasks.remove));

router.get('/notes', h(misc.listNotes));
router.post('/notes', validate(s.noteCreateSchema), h(misc.createNote));
router.patch('/notes/:id', validate(s.noteUpdateSchema), h(misc.updateNote));
router.delete('/notes/:id', h(misc.deleteNote));

router.get('/notifications', h(misc.listNotifications));
router.post('/notifications/read-all', h(misc.readAllNotifications));
router.post('/notifications/:id/read', h(misc.readNotification));
router.delete('/notifications/:id', h(misc.dismissNotification));

export default router;
