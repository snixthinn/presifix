import type { DbClient } from '../db/index.js';
import { query } from '../db/index.js';
import { NotFoundError } from '../utils/errors.js';

export async function createNotification(
  userId: string,
  message: string,
  ticketId?: string | null,
  client?: DbClient
): Promise<void> {
  const runner = client ?? { query };
  await runner.query(
    `INSERT INTO notifications (user_id, ticket_id, message) VALUES ($1, $2, $3)`,
    [userId, ticketId ?? null, message]
  );
}

export async function notifyAdmins(
  message: string,
  ticketId?: string | null,
  client?: DbClient
): Promise<void> {
  const runner = client ?? { query };
  const admins = await runner.query<{ id: string }>(
    `SELECT id FROM users WHERE role = 'admin' AND account_status = 'active'`
  );
  for (const admin of admins.rows) {
    await createNotification(admin.id, message, ticketId, runner as DbClient);
  }
}

export async function getUserNotifications(userId: string) {
  const res = await query<{
    id: string;
    user_id: string;
    ticket_id: string | null;
    ticket_number: string | null;
    message: string;
    is_read: boolean;
    created_at: string;
  }>(
    `SELECT n.id, n.user_id, n.ticket_id, t.ticket_number, n.message, n.is_read, n.created_at
     FROM notifications n
     LEFT JOIN tickets t ON t.id = n.ticket_id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT 50`,
    [userId]
  );
  return res.rows;
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const res = await query(
    `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING id, is_read`,
    [notificationId, userId]
  );
  if (res.rows.length === 0) {
    throw new NotFoundError('Notification not found');
  }
  return res.rows[0];
}

export async function markAllNotificationsRead(userId: string) {
  await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`, [userId]);
}
