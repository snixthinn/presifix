import type { NextFunction, Request, Response } from 'express';
import * as adminService from '../services/admin.service.js';
import * as notificationService from '../services/notification.service.js';
import {
  createCategorySchema,
  createMaintenanceStaffSchema,
  updateCategorySchema,
  updateUserStatusSchema,
} from '../validators/admin.validator.js';

export async function getAdminDashboardController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dateFrom = req.query.date_from as string | undefined;
    const dateTo = req.query.date_to as string | undefined;
    const data = await adminService.getAdminDashboardMetrics(dateFrom, dateTo);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listUsersController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const role = req.query.role as string | undefined;
    const data = await adminService.listUsers(role);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createMaintenanceStaffController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createMaintenanceStaffSchema.parse(req.body);
    const data = await adminService.createMaintenanceStaff(req.user!.id, parsed);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatusController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateUserStatusSchema.parse(req.body);
    const data = await adminService.updateUserAccountStatus(
      req.user!.id,
      String(req.params.id),
      parsed.account_status
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listCategoriesController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.include_inactive === 'true';
    const ticketType = req.query.ticket_type as string | undefined;
    const data = await adminService.listCategories(includeInactive, ticketType);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createCategoryController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createCategorySchema.parse(req.body);
    const data = await adminService.createCategory(req.user!.id, parsed);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateCategoryController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateCategorySchema.parse(req.body);
    const data = await adminService.updateCategory(req.user!.id, String(req.params.id), parsed);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = Math.min(Number(req.query.limit || 100), 250);
    const data = await adminService.listAuditLogs(limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listNotificationsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await notificationService.getUserNotifications(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationReadController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await notificationService.markNotificationRead(req.user!.id, String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsReadController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await notificationService.markAllNotificationsRead(req.user!.id);
    res.json({ success: true, data: { message: 'All notifications marked as read' } });
  } catch (err) {
    next(err);
  }
}
