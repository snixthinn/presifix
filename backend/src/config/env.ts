import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isVercel = Boolean(process.env.VERCEL);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'facilityflow-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  databaseUrl: process.env.DATABASE_URL || '',
  pgliteDir:
    process.env.PGLITE_DIR ||
    (isVercel ? '/tmp/presifix-pglite' : path.resolve(__dirname, '../../data/pglite')),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  uploadDir:
    process.env.UPLOAD_DIR ||
    (isVercel ? '/tmp/presifix-uploads' : path.resolve(__dirname, '../../uploads')),
  campusEmailDomains: (
    process.env.CAMPUS_EMAIL_DOMAINS ||
    'president.ac.id,student.president.ac.id,campus.edu,university.edu,ac.id,edu'
  )
    .split(',')
    .map((d) => d.trim().toLowerCase()),
};
