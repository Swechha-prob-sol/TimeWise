import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { unauthorized } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const COOKIE_NAME = 'tw_token';

export function signToken(user) {
  return jwt.sign({ sub: user.id, v: user.token_version }, env.jwtSecret, {
    expiresIn: `${env.jwtExpiresDays}d`,
  });
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    maxAge: env.jwtExpiresDays * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, { path: '/' });

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw unauthorized();
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw unauthorized('Session expired. Please sign in again.');
  }
  const { rows } = await query(
    `SELECT id, email, name, timezone, theme, sound_enabled, daily_summary_enabled,
            daily_summary_hour, token_version
       FROM users WHERE id = $1`,
    [payload.sub],
  );
  const user = rows[0];
  if (!user || user.token_version !== payload.v) throw unauthorized('Session expired. Please sign in again.');
  req.user = user;
  next();
});
