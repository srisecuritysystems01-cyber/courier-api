import mongoose from 'mongoose';
import { env } from './env.js';
import { seedAdmin } from '../utils/seed.js';
import { migrateLegacy } from '../utils/migrate.js';

import { runAutoStatus } from '../utils/auto-status.js';
let connected = false;
export const isDbReady = () => connected && mongoose.connection.readyState === 1;
export async function connectDb() {
  mongoose.connection.on('disconnected', () => {
    connected = false;
    console.warn('[db] disconnected');
  });
  mongoose.connection.on('connected', () => {
    connected = true;
    console.log('[db] connected');
  });

  for (;;) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 4000 });
      await seedAdmin();
   await migrateLegacy();
     await runAutoStatus({ force: true });
      return;
    } catch (err) {
      console.error(`[db] cannot connect (${err.message}). Retrying in 5s...`);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}
