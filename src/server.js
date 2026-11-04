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

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(0));
