import bcrypt from 'bcryptjs';
import { withTransaction } from '../db/pool.js';
import * as userModel from '../models/userModel.js';
import * as categoryModel from '../models/categoryModel.js';
import { HttpError, unauthorized } from '../utils/httpError.js';

const ROUNDS = 12;
// Pre-computed hash used to keep login timing similar when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync('timewise-dummy-password', ROUNDS);

export async function register({ email, name, password, timezone }) {
  if (await userModel.findByEmail(email)) throw new HttpError(409, 'An account with that email already exists.');
  const passwordHash = await bcrypt.hash(password, ROUNDS);
  return withTransaction(async (client) => {
    const user = await userModel.create(client, { email, name, passwordHash, timezone });
    await categoryModel.seedDefaults(client, user.id);
    return user;
  });
}

export async function login({ email, password }) {
  const user = await userModel.findByEmail(email);
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Incorrect email or password.');
  return user;
}

export async function changePassword(user, { currentPassword, newPassword }) {
  const full = await userModel.findByEmail(user.email);
  if (!(await bcrypt.compare(currentPassword, full.password_hash))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }
  await userModel.setPassword(user.id, await bcrypt.hash(newPassword, ROUNDS));
}
