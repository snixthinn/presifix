import fs from 'fs';
import path from 'path';
import { Pool, type QueryResultRow } from 'pg';
import type { PGlite as PGliteType } from '@electric-sql/pglite';
import { env } from '../config/env.js';

export interface DbResult<T extends QueryResultRow = Record<string, unknown>> {
  rows: T[];
  rowCount: number | null;
}

export interface DbClient {
  query<T extends QueryResultRow = Record<string, unknown>>(
    text: string,
    params?: unknown[]
  ): Promise<DbResult<T>>;
}

let pgPool: Pool | null = null;
let pgliteInstance: PGliteType | null = null;
let initializedMode: 'pg' | 'pglite' | null = null;

export async function initDb(customPgliteDir?: string): Promise<void> {
  if (initializedMode) return;

  if (env.databaseUrl && !customPgliteDir) {
    pgPool = new Pool({
      connectionString: env.databaseUrl,
      max: process.env.VERCEL ? 3 : 10,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000,
    });
    pgPool.on('error', (err) => {
      console.error('[PresiFix PG Pool Error]', err);
    });
    await pgPool.query('SELECT 1');
    initializedMode = 'pg';
    return;
  }

  if (process.env.VERCEL && !customPgliteDir) {
    throw new Error('DATABASE_URL environment variable is required on Vercel deployment.');
  }

  // Dynamically import PGlite only when running locally/in-memory without DATABASE_URL
  const { PGlite } = await import('@electric-sql/pglite');
  const targetDir = customPgliteDir ?? env.pgliteDir;
  if (targetDir !== 'memory://') {
    fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  }
  pgliteInstance = new PGlite(targetDir);
  await pgliteInstance.waitReady;
  initializedMode = 'pglite';
}

export function getDbMode(): 'pg' | 'pglite' | 'uninitialized' {
  return initializedMode ?? 'uninitialized';
}

export async function withMigrationLock(fn: () => Promise<void>): Promise<void> {
  if (!initializedMode) {
    await initDb();
  }
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL statement_timeout = '15000'");
      await client.query('SELECT pg_advisory_xact_lock(958173)');
      await fn();
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
    return;
  }
  await fn();
}

export async function query<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<DbResult<T>> {
  if (!initializedMode) {
    await initDb();
  }
  if (pgPool) {
    const res = await pgPool.query<T>(text, params);
    return { rows: res.rows, rowCount: res.rowCount };
  }
  if (pgliteInstance) {
    const res = await pgliteInstance.query<T>(text, params);
    return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
  }
  throw new Error('Database not initialized');
}

export async function execRaw(sql: string): Promise<void> {
  if (!initializedMode) {
    await initDb();
  }
  if (pgPool) {
    await pgPool.query(sql);
    return;
  }
  if (pgliteInstance) {
    await pgliteInstance.exec(sql);
    return;
  }
  throw new Error('Database not initialized');
}

export async function withTransaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
  if (!initializedMode) {
    await initDb();
  }
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const wrapped: DbClient = {
        async query<R extends QueryResultRow = Record<string, unknown>>(text: string, params: unknown[] = []) {
          const res = await client.query<R>(text, params);
          return { rows: res.rows, rowCount: res.rowCount };
        },
      };
      const result = await fn(wrapped);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
  if (pgliteInstance) {
    return pgliteInstance.transaction(async (tx) => {
      const wrapped: DbClient = {
        async query<R extends QueryResultRow = Record<string, unknown>>(text: string, params: unknown[] = []) {
          const res = await tx.query<R>(text, params);
          return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
        },
      };
      return fn(wrapped);
    });
  }
  throw new Error('Database not initialized');
}

export async function closeDb(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
  initializedMode = null;
}
