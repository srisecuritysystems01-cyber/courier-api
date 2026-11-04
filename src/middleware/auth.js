import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http-error.js';

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Sign in required');
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: payload.sub, role: payload.role, name: payload.name };
  } catch {
    throw new HttpError(401, 'Session expired');
  }
  next();
}

export const signToken = (user) =>
  jwt.sign({ role: user.role, name: user.name }, env.jwtSecret, { subject: String(user._id), expiresIn: env.jwtExpiresIn });
