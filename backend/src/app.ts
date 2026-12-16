import cors from 'cors';
import express from 'express';
import * as helmetPkg from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getDbMode, query } from './db/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { adminRouter, categoryRouter, notificationRouter } from './routes/admin.routes.js';
import { authRouter, userRouter } from './routes/auth.routes.js';
import { locationRouter } from './routes/location.routes.js';
import { ticketRouter } from './routes/ticket.routes.js';

export function createApp() {
  const app = express();

  const helmetMiddleware = (
    (helmetPkg as unknown as { default?: (opts?: Record<string, unknown>) => express.RequestHandler })
      .default ?? (helmetPkg as unknown as (opts?: Record<string, unknown>) => express.RequestHandler)
  );

  app.use(
    helmetMiddleware({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  // Serve uploaded attachment files safely
  app.use('/uploads', express.static(env.uploadDir));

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
