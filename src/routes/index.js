import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { isDbReady } from '../config/db.js';
import * as auth from '../controllers/auth.controller.js';
import * as sync from '../controllers/sync.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/db-ready.js';
import * as photo from '../controllers/photo.controller.js';


export const api = Router();

const imageBody = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '3mb' });


api.get('/health', (_req, res) => res.json({ ok: true, db: isDbReady(), time: new Date().toISOString() }));

api.put('/parcels/:id/photo', requireAuth, requireDb, imageBody, photo.putPhoto);
api.get('/parcels/:id/photo', requireAuth, photo.getPhoto);
api.delete('/parcels/:id/photo', requireAuth, photo.deletePhoto);

const loginLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
api.post('/auth/login', loginLimiter, requireDb, auth.login);

api.post('/sync/push', requireAuth, requireDb, sync.push);
api.get('/sync/pull', requireAuth, requireDb, sync.pull);
api.post('/parcels/awb-check', requireAuth, requireDb, sync.awbCheck)
