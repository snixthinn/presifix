import type { IncomingMessage, ServerResponse } from 'http';
import app, { ensureServerlessReady } from '../src/app.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureServerlessReady();
    return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backend initialization failed';
    console.error('[PresiFix Serverless Error]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error: {
          code: 'SERVERLESS_INIT_ERROR',
          message,
        },
      })
    );
  }
}
