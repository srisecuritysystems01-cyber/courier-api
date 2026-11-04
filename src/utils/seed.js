import { createHash } from 'node:crypto';
import { User } from '../models/User.js';

export const SEED_ADMIN_ID = 'user-admin-seed';

export async function seedAdmin() {
  if ((await User.countDocuments()) > 0) return;
  const epoch = '1970-01-01T00:00:00.000Z';
  await User.create({
    _id: SEED_ADMIN_ID,
    name: 'Administrator',
    username: 'admin',
    passwordHash: createHash('sha256').update('admin:admin123').digest('hex'),
    role: 'ADMIN',
    createdAt: epoch,
    updatedAt: epoch,
  });
  console.log('[seed] created default admin (admin / admin123)');
}
