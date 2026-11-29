  // import path from 'node:path';
  // import { fileURLToPath } from 'node:url';

  // const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

  // export const env = {
  //   port: Number(process.env.PORT ?? 3000),
  //   mongoUri: process.env.MONGO_URI ?? 'mongodb+srv://srisecuritysystems01_db_user:Lt9wwJY84D2UX285@cluster0.ku8e510.mongodb.net/courier_desk',
  //   jwtSecret: process.env.JWT_SECRET ?? 'priyaCourierAgency',
  //   jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30d',
  //   clientDist: path.resolve(root, process.env.CLIENT_DIST ?? '../frontend/dist/frontend/browser'),
  //   isProd: process.env.NODE_ENV === 'production',
  // };

  // if (!process.env.JWT_SECRET) {
  //   console.warn('[config] JWT_SECRET is not set - using an insecure development secret. Create backend/.env first.');
  // }

  import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const env = {
  port: Number(process.env.PORT ?? 3000),
  mongoUri: process.env.MONGO_URI ?? 'mongodb+srv://srisecuritysystems01_db_user:Lt9wwJY84D2UX285@cluster0.ku8e510.mongodb.net/courier_desk',
  // mongoUri: 'mongodb://localhost:27017/courier_desk',
  jwtSecret: process.env.JWT_SECRET ?? 'priyaCourierAgency',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30d',
  isProd: process.env.NODE_ENV === 'production',
  aws: { region: process.env.AWS_REGION, bucket: process.env.AWS_BUCKET_NAME },
  photoTtlMs: 3 * 86_400_000,
  autoStatusDays: Number(process.env.AUTO_STATUS_DAYS ?? 2),
  autoStatusFrom: process.env.AUTO_STATUS_FROM ?? '',
};

if (!process.env.JWT_SECRET) {
  console.warn('[config] JWT_SECRET is not set - using an insecure development secret. Create backend/.env first.');
}