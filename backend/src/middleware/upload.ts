import fs from 'fs';
import path from 'path';
import multer from 'multer';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { ValidationError } from '../utils/errors.js';

try {
  fs.mkdirSync(env.uploadDir, { recursive: true });
} catch {
  // Fallback handled per-request on serverless environments
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      fs.mkdirSync(env.uploadDir, { recursive: true });
    } catch {
      // Ignore if already exists
    }
    cb(null, env.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const unique = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, unique);
  },
});

export const uploadAttachments = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new ValidationError(`Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WEBP, GIF, PDF.`));
      return;
    }
    cb(null, true);
  },
});
