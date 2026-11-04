import { ZodError } from 'zod';
import { HttpError } from '../utils/http-error.js';

export function notFound(_req, res) {
  res.status(404).json({ message: 'Not found' });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message, details: err.details });
  if (err instanceof ZodError) return res.status(400).json({ message: 'Invalid request', details: err.issues });
  console.error('[error]', err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}
