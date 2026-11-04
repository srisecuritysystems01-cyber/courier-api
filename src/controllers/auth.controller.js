import { timingSafeEqual } from 'node:crypto';
import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { toClient } from '../models/transform.js';
import { HttpError } from '../utils/http-error.js';
import { loginSchema } from '../validation/sync.schemas.js';

const safeEqual = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function login(req, res) {
  const { username, passwordHash } = loginSchema.parse(req.body);
  const user = await User.findOne({ username: username.trim().toLowerCase(), deleted: false }).lean();
  if (!user || !safeEqual(user.passwordHash, passwordHash)) throw new HttpError(401, 'Wrong username or password');
  if (!user.active) throw new HttpError(403, 'This account is switched off');
  res.json({ token: signToken(user), user: toClient(user) });
}
