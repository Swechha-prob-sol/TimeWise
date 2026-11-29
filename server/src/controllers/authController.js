import * as authService from '../services/authService.js';
import * as userModel from '../models/userModel.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../middleware/auth.js';

const publicUser = ({ id, email, name, timezone, theme, sound_enabled, daily_summary_enabled, daily_summary_hour }) => ({
  id, email, name, timezone, theme, sound_enabled, daily_summary_enabled, daily_summary_hour,
});

export async function register(req, res) {
  const user = await authService.register(req.body);
  setAuthCookie(res, signToken(user));
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const user = await authService.login(req.body);
  setAuthCookie(res, signToken(user));
  res.json({ user: publicUser(user) });
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ ok: true });
}

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export async function updateSettings(req, res) {
  res.json({ user: publicUser(await userModel.updateSettings(req.user.id, req.body)) });
}

export async function changePassword(req, res) {
  await authService.changePassword(req.user, req.body);
  // token_version was bumped, so re-issue a cookie for this device.
  const fresh = (await userModel.findByEmail(req.user.email));
  setAuthCookie(res, signToken(fresh));
  res.json({ ok: true });
}
