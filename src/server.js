import os from 'node:os';
import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';


const app = createApp();

app.listen(env.port, '0.0.0.0', () => {
  console.log(`\nPriya Agency API running on port ${env.port}`);
  console.log(`  This computer : http://localhost:${env.port}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list ?? []) if (i.family === 'IPv4' && !i.internal) console.log(`  Other devices : http://${i.address}:${env.port}`);
  }
  console.log('');
});

void connectDb();
import { isDbReady } from './config/db.js';
import { runAutoStatus } from './utils/auto-status.js';
import { purgeExpiredPhotos } from './controllers/photo.controller.js';

setInterval(() => { if (isDbReady()) void runAutoStatus().catch((e) => console.error('[auto-status]', e.message)); }, 10 * 60_000);

if (env.aws.bucket) {
  const tick = () => purgeExpiredPhotos().catch((e) => console.error('[photos]', e.message));
  tick();
  setInterval(tick, 30 * 60_000);
}

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(0));
