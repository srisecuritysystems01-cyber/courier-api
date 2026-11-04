import { isDbReady } from '../config/db.js';
import { HttpError } from '../utils/http-error.js';

export function requireDb(_req, _res, next) {
  if (!isDbReady()) throw new HttpError(503, 'Database is not connected yet');
  next();
}
