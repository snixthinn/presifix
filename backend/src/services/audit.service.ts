import type { DbClient } from '../db/index.js';
import { query } from '../db/index.js';

export interface AuditInput {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
}

export async function recordAuditLog(input: AuditInput, client?: DbClient): Promise<void> {
  const runner = client ?? { query };
  await runner.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [
      input.userId,
      input.action,
      input.entityType,
      input.entityId ?? null,
      input.details ? JSON.stringify(input.details) : null,
    ]
  );
}
