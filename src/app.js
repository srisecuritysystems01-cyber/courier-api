// import cors from 'cors';
// import express from 'express';
// import fs from 'node:fs';
// import path from 'node:path';
// import helmet from 'helmet';
// import morgan from 'morgan';
// import { env } from './config/env.js';
// import { errorHandler, notFound } from './middleware/error.js';
// import { api } from './routes/index.js';

// export function createApp() {
//   const app = express();
//   app.disable('x-powered-by');
//   app.use(helmet({ contentSecurityPolicy: false, hsts: false, crossOriginOpenerPolicy: false, originAgentCluster: false, crossOriginResourcePolicy: false }));
//   app.use(cors({ origin: true }));
//   app.use(express.json({ limit: '5mb' }));
//   if (!env.isProd) app.use(morgan('dev'));

//   app.use('/api', api);
//   app.use('/api', notFound);

//   if (fs.existsSync(path.join(env.clientDist, 'index.html'))) {
//     app.use(express.static(env.clientDist));
//     app.get(/.*/, (_req, res) => res.sendFile(path.join(env.clientDist, 'index.html')));
//     console.log(`[web] serving app from ${env.clientDist}`);
//   } else {
//     console.log('[web] Angular build not found - run "npm run build:web" to serve the app from this server.');
//   }

//   app.use(errorHandler);
//   return app;
// }

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';
import { api } from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  
  app.use(helmet({ contentSecurityPolicy: false, hsts: false, crossOriginOpenerPolicy: false, originAgentCluster: false, crossOriginResourcePolicy: false }));
  
  // Allow all origins, methods, and headers
  app.use(cors());

  app.use(express.json({ limit: '5mb' }));
  if (!env.isProd) app.use(morgan('dev'));

  // All API routes
  app.use('/api', api);
  app.use('/api', notFound);

  app.use(errorHandler);
  return app;
}