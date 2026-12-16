import path from 'path';
import cors from 'cors';
import express from 'express';
import * as helmetPkg from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getDbMode, initDb, query, withMigrationLock } from './db/index.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';
import { errorHandler } from './middleware/errorHandler.js';
import { adminRouter, categoryRouter, notificationRouter } from './routes/admin.routes.js';
import { authRouter, userRouter } from './routes/auth.routes.js';
import { locationRouter } from './routes/location.routes.js';
import { ticketRouter } from './routes/ticket.routes.js';

let vercelReadyPromise: Promise<void> | null = null;

export function ensureServerlessReady(): Promise<void> {
  if (!vercelReadyPromise) {
    vercelReadyPromise = (async () => {
      await initDb();
      try {
        const check = await query<{ ok: number }>(
          `SELECT 1 AS ok
           FROM users u
           JOIN schema_migrations m ON m.version = '002_resolution_proof.sql'
           WHERE u.email = 'rafi.pratama@student.president.ac.id'
           LIMIT 1`
        );
        if (check.rows.length > 0) {
          return;
        }
      } catch {
        // Schema not created yet; fall through to migration + seed
      }
      await withMigrationLock(async () => {
        await runMigrations();
        await seedDatabase();
      });
    })().catch((err) => {
      vercelReadyPromise = null;
      throw err;
    });
  }
  return vercelReadyPromise;
}

export function createApp() {
  const app = express();

  // Handle browser favicon probes immediately without touching database
  app.get('/favicon.ico', (_req, res) => res.status(204).end());
  app.get('/favicon.png', (_req, res) => res.status(204).end());

  const allowedOrigins = new Set(
    env.corsOrigin
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );
  if (process.env.VERCEL) {
    allowedOrigins.add('https://presifix.vercel.app');
  }

  const corsMiddleware = cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized) || /^https:\/\/presifix(-[a-z0-9-]+)?\.vercel\.app$/i.test(normalized)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  });

  app.options('*', corsMiddleware);
  app.use(corsMiddleware);

  const helmetMiddleware =
    (helmetPkg as unknown as { default?: (opts?: Record<string, unknown>) => express.RequestHandler })
      .default ?? (helmetPkg as unknown as (opts?: Record<string, unknown>) => express.RequestHandler);

  app.use(
    helmetMiddleware({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  if (process.env.VERCEL) {
    app.use('/api', async (req, res, next) => {
      if (req.method === 'OPTIONS') {
        next();
        return;
      }
      try {
        await ensureServerlessReady();
        next();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Database initialization failed';
        console.error('[PresiFix Serverless Init Error]', err);
        res.status(500).json({
          success: false,
          error: { code: 'SERVERLESS_INIT_ERROR', message },
        });
      }
    });
  }

  // Serve uploaded attachment files safely (disk first, DB fallback for serverless)
  app.use('/uploads', express.static(env.uploadDir));
  app.get('/uploads/:filename', async (req, res, next) => {
    try {
      const safeName = path.basename(String(req.params.filename || ''));
      if (!safeName) {
        next();
        return;
      }
      const result = await query<{ mime_type: string; file_data: Buffer | Uint8Array | null }>(
        `SELECT mime_type, file_data
         FROM ticket_attachments
         WHERE file_url = $1 AND file_data IS NOT NULL
         LIMIT 1`,
        [`/uploads/${safeName}`]
      );
      const row = result.rows[0];
      if (!row || !row.file_data) {
        next();
        return;
      }
      res.setHeader('Content-Type', row.mime_type || 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(Buffer.from(row.file_data));
    } catch (err) {
      next(err);
    }
  });

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'presifix-api',
        university: 'President University',
        health: '/api/health',
      },
    });
  });

  // Health check endpoint (NFR-009)
  app.get('/api/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      res.json({
        success: true,
        data: {
          status: 'ok',
          service: 'facilityflow-api',
          database: 'connected',
          engine: getDbMode(),
          uptime_seconds: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      res.status(503).json({
        success: false,
        error: { code: 'DB_UNAVAILABLE', message: 'Database health check failed' },
      });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', userRouter);
  app.use('/api/locations', locationRouter);
  app.use('/api/categories', categoryRouter);
  app.use('/api/tickets', ticketRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/admin', adminRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    });
  });

  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
